import { useState } from "react";
import { Pressable, View, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTema } from "../theme/tema";
import { useAuth } from "../context/AuthContext";
import { useT } from "../i18n/i18n";
import { useBloccati } from "../lib/moderazione";
import { messaggioErroreComprensibile } from "../lib/erroriComprensibili";
import FoglioSegnalazione from "./FoglioSegnalazione";
import Testo from "./ui/Testo";

// Azioni «Segnala» e «Blocca» su un contenuto scritto da un altro utente.
// - variante "icona": tre puntini che aprono la scelta (recensioni, messaggi)
// - variante "righe": le due azioni scritte per esteso (pagina annuncio)
export default function MenuModerazione({ tipo, riferimento, utenteId, nome, variante = "icona", onBloccato }) {
  const { c } = useTema();
  const t = useT();
  const { session } = useAuth();
  const { insieme, blocca, sblocca } = useBloccati();
  const [segnala, setSegnala] = useState(false);

  const mio = session?.user?.id;
  if (!utenteId || utenteId === mio) return null;
  const bloccato = insieme.has(utenteId);

  const serveAccesso = () => {
    if (mio) return false;
    Alert.alert(t("accedi.titoloAccedi"), t("moderazione.accedi"));
    return true;
  };

  const apriSegnalazione = () => {
    if (!serveAccesso()) setSegnala(true);
  };

  const esegui = async (azione) => {
    try {
      await azione();
    } catch (e) {
      console.error("[NaturaGo app] blocco utente", e);
      Alert.alert(t("moderazione.erroreBlocco"), messaggioErroreComprensibile(e));
    }
  };

  const cambiaBlocco = () => {
    if (serveAccesso()) return;
    if (bloccato) {
      esegui(() => sblocca(utenteId));
      return;
    }
    Alert.alert(t("moderazione.bloccaTitolo", { nome: nome || t("comune.utenteDefault") }), t("moderazione.bloccaTesto"), [
      { text: t("moderazione.annulla"), style: "cancel" },
      {
        text: t("moderazione.blocca"),
        style: "destructive",
        onPress: () =>
          esegui(async () => {
            await blocca(utenteId, nome);
            onBloccato?.();
          }),
      },
    ]);
  };

  const apriScelta = () => {
    if (serveAccesso()) return;
    // Android mostra al massimo tre pulsanti.
    Alert.alert(nome || t("comune.utenteDefault"), undefined, [
      { text: t("moderazione.annulla"), style: "cancel" },
      { text: bloccato ? t("moderazione.sblocca") : t("moderazione.blocca"), onPress: cambiaBlocco },
      { text: t("moderazione.segnala"), onPress: apriSegnalazione },
    ]);
  };

  return (
    <>
      {variante === "righe" ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 28, marginTop: 18 }}>
          <Pressable onPress={apriSegnalazione} hitSlop={10} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="flag-outline" size={16} color={c.testoSecondario} />
            <Testo v="nota" style={{ fontWeight: "600" }}>
              {t("moderazione.segnalaAnnuncio")}
            </Testo>
          </Pressable>
          <Pressable onPress={cambiaBlocco} hitSlop={10} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="ban-outline" size={16} color={c.testoSecondario} />
            <Testo v="nota" style={{ fontWeight: "600" }}>
              {bloccato ? t("moderazione.sblocca") : t("moderazione.bloccaUtente")}
            </Testo>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={apriScelta} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("moderazione.menu")}>
          <Ionicons name="ellipsis-horizontal" size={20} color={c.testoSecondario} />
        </Pressable>
      )}
      <FoglioSegnalazione
        visibile={segnala}
        onChiudi={() => setSegnala(false)}
        tipo={tipo}
        riferimento={riferimento}
        segnalatoId={utenteId}
      />
    </>
  );
}
