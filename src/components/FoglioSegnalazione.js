import { useState } from "react";
import { Modal, View, TextInput, Pressable, ScrollView, StyleSheet, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTema } from "../theme/tema";
import { useT } from "../i18n/i18n";
import { inviaSegnalazione, MOTIVI_SEGNALAZIONE } from "../lib/moderazione";
import { messaggioErroreComprensibile } from "../lib/erroriComprensibili";
import Testo from "./ui/Testo";
import Pulsante from "./ui/Pulsante";

// Foglio dal basso per segnalare un annuncio, una recensione o un utente.
export default function FoglioSegnalazione({ visibile, onChiudi, tipo, riferimento, segnalatoId }) {
  const { c, raggio } = useTema();
  const insets = useSafeAreaInsets();
  const t = useT();
  const [motivo, setMotivo] = useState(null);
  const [nota, setNota] = useState("");
  const [invio, setInvio] = useState(false);

  const chiudi = () => {
    setMotivo(null);
    setNota("");
    onChiudi();
  };

  const invia = async () => {
    setInvio(true);
    try {
      await inviaSegnalazione({ tipo, riferimento, segnalatoId, motivo, nota });
      chiudi();
      Alert.alert(t("moderazione.grazieTitolo"), t("moderazione.grazieTesto"));
    } catch (e) {
      console.error("[NaturaGo app] segnalazione", e);
      Alert.alert(t("moderazione.erroreSegnalazione"), messaggioErroreComprensibile(e));
    } finally {
      setInvio(false);
    }
  };

  return (
    <Modal visible={visibile} transparent animationType="slide" onRequestClose={chiudi}>
      <KeyboardAvoidingView style={styles.sfondo} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={{ flex: 1 }} onPress={chiudi} accessibilityLabel={t("moderazione.annulla")} />
        <View style={[styles.foglio, { backgroundColor: c.sfondoGruppo, paddingBottom: insets.bottom + 12 }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
            <Testo v="corpoForte">{t("moderazione.titolo")}</Testo>
            <Testo v="nota">{t("moderazione.sottotitolo")}</Testo>
            <View style={{ borderRadius: raggio.m, backgroundColor: c.sfondo, overflow: "hidden" }}>
              {MOTIVI_SEGNALAZIONE.map((m, i) => (
                <Pressable
                  key={m}
                  onPress={() => setMotivo(m)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: motivo === m }}
                  style={[styles.riga, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separatore }]}
                >
                  <Testo v="corpo" style={{ flex: 1 }}>
                    {t(`moderazione.motivo.${m}`)}
                  </Testo>
                  {motivo === m && <Ionicons name="checkmark" size={20} color={c.primario} />}
                </Pressable>
              ))}
            </View>
            <TextInput
              style={[styles.nota, { borderRadius: raggio.m, backgroundColor: c.sfondo, color: c.testo }]}
              placeholder={t("moderazione.nota")}
              placeholderTextColor={c.testoSecondario}
              value={nota}
              onChangeText={setNota}
              maxLength={500}
              multiline
            />
            <Pulsante titolo={t("moderazione.invia")} onPress={invia} disabilitato={!motivo} caricamento={invio} />
            <Pulsante titolo={t("moderazione.annulla")} onPress={chiudi} variante="testo" />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sfondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" },
  foglio: { borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: "85%" },
  riga: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, minHeight: 46 },
  nota: { minHeight: 70, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, textAlignVertical: "top" },
});
