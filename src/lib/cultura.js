import { supabase } from "./supabase";
import { distanzaKm } from "./geo";
import { conCache } from "./cacheOffline";
import { eventoNonPassato } from "./dateEventi";

// Musei, Borghi e Attività locali vivono nella stessa tabella del sito
// `eventi_campeggio` (le "schede culturali" di CLAUDE.md), distinte dalla
// colonna `categoria` — verificato dal vivo: 540 musei, 526 borghi, 1151
// attività, 10 eventi approvati. "Eventi" non ha una tessera propria
// nell'hub (richiesta solo musei/borghi/attività), ma compare comunque fra
// "Cosa visitare nei dintorni" di una struttura — stessa logica del sito.
export const CATEGORIA_CULTURALE_META = {
  musei: { etichetta: "Musei", etichettaSingolare: "Museo", icona: "color-palette-outline", colore: "#7c3aed" },
  borghi: { etichetta: "Borghi", etichettaSingolare: "Borgo", icona: "business-outline", colore: "#b45309" },
  attivita: { etichetta: "Attività locali", etichettaSingolare: "Attività", icona: "compass-outline", colore: "#0891b2" },
  eventi: { etichetta: "Eventi", etichettaSingolare: "Evento", icona: "calendar-outline", colore: "#dc2626" },
};

// Stesso raggio del sito (RAGGIO_CULTURA_STRUTTURA_KM in App.jsx).
const RAGGIO_CULTURA_STRUTTURA_KM = 50;

export const COLONNE_CULTURA =
  "id, titolo, descrizione, categoria, regione, citta, foto_url, foto_generica, lat, lng, orari, giorni_apertura, sito_web, link_biglietti, data_ora";

export function normalizzaSchedaCulturale(e) {
  return {
    id: e.id,
    titolo: e.titolo,
    descrizione: e.descrizione,
    categoria: e.categoria,
    regione: e.regione,
    citta: e.citta,
    fotoUrl: e.foto_url || null,
    lat: e.lat != null ? Number(e.lat) : null,
    lng: e.lng != null ? Number(e.lng) : null,
    orari: e.orari,
    giorniApertura: e.giorni_apertura,
    sitoWeb: e.sito_web,
    linkBiglietti: e.link_biglietti,
    dataOra: e.data_ora || null,
  };
}

// Stessa scala di rilevanza della ricerca testuale sul sito (risultatiCulturali
// in src/App.jsx, senza il livello "sottotipo/parole di categoria": qui la
// ricerca è già dentro una categoria scelta dall'hub, non serve): titolo
// identico, poi titolo che la contiene, poi città/regione, poi il resto.
function punteggioRicerca(scheda, termine) {
  const q = termine.trim().toLowerCase();
  const titolo = (scheda.titolo || "").toLowerCase();
  if (titolo === q) return 0;
  if (titolo.includes(q)) return 1;
  if ((scheda.citta || "").toLowerCase().includes(q) || (scheda.regione || "").toLowerCase().includes(q)) return 2;
  return 3;
}

// Limite di sicurezza: "attivita" da sola supera le 1000 righe (il massimo
// che Supabase restituisce in una pagina): senza una ricerca che restringa,
// mostriamo le prime 200 per città, come per le altre liste dell'app.
// Con una ricerca attiva, ordinare per città prima di tagliare a 200
// avrebbe potuto escludere del tutto una scheda con titolo identico al
// termine cercato, se c'erano più di 200 risultati e la sua città veniva
// alfabeticamente dopo: si prendono invece fino a 500 righe filtrate (ben
// sotto il limite di Supabase, margine ampio anche per un termine molto
// generico dentro una categoria), si ordinano per rilevanza come
// risultatiCulturali sul sito, poi si tagliano le prime 200 per mostrarne.
async function caricaSchedeCulturaliRete({ categoria, termine } = {}) {
  let query = supabase.from("eventi_campeggio").select(COLONNE_CULTURA).eq("stato", "approvato");
  if (categoria) query = query.eq("categoria", categoria);
  if (termine) {
    query = query.or(`titolo.ilike.%${termine}%,citta.ilike.%${termine}%,regione.ilike.%${termine}%`).limit(500);
  } else {
    query = query.order("citta", { ascending: true }).limit(200);
  }
  const { data, error } = await query;
  if (error) throw error;
  const schede = (data || []).map(normalizzaSchedaCulturale);
  if (!termine) return schede;
  return schede
    .sort((a, b) => punteggioRicerca(a, termine) - punteggioRicerca(b, termine) || (a.citta || "").localeCompare(b.citta || ""))
    .slice(0, 200);
}

