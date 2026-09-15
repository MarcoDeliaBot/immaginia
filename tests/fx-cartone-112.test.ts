import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FX_APPLY,
  fxCartone,
  type FxType,
} from "@/features/editor/utils/fx-core";

// ─────────────────────────────────────────────────────────────────────────────
// FX CARTONE — LA PROVA DELLA FORMA (voce 112, tranche 1).
//
// ⚠️ SENZA CANVAS: ImageData non esiste in Node, ma a fxCartone non serve il
// DOM — solo `{ data, width, height }`. Lo stesso contratto dei dieci fratelli:
// pixel noti dentro → pixel noti fuori, e lo stesso ingresso dà SEMPRE lo
// stesso risultato (determinismo = fiducia nel «Ripeti»).
//
// Le tre proprietà che fanno «cartone»:
//   · LIVELLAMENTO — la grana dentro una stessa banda di luminanza si
//     appiattisce (il «disegno» non ha rumore fotografico);
//   · QUANTIZZAZIONE — i colori scendono su una griglia di passi noti;
//   · INCHIOSTRO — ai confini di banda la luminanza scende (Sobel, senza
//     binarizzare: l'immagine resta a colori).
// ─────────────────────────────────────────────────────────────────────────────

type Banco = { data: Uint8ClampedArray; width: number; height: number };

const immagine = (pixel: Array<[number, number, number]>, w: number): Banco => {
  const data = new Uint8ClampedArray(pixel.length * 4);
  pixel.forEach(([r, g, b], i) => {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  });
  return { data, width: w, height: pixel.length / w } as Banco;
};

const rgb = (b: Banco, x: number, y: number): [number, number, number] => {
  const i = (y * b.width + x) * 4;
  return [b.data[i], b.data[i + 1], b.data[i + 2]];
};

/** Ritratto di prova 8×8: due zone (fondo scuro, viso chiaro) con grana. */
const ritratto = (): Banco => {
  const px: Array<[number, number, number]> = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      // grana deterministica: ±7 attorno al tono di zona
      const grana = (x + y) % 2 === 0 ? 7 : 0;
      if (y < 4) px.push([46 + grana, 38 + grana, 52 + grana]); // fondo
      else px.push([196 + grana, 158 + grana, 142 + grana]); // viso
    }
  }
  return immagine(px, 8);
};

describe("fxCartone 112 — determinismo e innesto", () => {
  it("stessi pixel in ingresso → stessi in uscita, sempre", () => {
    const a = ritratto();
    const b = ritratto();
    fxCartone(a as unknown as ImageData, 5);
    fxCartone(b as unknown as ImageData, 5);
    assert.deepEqual(Array.from(a.data), Array.from(b.data));
  });

  it("è innestato nella fabbrica come gli altri dieci", () => {
    assert.equal(FX_APPLY.cartone, fxCartone);
    assert.equal(typeof (FX_APPLY as Record<string, unknown>).cartone, "function");
    // e il tipo della fabbrica conosce «cartone»
    const tipi: FxType[] = ["none", "cartone"];
    assert.equal(tipi[1], "cartone");
  });

  it("l'alpha non si tocca: le zone trasparenti restano trasparenti", () => {
    const b = ritratto();
    // una colonna di pixel trasparenti
    for (let y = 0; y < 8; y++) b.data[(y * 8 + 7) * 4 + 3] = 0;
    fxCartone(b as unknown as ImageData, 6);
    for (let y = 0; y < 8; y++) assert.equal(b.data[(y * 8 + 7) * 4 + 3], 0);
  });
});

