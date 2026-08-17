import assert from "node:assert/strict";
import test from "node:test";

import {
  aggancia,
  agganciaOggetto,
  aggiornaComponente,
  creaComponente,
  grigliaColonne,
  grigliaRighe,
  guideMargine,
  istanzia,
  risolvi,
} from "../src/features/editor/utils/griglie-guide";

const formato = { larghezza: 1080, altezza: 1080 };

test("155: le guide del margine sono simmetriche, con il centro in più", () => {
  const guide = guideMargine(formato, 6);
  const sinistra = guide.find((g) => g.id === "margine-sinistra")!;
  const destra = guide.find((g) => g.id === "margine-destra")!;
  assert.equal(sinistra.posizione, 65);
  assert.equal(destra.posizione, 1015, "1080 - 65: il margine destro è specchiato, non un altro numero");
  const centro = guide.find((g) => g.id === "centro-x")!;
  assert.equal(centro.posizione, 540);
  assert.equal(guide.length, 6);
});

test("155: la griglia a colonne ha guide per OGNI bordo, gutter compreso", () => {
  const guide = grigliaColonne(formato, 3);
  assert.equal(guide.length, 6, "tre colonne, due guide ciascuna");
  const inizioC1 = guide.find((g) => g.id === "colonna-1-inizio")!;
  const fineC1 = guide.find((g) => g.id === "colonna-1-fine")!;
  const inizioC2 = guide.find((g) => g.id === "colonna-2-inizio")!;
  // margine 65, gutter 22: la prima colonna inizia sul margine…
  assert.equal(inizioC1.posizione, 65);
  // …la seconda comincia dopo il gutter, non attaccata
  assert.equal(inizioC2.posizione - fineC1.posizione, 22);
  // e la griglia è deterministica
  assert.deepEqual(guide, grigliaColonne(formato, 3));
});

test("155: anche le righe hanno i loro bordi", () => {
  const guide = grigliaRighe(formato, 4);
  assert.equal(guide.length, 8);
  const inizioR1 = guide.find((g) => g.id === "riga-1-inizio")!;
  assert.equal(inizioR1.posizione, 65);
});

test("155: lo snap aggancia da vicino e ignora da lontano", () => {
  const guide = guideMargine(formato, 6);
  const vicino = aggancia(70, guide, "verticale", 8);
  assert.deepEqual(vicino, { valore: 65, guidaId: "margine-sinistra" });
  const lontano = aggancia(400, guide, "verticale", 8);
  assert.deepEqual(lontano, { valore: 400, guidaId: null }, "a 335px dal margine non si muove niente");
  // il verso conta: a parità di numero, si aggancia alla guida del verso giusto
  const orizzontale = aggancia(70, guide, "orizzontale", 8);
  assert.equal(orizzontale.guidaId, "margine-alto", "70 in orizzontale è vicino al margine ALTO, non a quello sinistra");
});

test("155: l'oggetto si aggancia col bordo più vicino alla guida", () => {
  const guide = guideMargine(formato, 6);
  // il bordo destro (1020) è a 5px dal margine destro (1015): si aggancia lui
  const quasiDentro = agganciaOggetto({ x: 620, y: 100, larghezza: 400, altezza: 200 }, guide, 8);
  assert.equal(quasiDentro.x, 615, "l'oggetto si sposta di 5px: il bordo destro va SUL margine");
  assert.deepEqual(quasiDentro.guideSeguite, ["margine-destra"]);
  // al centro del foglio nessuna guida attira
  const tranquillo = agganciaOggetto({ x: 400, y: 400, larghezza: 200, altezza: 200 }, guide, 8);
  assert.equal(tranquillo.x, 400);
  assert.deepEqual(tranquillo.guideSeguite, []);
});

test("155: il componente si aggiorna in UN posto solo e ogni istanza segue", () => {
  const v1 = creaComponente("Badge prezzo", [
    { id: "pillola", tipo: "forma", dx: 0, dy: 0, larghezza: 180, altezza: 60 },
    { id: "prezzo", tipo: "corpo", dx: 12, dy: 16, larghezza: 156, altezza: 28, testo: "9,99 €", dimensioneFont: 20 },
  ]);
  const inAlto = istanzia(v1, 100, 100);
  const inBasso = istanzia(v1, 100, 800, { prezzo: "5,99 €" });

  const comeV1 = risolvi(inAlto, v1);
  assert.equal(comeV1.versione, 1);
  assert.equal(comeV1.oggetti.length, 2);
  assert.equal(comeV1.oggetti[1]!.testo, "9,99 €");

  // cambia la definizione UNA volta…
  const v2 = aggiornaComponente(v1, [
    { id: "pillola", tipo: "forma", dx: 0, dy: 0, larghezza: 220, altezza: 72 },
    { id: "prezzo", tipo: "corpo", dx: 14, dy: 20, larghezza: 192, altezza: 32, testo: "9,99 €", dimensioneFont: 24 },
    { id: "sotto", tipo: "sottotitolo", dx: 0, dy: 76, larghezza: 220, altezza: 20, testo: "al mese" },
  ]);
  assert.equal(v2.versione, 2);
  assert.equal(v1.versione, 1, "la vecchia definizione non si muta: l'aggiornamento è reversibile");

  // …e TUTTE le istanze vedono il pezzo nuovo, senza che nessuno le tocchi
  const nuovaAlto = risolvi(inAlto, v2);
  const nuovaBasso = risolvi(inBasso, v2);
  assert.equal(nuovaAlto.oggetti.length, 3, "il terzo pezzo è comparso anche nell'istanza in alto");
  assert.equal(nuovaAlto.oggetti[0]!.larghezza, 220);
  assert.equal(nuovaBasso.oggetti.length, 3);
  // l'override di chi ha personalizzato resta SUO attraverso l'aggiornamento
  assert.equal(nuovaBasso.oggetti[1]!.testo, "5,99 €");
  assert.equal(nuovaAlto.oggetti[1]!.testo, "9,99 €");
  // e l'ancora dell'istanza decide dove sta, non la definizione
  assert.equal(nuovaBasso.oggetti[0]!.y, 800);
});

test("155: un'istanza non si risolve contro il componente sbagliato", () => {
  const a = creaComponente("Alpha", [{ id: "p", tipo: "forma", dx: 0, dy: 0, larghezza: 10, altezza: 10 }]);
  const b = creaComponente("Beta", [{ id: "p", tipo: "forma", dx: 0, dy: 0, larghezza: 10, altezza: 10 }]);
  const diA = istanzia(a, 0, 0);
  assert.throws(() => risolvi(diA, b), /non è di questo componente/);
});
