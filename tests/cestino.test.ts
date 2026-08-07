import assert from "node:assert/strict";
import test from "node:test";

import {
  AVVISO_CESTINO_DAL,
  GIORNI_CESTINO,
  cestinoScaduto,
  giorniRimastiCestino,
  scadenzaCestino,
} from "../src/lib/cestino";

// ─────────────────────────────────────────────────────────────────────────────
// LA REGOLA CHE FARA' SPARIRE I PROGETTI DI QUALCUNO (voce 79, 7/8)
//
// Oggi non cancella niente — il codice che cancella non c'e' ancora — ma
// questa funzione decidera' **quando**. Un errore qui non si vede in
// produzione: si vede il giorno in cui il lavoro di una persona non c'e' piu'
// un mese prima del previsto. Le prove sono scritte con quel peso.
//
// Il caso che conta piu' di tutti e' il penultimo: un progetto buttato PRIMA
// che l'avviso esistesse non deve sparire il giorno dell'accensione.
// ─────────────────────────────────────────────────────────────────────────────

const GIORNO = 24 * 60 * 60 * 1000;
const piu = (d: Date, giorni: number) => new Date(d.getTime() + giorni * GIORNO);

test("un progetto vivo non ha nessuna scadenza", () => {
  assert.equal(scadenzaCestino(null), null);
  assert.equal(scadenzaCestino(undefined), null);
  assert.equal(giorniRimastiCestino(null, new Date()), null);
  assert.equal(cestinoScaduto(null, new Date()), false);
});

test("buttato DOPO l'avviso: sessanta giorni dal giorno in cui l'hai buttato", () => {
  const buttato = piu(AVVISO_CESTINO_DAL, 10);
  const fine = scadenzaCestino(buttato)!;
  assert.equal(fine.getTime(), piu(buttato, GIORNI_CESTINO).getTime());
});

test("⚠️ buttato PRIMA dell'avviso: il conto parte dall'avviso, non da allora", () => {
  // Il caso che questa regola esiste per coprire. Un progetto in cestino da un
  // anno non deve sparire il giorno in cui accendiamo la cancellazione: chi
  // l'ha buttato non poteva leggere un avviso che non c'era.
  const vecchissimo = piu(AVVISO_CESTINO_DAL, -365);
  const fine = scadenzaCestino(vecchissimo)!;
  assert.equal(fine.getTime(), piu(AVVISO_CESTINO_DAL, GIORNI_CESTINO).getTime());
  // E il giorno dell'accensione ha ancora tutti i suoi sessanta giorni.
  assert.equal(giorniRimastiCestino(vecchissimo, AVVISO_CESTINO_DAL), GIORNI_CESTINO);
  assert.equal(cestinoScaduto(vecchissimo, AVVISO_CESTINO_DAL), false);
});

test("il conto alla rovescia scende, e non va sotto zero", () => {
  const buttato = piu(AVVISO_CESTINO_DAL, 5);
  assert.equal(giorniRimastiCestino(buttato, buttato), 60);
  assert.equal(giorniRimastiCestino(buttato, piu(buttato, 17)), 43);
  assert.equal(giorniRimastiCestino(buttato, piu(buttato, 60)), 0);
  // Passata la scadenza resta 0, non diventa negativo: «-3 giorni» su una
  // scheda non vuol dire niente per chi legge.
  assert.equal(giorniRimastiCestino(buttato, piu(buttato, 90)), 0);
});

test("mezza giornata residua si legge «1 giorno», non «0»", () => {
  // Un conto che dice zero mentre la cosa c'e' ancora fa credere a un guasto.
  const buttato = piu(AVVISO_CESTINO_DAL, 5);
  const quasi = new Date(piu(buttato, 60).getTime() - GIORNO / 2);
  assert.equal(giorniRimastiCestino(buttato, quasi), 1);
});

test("scaduto solo QUANDO e' scaduto, e non un istante prima", () => {
  const buttato = piu(AVVISO_CESTINO_DAL, 5);
  const fine = scadenzaCestino(buttato)!;
  assert.equal(cestinoScaduto(buttato, new Date(fine.getTime() - 1)), false);
  assert.equal(cestinoScaduto(buttato, fine), true);
  assert.equal(cestinoScaduto(buttato, new Date(fine.getTime() + 1)), true);
});

test("una data illeggibile non fa sparire niente", () => {
  // Se il dato e' rotto la risposta sicura e' «non lo so», che qui significa
  // «non e' nel cestino» — mai «cancellalo».
  assert.equal(scadenzaCestino("non-una-data"), null);
  assert.equal(cestinoScaduto("non-una-data", new Date()), false);
  assert.equal(cestinoScaduto("", new Date()), false);
});

test("la prima cancellazione possibile e' il 6 ottobre 2026", () => {
  // Il numero che compare nella roadmap e nel diario: se qualcuno sposta
  // l'avviso o i giorni, questa riga cade e va riscritta anche la promessa.
  const primaPossibile = piu(AVVISO_CESTINO_DAL, GIORNI_CESTINO);
  assert.equal(primaPossibile.toISOString().slice(0, 10), "2026-10-06");
});
