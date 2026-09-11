import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { preavvisoDellaRiga } from "../src/features/prezzi/preavviso";
import { NOMI_VARIABILI_PREZZO, VARIABILI_PREZZO } from "../src/features/prezzi/listino";
import type { Ambiente } from "../src/features/prezzi/listino-prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 102 (8/8): «almeno 30 giorni prima del primo aumento e prima di ogni
// rinnovo annuale» — il preavviso si vede. Al checkout c'è già (la conferma
// d'ordine porta prezzoDopoUnAnno); mancano /account e l'email. Prima tappa:
// `GET /subscriptions/current` deve RESTITUIRE il preavviso, perché fino a
// oggi era calcolato e nessuno lo riceveva.
// ─────────────────────────────────────────────────────────────────────────────

const AMBIENTE: Ambiente = Object.fromEntries(
  NOMI_VARIABILI_PREZZO.map((n) => [n, `price_${n.toLowerCase()}`]),
);
const PREZZO = (fase: "primi500" | "primoAnno" | "rinnovo", periodicita: "mensile" | "annuale"): string =>
  AMBIENTE[VARIABILI_PREZZO.pro[fase][periodicita]] ?? "";

const ADESSO = new Date("2026-09-15T12:00:00Z");
const TRA_20_GIORNI = new Date("2026-10-05T12:00:00Z");

test("riga primoAnno mensile a 20 giorni dalla fine: preavviso dovuto, prossimo 890", () => {
  const p = preavvisoDellaRiga(
    AMBIENTE,
    { priceId: PREZZO("primoAnno", "mensile"), currentPeriodEnd: TRA_20_GIORNI },
    ADESSO,
  );
  assert.ok(p);
  assert.equal(p.dovuto, true, "20 giorni ≤ 30: il preavviso è dovuto");
  assert.equal(p.prossimo, 890);
  assert.equal(p.attuale, 790);
  assert.equal(p.giorni, 20);
});

test("primi500: nessun aumento in arrivo → null", () => {
  const p = preavvisoDellaRiga(
    AMBIENTE,
    { priceId: PREZZO("primi500", "mensile"), currentPeriodEnd: TRA_20_GIORNI },
    ADESSO,
  );
  assert.equal(p, null, "il prezzo di lancio è per sempre: niente da preavvisare");
});

test("rinnovo: è già al prezzo pieno → null", () => {
  const p = preavvisoDellaRiga(
    AMBIENTE,
    { priceId: PREZZO("rinnovo", "mensile"), currentPeriodEnd: TRA_20_GIORNI },
    ADESSO,
  );
  assert.equal(p, null);
});

test("righe vecchie con priceId tipo prod_: null senza lanciare", () => {
  // Prima degli otto Price ID esisteva un prezzo unico: quelle righe hanno un
  // priceId che l'ambiente non conosce. Non è un guasto, non è un aumento — è
  // «non si sa», e il verso prudente è tacere.
  const p = preavvisoDellaRiga(
    AMBIENTE,
    { priceId: "prod_scaduto_del_prezzo_unico", currentPeriodEnd: TRA_20_GIORNI },
    ADESSO,
  );
  assert.equal(p, null);
});

test("riga senza periodo o senza prezzo: null senza lanciare", () => {
  assert.equal(preavvisoDellaRiga(AMBIENTE, { priceId: null, currentPeriodEnd: TRA_20_GIORNI }, ADESSO), null);
  assert.equal(preavvisoDellaRiga(AMBIENTE, { priceId: PREZZO("primoAnno", "mensile"), currentPeriodEnd: null }, ADESSO), null);
  // la rotta passa la riga solo se esiste, ma il ponte non deve nemmeno
  // innervosirsi con un undefined
  assert.equal(preavvisoDellaRiga(AMBIENTE, undefined as unknown as { priceId: null; currentPeriodEnd: null }, ADESSO), null);
});

test("strutturale: il sorgente di /current contiene preavvisoDellaRiga (idioma della 181)", () => {
  const s = readFileSync("src/app/api/[[...route]]/subscriptions.ts", "utf8");
  assert.ok(s.includes("preavvisoDellaRiga"), "il preavviso non arriva a /current");
  assert.ok(s.includes("preavviso,"), "il campo preavviso non è nella risposta");
});
