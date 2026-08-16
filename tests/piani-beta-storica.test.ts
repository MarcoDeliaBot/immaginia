// ─────────────────────────────────────────────────────────────────────────────
// LA BETA STORICA, PROVATA NELLE SUE PROMESSE (voce 92, 16/8).
//
// La promessa di Marco (28/7): beta gratis per un periodo, poi pagano i
// NUOVI. Il difetto era che l'interruttore globale, spegnendosi, toglieva il
// Pro a tutti insieme. Qui si prova la regola pura: la data si legge, il
// confine si rispetta, e chi c'era NON scavalca chi paga o chi è stato
// assegnato a mano — mantiene, non conquista.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  CONSERVATO_DALLA_BETA,
  iscrittoEntro,
  leggiFineBetaStorica,
  risolviPiano,
} from "@/features/subscriptions/piani";

const ORA = Date.UTC(2027, 0, 15, 12, 0, 0); // 15 gennaio 2027: beta già chiusa

test("chi c'era mantiene il Pro, e la fonte lo dice", () => {
  const esito = risolviPiano({ betaStorico: true }, ORA);
  assert.equal(esito.piano, "pro");
  assert.equal(esito.fonte, "beta-storica");
  assert.equal(esito.pagante, CONSERVATO_DALLA_BETA.pagante);
  assert.equal(esito.scadeIl, null); // la promessa non scade
});

test("la beta storica non scavalca chi paga né chi è stato assegnato", () => {
  // Un Pro pagato resta un Pro pagato: stessa altezza, ma la fonte racconta
  // l'abbonamento, non il regalo — chi guarda deve vedere chi paga.
  const pagante = risolviPiano({ betaStorico: true, stripe: "pro" }, ORA);
  assert.equal(pagante.piano, "pro");
  assert.equal(pagante.fonte, "stripe");
  assert.equal(pagante.pagante, "pro");

  // La decisione umana vince in su E in giù, anche contro la promessa:
  // se Marco declassa qualcuno a gratis, la beta storica non lo risolleva.
  const declassato = risolviPiano(
    { betaStorico: true, assegnato: { piano: "gratis", scadeIl: null } },
    ORA,
  );
  assert.equal(declassato.piano, "gratis");
  assert.equal(declassato.fonte, "assegnato");
});

test("con la beta ancora aperta la promessa non serve: vince la beta", () => {
  const esito = risolviPiano({ beta: true, betaStorico: true }, ORA);
  assert.equal(esito.piano, "ultra");
  assert.equal(esito.fonte, "beta");
});

test("senza nessuna fonte resta gratis: la promessa non è un default", () => {
  const esito = risolviPiano({}, ORA);
  assert.equal(esito.piano, "gratis");
  assert.equal(esito.fonte, "nessuna");
});

test("la data di taglio si legge solo se è scritta bene", () => {
  assert.equal(leggiFineBetaStorica("2026-12-31"), "2026-12-31");
  assert.equal(leggiFineBetaStorica(" 2026-12-31 "), "2026-12-31");
  assert.equal(leggiFineBetaStorica(undefined), null);
  assert.equal(leggiFineBetaStorica(""), null);
  assert.equal(leggiFineBetaStorica("31/12/2026"), null);
  assert.equal(leggiFineBetaStorica("2026-13-40"), null); // formato giusto, data no
});

test("il confine è il giorno, ora di Roma, incluso", () => {
  // 31 dicembre 2026, 23:00 a Roma (= 22:00 UTC): DENTRO il giorno incluso.
  assert.ok(iscrittoEntro(new Date("2026-12-31T22:00:00Z"), "2026-12-31"));
  // 23:30 UTC è già il 1 gennaio a Roma (00:30): con taglio al 1/1 è DENTRO,
  // con taglio al 31/12 è FUORI — stesso istante, confini diversi.
  assert.ok(iscrittoEntro(new Date("2026-12-31T23:30:00Z"), "2027-01-01"));
  assert.ok(!iscrittoEntro(new Date("2026-12-31T23:30:00Z"), "2026-12-31"));
  // Una data scritta male non apre a nessuno.
  assert.ok(!iscrittoEntro(new Date("2026-12-31T10:00:00Z"), "non-una-data"));
});

test("il nodo di Marco è un punto solo, e adesso dice Pro pieno", () => {
  // ⚠️ QUESTA PROVA REGISTRA LA DECISIONE APERTA, non la chiude: se un giorno
  // Marco sceglie «funzioni ma quote del gratuito», basta cambiare
  // CONSERVATO_DALLA_BETA e questa prova va aggiornata CON la sua risposta.
  assert.equal(CONSERVATO_DALLA_BETA.piano, "pro");
  assert.equal(CONSERVATO_DALLA_BETA.pagante, "pro");
});
