// Prove del PIXEL E DEL CONSENSO (30/7).
//
// Qui un errore non e' un difetto: e' una segnalazione al Garante. Un pixel
// che si carica senza consenso, o un consenso letto male che diventa un si',
// sono le due cose che trasformano una campagna pubblicitaria in una sanzione.
// E nessuna delle due da' errore.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  EVENTI,
  leggiConsenso,
  puoMandare,
  puoTracciare,
  vaChiesto,
} from "../src/features/marketing/pixel";

// ═══ IL CONSENSO SI LEGGE PRUDENTE ════════════════════════════════════════

test("solo «si» e «no» sono risposte: tutto il resto e' «non scelto»", () => {
  assert.equal(leggiConsenso("si"), "si");
  assert.equal(leggiConsenso("no"), "no");
  assert.equal(leggiConsenso(null), "non-scelto");
  assert.equal(leggiConsenso(""), "non-scelto");
  assert.equal(leggiConsenso("SI"), "non-scelto");
  assert.equal(leggiConsenso("true"), "non-scelto");
  assert.equal(leggiConsenso(1), "non-scelto");
  assert.equal(leggiConsenso({}), "non-scelto");
});

// ═══ IL PIXEL NON SI CARICA SENZA UN SI' ══════════════════════════════════

test("CHI NON HA SCELTO NON HA ACCONSENTITO", () => {
  // Un banner che tratta il silenzio come un si' e' quello che le autorita'
  // hanno smesso di accettare.
  assert.equal(puoTracciare("non-scelto", "123"), false);
});

test("un «no» resta un no", () => {
  assert.equal(puoTracciare("no", "123"), false);
});

test("un «si» carica il pixel", () => {
  assert.equal(puoTracciare("si", "123"), true);
});

test("SENZA PIXEL CONFIGURATO non si carica niente, nemmeno col si'", () => {
  // Caricherebbe uno script verso un account che non esiste.
  assert.equal(puoTracciare("si", undefined), false);
  assert.equal(puoTracciare("si", ""), false);
  assert.equal(puoTracciare("si", "   "), false);
});

// ═══ IL BANNER SI MOSTRA SOLO A CHI NON HA DECISO ═════════════════════════

test("si chiede una volta sola", () => {
  assert.equal(vaChiesto("non-scelto", "123"), true);
  assert.equal(vaChiesto("si", "123"), false);
  // Richiedere a chi ha detto no e' ottenere il consenso per sfinimento.
  assert.equal(vaChiesto("no", "123"), false);
});

test("senza pixel configurato non si disturba nessuno", () => {
  // Un banner che chiede il permesso per una cosa che non esiste e' un
  // fastidio gratuito, e fa perdere fiducia in quelli veri.
  assert.equal(vaChiesto("non-scelto", undefined), false);
  assert.equal(vaChiesto("non-scelto", ""), false);
});

// ═══ GLI EVENTI ═══════════════════════════════════════════════════════════

test("sono tre, e sono i nomi STANDARD di Meta", () => {
  // Gli eventi personalizzati non si possono usare per ottimizzare le
  // campagne, che e' l'unica ragione per cui un pixel esiste.
  assert.deepEqual(Object.values(EVENTI), [
    "ViewContent",
    "CompleteRegistration",
    "InitiateCheckout",
  ]);
});

test("un evento inventato non parte", () => {
  assert.equal(puoMandare("si", "123", "MioEventoStrano"), false);
  assert.equal(puoMandare("si", "123", EVENTI.prezzi), true);
});

test("IL CONSENSO SI CONTROLLA A OGNI EVENTO, non una volta all'avvio", () => {
  // Chi revoca il consenso mentre naviga deve smettere di essere seguito
  // subito, non alla prossima visita.
  assert.equal(puoMandare("no", "123", EVENTI.iscritto), false);
  assert.equal(puoMandare("non-scelto", "123", EVENTI.cassa), false);
});
