import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { elaboraBitmap, type DipendenzeWorker } from "../src/features/editor/utils/filtri-worker-core";
import type { Descrittore } from "../src/features/editor/utils/filtri-kernel";

// ─────────────────────────────────────────────────────────────────────────────
// LA PULIZIA DEL WORKER, PROVATA IN OGNI RAMO (voce 95, audit Work #3).
//
// Il worker riceve un bitmap d'ingresso (i pixel della foto) e ne produce uno
// d'uscita (il risultato, `transferToImageBitmap`). NESSUNO dei due deve restare
// appeso: ~48 MB a testa. Qui si forzano i rami che sbagliano piu' facilmente:
//  · `invia`/postMessage che SOLLEVA dopo aver creato il bitmap d'uscita — quel
//    bitmap non e' stato trasferito, quindi va chiuso qui, non perso;
//  · `inviaErrore` che a sua volta SOLLEVA — non deve propagare;
//  · il bitmap d'ingresso si chiude UNA volta sola.
// ─────────────────────────────────────────────────────────────────────────────

const contatore = () => {
  let n = 0;
  const fn = () => { n += 1; };
  return { fn, conta: () => n };
};

const pixelFinto = () => ({ data: new Uint8ClampedArray([10, 20, 30, 255]), width: 1, height: 1 });
const DESCR: Descrittore[] = [{ k: "brightness", brightness: 0.3 }];

const depsBase = (over: Partial<DipendenzeWorker> = {}): DipendenzeWorker => ({
  leggiPixel: () => pixelFinto(),
  mkTela: () => { throw new Error("non serve tela qui"); },
  creaBitmap: (p) => ({ bitmap: { close: () => {} }, width: p.width, height: p.height }),
  invia: () => {},
  inviaErrore: () => {},
  ...over,
});

describe("filtri-worker-core: pulizia in ogni ramo", () => {
  it("invia() che solleva DOPO creaBitmap → il bitmap d'USCITA si chiude", () => {
    const chiudiOut = contatore();
    const chiudiIn = contatore();
    const bmpIn = { width: 1, height: 1, close: chiudiIn.fn };
    elaboraBitmap(bmpIn, DESCR, depsBase({
      creaBitmap: (p) => ({ bitmap: { close: chiudiOut.fn }, width: p.width, height: p.height }),
      invia: () => { throw new Error("trasferimento fallito"); },
    }));
    assert.equal(chiudiOut.conta(), 1, "il bitmap d'uscita, creato ma non trasferito, va chiuso");
    assert.equal(chiudiIn.conta(), 1, "e quello d'ingresso pure, una volta sola");
  });

  it("inviaErrore() che solleva NON propaga (e il bitmap d'ingresso si chiude)", () => {
    const chiudiIn = contatore();
    const bmpIn = { width: 1, height: 1, close: chiudiIn.fn };
    assert.doesNotThrow(() =>
      elaboraBitmap(bmpIn, DESCR, depsBase({
        leggiPixel: () => { throw new Error("lettura fallita"); },
        inviaErrore: () => { throw new Error("anche l'invio dell'errore e' rotto"); },
      })),
    );
    assert.equal(chiudiIn.conta(), 1, "il bitmap d'ingresso si chiude comunque");
  });

  it("successo: il bitmap d'ingresso si chiude ESATTAMENTE una volta", () => {
    const chiudiIn = contatore();
    const bmpIn = { width: 1, height: 1, close: chiudiIn.fn };
    let inviato = false;
    elaboraBitmap(bmpIn, DESCR, depsBase({ invia: () => { inviato = true; } }));
    assert.ok(inviato, "il risultato e' stato inviato");
    assert.equal(chiudiIn.conta(), 1, "chiuso una volta sola, non due");
  });

  it("leggiPixel che solleva → inviaErrore, invia MAI, ingresso chiuso", () => {
    const chiudiIn = contatore();
    const bmpIn = { width: 1, height: 1, close: chiudiIn.fn };
    let inviaChiamato = false;
    let erroreChiamato = false;
    elaboraBitmap(bmpIn, DESCR, depsBase({
      leggiPixel: () => { throw new Error("niente pixel"); },
      invia: () => { inviaChiamato = true; },
      inviaErrore: () => { erroreChiamato = true; },
    }));
    assert.equal(inviaChiamato, false);
    assert.equal(erroreChiamato, true);
    assert.equal(chiudiIn.conta(), 1);
  });
});
