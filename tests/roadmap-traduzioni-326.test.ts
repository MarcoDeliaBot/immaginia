import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 186 — LA ROADMAP IN PIÙ LINGUE, COL MECCANISMO CHE LE FA CRESCERE.
//
// Prima: 2 locale (en base + it scritto a mano). Dopo: 8 — es, fr, de, pt, ru,
// zh entrati con `scripts/traduci-roadmap.mjs` come BOZZE NON VERIFICATE
// (traduzione assistita da modello, da rileggere da una persona: il comando
// `verifica` le toglie dall'elenco). La prova controlla che i blocchi siano
// completi (stesse chiavi e lunghezze della base: una traduzione che perde una
// riga è una pagina che mente), che il ripiego funzioni, e che il meccanismo
// esista per i prossimi locale.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("otto locale hanno contenuti completi, con le stesse chiavi e lunghezze della base", async () => {
  const c = await import("../src/app/(marketing)/roadmap/contenuti");
  const attesi = ["en", "it", "es", "fr", "de", "pt", "ru", "zh"];
  assert.deepEqual(Object.keys(c.CONTENUTI).sort(), [...attesi].sort());
  const base = c.CONTENUTI[c.LINGUA_BASE];
  const chiavi = Object.keys(base);
  for (const locale of attesi) {
    const blocco = c.CONTENUTI[locale]!;
    for (const k of chiavi) {
      const valore = (blocco as unknown as Record<string, unknown>)[k];
      const origine = (base as unknown as Record<string, unknown>)[k];
      assert.ok(valore !== undefined, `${locale}: manca la chiave ${k}`);
      if (Array.isArray(origine)) {
        assert.equal((valore as unknown[]).length, origine.length, `${locale}.${k}: la lunghezza non può cambiare in traduzione`);
      }
    }
  }
});

test("il ripiego resta sull'inglese, e le traduzioni NON sono l'inglese ricopiato", async () => {
  const c = await import("../src/app/(marketing)/roadmap/contenuti");
  assert.equal(c.contenutiPerLingua("pl").titolo, c.CONTENUTI.en.titolo, "una lingua senza blocco appoggia su en");
  for (const locale of ["es", "fr", "de", "pt", "ru", "zh"]) {
    assert.notEqual(
      c.CONTENUTI[locale]!.titolo,
      c.CONTENUTI.en.titolo,
      `${locale}: il titolo deve essere tradotto, non copiato`,
    );
  }
});

test("le sei traduzioni nuove sono marcate come BOZZE da rileggere", async () => {
  const c = await import("../src/app/(marketing)/roadmap/contenuti");
  assert.deepEqual([...c.BOZZE_NON_VERIFICATE].sort(), ["de", "es", "fr", "pt", "ru", "zh"]);
  // en e it restano fuori: sono le due lingue scritte a mano
  assert.ok(!c.BOZZE_NON_VERIFICATE.includes("en"));
  assert.ok(!c.BOZZE_NON_VERIFICATE.includes("it"));
  // e ogni bozza elencata esiste davvero tra i contenuti: il registro non cita fantocci
  for (const locale of c.BOZZE_NON_VERIFICATE) {
    assert.ok(locale in c.CONTENUTI, `${locale}: in BOZZE_NON_VERIFICATE ma senza blocco in CONTENUTI`);
  }
  // e il meccanismo esiste per i prossimi locale
  assert.ok(LEGGI("scripts/traduci-roadmap.mjs").includes("estrai"), "estrai");
  assert.ok(LEGGI("scripts/traduci-roadmap.mjs").includes("applica"), "applica");
  assert.ok(LEGGI("scripts/traduci-roadmap.mjs").includes("verifica"), "verifica (la revisione umana)");
});
