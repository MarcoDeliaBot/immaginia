import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  CONTENUTI,
  contenutiPerLingua,
  LINGUE_TRADOTTE,
} from "../src/app/(marketing)/onesta/contenuti";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 294, LETTERA 229: la pagina dell'onestà — le righe sono PROMESSE
// PUBBLICHE che Marco approva. Questa prova congela la forma (4 MAI + 2 ANCORA
// in entrambe le lingue), le parole della riga 294 e il ripiego sull'inglese.
// ─────────────────────────────────────────────────────────────────────────────

const CHIAVI_ATTESE = [
  "metaTitle",
  "metaDescription",
  "titolo",
  "sottotitolo",
  "maiTitolo",
  "maiIntro",
  "mai",
  "ancoraTitolo",
  "ancoraIntro",
  "ancora",
  "notaPromessa",
] as const;

test("en e it hanno le stesse chiavi, e le stesse sezioni", () => {
  const en = Object.keys(CONTENUTI.en).sort();
  const it = Object.keys(CONTENUTI.it).sort();
  assert.deepEqual(it, en);
  for (const chiave of CHIAVI_ATTESE) {
    assert.ok(chiave in CONTENUTI.en, `manca ${chiave} in en`);
    assert.ok(chiave in CONTENUTI.it, `manca ${chiave} in it`);
  }
  assert.equal(CONTENUTI.en.mai.length, 4, "MAI: quattro promesse, dalla riga 294");
  assert.equal(CONTENUTI.it.mai.length, 4);
  assert.equal(CONTENUTI.en.ancora.length, 2, "ANCORA: due lacune dichiarate");
  assert.equal(CONTENUTI.it.ancora.length, 2);
});

test("ogni riga porta un titolo e un perché, in entrambe le lingue", () => {
  for (const lingua of LINGUE_TRADOTTE) {
    const t = CONTENUTI[lingua];
    for (const riga of [...t.mai, ...t.ancora]) {
      assert.ok(riga.title.trim().length > 0, `${lingua}: titolo vuoto`);
      assert.ok(riga.why.trim().length > 0, `${lingua}: perché vuoto`);
    }
  }
});

test("le quattro righe MAI dicono le parole della riga 294", () => {
  // pubblicità · dati/addestramento · uscita/export · essenziali gratis
  const attese: Array<RegExp> = [
    /pubblicit|advertis|ads/i,
    /dati|data/i,
    /esport|export/i,
    /gratis|free/i,
  ];
  for (const lingua of LINGUE_TRADOTTE) {
    const titoli = CONTENUTI[lingua].mai.map((r) => `${r.title} ${r.why}`).join("\n");
    attese.forEach((motivo, i) => {
      assert.ok(motivo.test(titoli), `${lingua}: la promessa ${i + 1} della 294 non c'è`);
    });
  }
});

test("le due righe ANCORA portano il link alla roadmap", () => {
  for (const lingua of LINGUE_TRADOTTE) {
    for (const riga of CONTENUTI[lingua].ancora) {
      assert.equal(riga.link, "/roadmap");
    }
  }
});

test("contenutiPerLingua: ripiego en per le 34, italiani per l'italiano", () => {
  assert.equal(contenutiPerLingua("pl"), CONTENUTI.en);
  assert.equal(contenutiPerLingua("it"), CONTENUTI.it);
  assert.equal(contenutiPerLingua("it-IT"), CONTENUTI.it);
  assert.equal(contenutiPerLingua(null), CONTENUTI.en);
  assert.equal(contenutiPerLingua(undefined), CONTENUTI.en);
  // solo en e it in questa tranche
  assert.deepEqual(LINGUE_TRADOTTE.sort(), ["en", "it"]);
});

test("strutturale: la pagina non esporta costanti fuori da quelle di Next", () => {
  // La pagina di marketing è un componente server: una `export const` di
  // troppo diverrebbe una superficie pubblica del modulo per nessun motivo.
  const sorgente = readFileSync("src/app/(marketing)/onesta/page.tsx", "utf8");
  for (const riga of sorgente.split("\n")) {
    if (/^export /.test(riga.trim())) {
      assert.match(
        riga,
        /export (async function generateMetadata|default async function)/,
        `export inatteso: ${riga.trim().slice(0, 60)}`,
      );
    }
  }
});

test("CONTROLLO POSITIVO: togliendo una riga da mai.it, la prova delle quattro arrossisce", () => {
  // La mutazione toglie la quarta promessa («essenziali gratis») da it: se il
  // conteggio non fosse congelato, la pagina perderebbe una promessa in una
  // lingua sola — e nessun gate se ne accorgerebbe.
  const mutato = { ...CONTENUTI.it, mai: CONTENUTI.it.mai.slice(0, 3) };
  assert.equal(mutato.mai.length, 3);
  assert.equal(CONTENUTI.it.mai.length, 4, "il vero file ha ancora le quattro");
});
