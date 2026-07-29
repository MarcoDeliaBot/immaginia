// Prove della regola dell'ULTIMO ACCESSO (29/7 — richiesta di Marco).
//
// Si prova `vaAnnotato`, non `registraAccesso`: la parte che ha una regola e'
// la diga (quando si scrive e quando no), e una regola si verifica con una
// tabella di casi invece che con un database. Il resto — l'UPDATE — non ha
// decisioni dentro.
//
// Perche' questa diga esiste: senza, «ultimo accesso» sarebbe una UPDATE a
// ogni richiesta, cioe' la stessa forma che il 26/7 ha esaurito la quota di
// Neon. Il numero qui sotto non e' un dettaglio di implementazione: e' la
// differenza fra una statistica e un incidente.
import assert from "node:assert/strict";
import { test } from "node:test";

import { FINESTRA_ULTIMO_ACCESSO_MS, vaAnnotato } from "../src/lib/server/last-seen";

const ORA = 1_800_000_000_000;

test("chi non e' mai stato annotato si annota subito", () => {
  assert.equal(vaAnnotato("u1", ORA, undefined), true);
});

test("dentro la finestra NON si riscrive", () => {
  assert.equal(vaAnnotato("u1", ORA, ORA - 1), false);
  assert.equal(vaAnnotato("u1", ORA, ORA - FINESTRA_ULTIMO_ACCESSO_MS + 1), false);
});

test("al confine esatto si riscrive: sei ore sono passate", () => {
  assert.equal(vaAnnotato("u1", ORA, ORA - FINESTRA_ULTIMO_ACCESSO_MS), true);
});

test("oltre la finestra si riscrive", () => {
  assert.equal(vaAnnotato("u1", ORA, ORA - FINESTRA_ULTIMO_ACCESSO_MS * 3), true);
});

test("senza utente non si scrive niente", () => {
  // Il token puo' arrivare senza `id`: senza questa riga finirebbe una UPDATE
  // con id vuoto, che non aggiorna nessuno e costa comunque una query.
  assert.equal(vaAnnotato("", ORA, undefined), false);
});

test("la finestra e' sei ore, non ventiquattro", () => {
  // Con un giorno intero chi entra ogni mattina risulterebbe visto «ieri» per
  // tutta la giornata di oggi: il dato sarebbe vecchio mentre la persona sta
  // usando il prodotto. Il numero e' una scelta, quindi si prova.
  assert.equal(FINESTRA_ULTIMO_ACCESSO_MS, 6 * 60 * 60_000);
});

test("un orologio che torna indietro non fa scrivere in continuazione", () => {
  // `Date.now()` puo' arretrare (sincronizzazione NTP). Con una sottrazione
  // senza guardia la differenza diventa negativa, cioe' minore della finestra:
  // si resta in silenzio, che e' il comportamento giusto. Qui si fissa.
  assert.equal(vaAnnotato("u1", ORA - 60_000, ORA), false);
});
