// Segnalazioni di contenuti e blocco tra utenti (richiesti da Google Play per
// annunci, messaggi e recensioni). Tabelle: vedi nel repo campergo
// supabase/412_segnalazioni_e_blocchi_utenti.sql.
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import { useAuth } from "../context/AuthContext";

export const MOTIVI_SEGNALAZIONE = ["offensivo", "truffa", "spam", "illegale", "altro"];

export async function inviaSegnalazione({ tipo, riferimento, segnalatoId, motivo, nota }) {
  const { error } = await supabase.from("segnalazioni_contenuti").insert({
    tipo,
    riferimento: riferimento == null ? null : String(riferimento),
    segnalato_id: segnalatoId || null,
    motivo,
    nota: (nota || "").trim().slice(0, 500),
  });
  if (error) throw error;
}

// L'elenco dei bloccati è uno solo per tutta l'app: bloccando da una schermata
// si aggiornano subito anche le altre.
const VUOTO = [];
let stato = { utenteId: null, elenco: VUOTO };
const ascoltatori = new Set();

function imposta(nuovo) {
  stato = nuovo;
  ascoltatori.forEach((a) => a());
}

function iscrivi(a) {
  ascoltatori.add(a);
  return () => ascoltatori.delete(a);
}

async function ricarica(utenteId) {
  const { data, error } = await supabase
    .from("utenti_bloccati")
    .select("bloccato_id, nome_bloccato, creato_il")
    .order("creato_il", { ascending: false });
  if (error) throw error;
  if (stato.utenteId === utenteId) imposta({ utenteId, elenco: data || VUOTO });
}

export function useBloccati() {
  const { session } = useAuth();
  const utenteId = session?.user?.id || null;
  const attuale = useSyncExternalStore(iscrivi, () => stato);

  useEffect(() => {
    if (stato.utenteId === utenteId) return;
    imposta({ utenteId, elenco: VUOTO });
    if (utenteId) ricarica(utenteId).catch((e) => console.error("[NaturaGo app] utenti bloccati", e));
  }, [utenteId]);

  const elenco = attuale.utenteId === utenteId ? attuale.elenco : VUOTO;
  const insieme = useMemo(() => new Set(elenco.map((b) => b.bloccato_id)), [elenco]);

  const blocca = useCallback(
    async (id, nome) => {
      const { error } = await supabase
        .from("utenti_bloccati")
        .insert({ bloccato_id: id, nome_bloccato: (nome || "").slice(0, 120) });
      // 23505 = era già bloccato: va bene così.
      if (error && error.code !== "23505") throw error;
      await ricarica(utenteId);
    },
    [utenteId]
  );

  const sblocca = useCallback(
    async (id) => {
      const { error } = await supabase.from("utenti_bloccati").delete().eq("bloccante_id", utenteId).eq("bloccato_id", id);
      if (error) throw error;
      await ricarica(utenteId);
    },
    [utenteId]
  );

  return { elenco, insieme, blocca, sblocca };
}
