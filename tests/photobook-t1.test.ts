import assert from "node:assert/strict";
import test from "node:test";

import {
  curaFoto,
  type FotoInput,
} from "../src/features/photobook/photobook-curation";

import {
  FORMATI,
  BLEED,
  SAFE_AREA,
  GUTTER,
  geometriaPagina,
  geometriaSpread,
  spessoreDorso,
  dpiSuPagina,
  DPI_MINIMO,
  DPI_QUALITA,
} from "../src/features/photobook/photobook-geometria";

// foto con dimensioni DIVERSE per non farle sembrare duplicati
const foto = (id: string, w: number, h: number, bytes: number, ts?: number): FotoInput => ({
  id, width: w, height: h, bytes, timestamp: ts,
});

// ── CURAZIONE ────────────────────────────────────────────────────────────────

test("136: le foto illeggibili e troppo piccole vengono scartate col motivo scritto", () => {
  const esito = curaFoto([
    foto("buona", 1920, 1080, 500_000),
    foto("zero", 0, 0, 0),
    foto("piccola", 400, 300, 50_000),
  ]);
  assert.equal(esito.tenute.length, 1);
  assert.equal(esito.tenute[0]!.id, "buona");
  assert.equal(esito.scartate.length, 2);
  assert.equal(esito.scartate.find((s) => s.id === "zero")?.motivo.trim(), "illeggibile");
  assert.ok(esito.scartate.find((s) => s.id === "piccola")?.dettaglio.includes("400"));
});

test("136: i quasi-duplicati vengono scartati, e il motivo dice a chi somigliano", () => {
  const esito = curaFoto([
    foto("originale", 3024, 4032, 3_000_000, 1000),
    foto("copia", 3024, 4032, 3_010_000), // stessa dimensione, +0,3% byte
    foto("diversa", 3024, 4032, 4_500_000), // stessa dimensione ma molto più grande
  ]);
  assert.equal(esito.tenute.length, 2);
  assert.equal(esito.scartate.length, 1);
  assert.equal(esito.scartate[0]!.motivo, "duplicata");
  assert.ok(esito.scartate[0]!.dettaglio.includes("originale"));
});

test("136: con i timestamp l'ordine è cronologico", () => {
  const esito = curaFoto([
    foto("tardi", 1920, 1080, 500_000, 3000),
    foto("presto", 1080, 1920, 600_000, 1000),
    foto("meta", 1000, 1000, 700_000, 2000),
  ]);
  assert.equal(esito.tenute.length, 3);
  assert.equal(esito.tenute[0]!.id, "presto");
  assert.equal(esito.tenute[1]!.id, "meta");
  assert.equal(esito.tenute[2]!.id, "tardi");
});

test("136: senza timestamp orizzontali e verticali si alternano per dare ritmo", () => {
  // 2 orizzontali e 2 verticali: H V H V
  const esito = curaFoto([
    foto("v1", 800, 1200, 100_000),
    foto("o1", 1200, 800, 200_000),
    foto("v2", 900, 1300, 300_000),
    foto("o2", 1300, 900, 400_000),
  ]);
  assert.equal(esito.tenute.length, 4);
  assert.ok(esito.tenute[0]!.orizzontale, "la prima deve essere orizzontale");
  assert.ok(!esito.tenute[1]!.orizzontale, "la seconda verticale");
  assert.ok(esito.tenute[2]!.orizzontale, "la terza orizzontale");
  assert.ok(!esito.tenute[3]!.orizzontale, "la quarta verticale");
});

test("136: le statistiche contano davvero", () => {
  const esito = curaFoto([
    foto("o", 1920, 1080, 500_000),
    foto("v", 1080, 1920, 600_000),
    foto("q", 1000, 1000, 700_000),
    foto("piccola", 100, 100, 1000),
  ]);
  assert.equal(esito.statistiche.ricevute, 4);
  assert.equal(esito.statistiche.tenute, 3);
  assert.equal(esito.statistiche.scartate, 1);
  assert.equal(esito.statistiche.orizzontali, 1);
  assert.equal(esito.statistiche.verticali, 1);
  assert.equal(esito.statistiche.quadrate, 1);
});

// ── GEOMETRIA ────────────────────────────────────────────────────────────────

test("136: l'area utile è dentro il formato, il bleed lo supera", () => {
  const formato = FORMATI.find((f) => f.id === "quadrato-piccolo")!;
  const g = geometriaPagina(formato);
  assert.equal(g.areaUtil.larghezza, formato.larghezza - SAFE_AREA * 2);
  assert.equal(g.conBleed.larghezza, formato.larghezza + BLEED * 2);
  assert.ok(g.areaUtil.x >= SAFE_AREA);
});

test("136: lo spread è due pagine più il gutter", () => {
  const formato = FORMATI.find((f) => f.id === "quadrato-grande")!;
  const spread = geometriaSpread(formato);
  assert.equal(spread.larghezzaTotale, formato.larghezza * 2 + GUTTER + BLEED * 2);
  assert.equal(spread.altezzaTotale, formato.altezza + BLEED * 2);
});

test("136: il dorso cresce con le pagine, e non scende sotto 2 mm", () => {
  assert.equal(spessoreDorso(10), 2); // minimo
  assert.ok(spessoreDorso(100) > spessoreDorso(10));
  assert.ok(spessoreDorso(200) > spessoreDorso(100));
});

test("136: i DPI si calcolano dai pixel e dai millimetri", () => {
  assert.equal(dpiSuPagina(3000, 254), 300);
  assert.equal(dpiSuPagina(1500, 254), 150);
  assert.ok(dpiSuPagina(3000, 254) >= DPI_QUALITA);
  assert.ok(dpiSuPagina(1500, 254) >= DPI_MINIMO);
  assert.ok(dpiSuPagina(100, 254) < DPI_MINIMO);
});
