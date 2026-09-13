import assert from "node:assert/strict";
import test from "node:test";

import { immagineHero } from "../src/features/hero/sfondo-hero";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 12, incarico 280 — L'IMMAGINE DELL'HERO SI TROVA SENZA CANVAS.
// `sostituisciSfondo` la posa UN PASSO sopra il clip: è la prima `image`
// dal fondo dello stack. Il pannello Livelli Magici la sa scomporre.
// ─────────────────────────────────────────────────────────────────────────────

test("l'immagine dell'hero è la prima image dal fondo (sopra il clip)", () => {
  const stack = [{ type: "rect" }, { type: "image" }, { type: "textbox" }];
  assert.deepEqual(immagineHero(stack), { indice: 1 });
});

test("con più immagini vince la più in basso (l'hero, non i dettagli)", () => {
  const stack = [{ type: "rect" }, { type: "image" }, { type: "image" }];
  assert.deepEqual(immagineHero(stack), { indice: 1 });
});

test("senza immagini non c'è niente da separare → null", () => {
  assert.equal(immagineHero([{ type: "rect" }, { type: "textbox" }]), null);
  assert.equal(immagineHero([]), null);
});
