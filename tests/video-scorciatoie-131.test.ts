import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import {
  eseguiScorciatoiaVideo,
  FOTOGRAMMA_SECONDI,
  scorciatoiaVideo,
  type AzioniVideo,
  type Segnali,
} from "../src/features/video/use-scorciatoie-video";

// ─────────────────────────────────────────────────────────────────────────────
// LE SCORCIATOIE DELLO STUDIO VIDEO (voce 6, incarico 131)
//
// ⚠️ Perché DECISORE PURO e non prove di hook: le prove di hook di casa non
// esistono (nessun renderHook, arresto 2 della lettera) — la decisione è
// estratta in una funzione pura che si prova con eventi finti, senza jsdom e
// senza montare la pagina di 3.634 righe. L'aggancio (addEventListener sulla
// finestra, vivo solo da montato) è verificato strutturalmente in fondo.
//
// Le azioni finte contano i colpi: ogni prova dice che funzione il tasto deve
// toccare e quante volte.
// ─────────────────────────────────────────────────────────────────────────────

const azioniFinte = (canUndo = true, canRedo = true) => {
  const colpi = { undo: 0, redo: 0, riproduci: 0, passo: [] as number[] };
  const azioni: AzioniVideo = {
    canUndo,
    canRedo,
    doUndo: () => { colpi.undo++; },
    doRedo: () => { colpi.redo++; },
    riproduciOPausa: () => { colpi.riproduci++; },
    passo: (secondi) => { colpi.passo.push(secondi); },
  };
  return { colpi, azioni };
};

const evento = (tasto: string, opzioni: Partial<Segnali> = {}): Segnali => ({
  tasto,
  ctrl: false,
  shift: false,
  dentroCampo: false,
  ...opzioni,
});

test("Control+Z chiama doUndo una volta; senza annullamenti disponibili, zero", () => {
  const { colpi, azioni } = azioniFinte(true, true);
  assert.equal(scorciatoiaVideo(evento("z", { ctrl: true }), azioni), "undo");
  eseguiScorciatoiaVideo(evento("z", { ctrl: true }), azioni);
  assert.equal(colpi.undo, 1);
  assert.equal(colpi.redo, 0);

  const vuoto = azioniFinte(false, true);
  assert.equal(scorciatoiaVideo(evento("z", { ctrl: true }), vuoto.azioni), "nessuna");
  eseguiScorciatoiaVideo(evento("z", { ctrl: true }), vuoto.azioni);
  assert.equal(vuoto.colpi.undo, 0, "senza undo disponibile il tasto non fa nulla");
});

test("Control+Shift+Z e Control+Y chiamano doRedo; il tasto nudo non fa nulla", () => {
  const { colpi, azioni } = azioniFinte();
  assert.equal(scorciatoiaVideo(evento("z", { ctrl: true, shift: true }), azioni), "redo");
  assert.equal(scorciatoiaVideo(evento("y", { ctrl: true }), azioni), "redo");
  eseguiScorciatoiaVideo(evento("z", { ctrl: true, shift: true }), azioni);
  assert.equal(colpi.redo, 1);
  assert.equal(scorciatoiaVideo(evento("z"), azioni), "nessuna", "una z senza Ctrl non è una scorciatoia");
  assert.equal(colpi.undo, 0);
});

test("Control+Z dentro un campo di testo NON tocca il montaggio", () => {
  const { colpi, azioni } = azioniFinte();
  const nelCampo = evento("z", { ctrl: true, dentroCampo: true });
  assert.equal(scorciatoiaVideo(nelCampo, azioni), "nessuna");
  eseguiScorciatoiaVideo(nelCampo, azioni);
  assert.equal(colpi.undo, 0, "il campo di testo vince sempre sul montaggio");
  assert.equal(colpi.riproduci, 0);
  assert.deepEqual(colpi.passo, []);
});

test("Spazio alterna riproduzione; le frecce muovono di UN fotogramma (1/30 s)", () => {
  const { colpi, azioni } = azioniFinte();
  assert.equal(scorciatoiaVideo(evento(" "), azioni), "riproduci");
  eseguiScorciatoiaVideo(evento(" "), azioni);
  assert.equal(colpi.riproduci, 1);
  eseguiScorciatoiaVideo(evento("ArrowRight"), azioni);
  eseguiScorciatoiaVideo(evento("ArrowLeft"), azioni);
  assert.deepEqual(colpi.passo, [FOTOGRAMMA_SECONDI, -FOTOGRAMMA_SECONDI]);
});

test("il montaggio è agganciato alla pagina: hook, titolo coi tasti", () => {
  const pagina = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/app/video/page.tsx"), "utf8");
  assert.ok(pagina.includes("useScorciatoieVideo({"), "la pagina non monta le scorciatoie");
  assert.ok(pagina.includes("(Ctrl+Z)"), "il titolo di Annulla non dice il tasto");
  assert.ok(pagina.includes("(Ctrl+Shift+Z)"), "il titolo di Rifai non dice il tasto");
});
