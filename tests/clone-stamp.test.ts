import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  brushWeight,
  sourceFor,
  stampOffset,
  stampOnce,
  strokePoints,
} from "../src/features/editor/utils/clone-stamp";

/** Immagine piatta di un colore solo: comoda per vedere cosa cambia. */
const flat = (w: number, h: number, rgba: [number, number, number, number]) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = rgba[0];
    data[i * 4 + 1] = rgba[1];
    data[i * 4 + 2] = rgba[2];
    data[i * 4 + 3] = rgba[3];
  }
  return data;
};

const at = (data: Uint8ClampedArray, w: number, x: number, y: number) => {
  const p = (y * w + x) * 4;
  return [data[p], data[p + 1], data[p + 2], data[p + 3]];
};

describe("il pennello", () => {
  it("è pieno al centro e nullo al bordo", () => {
    assert.equal(brushWeight(0, 10, 0.5), 1);
    assert.equal(brushWeight(10, 10, 0.5), 0);
    assert.equal(brushWeight(99, 10, 0.5), 0);
  });

  it("sfuma fra il nucleo e il bordo, invece di tagliare netto", () => {
    // Con durezza 0,5 su raggio 10: pieno fino a 5, poi scende.
    assert.equal(brushWeight(5, 10, 0.5), 1);
    const mezzo = brushWeight(7.5, 10, 0.5);
    assert.ok(mezzo > 0.4 && mezzo < 0.6, `peso ${mezzo}`);
  });

  it("durezza 1 dà il bordo netto, che è il difetto da evitare ma va offerto", () => {
    assert.equal(brushWeight(9.99, 10, 1), 1);
    assert.equal(brushWeight(10, 10, 1), 0);
  });

  it("un raggio nullo non produce pesi né divisioni per zero", () => {
    assert.equal(brushWeight(0, 0, 0.5), 0);
  });
});

