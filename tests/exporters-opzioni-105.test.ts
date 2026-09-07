// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 105 — LE FIRME DEI SAVER: le opzioni entrano nel motore.
//
// Tre famiglie:
//  1. UGUAGLIANZA AL VECCHIO — chi non passa opzioni ottiene le stesse
//     opzioni di prima (moltiplicatore 1, qualità del formato: 0,92 su jpg);
//  2. LE OPZIONI AGISCONO — moltiplicatore e qualità arrivano alle opzioni;
//     qualità fuori [0.5, 1] → default + avviso (una volta);
//  3. LE PAGINE — indici 1-based, ordine del documento, fuori intervallo
//     ignorato, filtro vuoto → tutte con avviso.
// La generateSaveOptions VERA si chiama attraverso la fabbrica, con un
// contesto minimo: è lei la fonte, non una copia della sua logica.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createExporters,
  filtraPagine,
  type ExporterCtx,
  type OpzioniRaster,
} from "../src/features/editor/utils/editor-exporters";

const contesto = () =>
  ({
    canvas: {},
    getWorkspace: () => ({ width: 800, height: 600, left: 0, top: 0 }),
    autoZoom: () => {},
    pagesRef: { current: [] },
    activePageIdRef: { current: "p1" },
  }) as unknown as ExporterCtx;

const fabbrica = () => createExporters(contesto()).generateSaveOptions;

describe("uguaglianza al vecchio: nessuna opzione = il comportamento di prima", () => {
  it("png senza opzioni: moltiplicatore 1, qualità 1 (il default del formato)", () => {
    const g = fabbrica();
    assert.deepEqual(g(1, "png"), g(1, "png", {}));
  });
  it("jpg senza opzioni: qualità 0,92 come prima", () => {
    const g = fabbrica();
    assert.equal(g(1, "jpg").quality, 0.92);
  });
  it("il default del moltiplicatore resta 1", () => {
    const g = fabbrica();
    assert.equal(g().multiplier, 1);
  });
});

describe("le opzioni agiscono", () => {
  it("{ moltiplicatore: 2 } → multiplier: 2", () => {
    const g = fabbrica();
    assert.equal(g(2, "png").multiplier, 2);
    assert.equal(g(2, "png", { moltiplicatore: 2 }).multiplier, 2);
  });
  it("{ qualita: 0.6 } → quality: 0.6", () => {
    const g = fabbrica();
    assert.equal(g(1, "jpg", { qualita: 0.6 }).quality, 0.6);
  });
  it("{ qualita: 3 } → torna il default e avverte (una volta)", () => {
    const g = fabbrica();
    const visti: string[] = [];
    const vero = console.warn;
    console.warn = (m: string) => visti.push(m);
    try {
      assert.equal(g(1, "jpg", { qualita: 3 }).quality, 0.92);
    } finally {
      console.warn = vero;
    }
    assert.equal(visti.length, 1, "l'avviso esce UNA volta");
    assert.match(visti[0], /fuori intervallo/);
  });
});

describe("le pagine del PDF", () => {
  const pagine = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("assente = tutte", () => {
    assert.deepEqual(filtraPagine(pagine).pagine, pagine);
    assert.equal(filtraPagine(pagine).avviso, false);
  });
  it("vuoto = tutte", () => {
    assert.deepEqual(filtraPagine(pagine, []).pagine, pagine);
  });
  it("[3, 1] → 2 pagine nell'ORDINE DEL DOCUMENTO (a, c)", () => {
    const esito = filtraPagine(pagine, [3, 1]);
    assert.deepEqual(esito.pagine.map((p) => p.id), ["a", "c"]);
    assert.equal(esito.avviso, false);
  });
  it("[9] → nessun indice valido: tutte, con avviso", () => {
    const esito = filtraPagine(pagine, [9]);
    assert.deepEqual(esito.pagine, pagine);
    assert.equal(esito.avviso, true);
  });
});
