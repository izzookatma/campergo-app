import { eventoNonPassato, confrontaPerInizio } from "../dateEventi";

const ora = new Date("2026-12-03T12:00:00Z");

describe("eventoNonPassato", () => {
  test("senza data resta visibile", () => {
    expect(eventoNonPassato(null, ora)).toBe(true);
    expect(eventoNonPassato(undefined, ora)).toBe(true);
  });

  test("futuro sì, passato no", () => {
    expect(eventoNonPassato("2026-12-10T10:00:00Z", ora)).toBe(true);
    expect(eventoNonPassato("2026-11-01T10:00:00Z", ora)).toBe(false);
  });
});

describe("confrontaPerInizio", () => {
  test("per data, quelli senza data in coda", () => {
    const eventi = [{ inizio: null }, { inizio: "2027-01-02" }, { inizio: "2026-12-10" }];
    expect(eventi.sort(confrontaPerInizio).map((e) => e.inizio)).toEqual(["2026-12-10", "2027-01-02", null]);
  });
});
