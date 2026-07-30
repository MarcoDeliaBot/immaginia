// Prove della PRESENTAZIONE COL TUO BRAND (30/7).
//
// L'AI inventa una tavolozza a ogni presentazione: bella, ma di nessuno. Qui si
// prova il pezzo che ci mette dentro il marchio di chi la sta facendo — e
// soprattutto si prova quello che il brand **non deve** toccare. Fondo e testo
// sono la leggibilita': se un kit con due colori scuri finisse sul fondo, le
// diapositive diventerebbero illeggibili in blocco, e sarebbe una regressione
// che nessun `tsc` vede e che si scopre a presentazione fatta.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  brandDeckApplicabile,
  caratteriColBrand,
  quantoCambia,
  tavolozzaColBrand,
  type TavolozzaDeck,
} from "../src/features/brand/brand-deck";
import { normalizzaKit } from "../src/features/brand/brand-kit";

const TAVOLOZZA: TavolozzaDeck = {
  bg: "#ffffff",
  surface: "#f1f5f9",
  primary: "#2563eb",
  accent: "#f59e0b",
  text: "#0f172a",
  muted: "#64748b",
};

const kit = (dati: Record<string, unknown>) => normalizzaKit(dati);

// ═══ QUANDO IL BRAND HA QUALCOSA DA DIRE ══════════════════════════════════

test("senza kit non si applica niente", () => {
  assert.equal(brandDeckApplicabile(null), false);
  assert.equal(brandDeckApplicabile(undefined), false);
});

test("un kit vuoto non si applica: non avrebbe niente da cambiare", () => {
  assert.equal(brandDeckApplicabile(kit({})), false);
});

test("basta un colore, o basta un carattere", () => {
  assert.equal(brandDeckApplicabile(kit({ colori: ["#ff0000"] })), true);
  assert.equal(brandDeckApplicabile(kit({ fontTitoli: "Lora" })), true);
  assert.equal(brandDeckApplicabile(kit({ fontTesto: "Inter" })), true);
});

// ═══ I COLORI ═════════════════════════════════════════════════════════════

test("il primo colore del kit diventa il colore principale", () => {
  const out = tavolozzaColBrand(TAVOLOZZA, kit({ colori: ["#ff0000", "#00ff00"] }));
  assert.equal(out.primary, "#ff0000");
  assert.equal(out.accent, "#00ff00");
});

test("FONDO E TESTO NON SI TOCCANO MAI: sono la leggibilita', non l'identita'", () => {
  const out = tavolozzaColBrand(
    TAVOLOZZA,
    kit({ colori: ["#111111", "#1a1a1a", "#222222", "#333333"] }),
  );
  assert.equal(out.bg, TAVOLOZZA.bg);
  assert.equal(out.text, TAVOLOZZA.text);
  assert.equal(out.surface, TAVOLOZZA.surface);
  assert.equal(out.muted, TAVOLOZZA.muted);
});

test("con un colore solo l'accento resta quello del deck", () => {
  // Due elementi dello stesso identico colore smettono di distinguersi: la
  // diapositiva perderebbe gerarchia invece di guadagnare identita'.
  const out = tavolozzaColBrand(TAVOLOZZA, kit({ colori: ["#ff0000"] }));
  assert.equal(out.primary, "#ff0000");
  assert.equal(out.accent, TAVOLOZZA.accent);
  assert.notEqual(out.primary, out.accent);
});

test("un kit senza colori lascia la tavolozza esattamente com'era", () => {
  assert.deepEqual(tavolozzaColBrand(TAVOLOZZA, kit({ fontTitoli: "Lora" })), TAVOLOZZA);
  assert.deepEqual(tavolozzaColBrand(TAVOLOZZA, null), TAVOLOZZA);
});

test("non modifica la tavolozza in ingresso: la copia", () => {
  const originale = { ...TAVOLOZZA };
  tavolozzaColBrand(TAVOLOZZA, kit({ colori: ["#ff0000"] }));
  assert.deepEqual(TAVOLOZZA, originale);
});

// ═══ I CARATTERI ══════════════════════════════════════════════════════════

const CARATTERI = { head: "Playfair Display", body: "Inter" };

test("i caratteri del kit vincono su quelli dello stile", () => {
  const out = caratteriColBrand(CARATTERI, kit({ fontTitoli: "Lora", fontTesto: "Roboto" }));
  assert.deepEqual(out, { head: "Lora", body: "Roboto" });
});

test("mezzo kit cambia mezza tipografia, non tutta", () => {
  // Chi ha dichiarato solo il carattere dei titoli non ha scelto di usarlo
  // anche nel corpo: quella e' una decisione tipografica che non e' sua.
  const out = caratteriColBrand(CARATTERI, kit({ fontTitoli: "Lora" }));
  assert.deepEqual(out, { head: "Lora", body: "Inter" });
});

test("un carattere fatto di spazi non conta come dichiarato", () => {
  const out = caratteriColBrand(CARATTERI, kit({ fontTitoli: "   ", fontTesto: "Roboto" }));
  assert.equal(out.head, "Playfair Display");
  assert.equal(out.body, "Roboto");
});

// ═══ QUANTO E' CAMBIATO ═══════════════════════════════════════════════════

test("si conta quello che e' cambiato davvero, non quello che c'era nel kit", () => {
  // Sei colori nel kit ma solo due entrano nel deck: dire «6 modifiche»
  // sarebbe un numero che non corrisponde a niente sullo schermo.
  assert.equal(
    quantoCambia(kit({ colori: ["#a", "#b", "#c", "#d", "#e", "#f"].map((c) => c + "00000") })),
    2,
  );
  assert.equal(quantoCambia(kit({ colori: ["#ff0000"], fontTitoli: "Lora" })), 2);
  assert.equal(
    quantoCambia(kit({ colori: ["#ff0000", "#00ff00"], fontTitoli: "Lora", fontTesto: "Roboto" })),
    4,
  );
});

test("niente kit, niente da dire", () => {
  assert.equal(quantoCambia(null), 0);
  assert.equal(quantoCambia(kit({})), 0);
});

test("un kit applicabile cambia SEMPRE almeno una cosa", () => {
  // E' il patto fra le due funzioni: se `brandDeckApplicabile` dice si' e poi
  // non cambia niente, l'utente vede «0 modifiche» e pensa che sia rotto.
  for (const dati of [
    { colori: ["#ff0000"] },
    { fontTitoli: "Lora" },
    { fontTesto: "Roboto" },
    { colori: ["#ff0000", "#00ff00"], fontTesto: "Roboto" },
  ]) {
    const k = kit(dati);
    if (brandDeckApplicabile(k)) assert.ok(quantoCambia(k) >= 1, JSON.stringify(dati));
  }
});
