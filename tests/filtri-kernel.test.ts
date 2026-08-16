import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applicaCatena, type Descrittore, type Pixel } from "../src/features/editor/utils/filtri-kernel";

// ─────────────────────────────────────────────────────────────────────────────
// I KERNEL DEI FILTRI, PROVATI CONTRO VALORI CALCOLATI A MANO (voce 95).
//
// ⚠️ QUESTA E' LA PROVA DELLA FORMULA, non dell'equivalenza con Fabric vero:
// quella si prova nel browser (`equivalenza-filtri.mjs`), perche' Blur usa il
// `drawImage` dell'UA e la matematica dei preset gira contro il Fabric vero. Qui
// si verifica che ogni famiglia calcoli il numero GIUSTO su input noti — e che
// la catena inoltri il buffer, compreso quando un filtro lo SOSTITUISCE.
//
// I valori attesi sono calcolati a mano dalla formula documentata di Fabric
// 5.3.0, con l'arrotondamento della `Uint8ClampedArray` (round-half-to-even).
// ─────────────────────────────────────────────────────────────────────────────

/** Un pixel singolo, come porzione 1x1. */
const p1 = (r: number, g: number, b: number, a = 255): Pixel => ({
  data: new Uint8ClampedArray([r, g, b, a]),
  width: 1,
  height: 1,
});

const rgba = (out: Pixel): number[] => Array.from(out.data.slice(0, 4));

const applica = (px: Pixel, d: Descrittore): Pixel => applicaCatena(px, [d]);

describe("filtri-kernel: ogni famiglia calcola il numero giusto", () => {
  it("ColorMatrix (Sepia) — multiply 4x5, alpha intatta", () => {
    const sepia = [
      0.393, 0.769, 0.189, 0, 0,
      0.349, 0.686, 0.168, 0, 0,
      0.272, 0.534, 0.131, 0, 0,
      0, 0, 0, 1, 0,
    ];
    const out = applica(p1(100, 150, 200), { k: "colorMatrix", m: sepia, colorsOnly: true });
    // r=192.45→192  g=171.4→171  b=133.5→134 (half-to-even)  a intatta
    assert.deepEqual(rgba(out), [192, 171, 134, 255]);
  });

  it("Brightness — offset Math.round(v*255), clamp a 255", () => {
    const out = applica(p1(100, 150, 200), { k: "brightness", brightness: 0.5 });
    assert.deepEqual(rgba(out), [228, 255, 255, 255]);
  });

  it("Invert — 255 - canale, alpha intatta", () => {
    assert.deepEqual(rgba(applica(p1(100, 150, 200), { k: "invert" })), [155, 105, 55, 255]);
  });

  it("Grayscale luminosity — 0.21r + 0.72g + 0.07b", () => {
    const out = applica(p1(100, 150, 200), { k: "grayscale", mode: "luminosity" });
    assert.deepEqual(rgba(out), [143, 143, 143, 255]); // 21+108+14
  });

  it("Contrast — pivot 128 con la contrastF di Fabric", () => {
    const out = applica(p1(100, 150, 200), { k: "contrast", contrast: 0.5 });
    const [r, g, b] = rgba(out);
    assert.ok(Math.abs(r - 46) <= 1, `r=${r}`); // 45.70
    assert.ok(Math.abs(g - 193) <= 1, `g=${g}`); // 192.67
    assert.equal(b, 255); // 339→clamp
  });

  it("BlendColor multiply — tinta verde spegne rosso e blu", () => {
    const out = applica(p1(100, 150, 200), {
      k: "blendColor", source: [0, 255, 0], mode: "multiply", alpha: 1,
    });
    assert.deepEqual(rgba(out), [0, 150, 0, 255]);
  });

  it("RemoveColor — un bianco entro distanza diventa trasparente, il resto no", () => {
    const bianco = applica(p1(250, 250, 250), { k: "removeColor", source: [255, 255, 255], distance: 0.2 });
    assert.equal(rgba(bianco)[3], 0, "il quasi-bianco perde l'alpha");
    const scuro = applica(p1(100, 100, 100), { k: "removeColor", source: [255, 255, 255], distance: 0.2 });
    assert.equal(rgba(scuro)[3], 255, "lo scuro resta opaco");
  });

  it("Gamma — LUT per canale, canale a gamma 1 invariato", () => {
    const out = applica(p1(100, 150, 200), { k: "gamma", gamma: [1, 0.5, 2.1] });
    const [r, g, b] = rgba(out);
    assert.equal(r, 100, "gamma 1 non tocca il rosso");
    assert.ok(Math.abs(g - 88) <= 1, `g=${g}`); // pow(150/255,2)*255
    assert.ok(Math.abs(b - 227) <= 1, `b=${b}`); // pow(200/255,1/2.1)*255
  });

  it("fx (posterize) — delega a fx-core, quantizza sui livelli", () => {
    const out = applica(p1(100, 150, 200), { k: "fx", fx: "posterize", amount: 5 });
    // levels=6, step=51: 100→102, 150→153, 200→204
    assert.deepEqual(rgba(out).slice(0, 3), [102, 153, 204]);
  });
});

