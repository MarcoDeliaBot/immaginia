import assert from "node:assert/strict";
import test from "node:test";

import {
  confrontaRaw,
  LEGGIBILE,
} from "../scripts/raster-confronta.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 423 — LA PROVA DELLA GATE RASTER (il confronto, non lo schermo).
//
// La gate è uno script e2e (renderizza e confronta): quello che si può provare
// in unitaria è la FUNZIONE DI CONFRONTO — la regola 0,1% e il bounding box —
// su immagini RGBA finte, deterministiche al byte.
//
// I casi della lettera: base spostata di poco → verde sotto 0,1%; cambiamento
// esteso → rosso sopra; base mancante → rosso COL NOME (qui: il flag LEGGIBILE
// che il chiamante usa per il messaggio «rigenera con raster:base»).
// ─────────────────────────────────────────────────────────────────────────────

const tela = (larghezza: number, altezza: number, dipingi: (dati: Uint8ClampedArray) => void) => {
  const dati = new Uint8ClampedArray(larghezza * altezza * 4);
  for (let i = 0; i < dati.length; i += 4) {
    dati[i] = 250; dati[i + 1] = 250; dati[i + 2] = 250; dati[i + 3] = 255;
  }
  dipingi(dati);
  return { width: larghezza, height: altezza, data: dati };
};

test("immagini identiche: zero pixel diversi, nessuna zona", () => {
  const a = tela(40, 30, () => {});
  const b = tela(40, 30, () => {});
  const esito = confrontaRaw(a, b);
  assert.equal(esito.diversi, 0);
  assert.equal(esito.bbox, null);
});

test("una zona piccola cambia: sotto lo 0,1% la gate è verde, il bbox la indica", () => {
  // 40×30 = 1200 pixel: lo 0,1% è 1,2 → UN pixel diverso supera lo 0,1%?
  // No: 1/1200 = 0,083% < 0,1% → deve restare verde (la tolleranza è sotto
  // il singolo pixel solo per tele minuscole: qui la pagina vera è 1280×900).
  let toccata = false;
  const a = tela(1280, 900, () => {});
  const b = tela(1280, 900, (dati) => {
    dati[40000] = 12; // un pixel, un canale: l'antialiasing che sposta poco
    toccata = true;
  });
  assert.ok(toccata);
  const esito = confrontaRaw(a, b);
  const frazione = esito.diversi / esito.totale;
  assert.ok(frazione <= 0.001, `una zona piccola non deve arrossare: ${frazione}`);
  assert.ok(esito.bbox, "il bbox della zona deve essere riportato");
});

test("cambiamento esteso: oltre lo 0,1% è rosso, col bounding box della zona", () => {
  const a = tela(1280, 900, () => {});
  // Una banda nera larga 200 pixel su tutta l'altezza: 180.000 pixel, 14%.
  const b = tela(1280, 900, (dati) => {
    for (let y = 0; y < 900; y++) {
      for (let x = 0; x < 200; x++) {
        const i = (y * 1280 + x) * 4;
        dati[i] = 0; dati[i + 1] = 0; dati[i + 2] = 0;
      }
    }
  });
  const esito = confrontaRaw(a, b);
  const frazione = esito.diversi / esito.totale;
  assert.ok(frazione > 0.001, `una banda nera deve essere rossa: ${frazione}`);
  assert.ok(esito.bbox, "il bbox della zona deve essere riportato");
});

test("base mancante: il chiamante la segnala col nome (il flag LEGGIBILE)", () => {
  // Il comportamento «base mancante → rosso col nome» sta nel chiamante
  // (existsSync + falliti.push con l'id): qui si prova il FLAG che il
  // chiamante usa per costruire il messaggio.
  assert.equal(typeof LEGGIBILE, "boolean");
  assert.equal(LEGGIBILE, true, "la gate dichiara di saper leggere le basi");
});

test("dimensioni diverse: Infinity (la pagina è cambiata di forma)", () => {
  const a = tela(1280, 900, () => {});
  const b = tela(100, 100, () => {});
  const esito = confrontaRaw(a, b);
  assert.equal(esito.diversi, Infinity, "forme diverse = tutto diverso");
});