async function caricaSchedaCulturaleRete(id) {
  const { data, error } = await supabase
    .from("eventi_campeggio")
    .select(COLONNE_CULTURA + ", indirizzo, note")
    .eq("id", id)
    .single();
  if (error) throw error;
  return normalizzaSchedaCulturale(data);
}

// Direzione "struttura -> cultura" (il cuore del sito, stessa logica di
// CulturaViciniStruttura in App.jsx): musei, borghi ed eventi entro 50 km
// da una struttura, più vicini prima. Tutti i musei/borghi/eventi hanno
// già lat/lng proprie (verificato dal vivo, nessuno manca), quindi basta
// un riquadro geografico, niente join con la struttura collegata — a
// differenza del sito non serve paginare (il riquadro resta sotto le 1000
// righe anche nelle zone più dense).
async function caricaCulturaVicinaRete({ lat, lng, escludiCampeggioId, limite = 6 } = {}) {
  if (lat == null || lng == null) return [];
  const deltaLat = RAGGIO_CULTURA_STRUTTURA_KM / 111;
  const deltaLng = RAGGIO_CULTURA_STRUTTURA_KM / (111 * Math.cos((lat * Math.PI) / 180) || 1);

  const { data, error } = await supabase
    .from("eventi_campeggio")
    .select(COLONNE_CULTURA + ", campeggio_id")
    .eq("stato", "approvato")
    .in("categoria", ["musei", "borghi", "eventi"])
    .gte("lat", lat - deltaLat)
    .lte("lat", lat + deltaLat)
    .gte("lng", lng - deltaLng)
    .lte("lng", lng + deltaLng)
    .limit(300);
  if (error) throw error;

  const ora = new Date();
  return (data || [])
    .filter((e) => e.campeggio_id !== escludiCampeggioId)
    .filter((e) => e.categoria !== "eventi" || eventoNonPassato(e.data_ora, ora))
    .map((e) => ({ ...normalizzaSchedaCulturale(e), distanzaKm: distanzaKm(lat, lng, Number(e.lat), Number(e.lng)) }))
    .filter((e) => e.distanzaKm <= RAGGIO_CULTURA_STRUTTURA_KM)
    .sort((a, b) => a.distanzaKm - b.distanzaKm)
    .slice(0, limite);
}

async function paginaTutto(costruisciQuery, dimensionePagina = 1000) {
  let tutte = [];
  let da = 0;
  for (;;) {
    const { data, error } = await costruisciQuery().range(da, da + dimensionePagina - 1);
    if (error) throw error;
    tutte = tutte.concat(data ?? []);
    if (!data || data.length < dimensionePagina) break;
    da += dimensionePagina;
  }
  return tutte;
}

// Musei, borghi e attività sulla mappa (MappaScreen): tutte le schede con
// coordinate, non una selezione, stessa logica di caricaTutteLePosizioni in
// strutture.js. "Eventi" resta fuori: sono legati a una data, non un posto
// fisso da segnare in pianta stabilmente (stessa scelta dell'hub, vedi sopra).
export async function caricaTutteLePosizioniCulturali({ categorie = [] } = {}) {
  const categorieVolute = categorie.length > 0 ? categorie : ["musei", "borghi", "attivita"];
  const costruisciQuery = () =>
    supabase
      .from("eventi_campeggio")
      .select(COLONNE_CULTURA)
      .eq("stato", "approvato")
      .in("categoria", categorieVolute)
      .not("lat", "is", null)
      .not("lng", "is", null);
  const dati = await paginaTutto(costruisciQuery);
  return dati.map(normalizzaSchedaCulturale);
}

// Con copia offline: se manca la rete si vede l'ultima versione già caricata.
export const caricaSchedeCulturali = (...a) => conCache(`caricaSchedeCulturali_${JSON.stringify(a)}`, () => caricaSchedeCulturaliRete(...a), { salta: ((a) => !!(a[0] && a[0].termine))(a) });
export const caricaSchedaCulturale = (...a) => conCache(`caricaSchedaCulturale_${JSON.stringify(a)}`, () => caricaSchedaCulturaleRete(...a));
export const caricaCulturaVicina = (...a) => conCache(`caricaCulturaVicina_${JSON.stringify(a)}`, () => caricaCulturaVicinaRete(...a));
