import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  dataDelRincaro,
  preavvisoAumento,
  preavvisoDellaRiga,
} from "../src/features/prezzi/preavviso";
import { NOMI_VARIABILI_PREZZO, VARIABILI_PREZZO } from "../src/features/prezzi/listino";
import type { Ambiente } from "../src/features/prezzi/listino-prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 100, LETTERA 260: la DATA del rincaro deriva dalla PRIMA ATTIVAZIONE.
//
// Il vecchio codice diceva «dal mese prossimo paghi 8,90» al primo mese, perché
// usava `currentPeriodEnd` (la fine del periodo corrente) come data dell'aumento.
// La data vera è `primaAttivazione` + 12 mesi — la stessa legge del checkout.
// ─────────────────────────────────────────────────────────────────────────────

const AMBIENTE: Ambiente = Object.fromEntries(
  NOMI_VARIABILI_PREZZO.map((n) => [n, `price_${n.toLowerCase()}`]),
);
const PREZZO = (fase: "primi500" | "primoAnno" | "rinnovo", periodicita: "mensile" | "annuale"): string =>
  AMBIENTE[VARIABILI_PREZZO.pro[fase][periodicita]] ?? "";

const ATTIVAZIONE = new Date("2026-01-01T00:00:00Z");

test("il rosso che guida: il vecchio codice diceva «dovuto» al PRIMO mese", () => {
  // Pro mensile attivato l'1/1, currentPeriodEnd 1/2: il vecchio codice
  // (scadenzaCorrente = currentPeriodEnd) vedrebbe 31 giorni → dovuto se ≤30?
  // No, 31 > 30 → non dovuto MA la data è già sbagliata (dice 1/2 invece di
  // 1/1 dell'anno dopo).
  const riga = { priceId: PREZZO("primoAnno", "mensile"), currentPeriodEnd: new Date("2026-02-01T00:00:00Z") };
  const adesso = new Date("2026-01-20T12:00:00Z");
  const p = preavvisoDellaRiga(AMBIENTE, riga, adesso, ATTIVAZIONE);
  // dopo la cura: la data è l'1/1 dell'anno dopo (12 mesi dall'attivazione)
  assert.ok(p, "il preavviso esiste (è primoAnno)");
  assert.equal(p.dovuto, false, "a 20 giorni dal 1/2 NON è dovuto (la vera scadenza è l'anno dopo)");
  assert.equal(
    p.quando.getUTCFullYear(), 2027,
    "la data del rincaro è attivazione + 12 mesi, NON currentPeriodEnd",
  );
});

test("mensile a 11 mesi e 10 giorni: dovuto, con la data giusta", () => {
  const attivazione = new Date("2025-10-05T00:00:00Z");
  const adesso = new Date("2026-09-15T00:00:00Z");
  const currentPeriodEnd = new Date("2026-10-05T00:00:00Z");
  const p = preavvisoDellaRiga(AMBIENTE, { priceId: PREZZO("primoAnno", "mensile"), currentPeriodEnd }, adesso, attivazione);
  assert.ok(p);
  assert.equal(p.dovuto, true, "a 20 giorni dal 12° giro il preavviso è dovuto");
  assert.equal(p.prossimo, 890);
});

test("annuale: la data del rincaro è currentPeriodEnd (un giro = dodici mesi)", () => {
  const attivazione = new Date("2026-01-01T00:00:00Z");
  const currentPeriodEnd = new Date("2027-01-01T00:00:00Z");
  const p = preavvisoDellaRiga(AMBIENTE, { priceId: PREZZO("primoAnno", "annuale"), currentPeriodEnd }, new Date("2026-12-15T00:00:00Z"), attivazione);
  assert.ok(p);
  assert.equal(p.quando.getUTCFullYear(), 2027);
});

test("CONTROLLO POSITIVO: passando currentPeriodEnd al posto della prima attivazione, il risultato cambia", () => {
  // Il vecchio codice usava currentPeriodEnd come data del rincaro: per un
  // mensile al primo mese questo dice «l'aumento è il mese prossimo» — che è
  // falso. La cura usa l'attivazione: la differenza è il difetto.
  const attivazione = new Date("2026-01-01T00:00:00Z");
  const currentPeriodEnd = new Date("2026-02-01T00:00:00Z");
  const adesso = new Date("2026-01-15T00:00:00Z");
  const giusto = dataDelRincaro({ piano: "pro", periodicita: "mensile", fase: "primoAnno" }, attivazione, currentPeriodEnd);
  const sbagliato = currentPeriodEnd;
  assert.equal(giusto?.getUTCFullYear(), 2027, "la cura: attivazione + 12 mesi");
  assert.equal(sbagliato.getUTCMonth(), 1, "il vecchio: currentPeriodEnd = febbraio");
  assert.notEqual(giusto?.getTime(), sbagliato.getTime());
});

test("primi500 e rinnovo: nessun aumento in arrivo", () => {
  for (const fase of ["primi500", "rinnovo"] as const) {
    const p = preavvisoDellaRiga(AMBIENTE, { priceId: PREZZO(fase, "mensile"), currentPeriodEnd: new Date() }, new Date(), new Date());
    assert.equal(p, null, `${fase}: nessun aumento`);
  }
});

test("strutturale: /current passa la prima attivazione al preavviso", () => {
  const s = readFileSync("src/app/api/[[...route]]/subscriptions.ts", "utf8");
  assert.ok(s.includes("primaAttivazionePagata"), "/current non legge la memoria");
  assert.ok(s.includes("preavvisoDellaRiga"), "/current non chiama il preavviso");
});
