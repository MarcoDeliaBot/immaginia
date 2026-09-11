// ─────────────────────────────────────────────────────────────────────────────
// I TESTI DI UN PSD IMPORTATO TORNANO TESTO (voce 29b, tranche 1 — 231).
//
// Idioma della misura del 95 (psd-testi-95.test.ts): costruisciPsd →
// writePsd → readPsd, cioè i campi che l'EXPORT scrive (`text`, `style.font.name`,
// `style.fontSize`, `style.fillColor`) riletti COME li legge la rotta
// (`useImageData: true`). `testoDelLivello` è la lettura pura: la stessa che
// poi il browser trasforma in Textbox.
//
// In node la decodifica dei canali pretende un canvas: la rotta lo ha (il
// browser), la prova lo finto — a `testoDelLivello` non servono i pixel, e il
// processo di prova è uno per file (node --test): lo stub non tocca nessuno.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { it } from "node:test";
import { writePsd, readPsd, initializeCanvas } from "ag-psd";

import {
  costruisciPsd,
  testoDi,
  type NodoLivello,
} from "../src/features/editor/utils/psd-export";
import { testoDelLivello } from "../src/features/editor/utils/psd-import";

initializeCanvas((width: number, height: number) => {
  const contesto: Record<string, unknown> = {
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    getImageData: (x: number, y: number, w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: () => {},
    drawImage: () => {},
  };
  const proxy = new Proxy(contesto, {
    get: (t, k) => (k in t ? t[k as string] : () => undefined),
  });
  return { width, height, getContext: () => proxy } as unknown as HTMLCanvasElement;
});

const solid = (width: number, height: number) => {
  const data = new Uint8Array(width * height * 4).fill(200);
  return { width, height, data };
};

const nodoTesto = (
  nome: string,
  testo: string,
  font: string,
  dimensione: number,
  colore: string,
): NodoLivello => {
  const finto = { text: testo, fontFamily: font, fontSize: dimensione, fill: colore };
  return {
    nome,
    sinistra: 20,
    alto: 30,
    larghezza: 300,
    altezza: dimensione + 10,
    opacita: 1,
    visibile: true,
    testo: testoDi(finto as never),
  };
};

const leggiLivelli = (buffer: ArrayBuffer | Uint8Array) =>
  readPsd(buffer, {
    useImageData: true,
    skipCompositeImageData: true,
    skipThumbnail: true,
    skipLinkedFilesData: true,
  });

it("andata-e-ritorno: i tre testi dell'export tornano testo", () => {
  const psd = costruisciPsd(
    [
      nodoTesto("Titolo", "Benvenuto ad Immaginia", "Anton", 72, "#1a2b3c"),
      nodoTesto(
        "Paragrafo",
        "Prima riga\nseconda riga\nthird",
        "Inter",
        24,
        "#333333",
      ),
      nodoTesto("Con effetto", "SOTTO LINEA", "Montserrat", 48, "#c2410c"),
    ],
    800,
    600,
  );
  const buffer = writePsd(psd, {
    generateThumbnail: false,
    invalidateTextLayers: false,
  });
  const perNome = (n: string) =>
    (leggiLivelli(buffer).children ?? []).find((l) => l.name === n);

  const titolo = testoDelLivello(perNome("Titolo") as never);
  assert.ok(titolo, "il titolo non arriva come testo");
  assert.equal(titolo.contenuto, "Benvenuto ad Immaginia");
  assert.equal(titolo.font, "Anton");
  assert.equal(titolo.dimensione, 72);
  assert.equal(titolo.colore, "#1a2b3c");

  const paragrafo = testoDelLivello(perNome("Paragrafo") as never);
  assert.ok(paragrafo, "il paragrafo non arriva come testo");
  assert.equal(paragrafo.font, "Inter");
  assert.equal(paragrafo.dimensione, 24);
  assert.ok(
    paragrafo.contenuto.includes("seconda riga"),
    "le tre righe del paragrafo si perdono",
  );

  const effetto = testoDelLivello(perNome("Con effetto") as never);
  assert.ok(effetto, "il testo con effetto non arriva come testo");
  assert.equal(effetto.contenuto, "SOTTO LINEA");
  assert.equal(effetto.font, "Montserrat");
});

it("un livello di soli pixel non è testo", () => {
  const buffer = writePsd(
    {
      width: 50,
      height: 50,
      children: [{ name: "Pixel", left: 0, top: 0, imageData: solid(40, 40) }],
    },
    { generateThumbnail: false },
  );
  const layer = (leggiLivelli(buffer).children ?? [])[0];
  assert.equal(testoDelLivello(layer as never), null);
});

it("un testo vuoto o di soli spazi resta raster", () => {
  const buffer = writePsd(
    {
      width: 50,
      height: 50,
      children: [
        {
          name: "Spazi",
          left: 0,
          top: 0,
          text: { text: "   " },
          imageData: solid(40, 40),
        },
      ],
    },
    { generateThumbnail: false, invalidateTextLayers: false },
  );
  const layer = (leggiLivelli(buffer).children ?? [])[0];
  assert.equal(testoDelLivello(layer as never), null);
});

it("il colore frazionario di ag-psd torna un esadecimale al byte", () => {
  // misurato sulla spia: writePsd riporta 26/43/60 come 25.9998/43.0006/59.9989
  const buffer = writePsd(
    {
      width: 50,
      height: 50,
      children: [
        {
          name: "Colore",
          left: 0,
          top: 0,
          text: { text: "Ciao", style: { fillColor: { r: 25.9998, g: 43.0006, b: 59.9989 } } },
          imageData: solid(40, 40),
        },
      ],
    },
    { generateThumbnail: false, invalidateTextLayers: false },
  );
  const layer = (leggiLivelli(buffer).children ?? [])[0];
  const testo = testoDelLivello(layer as never);
  assert.ok(testo, "il testo non arriva");
  assert.equal(testo.colore, "#1a2b3c");
});
