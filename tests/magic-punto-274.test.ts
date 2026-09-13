import assert from "node:assert/strict";
import test from "node:test";

import { puntoImmagine } from "../src/features/editor/utils/magic-punto";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 250/306, incarico 274 — IL PUNTO DELLA PERSONA, NELLE COORDINATE
// DELL'IMMAGINE.
//
// «Segmenta col punto»: la persona clicca l'oggetto sul foglio, e il SAM 2
// vuole il punto nelle coordinate della SORGENTE (frazione della foto vera).
// Fra i due mondi c'è la matrice dell'oggetto (posizione, scala, rotazione)
// e il rapporto fra dimensione sul foglio e dimensione naturale del file.
// Puro: numeri dentro, numeri fuori — un test decide ogni caso.
// ─────────────────────────────────────────────────────────────────────────────

const IDENTITA = [1, 0, 0, 1, 0, 0];

test("con l'identità il punto passa dritto, in scala naturale", () => {
  const p = puntoImmagine(
    { x: 50, y: 25 },
    IDENTITA,
    { larghezza: 200, altezza: 100 },
    { larghezza: 800, altezza: 400 },
  );
  assert.deepEqual(p, { x: 200, y: 100 });
});

test("la traslazione del foglio non sposta il punto nell'immagine", () => {
  const p = puntoImmagine(
    { x: 150, y: 60 },
    [1, 0, 0, 1, 100, 50],
    { larghezza: 200, altezza: 100 },
    { larghezza: 400, altezza: 200 },
  );
  assert.deepEqual(p, { x: 100, y: 20 });
});

test("la scala dell'oggetto si divide fuori, si riscalda dentro", () => {
  // immagine da 300×150 disegnata a 600×300 (scala 2)
  const p = puntoImmagine(
    { x: 404, y: 206 },
    [2, 0, 0, 2, 0, 0],
    { larghezza: 300, altezza: 150 },
    { larghezza: 900, altezza: 450 },
  );
  // locale (202,103) → frazioni 202/300, 103/150 → (606, 309)
  assert.deepEqual(p, { x: 606, y: 309 });
});

test("una rotazione di 90° riporta il punto dove tocca", () => {
  // l'oggetto ruotato di 90° attorno alla sua origine: chi clicca in alto a
  // destra del foglio sta toccando un'altra zona della foto
  const p = puntoImmagine(
    { x: 0, y: 100 },
    [0, 1, -1, 0, 100, 0],
    { larghezza: 100, altezza: 100 },
    { larghezza: 1000, altezza: 1000 },
  );
  // inversa di [0,1,-1,0,100,0] → locale (100, 100): l'angolo in alto a
  // destra del foglio ruotato è l'angolo in fondo a destra della foto
  assert.deepEqual(p, { x: 1000, y: 1000 });
});

test("un clic fuori dall'immagine non è un bersaglio → null", () => {
  assert.equal(
    puntoImmagine(
      { x: 300, y: 50 },
      IDENTITA,
      { larghezza: 200, altezza: 100 },
      { larghezza: 800, altezza: 400 },
    ),
    null,
  );
  assert.equal(
    puntoImmagine(
      { x: -1, y: 50 },
      IDENTITA,
      { larghezza: 200, altezza: 100 },
      { larghezza: 800, altezza: 400 },
    ),
    null,
  );
});

test("con la matrice centrata di Fabric (il default reale), le metà riportano a casa", () => {
  // la scena reale misurata con la sonda: matrice [4.5,0,0,4.5,524,362],
  // clic di scena (162,226), foto 400×300 → il punto cade a ~30% × ~40%
  const p = puntoImmagine(
    { x: 162, y: 226 },
    [4.5, 0, 0, 4.5, 524, 362],
    { larghezza: 400, altezza: 300 },
    { larghezza: 400, altezza: 300 },
    { x: 200, y: 150 },
  );
  assert.ok(p);
  assert.ok(p.x > 0.25 * 400 && p.x < 0.35 * 400, `x al ~30% (${Math.round(p.x)})`);
  assert.ok(p.y > 0.35 * 300 && p.y < 0.45 * 300, `y al ~40% (${Math.round(p.y)})`);
});

test("l'origine al centro: l'offset rimette il punto nel quadro", () => {
  // immagine centrata (matrice sull'angolo = centro − metà misura): il punto
  // di scena (-50,-20) rispetto al centro è la frazione (0,25 · 0,3) della foto
  const p = puntoImmagine(
    { x: -50, y: -20 },
    IDENTITA,
    { larghezza: 200, altezza: 100 },
    { larghezza: 400, altezza: 200 },
    { x: 100, y: 50 },
  );
  assert.deepEqual(p, { x: 100, y: 60 });
});

test("misura assente o nulla → null (niente divisioni per zero)", () => {
  assert.equal(
    puntoImmagine({ x: 10, y: 10 }, IDENTITA, { larghezza: 0, altezza: 100 }, { larghezza: 800, altezza: 400 }),
    null,
  );
  assert.equal(puntoImmagine({ x: 10, y: 10 }, [1, 0, 0], { larghezza: 10, altezza: 10 }, { larghezza: 100, altezza: 100 }), null);
});
