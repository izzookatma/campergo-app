import { View, FlatList, Pressable, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTema } from "../theme/tema";
import { useT } from "../i18n/i18n";
import { useBloccati } from "../lib/moderazione";
import { messaggioErroreComprensibile } from "../lib/erroriComprensibili";
import Testo from "../components/ui/Testo";

export default function UtentiBloccatiScreen({ navigation }) {
  const { c, raggio } = useTema();
  const t = useT();
  const { elenco, sblocca } = useBloccati();

  const togli = (id) =>
    sblocca(id).catch((e) => {
      console.error("[NaturaGo app] sblocco utente", e);
      Alert.alert(t("moderazione.erroreBlocco"), messaggioErroreComprensibile(e));
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.sfondo }} edges={["top"]}>
      <View style={styles.intestazione}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("comune.indietro")} onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={c.testo} />
        </Pressable>
        <Testo v="corpoForte" style={{ flex: 1, textAlign: "center" }}>
          {t("moderazione.utentiBloccati")}
        </Testo>
        <View style={{ width: 22 }} />
      </View>
      <FlatList
        data={elenco}
        keyExtractor={(b) => b.bloccato_id}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListEmptyComponent={
          <Testo v="nota" style={{ textAlign: "center", marginTop: 40 }}>
            {t("moderazione.nessunBloccato")}
          </Testo>
        }
        renderItem={({ item }) => (
          <View style={[styles.riga, { backgroundColor: c.sfondoGruppo, borderRadius: raggio.l }]}>
            <Testo v="corpo" style={{ flex: 1 }} numberOfLines={1}>
              {item.nome_bloccato || t("comune.utenteDefault")}
            </Testo>
            <Pressable onPress={() => togli(item.bloccato_id)} hitSlop={10} accessibilityRole="button">
              <Testo v="corpoForte" tono="primario">
                {t("moderazione.sblocca")}
              </Testo>
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  intestazione: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
  riga: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, minHeight: 56 },
});
