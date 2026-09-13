import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  alternativePerPagina,
  decisionePercorso,
  PAGINE_LOCALIZZATE,
} from "../src/lib/percorso-lingua";
import {
  CONTENUTI,
  contenutiPerLingua,
  LINGUE_TRADOTTE,
} from "../src/features/marketing/tool-landing-contenuti";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 183, TRANCHE 2 (lettera 236): tre pagine-strumento si raggiungono in
// 37 lingue col loro percorso, come la roadmap. Qui si provano il meccanismo
// (decisioni, hreflang) e i contenuti (chiavi complete, nessuna vuota, liste
// lunghe quanto l'en — idioma roadmap-traduzioni-326).
// ─────────────────────────────────────────────────────────────────────────────

test("alternativePerPagina('roadmap') è identica alla mappa che c'era prima", () => {
  const alternative = alternativePerPagina("roadmap");
  const chiavi = Object.keys(alternative);
  // 36 locale + x-default
  assert.equal(chiavi.length, 38);
  // i codici hanno il TRATTINO: en-US e non en_us (i motori ignorano l'underscore)
  for (const chiave of chiavi) {
    assert.match(chiave, /^([a-z]{2}(-[A-Za-z0-9]{2,8})?|x-default)$/);
  }
  assert.equal(alternative["x-default"], "/en_us/roadmap");
  assert.equal(alternative["it-IT"], "/it_it/roadmap");
});

test("le decisioni del percorso coprono i tre nuovi slug", () => {
  for (const slug of ["collage", "diagrammi", "sottotitoli"] as const) {
    const d = decisionePercorso(`/de_de/${slug}`);
    assert.deepEqual(d, { tipo: "rewrite", a: `/${slug}`, lingua: "de" }, slug);
  }
  // ciò che non è localizzato non viene toccato (prezzi è entrato nel gruppo
  // con la lettera 290: ora il rewrite lo prende, come le altre)
  assert.equal(decisionePercorso("/de_de/prezzi")?.tipo, "rewrite");
  assert.equal(decisionePercorso("/collage"), null);
  assert.equal(decisionePercorso("/prezzi"), null);
});

test("PAGINE_LOCALIZZATE: i quattro slug della 236 sono tutti, e cresce solo con i testi pronti", () => {
  // Dal 12/9 (lettera 266) l'elenco ha le due superfici nuove; dal 13/9
  // (lettera 290) entra `/prezzi`, l'ultima della misura 266: i suoi testi
  // ora esistono per lingua in `landing-contenuti.ts` (it verbatim + en a
  // mano + 34 bozze segnaletiche in BOZZE_NON_VERIFICATE).
  assert.deepEqual([...PAGINE_LOCALIZZATE], [
    "roadmap",
    "collage",
    "diagrammi",
    "sottotitoli",
    "rimuovi-sfondo",
    "beta",
    "prezzi",
  ]);
});

test("contenutiPerLingua: lingua ignota e lunga → inglese, corta giusta", () => {
  assert.equal(contenutiPerLingua("xx"), CONTENUTI.en);
  assert.equal(contenutiPerLingua("de"), CONTENUTI.de);
  assert.equal(contenutiPerLingua("it-IT"), CONTENUTI.it);
});

test("ogni lingua ha tutte le chiavi, nessuna vuota, liste lunghe quanto en", () => {
  const en = CONTENUTI.en;
  const chiaviEn = Object.keys(en);
  for (const lingua of LINGUE_TRADOTTE) {
    const t = CONTENUTI[lingua];
    assert.deepEqual(Object.keys(t).sort(), [...chiaviEn].sort(), lingua);
    for (const chiave of chiaviEn) {
      const valore = (t as Record<string, unknown>)[chiave];
      if (Array.isArray(valore)) {
        assert.equal(valore.length, ((en as Record<string, unknown>)[chiave] as unknown[]).length, `${lingua}.${chiave}`);
        for (const voce of valore) {
          if (typeof voce === "object" && voce !== null) {
            const blocco = voce as { title?: unknown; text?: unknown };
            assert.ok(String(blocco.title ?? "").trim(), `${lingua}.${chiave}: title vuoto`);
            assert.ok(String(blocco.text ?? "").trim(), `${lingua}.${chiave}: text vuoto`);
          } else {
            assert.ok(String(voce).trim(), `${lingua}.${chiave}: riga vuota`);
          }
        }
      } else {
        assert.ok(String(valore).trim(), `${lingua}.${chiave} vuota`);
      }
    }
  }
});

test("CONTROLLO POSITIVO: nessun locale in forma lunga fra le chiavi di CONTENUTI", () => {
  // Una chiave «en_us» in CONTENUTI non verrebbe mai letta: contenutiPerLingua
  // taglia alle prime due lettere. Se qualcuno la aggiunge, è morta nel registro
  // — e questa prova lo dice.
  for (const lingua of LINGUE_TRADOTTE) {
    assert.match(lingua, /^[a-z]{2}$/, `chiave ${lingua} non è un codice corto`);
  }
  assert.ok(!("en_us" in CONTENUTI));
});

test("strutturale: le tre pagine chiamano alternativePerPagina col PROPRIO slug", () => {
  for (const slug of ["collage", "diagrammi", "sottotitoli"]) {
    const s = readFileSync(`src/app/(marketing)/${slug}/page.tsx`, "utf8");
    assert.ok(s.includes(`alternativePerPagina("${slug}")`), `${slug}: hreflang sbagliato o assente`);
    assert.ok(s.includes('pagina: "' + slug + '"') || s.includes(`pagina="${slug}"`), `${slug}: non passa pagina`);
    assert.ok(s.includes("generateMetadata"), `${slug}: metadata statica`);
  }
});

test("strutturale: la sitemap elenca i quattro slug × 37, in un gruppo solo", () => {
  const s = readFileSync("src/app/sitemap.ts", "utf8");
  assert.ok(s.includes("PAGINE_LOCALIZZATE"), "la sitemap non legge l'elenco delle pagine localizzate");
  assert.ok(s.includes("${SITE}/${locale}/${slug}"), "le voci localizzate non sono nel gruppo");
  // le voci singole vecchie non devono restare accanto al gruppo
  assert.ok(!s.includes("/collage`,"), "collage è ancora a voce singola");
  assert.ok(!s.includes("/diagrammi`,"), "diagrammi è ancora a voce singola");
  assert.ok(!s.includes("/sottotitoli`,"), "sottotitoli è ancora a voce singola");
  // la lettera 290 chiude la misura: prezzi esce dalla voce singola a 0,9
  // (la priorità resta nel map PRIORITA della sitemap)
  assert.ok(!s.includes("/prezzi`,"), "prezzi è ancora a voce singola");
});
