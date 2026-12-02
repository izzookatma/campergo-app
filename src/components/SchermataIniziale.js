import { useEffect, useState } from "react";
import { Animated, Easing, Image, ImageBackground, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IconaBussolaLogo from "./IconaBussolaLogo";

export const DURATA_SCHERMATA_INIZIALE = 4000; // millisecondi

// Schermata di attesa (gemella di quella di Girotappa, a ruoli invertiti): foto sfumata di blu,
// la bussola gira e si ferma con l'ago arancione verso la scritta «NaturaGo» sopra di lei,
// poi compare «in collaborazione con Girotappa». Dopo 4 secondi si dissolve e parte l'app.
export default function SchermataIniziale({ onFine }) {
  const insets = useSafeAreaInsets();
  const [giro] = useState(() => new Animated.Value(0));
  const [entrata] = useState(() => new Animated.Value(0));
  const [nome] = useState(() => new Animated.Value(0));
  const [scheda] = useState(() => new Animated.Value(0));
  const [uscita] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(entrata, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      // 2 giri e mezzo che rallentano: si ferma con l'ago in alto (720° = 2 giri esatti)
      Animated.timing(giro, { toValue: 1, duration: 2400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(nome, { toValue: 1, duration: 700, delay: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(scheda, { toValue: 1, duration: 600, delay: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(uscita, { toValue: 0, duration: 400, delay: DURATA_SCHERMATA_INIZIALE - 400, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => onFine?.(), DURATA_SCHERMATA_INIZIALE);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  return (
    <Animated.View style={[s.tutto, { opacity: uscita }]}>
      <StatusBar style="light" />
      <ImageBackground source={require("../../assets/foto/braies.jpg")} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <LinearGradient colors={["rgba(0,63,89,0.55)", "rgba(0,63,89,0.82)", "rgba(0,40,60,0.96)"]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <View style={s.centro} pointerEvents="none">
        <Animated.Text style={[s.nome, { opacity: nome, transform: [{ translateY: nome.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }]}>
          Natura<Text style={{ color: "#E08A3E" }}>Go</Text>
        </Animated.Text>
        <Animated.View
          style={{
            opacity: entrata,
            marginTop: 18,
            transform: [{ scale: entrata.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
          }}
        >
          <IconaBussolaLogo size={230} senzaAgo />
          {/* solo l'ago gira (2 giri che rallentano) e si ferma verso l'alto */}
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ["-720deg", "0deg"] }) }] }]}>
            <IconaBussolaLogo size={230} soloAgo />
          </Animated.View>
        </Animated.View>
      </View>
      <Animated.View style={[s.scheda, { bottom: insets.bottom + 40, opacity: scheda, transform: [{ translateY: scheda.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
        <Text style={s.coll}>in collaborazione con</Text>
        <View style={s.marchio}>
          <Image source={require("../../assets/girotappa-globo.png")} style={s.globo} resizeMode="contain" accessibilityLabel="Girotappa" />
          <Text style={s.girotappa}>
            Giro<Text style={{ color: "#F28A1E" }}>tappa</Text>
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  tutto: { flex: 1, backgroundColor: "#00587C" },
  centro: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", paddingTop: 70 },
  nome: { fontSize: 46, fontWeight: "700", color: "#fff", letterSpacing: -0.5 },
  scheda: { position: "absolute", alignSelf: "center", backgroundColor: "#fff", borderRadius: 26, paddingHorizontal: 26, paddingVertical: 14, alignItems: "center", elevation: 8 },
  coll: { fontSize: 12, letterSpacing: 1.6, textTransform: "uppercase", fontWeight: "600", color: "#5F6B7A" },
  marchio: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#0B4A72", borderRadius: 18, paddingLeft: 10, paddingRight: 20, paddingVertical: 8, marginTop: 8 },
  globo: { width: 58, height: 58 },
  girotappa: { fontSize: 34, fontWeight: "700", color: "#fff", letterSpacing: -0.5 },
});