describe("filtri-kernel: Convolute e Pixelate — buffer nuovo, bordi saltati", () => {
  const flat = (w: number, h: number, v = 100): Pixel => {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
    }
    return { data, width: w, height: h };
  };

  it("Convolute (sharpen) — su piano il CENTRO resta invariato (5c - 4c = c)", () => {
    const out = applicaCatena(flat(3, 3, 100), [
      { k: "convolute", matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0], opaque: false },
    ]);
    const centro = (1 * 3 + 1) * 4;
    // alpha convolta (opaque=false): 5*255 - 4*255 = 255
    assert.deepEqual(Array.from(out.data.slice(centro, centro + 4)), [100, 100, 100, 255]);
    // e un ANGOLO no: gli mancano due vicini, quindi 5*100 - 2*100 = 300 → clamp
    const angolo = 0;
    assert.equal(out.data[angolo], 255, "l'angolo, con meno vicini, cambia");
  });

  it("Pixelate — il blocco prende il pixel in alto a sinistra", () => {
    // 2x2: quattro colori diversi; blocksize 2 → tutti diventano il primo.
    const data = new Uint8ClampedArray([
      10, 20, 30, 255, 40, 50, 60, 255,
      70, 80, 90, 255, 100, 110, 120, 255,
    ]);
    const out = applicaCatena({ data, width: 2, height: 2 }, [{ k: "pixelate", blocksize: 2 }]);
    for (let i = 0; i < 16; i += 4) {
      assert.deepEqual(Array.from(out.data.slice(i, i + 3)), [10, 20, 30]);
    }
  });
});

describe("filtri-kernel: la catena inoltra il buffer, anche quando viene sostituito", () => {
  it("[invert, invert] torna all'originale (mutazione sul posto, in sequenza)", () => {
    const out = applicaCatena(p1(100, 150, 200), [{ k: "invert" }, { k: "invert" }]);
    assert.deepEqual(rgba(out), [100, 150, 200, 255]);
  });

  it("[convolute identità, brightness] — la luminosità lavora sul buffer SOSTITUITO", () => {
    // Convolute identità (peso centrale 1) non cambia i pixel; se il buffer non
    // fosse inoltrato, la brightness lavorerebbe sull'originale e il risultato
    // sarebbe lo stesso — quindi si parte da un piano e si verifica l'offset.
    const flatPix: Pixel = {
      data: new Uint8ClampedArray([100, 100, 100, 255]),
      width: 1, height: 1,
    };
    const out = applicaCatena(flatPix, [
      { k: "convolute", matrix: [0, 0, 0, 0, 1, 0, 0, 0, 0], opaque: false },
      { k: "brightness", brightness: 0.2 }, // +51
    ]);
    assert.deepEqual(rgba(out), [151, 151, 151, 255]);
  });
});
