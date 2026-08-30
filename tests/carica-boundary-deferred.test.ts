import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, it } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONFINE DI CARICAMENTO E' DIFFERITO, E LA SINTASSI NON PUO' ROMPERSI IN VERDE
// (voce 95, sotto-fase budget).
//
// Invarianti:
//  1. NESSUN import STATICO (una riga O multilinea) di carica-async/strip/neutri/
//     riviva/con-filtri nei file di prodotto (solo `import type` e' ammesso);
//  2. NESSUN `const` dentro un blocco `import { … }` (firma della migrazione
//     automatica che spezza una dichiarazione — e' successo davvero);
//  3. ogni callsite noto raggiunge il confine con `import("…/carica-async")` dinamico.
// La 2 e' la difesa contro «sintassi rotta ma test verde».
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.join(QUI, "..", "src", "features", "editor");

const MODULI_CONFINE = /^carica-(async|filtri-strip|neutri|riviva|con-filtri)\.ts$/;

const senzaCommenti = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");

// import STATICO (non `type`), una riga o multilinea, di un modulo del confine.
const importStaticiConfine = (src: string): number => {
  const re = /\bimport\s+(?!type\b)[^;]*?\bfrom\s*["'][^"']*carica-(?:async|filtri-strip|neutri|riviva|con-filtri)["']/g;
  return (src.match(re) || []).length;
};

// un `const` DENTRO un blocco import (dichiarazione spezzata).
const constDentroImport = (src: string): boolean => /import\s*\{[^}]*\bconst\b[^}]*\}/.test(src);

const files: string[] = [];
const cammina = (dir: string): void => {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    if (statSync(p).isDirectory()) cammina(p);
    else if (/\.(ts|tsx)$/.test(e) && !/\.test\./.test(e)) files.push(p);
  }
};
cammina(RADICE);

const CALLSITE = [
  "hooks/use-load-state.ts", "hooks/use-history.ts", "utils/carica-pagina.ts",
  "hooks/use-clipboard.ts", "utils/project-envelope.ts", "utils/pages.ts",
  "utils/editor-pdf-export.ts", "utils/serie-export.ts", "utils/editor-commands.ts",
  "utils/page-render.ts", "utils/editor-shape-factories.ts",
];

describe("carica-boundary-deferred: differito ovunque, e sintassi integra", () => {
  it("1. nessun import STATICO (una riga o multilinea) di carica-* nei file di prodotto", () => {
    const bad: string[] = [];
    for (const file of files) {
      if (MODULI_CONFINE.test(path.basename(file))) continue;
      const n = importStaticiConfine(senzaCommenti(readFileSync(file, "utf8")));
      if (n > 0) bad.push(`${path.relative(RADICE, file)}: ${n}x import statico`);
    }
    assert.deepEqual(bad, [], "Import STATICO del confine (entra nel budget):\n  " + bad.join("\n  "));
  });

  it("2. nessun `const` dentro un blocco import (sintassi spezzata) nei file di prodotto", () => {
    const bad: string[] = [];
    for (const file of files) {
      if (constDentroImport(senzaCommenti(readFileSync(file, "utf8")))) {
        bad.push(path.relative(RADICE, file));
      }
    }
    assert.deepEqual(bad, [], "Un `const` dentro un `import { … }` spezza la dichiarazione:\n  " + bad.join("\n  "));
  });

  it("3. ogni callsite noto raggiunge il confine con import() DINAMICO", () => {
    const mancanti: string[] = [];
    for (const rel of CALLSITE) {
      const src = senzaCommenti(readFileSync(path.join(RADICE, rel), "utf8"));
      if (!/import\(\s*"@\/features\/editor\/utils\/carica-async"\s*\)/.test(src)) mancanti.push(rel);
    }
    assert.deepEqual(mancanti, [], "Callsite senza import() dinamico:\n  " + mancanti.join("\n  "));
  });

  it("MUTAZIONE: import STATICO MULTILINEA di carica-async e' rilevato (non passa)", () => {
    const finto = `import {\n  caricaEProsegui,\n} from "@/features/editor/utils/carica-async";`;
    assert.ok(importStaticiConfine(finto) > 0, "un import statico multilinea DEVE essere rilevato");
  });

  it("MUTAZIONE: un `const`/wrapper DENTRO un import (sintassi rotta) e' rilevato", () => {
    const rotto = `import {\n// x\nconst caricaJsonSenzaCongelare = () => import("@/features/editor/utils/carica-async");\n  applyRow,\n} from "@/features/editor/utils/csv-bulk";`;
    assert.ok(constDentroImport(senzaCommenti(rotto)), "un const dentro un import DEVE essere rilevato");
  });

  it("CONTROPROVA: file pulito (import dinamico + wrapper DOPO gli import) passa", () => {
    const pulito = `import { X } from "@/altro";\n\nconst caricaEProsegui = (...a) => import("@/features/editor/utils/carica-async").then((m) => m.caricaEProsegui(...a));`;
    assert.equal(importStaticiConfine(pulito), 0);
    assert.ok(!constDentroImport(senzaCommenti(pulito)));
    assert.ok(/import\(\s*"@\/features\/editor\/utils\/carica-async"\s*\)/.test(pulito));
  });
});
