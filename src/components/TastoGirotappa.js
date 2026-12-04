import { Alert, Image, Linking, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTema } from "../theme/tema";
import { useT } from "../i18n/i18n";
import { Molla } from "./ui/Molla";

// «Aggiungi al viaggio su Girotappa»: apre l'app Girotappa sul posto scelto, dove si scelgono viaggio e giorno.
// Se l'app non c'è, si apre la stessa pagina sul sito di Girotappa.
// `tipo`: naturago (strutture), rifugio, itinerario, cultura.
export default function TastoGirotappa({ id, tipo = "naturago", style }) {
  const { c, raggio } = useTema();
  const t = useT();
  if (!id) return null;
  const coda = `${tipo}=${Number(id)}`;
  async function apri() {
    try {
      await Linking.openURL(`girotappa://aggiungi?${coda}`);
    } catch {
      Linking.openURL(`https://girotappa.naturago.it/app/#/aggiungi?${coda}`).catch((e) => {
        console.error("Girotappa non apribile:", e);
        Alert.alert(t("comune.linkNonApribile"));
      });
    }
  }
  return (
    <Molla
      onPress={apri}
      accessibilityRole="button"
      accessibilityLabel={`${t("girotappa.aggiungi")} ${t("girotappa.su")} Girotappa`}
      style={[stili.tasto, { backgroundColor: c.sfondoGruppo, borderColor: c.separatore, borderRadius: raggio.l }, style]}
    >
      <Image source={require("../../assets/girotappa-icona.png")} style={stili.icona} />
      <View style={{ flex: 1 }}>
        <Text style={[stili.titolo, { color: c.testo }]}>{t("girotappa.aggiungi")}</Text>
        <Text style={[stili.sotto, { color: c.testoSecondario }]}>{t("girotappa.su")} Girotappa</Text>
      </View>
      <Ionicons name="arrow-forward" size={18} color={c.primario} />
    </Molla>
  );
}

const stili = StyleSheet.create({
  tasto: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, paddingRight: 16, borderWidth: 1, marginVertical: 12 },
  icona: { width: 44, height: 44, borderRadius: 11 },
  titolo: { fontSize: 15, fontWeight: "600" },
  sotto: { fontSize: 12, marginTop: 1 },
});
