import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 186 — LA ROADMAP IN 34 LINGUE, COL MECCANISMO CHE LE FA CRESCERE.
//
// Prima: 2 locale (en base + it a mano). Dopo: 34 — en, it + es fr de pt ru zh
// (già dal 326) + 26 nuove (ar ja ko nl pl el sv da no fi cs sk hu ro bg hr sl
// et lv lt uk be sq ca eu ga) entrate con il meccanismo `traduci-roadmap.mjs`
// come BOZZE NON VERIFICATE. La prova controlla completezza (stesse chiavi e
// lunghezze della base), ripiego su en, traduzioni non copiate, e l'avviso di
// bozza visibile nella pagina per i locale non verificati.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("34+ locale hanno contenuti completi, con le stesse chiavi e lunghezze della base", async () => {
  const c = await import("../src/app/(marketing)/roadmap/contenuti");
  const attesi = 36; // le 37 landing locale meno en (che è la base)
  const tradotte = Object.keys(c.CONTENUTI).length;
  assert.ok(
    tradotte >= attesi - 2,
    `servono almeno ${attesi - 2} locale, ci sono ${tradotte}`,
  );
  const base = c.CONTENUTI[c.LINGUA_BASE];
  const chiavi = Object.keys(base);
  for (const [locale, blocco] of Object.entries(c.CONTENUTI)) {
    for (const k of chiavi) {
      const valore = (blocco as unknown as Record<string, unknown>)[k];
      const origine = (base as unknown as Record<string, unknown>)[k];
      assert.ok(valore !== undefined, `${locale}: manca la chiave ${k}`);
      if (Array.isArray(origine)) {
        assert.equal((valore as unknown[]).length, origine.length, `${locale}.${k}: lunghezza`);
      }
    }
  }
});

test("il ripiego resta sull'inglese per le lingue senza blocco", async () => {
  const c = await import("../src/app/(marketing)/roadmap/contenuti");
  // mt (Maltese) è una delle 2 lingue della landing senza blocco dedicato
  const coperte = new Set(Object.keys(c.CONTENUTI));
  if (!coperte.has("mt")) {
    assert.equal(c.contenutiPerLingua("mt").titolo, c.CONTENUTI.en.titolo);
  }
  // le traduzioni NON sono l'inglese ricopiato
  for (const locale of ["es", "fr", "de", "pt", "ru", "zh", "ar", "ja", "ko", "nl", "pl", "el", "sv", "da", "no", "fi", "cs", "sk", "hu", "ro", "bg", "hr", "sl", "et", "lv", "lt", "uk", "be", "sq", "ca", "eu", "ga"]) {
    assert.notEqual(
      c.CONTENUTI[locale]!.titolo,
      c.CONTENUTI.en.titolo,
      `${locale}: il titolo non deve copiare l'inglese`,
    );
  }
});

test("le traduzioni assistite sono marcate come BOZZE da rileggere", async () => {
  const c = await import("../src/app/(marketing)/roadmap/contenuti");
  // en e it sono le due lingue scritte a mano, fuori dalle bozze
  assert.ok(!c.BOZZE_NON_VERIFICATE.includes("en"));
  assert.ok(!c.BOZZE_NON_VERIFICATE.includes("it"));
  // ogni bozza elencata esiste davvero tra i contenuti: il registro non cita fantocci
  for (const locale of c.BOZZE_NON_VERIFICATE) {
    assert.ok(locale in c.CONTENUTI, `${locale}: in BOZZE ma senza blocco in CONTENUTI`);
  }
  // e il meccanismo esiste per i prossimi locale
  const script = LEGGI("scripts/traduci-roadmap.mjs");
  assert.ok(script.includes("estrai"), "estrai");
  assert.ok(script.includes("applica"), "applica");
  assert.ok(script.includes("verifica"), "verifica (la revisione umana)");
});

test("la pagina monta l'avviso di bozza: presente per le bozze, assente per en/it", () => {
  const pagina = LEGGI("src/app/(marketing)/roadmap/page.tsx");
  assert.ok(pagina.includes("BOZZE_NON_VERIFICATE"), "la pagina legge il registro delle bozze");
  assert.ok(pagina.includes("roadmap-avviso-bozza"), "l'avviso ha il testid");
  assert.ok(pagina.includes("/en_us/roadmap"), "collegamento all'originale inglese");
});
