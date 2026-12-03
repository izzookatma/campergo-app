// Un evento senza data non è un evento passato: resta visibile con «Data da
// confermare», come sul sito. Mai new Date(null), che darebbe il 1970.
export function eventoNonPassato(dataOra, ora = new Date()) {
  return !dataOra || new Date(dataOra) >= ora;
}

// Per data crescente, quelli senza data in coda.
export function confrontaPerInizio(a, b) {
  if (!a.inizio || !b.inizio) return (a.inizio ? 0 : 1) - (b.inizio ? 0 : 1);
  return String(a.inizio).localeCompare(String(b.inizio));
}
