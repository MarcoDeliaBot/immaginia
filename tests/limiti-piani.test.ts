// ─────────────────────────────────────────────────────────────────────────────
// I LIMITI GOVERNATI (voce 133, 16/8), PROVATI NELLE LORO REGOLE.
//
// Le regole sono tre e ognuna ha la sua prova: tutto-o-niente in scrittura,
// il listino come base che nessuna sovrascrittura cancella, e il ripiego
// quando il registro non si legge. Il terzo turno di prove (statoQuota con
// l'override) tiene insieme il pannello e il enforcement: la barra e il
// blocco devono leggere lo stesso numero.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  baseDelListino,
  limitiEffettivi,
  validaSovrascrittura,
  validaSovrascritture,
} from "@/lib/server/limiti-piani";
import { QUOTE } from "@/features/prezzi/listino";
import { statoQuota } from "@/features/ai/quota";

test("una sovrascrittura pulita passa, campo per campo", () => {
  const esito = validaSovrascrittura({ aiMese: 500, spazioMB: 60_000 });
  assert.equal(esito.ok, true);
  if (esito.ok) {
    assert.equal(esito.valore.aiMese, 500);
    assert.equal(esito.valore.spazioMB, 60_000);
  }
});

test("tutto o niente: campo sconosciuto o valore storto rifiuta TUTTO", () => {
  assert.equal(validaSovrascrittura({ aiMese: 100, tetti: 3 }).ok, false);
  assert.equal(validaSovrascrittura({ aiMese: 0 }).ok, false);
  assert.equal(validaSovrascrittura({ brandKit: 2.5 }).ok, false);
  assert.equal(validaSovrascrittura({ aiMese: "tanti" }).ok, false);
  assert.equal(validaSovrascritture({ enterprise: { aiMese: 10 } }).ok, false);
  // Il rifiuto di UN piano butta la richiesta intera: mai configurazioni a metà.
  assert.equal(
    validaSovrascritture({ pro: { aiMese: 10 }, ultra: { spazioMB: -1 } }).ok,
    false,
  );
});

test("il listino resta la base: la sovrascrittura copre solo ciò che dice", () => {
  const effettivi = limitiEffettivi({ pro: { aiMese: 999 } });
  assert.equal(effettivi.pro.aiMese, 999);
  assert.equal(effettivi.pro.spazioMB, QUOTE.pro.spazioMB);
  assert.equal(effettivi.gratis.aiMese, QUOTE.gratis.aiMese);
  // La base non si tocca per riferimento: il listino resta intatto.
  const base = baseDelListino();
  const prima = base.pro.aiMese;
  base.pro.aiMese = 1_000_000;
  assert.equal(QUOTE.pro.aiMese, prima);
});

test("statoQuota: l'override del pannello vale, e senza override vale il listino", () => {
  const conOverride = statoQuota(450, "pro", 500);
  assert.equal(conOverride.quota, 500);
  assert.equal(conOverride.restanti, 50);
  assert.equal(conOverride.esaurita, false);
  const oltre = statoQuota(500, "pro", 500);
  assert.equal(oltre.esaurita, true);
  // Override storto → il listino, come ieri: il pannello rotto non inventa.
  const storto = statoQuota(10, "pro", -3);
  assert.equal(storto.quota, QUOTE.pro.aiMese);
  const senza = statoQuota(10, "pro");
  assert.equal(senza.quota, QUOTE.pro.aiMese);
});

// ⚠️ salvaLimiti/azzeraLimiti toccano il registro (database): non si provano
// qui, come ogni altra parte con il database di questo progetto. La loro
// validazione sta nelle funzioni pure sopra; il giro intero lo prova lo
// staging del pannello, che ha il database suo.
