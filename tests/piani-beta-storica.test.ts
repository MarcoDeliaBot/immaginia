// ─────────────────────────────────────────────────────────────────────────────
// LA BETA STORICA, PROVATA NELLE SUE PROMESSE (voce 92).
//
// ⚠️ ADATTATA IL 18/8 (ZCode) ALL'IMPLEMENTAZIONE VERA DEL MAIN. La prima
// stesura (ramo claude/92-beta-storica, `a4e91e0b`, 16/8) provava il disegno
// a DATA: `iscrittoEntro`, `leggiFineBetaStorica`, `CONSERVATO_DALLA_BETA`.
// Nel main e' entrato l'altro disegno, quello del ramo «-real»: una colonna
// booleana `betaStorico` letta in SQL difensivo e passata a `risolviPiano`
// come `betaStorica`. La FUNZIONE c'e' gia'; qui entra solo questa prova,
// riscritta per l'API che esiste — le PROMESSE sono le stesse: chi c'era
// mantiene, non conquista.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import { risolviPiano } from "@/features/subscriptions/piani";

const ORA = Date.UTC(2027, 0, 15, 12, 0, 0); // 15 gennaio 2027: beta già chiusa

test("92: chi c'era mantiene il Pro, la fonte lo dice, e la promessa non scade", () => {
  const esito = risolviPiano({ betaStorica: true }, ORA);
  assert.equal(esito.piano, "pro");
  assert.equal(esito.fonte, "beta-storica");
  // un pavimento DUREVOLE: niente scadenza, e a beta chiusa vale anche per
  // le quote che costano — chi c'era non si trova a pagare lo storage
  assert.equal(esito.scadeIl, null);
  assert.equal(esito.pagante, "pro");
});

test("92: la beta storica non scavalca chi paga né chi è stato assegnato", () => {
  // Un Pro pagato resta un Pro pagato: stessa altezza, ma la fonte racconta
  // l'abbonamento, non il regalo — chi guarda deve vedere chi paga.
  const pagante = risolviPiano({ betaStorica: true, stripe: "pro" }, ORA);
  assert.equal(pagante.piano, "pro");
  assert.equal(pagante.fonte, "stripe");
  assert.equal(pagante.pagante, "pro");

  // La decisione umana vince in su E in giù, anche contro la promessa:
  // se Marco declassa qualcuno a gratis, la beta storica non lo risolleva.
  const declassato = risolviPiano(
    { betaStorica: true, assegnato: { piano: "gratis", scadeIl: null } },
    ORA,
  );
  assert.equal(declassato.piano, "gratis");
  assert.equal(declassato.fonte, "assegnato");
});

test("92: con la beta ancora aperta la promessa sta zitta — vince la beta", () => {
  const esito = risolviPiano({ beta: true, betaStorica: true }, ORA);
  assert.equal(esito.piano, "ultra");
  assert.equal(esito.fonte, "beta");
  // e finché la beta è aperta le quote restano gratis per tutti: la
  // promessa non sposta costi prima del tempo
  assert.equal(esito.pagante, "gratis");
});

test("92: senza nessuna fonte resta gratis: la promessa non è un default", () => {
  const esito = risolviPiano({}, ORA);
  assert.equal(esito.piano, "gratis");
  assert.equal(esito.fonte, "nessuna");
});

test("92: il nodo di Marco, com'è oggi: Pro pieno, anche per le quote", () => {
  // ⚠️ QUESTA PROVA REGISTRA LA DECISIONE APERTA, non la chiude: se un giorno
  // Marco sceglie «funzioni ma quote del gratuito», la risposta sta nelle due
  // righe di `risolviPiano` che considerano "pro", e questa prova va aggiornata
  // INSIEME alla sua decisione.
  const aBetaChiusa = risolviPiano({ betaStorica: true }, ORA);
  assert.equal(aBetaChiusa.piano, "pro");
  assert.equal(aBetaChiusa.pagante, "pro");
});
