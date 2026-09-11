import assert from "node:assert/strict";
import test from "node:test";

import { schedaPiano } from "../src/app/(dashboard)/account/scheda-piano";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA DEL PIANO NON DEVE MENTIRE A CHI PAGA DI PIÙ (26/8).
//
// Segnalato da Marco con due schermate: nel pannello admin il suo account è
// Ultra, su /account la scheda diceva «Piano Pro — Sei un membro Pro.
// Grazie!». L'admin diceva il vero: il difetto era la scritta, non i dati —
// i tre rami della scheda (beta / Pro / gratis) non nominavano «ultra» da
// nessuna parte, quindi chi ce l'ha cadeva nel ramo Pro.
//
// La prima prova qui sotto è stata VISTA ROSSA sulla logica fedele a quel
// codice, prima della cura. Le altre difendono ciò che non doveva cambiare:
// il Pro della beta, il pulsante della fatturazione, il testo nel guasto.
// ─────────────────────────────────────────────────────────────────────────────

test("⚠️ chi ha Ultra legge Ultra, non «Piano Pro» — il difetto del 26/8", () => {
  // Beta aperta o chiusa non cambia niente: il piano PAGANTE dice «ultra».
  for (const beta of [true, false]) {
    const s = schedaPiano(true, beta, "ultra");
    assert.equal(s.titolo, "account.planUltra");
    assert.equal(s.descrizione, "account.ultraDesc");
  }
});

test("l'Ultra pagante vede «Gestisci fatturazione»: paga davvero", () => {
  assert.equal(schedaPiano(true, true, "ultra").fatturazione, true);
  assert.equal(schedaPiano(true, false, "ultra").fatturazione, true);
});

test("il Pro dalla beta non cambia: testo della beta, niente portale Stripe", () => {
  // Vale anche per chi dalla beta riceve il piano «ultra»: il PAGANTE resta
  // «gratis» (abbonamento.ts, risolviPiano — la beta non tocca il pagante),
  // quindi arriva qui come «gratis» e non finisce su un portale che non ha.
  const s = schedaPiano(true, true, "gratis");
  assert.equal(s.titolo, "account.planProBeta");
  assert.equal(s.descrizione, "account.proBetaDesc");
  assert.equal(s.fatturazione, false);
});

test("il Pro pagante resta Pro, anche a beta aperta", () => {
  for (const beta of [true, false]) {
    const s = schedaPiano(true, beta, "pro");
    assert.equal(s.titolo, "account.planPro");
    assert.equal(s.descrizione, "account.proDesc");
    assert.equal(s.fatturazione, true);
  }
});

test("senza abbonamento: piano gratuito e il pulsante per passare a Pro", () => {
  const s = schedaPiano(false, false, "gratis");
  assert.equal(s.titolo, "account.planFree");
  assert.equal(s.descrizione, "account.freeDesc");
  assert.equal(s.fatturazione, false);
});

test("quota non arrivata: il testo di sempre, nessuna contraddizione nel guasto", () => {
  // Stessa regola scritta sopra `proDallaBeta` il 24/8: se la quota non
  // arriva, il riquadro suo si nasconde e qui resta il testo storico.
  const s = schedaPiano(true, true, undefined);
  assert.equal(s.titolo, "account.planPro");
  assert.equal(s.descrizione, "account.proDesc");
});

// ── VOCE 92, TRANCHE 2 (lettera 223) ─────────────────────────────────────────
// A beta chiusa chi era in beta ha il Pro SENZA cliente Stripe: il ramo Pro
// generico gli aprirebbe il portale di fatturazione che per lui non esiste.
// La `fonte` è il quarto parametro, e il suo ramo sta prima di quello Ultra.

test("beta storica: la promessa ha il suo titolo, e niente portale Stripe", () => {
  // isPro arriva da /current (che dal 223 legge il risolutore), «pro» dal
  // piano pagante delle quote: la coppia è esattamente quella di un
  // betaStorico a beta chiusa.
  const s = schedaPiano(true, false, "pro", "beta-storica");
  assert.equal(s.titolo, "account.planProBetaStorica");
  assert.equal(s.descrizione, "account.proBetaStoricaDesc");
  assert.equal(s.fatturazione, false);
});

test("il Pro di Stripe resta invariato, quarto parametro o no", () => {
  // Chi paga ha il testo e il portale di sempre: la fonte nuova non tocca
  // nessun ramo che c'era già.
  for (const fonte of [undefined, "stripe"] as const) {
    const s = schedaPiano(true, false, "pro", fonte);
    assert.equal(s.titolo, "account.planPro");
    assert.equal(s.descrizione, "account.proDesc");
    assert.equal(s.fatturazione, true);
  }
});
