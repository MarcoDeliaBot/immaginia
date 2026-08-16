import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// ZERO PRIMITIVE GREZZE DI REIDRATAZIONE FUORI DAL CONFINE (voce 95, audit).
//
// Fabric ri-esegue applyFilters() SINCRONO a ogni `loadFromJSON`/`enlivenObjects`
// che reidrata un'immagine filtrata → congelamento (misurato 850-1404 ms). Ogni
// reidratazione che PUO' portare immagini filtrate deve passare da UN confine
// condiviso (`carica-*.ts`), che strippa i filtri prima di Fabric e li ricalcola
// fuori dal thread.
//
// Questo controllo SCANDISCE il sorgente e FALLISCE su OGNI chiamata grezza a
// `loadFromJSON`/`enlivenObjects` FUORI dai moduli del confine — contando tutte
// le occorrenze (comprese ENTRAMBE in editor-shape-factories). Un punto nuovo
// che reidrata nasce rosso finche' non passa dal confine o non e' escluso con
// prova misurata.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.join(QUI, "..", "src", "features", "editor");

// I moduli del confine: SOLO qui le primitive grezze sono lecite.
const CONFINE = /^carica-(async|con-filtri|neutri|riviva|filtri-strip)\.ts$/;

// Esclusioni con prova misurata: file → riga di prova (e2e/log). Vuoto = niente
// escluso senza prova.
const ESCLUSI: Record<string, string> = {};

const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");

const files: string[] = [];
const cammina = (dir: string) => {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    if (statSync(p).isDirectory()) cammina(p);
    else if (/\.(ts|tsx)$/.test(e) && !/\.test\./.test(e)) files.push(p);
  }
};
cammina(RADICE);

const PRIMITIVE: ReadonlyArray<{ re: RegExp; nome: string }> = [
  { re: /\.loadFromJSON\s*\(/g, nome: "loadFromJSON" },
  { re: /\benlivenObjects\s*\(/g, nome: "enlivenObjects" },
];

test("nessuna primitiva grezza di reidratazione fuori dai moduli del confine (voce 95)", () => {
  const violazioni: string[] = [];
  let totale = 0;
  for (const file of files) {
    const nome = path.basename(file);
    if (CONFINE.test(nome)) continue; // il confine PUO' usarle
    const rel = path.relative(RADICE, file);
    if (ESCLUSI[rel]) continue;
    const src = senzaCommenti(readFileSync(file, "utf8"));
    for (const p of PRIMITIVE) {
      const n = (src.match(p.re) || []).length;
      if (n > 0) {
        totale += n;
        violazioni.push(`${rel}: ${n}x ${p.nome}`);
      }
    }
  }
  assert.deepEqual(
    violazioni,
    [],
    `Reidratazioni grezze FUORI dal confine (${totale} occorrenze) — undo/redo/riapertura/export/incolla ri-congelano:\n  ` +
      violazioni.join("\n  ") +
      "\n\nInstradale via `caricaJsonSenzaCongelare`/`enliveniSenzaCongelare`, o escludile in ESCLUSI con prova misurata.",
  );
});
