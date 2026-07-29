// Prove della separazione in oggetti (voce 2i, 29/7).
//
// Il difetto che chiude: BiRefNet produce UNA matte, e se dentro ci sono tre
// macchie staccate oggi diventano un livello solo — non perche' sia giusto, ma
// perche' nessuno le ha mai separate.
import assert from "node:assert/strict";
import { test } from "node:test";

import { separaOggetti, valeLaPenaSeparare } from "../src/lib/separa-oggetti";

/** Disegna rettangoli pieni su una maschera vuota: e' il modo piu' leggibile. */
const tela = (w: number, h: number, rett: [number, number, number, number][]) => {
  const m = new Uint8Array(w * h);
  for (const [x, y, rw, rh] of rett) {
    for (let yy = y; yy < y + rh; yy += 1) {
      for (let xx = x; xx < x + rw; xx += 1) m[yy * w + xx] = 255;
    }
  }
  return m;
};

test("due macchie staccate sono due oggetti — era questo a non succedere", () => {
  const m = tela(100, 100, [
    [5, 5, 30, 30],
    [60, 60, 30, 30],
  ]);
  const o = separaOggetti(m, { width: 100, height: 100 });
  assert.equal(o.length, 2);
  assert.equal(valeLaPenaSeparare(o), true);
});

test("una macchia sola resta una: non si separa per forza", () => {
  const o = separaOggetti(tela(100, 100, [[10, 10, 50, 50]]), { width: 100, height: 100 });
  assert.equal(o.length, 1);
  assert.equal(valeLaPenaSeparare(o), false, "con un oggetto solo si resta sulla strada di prima");
});

test("il riquadro contiene l'oggetto, e nient'altro", () => {
  const [o] = separaOggetti(tela(100, 100, [[20, 30, 10, 40]]), { width: 100, height: 100 });
  assert.deepEqual(o.bounds, { x: 20, y: 30, w: 10, h: 40 });
  assert.equal(o.area, 400);
});

test("ogni oggetto porta SOLO i propri pixel", () => {
  const o = separaOggetti(
    tela(100, 100, [
      [0, 0, 20, 20],
      [70, 70, 20, 20],
    ]),
    { width: 100, height: 100 },
  );
  // Il pixel (5,5) sta nel primo e NON deve comparire nel secondo: se le
  // maschere si sovrapponessero, due livelli mostrerebbero la stessa cosa.
  const primo = o.find((x) => x.bounds.x === 0)!;
  const secondo = o.find((x) => x.bounds.x === 70)!;
  assert.equal(primo.mask[5 * 100 + 5], 255);
  assert.equal(secondo.mask[5 * 100 + 5], 0);
});

test("le briciole non diventano livelli", () => {
  // Una macchia da 4 pixel su 10.000: e' sporcizia della matte — un riflesso,
  // un bordo sfrangiato — non un oggetto. Consegnarla riempirebbe il pannello
  // di ritagli che nessuno ha chiesto.
  const m = tela(100, 100, [
    [10, 10, 40, 40],
    [90, 90, 2, 2],
  ]);
  const o = separaOggetti(m, { width: 100, height: 100 });
  assert.equal(o.length, 1, "la briciola da 4 pixel non conta come oggetto");
});

test("due macchie che si sfiorano IN DIAGONALE restano due", () => {
  // Col collegamento a 8 direzioni sarebbero fuse. Sulle matte sfumate due
  // persone vicine si toccano spesso per un pixel: fonderle rimetterebbe
  // esattamente il difetto che stiamo togliendo.
  const m = tela(40, 40, [
    [5, 5, 10, 10],
    [15, 15, 10, 10],
  ]);
  const o = separaOggetti(m, { width: 40, height: 40, areaMinima: 0.001 });
  assert.equal(o.length, 2);
});

test("gli oggetti escono dal piu' grande", () => {
  const o = separaOggetti(
    tela(100, 100, [
      [0, 0, 10, 10],
      [50, 50, 40, 40],
    ]),
    { width: 100, height: 100 },
  );
  assert.ok(o[0].area > o[1].area, "il piu' grande per primo: e' quello che conta se si taglia");
});

test("una matte rumorosa NON diventa quaranta livelli", () => {
  // Nove macchie separate: piu' del tetto. Meglio un risultato onesto (uno
  // solo, come prima) che uno spettacolare e inservibile.
  const rett: [number, number, number, number][] = [];
  for (let i = 0; i < 9; i += 1) rett.push([(i % 3) * 30 + 2, Math.floor(i / 3) * 30 + 2, 20, 20]);
  const o = separaOggetti(tela(100, 100, rett), { width: 100, height: 100, massimo: 8 });
  assert.equal(o.length, 1, "sopra il tetto si torna a un oggetto solo");
});

test("maschera vuota: nessun oggetto, nessun errore", () => {
  assert.deepEqual(separaOggetti(new Uint8Array(100), { width: 10, height: 10 }), []);
});

test("misure incoerenti non fanno esplodere niente", () => {
  // La maschera arriva da un canvas: se per un errore fosse piu' corta delle
  // misure dichiarate, leggere oltre darebbe risultati casuali invece di un
  // rifiuto.
  assert.deepEqual(separaOggetti(new Uint8Array(10), { width: 100, height: 100 }), []);
});

test("un'immagine grande non esaurisce lo stack", () => {
  // Con l'esplorazione ricorsiva questa prova fa chiudere la scheda: una
  // macchia da 4 megapixel sono quattro milioni di chiamate annidate.
  const w = 2000;
  const h = 2000;
  const m = new Uint8Array(w * h).fill(255);
  const o = separaOggetti(m, { width: w, height: h });
  assert.equal(o.length, 1);
  assert.equal(o[0].area, w * h);
});
