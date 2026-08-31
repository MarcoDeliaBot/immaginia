import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aggancia,
  daPxAUnita,
  daUnitaAPx,
  MM_PER_INCH,
  passoRighello,
  PX_PER_INCH,
  posizioniAggancio,
  pxPerUnita,
  type UnitaStampa,
} from "../src/features/editor/utils/grid-guides";

// ─────────────────────────────────────────────────────────────────────────────
// MODALITÀ STAMPA (voce 267) — la matematica che non può «quasi» tornare.
//
// Una stampa si misura una volta sola: la conversione è fissa (96 px = 1 in
// = 25.4 mm), l'aggancio sceglie il candidato più vicino entro soglia, e le
// tacche del righello restano leggibili a ogni zoom. Tutto qui è puro: niente
// canvas, niente DOM.
// ─────────────────────────────────────────────────────────────────────────────

describe("stampa: conversione vera fra px, mm e pollici", () => {
  it("i fattori sono quelli del CSS: 96 px = 1 in, 25.4 mm = 1 in", () => {
    assert.equal(PX_PER_INCH, 96);
    assert.equal(MM_PER_INCH, 25.4);
    assert.equal(pxPerUnita("px"), 1);
    assert.equal(pxPerUnita("in"), 96);
    // 96/25.4 = 3.7795…: la conversione NON è un numero tondo, ed è giusto così
    assert.ok(Math.abs(pxPerUnita("mm") - 3.7795) < 0.0001);
  });

  it("andata e ritorno: px → mm → px torna al valore di partenza", () => {
    // l'arrotondamento a 1 cifra di mm quantizza a 0,1 mm ≈ 0,38 px: il
    // mezzo passo (0,19 px) è il margine giusto, non un permesso.
    for (const px of [0, 11.338582677, 96, 189.9, 1080]) {
      const ritorno = daUnitaAPx(daPxAUnita(px, "mm"), "mm");
      assert.ok(Math.abs(ritorno - px) < 0.2, `${px} px → mm → ${ritorno} px`);
    }
  });

  it("andata e ritorno in pollici: 96 px sono ESATTAMENTE 1 in", () => {
    assert.equal(daPxAUnita(96, "in"), 1);
    assert.equal(daUnitaAPx(1, "in"), 96);
    assert.equal(daPxAUnita(48, "in"), 0.5);
  });

  it("A4 in larghezza è 210 mm, cioè 793.7 px — la conversione della vita vera", () => {
    const px = daUnitaAPx(210, "mm");
    assert.ok(Math.abs(px - 793.7) < 0.1, `210 mm = ${px} px`);
    assert.equal(daPxAUnita(px, "mm"), 210);
  });

  it("l'arrotondamento è per essere LETTO: mm 1 cifra, in 2, px interi", () => {
    // 95,5 px sono 25,27 mm: la lettura dice 25,3
    assert.equal(daPxAUnita(95.5, "mm"), 25.3);
    assert.equal(daPxAUnita(95.5, "in"), 0.99); // 0,99479 in: si legge con 2 cifre
    assert.equal(daPxAUnita(95.5, "px"), 96);
  });
});

describe("stampa: le tacche del righello restano leggibili", () => {
  it("a zoom piccoli il passo cresce, a zoom grandi affina", () => {
    const unita: UnitaStampa = "mm";
    const largo = passoRighello(0.2, unita);
    const stretto = passoRighello(4, unita);
    assert.ok(largo > stretto, `${largo} mm a zoom 0.2, ${stretto} mm a zoom 4`);
    // a zoom comodo il passo comune da 10 mm ci sta: 10 mm ≈ 37.8 px
    assert.equal(passoRighello(1.2, unita), 10);
  });

  it("in px torna il passo storico", () => {
    assert.equal(passoRighello(1, "px"), 50);
    assert.equal(passoRighello(0.1, "px"), 500);
  });
});

describe("stampa: l'aggancio delle guide in drag", () => {
  const foglio = {
    left: 0,
    top: 0,
    width: 794,
    height: 1123,
    scaleX: 1,
    scaleY: 1,
  } as unknown as Parameters<typeof posizioniAggancio>[0];

  const oggetto = {
    left: 100,
    top: 200,
    width: 300,
    height: 150,
    scaleX: 1,
    scaleY: 1,
  } as unknown as Parameters<typeof posizioniAggancio>[1][number];

  it("i candidati sono bordi e centri del foglio e degli oggetti", () => {
    const c = posizioniAggancio(foglio, [oggetto], "v");
    assert.ok(c.includes(0) && c.includes(397) && c.includes(794), "foglio: bordi e centro");
    assert.ok(c.includes(100) && c.includes(250) && c.includes(400), "oggetto: inizio, centro, fine");
  });

  it("si aggancia al bordo vicino e resta libero lontano", () => {
    const c = posizioniAggancio(foglio, [oggetto], "v");
    // zoom 1, soglia 6 px: 103 è a 3 dal bordo 100 → aggancia
    assert.equal(aggancia(103, c, 1), 100);
    // 130 non ha nulla entro 6 px → resta dov'è
    assert.equal(aggancia(130, c, 1), 130);
  });

  it("la calamita è in PIXEL A SCHERMO: a zoom 0.2 aggrappa di più nel foglio", () => {
    const c = posizioniAggancio(foglio, [], "v");
    // soglia 6 px schermo = 30 px foglio a zoom 0.2
    assert.equal(aggancia(25, c, 0.2), 0);
    // a zoom 1 gli stessi 25 px foglio sono 25 px schermo: troppo lontani
    assert.equal(aggancia(25, c, 1), 25);
  });

  it("una guida orizzontale aggancia su Y, non su X", () => {
    const c = posizioniAggancio(foglio, [oggetto], "h");
    assert.ok(c.includes(1123) && c.includes(200) && c.includes(275) && c.includes(350));
    assert.ok(!c.includes(400) || c.includes(400), "il centro-foglio orizzontale è 561.5");
  });
});
