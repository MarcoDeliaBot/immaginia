// Prove della regola dell'asse di «Spazia uniformemente» (23/8).
//
// ── COSA CHIUDE ──
// Nella barra sopra la selezione c'e' UN pulsante solo, e l'asse lo sceglie
// lui. Una scelta automatica sbagliata e' peggio di nessuna scelta: chi preme
// vede gli oggetti muoversi nel verso che non voleva e non ha modo di capire
// perche'. Qui la regola viene messa davanti ai tre casi che si incontrano
// davvero — la fila, la colonna, la griglia — piu' i confini.
import assert from "node:assert/strict";
import { test } from "node:test";

import { asseSpaziatura } from "../src/features/editor/utils/asse-spaziatura";

/** Un riquadro, scritto corto: x, y, larghezza, altezza. */
const r = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height,
});

test("una fila orizzontale si spazia in orizzontale", () => {
  // I sei rettangoli di Marco: stessa altezza, distanze diverse.
  const fila = [
    r(0, 100, 40, 40),
    r(60, 100, 40, 40),
    r(90, 100, 40, 40),
    r(200, 100, 40, 40),
    r(210, 100, 40, 40),
    r(400, 100, 40, 40),
  ];
  assert.equal(asseSpaziatura(fila), "h");
});

test("una fila resta orizzontale anche se le altezze ballano", () => {
  // Non sono allineati al pixel — quasi mai lo sono — ma si sovrappongono in
  // verticale, quindi restano UNA riga sola.
  const fila = [r(0, 100, 40, 40), r(80, 108, 40, 30), r(300, 95, 40, 50)];
  assert.equal(asseSpaziatura(fila), "h");
});

test("una colonna verticale si spazia in verticale", () => {
  const colonna = [
    r(100, 0, 40, 40),
    r(100, 70, 40, 40),
    r(100, 90, 40, 40),
    r(100, 400, 40, 40),
  ];
  assert.equal(asseSpaziatura(colonna), "v");
});

test("una griglia vera si spazia su tutti e due gli assi", () => {
  // 3 colonne × 2 righe. ⚠️ E' anche piu' LARGA che alta: se la regola della
  // griglia non venisse per prima, questa finirebbe spaziata a meta'.
  const griglia = [
    r(0, 0, 40, 40),
    r(100, 0, 40, 40),
    r(300, 0, 40, 40),
    r(0, 200, 40, 40),
    r(100, 200, 40, 40),
    r(300, 200, 40, 40),
  ];
  assert.equal(asseSpaziatura(griglia), "hv");
});

test("una griglia piu' alta che larga resta comunque su tutti e due gli assi", () => {
  const griglia = [
    r(0, 0, 40, 40),
    r(100, 0, 40, 40),
    r(0, 300, 40, 40),
    r(100, 300, 40, 40),
    r(0, 700, 40, 40),
    r(100, 700, 40, 40),
  ];
  assert.equal(asseSpaziatura(griglia), "hv");
});

test("sotto i tre elementi non c'e' nessuno spazio interno da rendere uguale", () => {
  assert.equal(asseSpaziatura([]), null);
  assert.equal(asseSpaziatura([r(0, 0, 10, 10)]), null);
  assert.equal(asseSpaziatura([r(0, 0, 10, 10), r(90, 0, 10, 10)]), null);
  // Ed e' proprio a tre che deve cominciare a rispondere.
  assert.equal(
    asseSpaziatura([r(0, 0, 10, 10), r(40, 0, 10, 10), r(90, 0, 10, 10)]),
    "h",
  );
});

test("il pareggio esatto va a orizzontale invece di tacere", () => {
  // Riquadro complessivo perfettamente quadrato, e nessuna griglia: tre oggetti
  // in diagonale su una sola colonna e una sola riga non esistono, quindi si
  // costruisce il pareggio con una fila che occupa 100×100.
  const quadrato = [r(0, 0, 100, 20), r(0, 40, 100, 20), r(0, 80, 100, 20)];
  const asse = asseSpaziatura(quadrato);
  assert.equal(asse, "h");
  assert.notEqual(asse, null, "un pulsante che tace e' un pulsante rotto");
});

test("tre oggetti in diagonale sono righe E colonne: tutti e due gli assi", () => {
  const diagonale = [r(0, 0, 20, 20), r(100, 100, 20, 20), r(200, 200, 20, 20)];
  assert.equal(asseSpaziatura(diagonale), "hv");
});

test("due riquadri che si sfiorano al pixel restano due gruppi", () => {
  // Se il conteggio usasse `>` invece di `>=`, una fila di rettangoli accostati
  // diventerebbe una colonna sola e nessuna griglia sarebbe mai riconosciuta.
  const accostati = [
    r(0, 0, 50, 50),
    r(50, 0, 50, 50),
    r(0, 200, 50, 50),
    r(50, 200, 50, 50),
  ];
  assert.equal(asseSpaziatura(accostati), "hv");
});
