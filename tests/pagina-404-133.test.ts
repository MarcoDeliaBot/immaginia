// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 133 — LA PAGINA 404 E I CONFINI DI SEGMENTO, PROVA STATICA.
//
// Stampa di `tests/sorgenti-cercabili.test.ts`: i file si leggono con `fs` e
// si verificano per contenuto. Cosa si pretende:
//  · i 7 file nuovi esistono;
//  · i 4 confini di segmento sono il re-export del confine radice
//    (un testo solo, in un file solo — la regola di casa);
//  · la pagina 404 parla con le tre chiavi giuste (due nuove + quella
//    esistente del bottone, niente doppioni);
//  · le due chiavi nuove stanno in TUTTI i 36 dizionari.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const APP = join(ROOT, "src", "app");
const leggi = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("la pagina 404 e i confini di segmento (incarico 133)", () => {
  it("i 7 file nuovi esistono", () => {
    const file = [
      "src/app/not-found.tsx",
      "src/app/(dashboard)/error.tsx",
      "src/app/editor/[projectId]/error.tsx",
      "src/app/admin/error.tsx",
      "src/app/video/error.tsx",
      "src/app/admin/loading.tsx",
      "src/app/video/loading.tsx",
    ];
    for (const f of file) {
      assert.ok(existsSync(join(ROOT, f)), `manca ${f}`);
    }
  });

  it("i 4 confini di segmento re-exportano il confine radice (un testo solo)", () => {
    for (const f of [
      "src/app/(dashboard)/error.tsx",
      "src/app/editor/[projectId]/error.tsx",
      "src/app/admin/error.tsx",
      "src/app/video/error.tsx",
    ]) {
      const src = leggi(f);
      assert.match(src, /"use client"/, `${f}: manca "use client"`);
      assert.match(
        src,
        /export \{ default \} from "@\/app\/error";/,
        `${f}: non è il re-export del confine radice`,
      );
    }
  });

  it("la pagina 404 parla con le chiavi giuste (niente doppioni)", () => {
    const src = leggi("src/app/not-found.tsx");
    // le chiavi si cercano nella FORMA di chiamata: un suffisso (titoloX)
    // non deve poter passare come «chiave presente»
    assert.match(src, /t\("notFound\.titolo"\)/, "manca il titolo");
    assert.match(src, /t\("notFound\.testo"\)/, "manca il testo");
    assert.match(src, /t\("editor\.tornaAllaHome"\)/, "il bottone deve riusare la chiave esistente");
    assert.doesNotMatch(src, /notFound\.titoloX|notFound\.bottone/, "niente chiavi doppie o deformate");
  });

  it("le due chiavi nuove stanno in tutti i 36 dizionari", () => {
    const dir = join(ROOT, "src", "lib", "i18n");
    const dizionari = readdirSync(dir).filter((f) => /^[a-z]{2}\.ts$/.test(f));
    assert.equal(dizionari.length, 36, `i dizionari devono essere 36, trovo ${dizionari.length}`);
    for (const d of dizionari) {
      const src = readFileSync(join(dir, d), "utf8");
      for (const chiave of ["notFound.titolo", "notFound.testo"]) {
        assert.ok(
          src.includes(`"${chiave}"`),
          `${d} non dichiara ${chiave}`,
        );
      }
    }
  });

  it("en.ts porta le due chiavi (fonte della TranslationKey)", () => {
    const en = leggi("src/lib/i18n/en.ts");
    assert.match(en, /"notFound\.titolo": "This page doesn't exist"/);
    assert.match(en, /"notFound\.testo": "/);
  });
});
