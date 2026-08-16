import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, it } from "node:test";

// ---------------------------------------------------------------------------
// IL CORE `editor-elaborazione` NON SCENDE ALL'APERTURA EDITOR (voce 95).
//
// Misurato: `editor-elaborazione.ts` finisce nello stesso chunk del KERNEL dei
// filtri (il runner lo importa insieme a kernel/descrittori). Un ingresso EAGER
// che lo importa STATICAMENTE tira quel chunk contaminato (~7,3 KB raw) nel peso
// di apertura. Percio' i cinque ingressi eager non lo importano staticamente:
//  - floating-toolbar e use-upscale lo raggiungono con `import()` nelle azioni;
//  - editor.tsx e navbar prendono SOLO l'annuncio, da un modulo leggero a parte;
//  - StatoElaborazione e' next/dynamic, montato solo dopo il primo evento.
// L'annuncio d'inserimento vive in `editor-annuncio.ts`, cosi' inserire una foto
// (azione comune) non scarica il kernel.
// ---------------------------------------------------------------------------

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.join(QUI, "..", "src", "features", "editor");
const leggi = (rel: string): string =>
  readFileSync(path.join(RADICE, rel), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");

// import STATICO (non `type`, non dinamico) del core
const importStaticoCore = (src: string): boolean =>
  /\bimport\s+(?!type\b)[^;]*?\bfrom\s*["'][^"']*editor-elaborazione["']/.test(src);
const importDinamicoCore = (src: string): boolean =>
  /import\(\s*["'][^"']*editor-elaborazione["']\s*\)/.test(src);

const INGRESSI_AZIONE = [
  "components/floating-toolbar.tsx",
  "components/properties/use-upscale.ts",
];

describe("elaborazione: il core resta fuori dal peso di apertura (voce 95)", () => {
  it("1. gli ingressi d'azione NON importano il core staticamente, ma con import()", () => {
    for (const rel of INGRESSI_AZIONE) {
      const src = leggi(rel);
      assert.ok(!importStaticoCore(src), rel + ": non deve importare staticamente editor-elaborazione");
      assert.ok(importDinamicoCore(src), rel + ": deve raggiungere il core con import() dinamico");
    }
  });

  it("2. editor.tsx non importa il core, e StatoElaborazione e' next/dynamic condizionale", () => {
    const src = leggi("components/editor.tsx");
    assert.ok(!importStaticoCore(src), "editor.tsx non deve importare staticamente editor-elaborazione");
    assert.ok(
      !/\bimport\s+\{[^}]*\bStatoElaborazione\b[^}]*\}\s+from\s*["'][^"']*stato-elaborazione["']/.test(src),
      "editor.tsx non deve importare StatoElaborazione staticamente (deve essere next/dynamic)",
    );
    assert.ok(
      /import\(\s*["'][^"']*stato-elaborazione["']\s*\)/.test(src),
      "editor.tsx deve caricare StatoElaborazione con import() dinamico",
    );
    assert.ok(
      /addEventListener\(\s*["']immaginia:elaborazione["']/.test(src),
      "editor.tsx deve ascoltare il primo evento per montare il pannello (niente scarico all'apertura)",
    );
    // CONTROPROVA: il listener di risveglio deve stare in useLayoutEffect (prima
    // del paint), non in useEffect. Si difende la scelta: l'hook d'effetto piu'
    // vicino PRIMA del listener dev'essere useLayoutEffect.
    const iList = src.indexOf('addEventListener("immaginia:elaborazione"');
    assert.ok(iList >= 0, "manca il listener di risveglio");
    const prima = src.slice(0, iList);
    const iLayout = prima.lastIndexOf("useLayoutEffect(");
    const iEffect = prima.lastIndexOf("useEffect(");
    assert.ok(
      iLayout > iEffect,
      "il listener immaginia:elaborazione deve essere montato in useLayoutEffect (agganciato prima del paint), non in useEffect",
    );
  });

  it("3. l'annuncio d'inserimento vive nel modulo LEGGERO, non nel core", () => {
    const annuncio = leggi("utils/editor-annuncio.ts");
    assert.ok(/export const annunciaDopoInserimento/.test(annuncio), "annunciaDopoInserimento vive in editor-annuncio");
    assert.ok(
      !/editor-elaborazione|filtri-/.test(annuncio),
      "editor-annuncio (percorso caldo dell'inserimento) non deve tirare core ne' filtri",
    );
    const core = leggi("utils/editor-elaborazione.ts");
    assert.ok(!/annunciaDopoInserimento/.test(core), "il core non deve piu' contenere annunciaDopoInserimento (una sola implementazione)");
    for (const rel of [
      "components/editor.tsx",
      "components/navbar.tsx",
      "components/image-sidebar.tsx",
      "components/frame-sidebar.tsx",
    ]) {
      const src = leggi(rel);
      if (!/annunciaDopoInserimento/.test(src)) continue;
      assert.ok(
        /from\s*["'][^"']*editor-annuncio["']/.test(src),
        rel + ": annunciaDopoInserimento deve arrivare dal modulo leggero editor-annuncio",
      );
    }
  });

  it("4. `avvisa` emette l'evento DOM che fa da sveglia al pannello", () => {
    const core = leggi("utils/editor-elaborazione.ts");
    assert.ok(
      /dispatchEvent\(\s*new CustomEvent\(\s*["']immaginia:elaborazione["']/.test(core),
      "avvisa deve emettere l'evento immaginia:elaborazione",
    );
  });

  it("MUTAZIONE: un import statico del core in un ingresso e' rilevato; import() no", () => {
    const rotto = 'import { avviaElaborazione } from "@/features/editor/utils/editor-elaborazione";';
    assert.ok(importStaticoCore(rotto), "un import statico del core DEVE essere rilevato");
    const buono = 'const m = await import("@/features/editor/utils/editor-elaborazione");';
    assert.ok(!importStaticoCore(buono) && importDinamicoCore(buono), "un import() dinamico NON e' un import statico");
  });
});