describe("una pennellata", () => {
  const W = 20;
  const H = 20;

  it("copia i pixel dalla sorgente alla destinazione", () => {
    // Metà sinistra rossa, metà destra blu.
    const data = flat(W, H, [0, 0, 255, 255]);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < 10; x++) {
        const p = (y * W + x) * 4;
        data[p] = 255;
        data[p + 2] = 0;
      }
    }
    const out = stampOnce(data, {
      width: W,
      height: H,
      from: { x: 5, y: 10 }, // rosso
      to: { x: 15, y: 10 }, // blu
      radius: 3,
      hardness: 1,
    });
    const [r, , b] = at(out, W, 15, 10);
    assert.ok(r > 200 && b < 60, `atteso rosso, trovato rgb(${r},_,${b})`);
  });

  it("non tocca la sorgente: l'annulla deve poter tornare indietro", () => {
    const data = flat(W, H, [10, 20, 30, 255]);
    const before = Array.from(data);
    stampOnce(data, {
      width: W,
      height: H,
      from: { x: 5, y: 5 },
      to: { x: 15, y: 15 },
      radius: 4,
    });
    assert.deepEqual(Array.from(data), before);
  });

  it("fuori dall'immagine non scrive e non esplode", () => {
    const data = flat(4, 4, [0, 0, 0, 255]);
    const out = stampOnce(data, {
      width: 4,
      height: 4,
      from: { x: 1, y: 1 },
      to: { x: 100, y: 100 },
      radius: 5,
    });
    assert.deepEqual(Array.from(out), Array.from(data));
  });

  it("una sorgente fuori dall'immagine viene SALTATA, non ripiegata sul bordo", () => {
    // Ripiegare creerebbe strisce che sembrano un difetto del file.
    const data = flat(10, 10, [255, 255, 255, 255]);
    const out = stampOnce(data, {
      width: 10,
      height: 10,
      from: { x: -50, y: -50 },
      to: { x: 5, y: 5 },
      radius: 3,
    });
    assert.deepEqual(Array.from(out), Array.from(data), "nulla doveva cambiare");
  });

  it("il flusso basso lascia un colpo leggero, e due passate si sommano", () => {
    const nero = flat(20, 20, [0, 0, 0, 255]);
    for (let y = 0; y < 20; y++) {
      for (let x = 10; x < 20; x++) nero[(y * 20 + x) * 4 + 0] = 255; // destra rossa
    }
    const opts = {
      width: 20,
      height: 20,
      from: { x: 15, y: 10 },
      to: { x: 5, y: 10 },
      radius: 3,
      hardness: 1,
      flow: 0.5,
    };
    const uno = stampOnce(nero, opts);
    const due = stampOnce(uno, opts);
    const r1 = at(uno, 20, 5, 10)[0];
    const r2 = at(due, 20, 5, 10)[0];
    assert.ok(r1 > 100 && r1 < 160, `primo colpo ${r1}`);
    assert.ok(r2 > r1, "la seconda passata deve avvicinare ancora alla sorgente");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// La cosa che distingue un timbro clone da un francobollo: la sorgente segue
// il pennello. Senza, si ottiene la stessa toppa ripetuta.
// ─────────────────────────────────────────────────────────────────────────────
describe("la sorgente segue il pennello", () => {
  it("lo scarto si fissa al primo colpo", () => {
    const offset = stampOffset({ x: 10, y: 10 }, { x: 30, y: 25 });
    assert.deepEqual(offset, { dx: 20, dy: 15 });
  });

  it("muovendo il pennello, la sorgente si muove dello stesso tanto", () => {
    const offset = stampOffset({ x: 10, y: 10 }, { x: 30, y: 25 });
    assert.deepEqual(sourceFor({ x: 30, y: 25 }, offset), { x: 10, y: 10 });
    assert.deepEqual(sourceFor({ x: 40, y: 25 }, offset), { x: 20, y: 10 });
    assert.deepEqual(sourceFor({ x: 30, y: 45 }, offset), { x: 10, y: 30 });
  });

  it("scarto nullo: si copierebbe sopra se stessi, e resta coerente", () => {
    const offset = stampOffset({ x: 7, y: 7 }, { x: 7, y: 7 });
    assert.deepEqual(offset, { dx: 0, dy: 0 });
    assert.deepEqual(sourceFor({ x: 12, y: 3 }, offset), { x: 12, y: 3 });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// L'interpolazione del tratto. Il difetto che nasconde è visibile a occhio: se
// si timbra solo dove arriva l'evento del mouse, chi muove veloce ottiene una
// fila di pallini staccati invece di una linea.
// ─────────────────────────────────────────────────────────────────────────────
describe("il tratto è una linea, non una fila di pallini", () => {
  it("arriva sempre al punto nuovo", () => {
    const points = strokePoints({ x: 0, y: 0 }, { x: 100, y: 0 }, 20);
    assert.deepEqual(points.at(-1), { x: 100, y: 0 });
  });

  it("non ritimbra il punto di partenza, già fatto al giro prima", () => {
    const points = strokePoints({ x: 5, y: 5 }, { x: 45, y: 5 }, 20);
    assert.ok(points.every((p) => !(p.x === 5 && p.y === 5)));
  });

  it("i cerchi si sovrappongono: nessun passo supera il raggio", () => {
    // Salto lungo e pennello piccolo: è il caso che rompe un timbro fatto male.
    const radius = 8;
    const points = strokePoints({ x: 0, y: 0 }, { x: 300, y: 200 }, radius);
    let previous = { x: 0, y: 0 };
    for (const point of points) {
      assert.ok(
        Math.hypot(point.x - previous.x, point.y - previous.y) <= radius,
        "due timbri consecutivi si toccano",
      );
      previous = point;
    }
  });

  it("puntatore fermo: un colpo solo, non zero e non cento", () => {
    assert.deepEqual(strokePoints({ x: 9, y: 9 }, { x: 9, y: 9 }, 30), [
      { x: 9, y: 9 },
    ]);
  });

  it("pennello grandissimo: passi radi, non un timbro per pixel", () => {
    const points = strokePoints({ x: 0, y: 0 }, { x: 100, y: 0 }, 120);
    assert.ok(points.length <= 5, `passi radi, invece sono ${points.length}`);
  });

  it("pennello minuscolo: il passo non scende mai sotto un pixel", () => {
    // Senza il minimo di 1 il passo tenderebbe a zero e i punti a infinito:
    // il browser si fermerebbe dentro il ciclo, senza errore.
    const points = strokePoints({ x: 0, y: 0 }, { x: 50, y: 0 }, 0.4);
    assert.ok(points.length <= 50, `un timbro per pixel al massimo, non ${points.length}`);
  });
});
