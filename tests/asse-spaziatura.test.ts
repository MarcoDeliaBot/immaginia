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

// ── LE DUE FORME CHE HANNO SMASCHERATO LA PRIMA REGOLA (23/8) ───────────────
// La prima stesura consultava il riquadro complessivo subito dopo la griglia, e
// su queste due sbagliava l'asse. Non sono casi di laboratorio: sono la pila di
// caselle di testo e il gruppo di barre di un grafico.
test("tre caselle LARGHE impilate restano una colonna, non una fila", () => {
  // Il riquadro che le contiene e' piu' largo che alto — 300×100 — e la vecchia
  // regola diceva «orizzontale». Misurato: con larghezze uguali non si muoveva
  // niente mentre il messaggio annunciava di aver spaziato; con larghezze
  // diverse spostava di lato quella in mezzo e rompeva l'allineamento.
  const pila = [r(0, 0, 300, 20), r(0, 40, 300, 20), r(0, 80, 300, 20)];
  assert.equal(asseSpaziatura(pila), "v");
});

test("tre barre ALTE affiancate restano una fila, non una colonna", () => {
  // Lo specchio del caso sopra: riquadro 220×400, piu' alto che largo.
  const barre = [r(0, 0, 20, 400), r(100, 0, 20, 400), r(200, 0, 20, 400)];
  assert.equal(asseSpaziatura(barre), "h");
});

test("solo il mucchio indeciso finisce a orizzontale, e non tace", () => {
  // Tre oggetti sovrapposti in TUTTI E DUE i versi: una riga sola e una colonna
  // sola. Qui non c'e' nessuna disposizione da leggere, quindi decide il
  // riquadro complessivo — quadrato, e il pareggio va a orizzontale.
  const mucchio = [r(0, 0, 100, 100), r(10, 10, 90, 90), r(20, 20, 80, 80)];
  const asse = asseSpaziatura(mucchio);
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