describe("fxCartone 112 — le tre proprietà", () => {
  it("QUANTIZZAZIONE: i canali cadono sulla griglia di passi nota", () => {
    // a=5 → 6 bande di quantizzazione → passo 51; un tono 200 → round(200/51)=4 → 204
    const b = immagine(
      Array.from({ length: 64 }, () => [200, 200, 200] as [number, number, number]),
      8,
    );
    fxCartone(b as unknown as ImageData, 5);
    for (let i = 0; i < 64; i++) {
      assert.deepEqual(rgb(b, i % 8, Math.floor(i / 8)), [204, 204, 204]);
    }
  });

  it("LIVELLAMENTO: la grana dentro la stessa banda si appiattisce", () => {
    // tono uniforme 190 con grana ±7: tutta la zona resta nella stessa banda,
    // quindi dopo il livellamento la VARIAZIONE (max−min) deve calare.
    const conGrana = immagine(
      Array.from({ length: 64 }, (_, i) => {
        const v = i % 2 === 0 ? 197 : 183;
        return [v, v, v] as [number, number, number];
      }),
      8,
    );
    const senza = immagine(
      Array.from({ length: 64 }, () => [190, 190, 190] as [number, number, number]),
      8,
    );
    const variazionePrima = 197 - 183;
    fxCartone(conGrana as unknown as ImageData, 3);
    fxCartone(senza as unknown as ImageData, 3);
    const canale = (b: Banco) =>
      Array.from({ length: 64 }, (_, i) => b.data[i * 4]);
    const variazioneDopo =
      Math.max(...canale(conGrana)) - Math.min(...canale(conGrana));
    assert.ok(
      variazioneDopo < variazionePrima,
      `la grana si appiattisce (prima ${variazionePrima}, dopo ${variazioneDopo})`,
    );
    // e il tono medio non scappa: il livellato resta vicino al tono di partenza
    const media =
      canale(conGrana).reduce((s, v) => s + v, 0) / canale(conGrana).length;
    const mediaSenza =
      canale(senza).reduce((s, v) => s + v, 0) / canale(senza).length;
    assert.ok(Math.abs(media - mediaSenza) <= 51, `tono fedele (${media} vs ${mediaSenza})`);
  });

  it("INCHIOSTRO: il confine fra due zone si scurisce, i centri no", () => {
    const b = ritratto(); // fondo scuro (y<4) e viso chiaro (y≥4)
    fxCartone(b as unknown as ImageData, 5);
    const lum = (x: number, y: number) => {
      const [r, g, bl] = rgb(b, x, y);
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    // il centro delle due zone: lontano dal confine, l'inchiostro non arriva
    const centroFondo = lum(4, 1);
    const centroViso = lum(4, 6);
    // le due righe al confine: devono scendersi sotto i rispettivi centri
    const confineAlto = lum(4, 3);
    const confineBasso = lum(4, 4);
    assert.ok(
      confineAlto < centroFondo,
      `il confine si scurisce nel fondo (${confineAlto} < ${centroFondo})`,
    );
    assert.ok(
      confineBasso < centroViso,
      `il confine si scurisce nel viso (${confineBasso} < ${centroViso})`,
    );
  });
});

describe("fxCartone 112 — gli estremi dell'amount", () => {
  it("amount fuori scala si aggancia a 1..10 come i fratelli", () => {
    const min = ritratto();
    const max = ritratto();
    const fuoriMin = ritratto();
    const fuoriMax = ritratto();
    fxCartone(min as unknown as ImageData, 1);
    fxCartone(fuoriMin as unknown as ImageData, -3);
    assert.deepEqual(Array.from(min.data), Array.from(fuoriMin.data));
    fxCartone(max as unknown as ImageData, 10);
    fxCartone(fuoriMax as unknown as ImageData, 99);
    assert.deepEqual(Array.from(max.data), Array.from(fuoriMax.data));
  });

  it("a 10 il cartone è più radicale di 1 (meno colori, più inchiostro)", () => {
    const dolce = ritratto();
    const estremo = ritratto();
    fxCartone(dolce as unknown as ImageData, 1);
    fxCartone(estremo as unknown as ImageData, 10);
    const coloriDistinti = (b: Banco) =>
      new Set(
        Array.from({ length: 64 }, (_, i) =>
          [b.data[i * 4], b.data[i * 4 + 1], b.data[i * 4 + 2]].join(","),
        ),
      ).size;
    assert.ok(
      coloriDistinti(estremo) <= coloriDistinti(dolce),
      `meno tinte all'estremo (${coloriDistinti(estremo)} ≤ ${coloriDistinti(dolce)})`,
    );
    const lum = (b: Banco, x: number, y: number) => {
      const i = (y * 8 + x) * 4;
      return 0.2126 * b.data[i] + 0.7152 * b.data[i + 1] + 0.0722 * b.data[i + 2];
    };
    assert.ok(
      lum(estremo, 4, 4) < lum(dolce, 4, 4),
      "il confine al massimo è più inchiostrato",
    );
  });
});
