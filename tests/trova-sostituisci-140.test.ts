// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 140 — TROVA E SOSTITUISCI: IL MOTORE PURO.
//
// La prova che vale: sostituire una parola con una più lunga NON deve spostare
// gli stili per carattere — il grassetto resta dove era il grassetto, slittato
// della differenza di lunghezza. Poi maiuscole, parola intera, e il json delle
// pagine (le corrispondenze portano la pagina giusta).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { it } from "node:test";

import {
  contaOccorrenze,
  sostituisciNelTesto,
  testiDalJson,
  type TestoConStili,
} from "../src/features/editor/utils/trova-sostituisci";

const grassetto = { fontWeight: "bold" };
const testoConMondoGrassetto = (): TestoConStili => ({
  text: "Ciao Mondo",
  styles: { "0": { "5": grassetto, "6": grassetto, "7": grassetto, "8": grassetto, "9": grassetto } },
});

it("sostituire Ciao con Buongiorno slitta il grassetto: resta su «Mondo»", () => {
  const t = testoConMondoGrassetto();
  const n = sostituisciNelTesto(t, "Ciao", "Buongiorno", { testo: "Ciao", maiuscole: false, parolaIntera: false });
  assert.equal(n, 1);
  assert.equal(t.text, "Buongiorno Mondo");
  const riga = (t.styles as Record<string, Record<string, unknown>>)["0"];
  for (let i = 0; i < "Buongiorno ".length; i++) {
    assert.equal(riga[String(i)], undefined, `il carattere ${i} non deve essere grassetto`);
  }
  for (let i = 11; i <= 15; i++) {
    assert.deepEqual(riga[String(i)], grassetto, `il grassetto deve restare sul carattere ${i} («Mondo»)`);
  }
});

it("sostituire con una parola PIÙ CORTA tira indietro gli stili", () => {
  const t: TestoConStili = {
    text: "abc-def",
    styles: { "0": { "4": grassetto, "5": grassetto, "6": grassetto } }, // «-def» grassetto
  };
  sostituisciNelTesto(t, "abc", "z", { testo: "abc", maiuscole: false, parolaIntera: false });
  assert.equal(t.text, "z-def");
  const riga = (t.styles as Record<string, Record<string, unknown>>)["0"];
  assert.deepEqual(riga["2"], grassetto, "il grassetto segue «-def» slittato indietro di 2");
});

it("maiuscole on/off e parola intera", () => {
  const t: TestoConStili = { text: "Arte ARTE arte" };
  const op = { testo: "arte", maiuscole: true, parolaIntera: false };
  assert.equal(contaOccorrenze(t.text, "arte", op), 1, "maiuscole on: solo «arte» minuscola");
  const opOff = { testo: "arte", maiuscole: false, parolaIntera: false };
  assert.equal(contaOccorrenze(t.text, "arte", opOff), 3, "maiuscole off: tutte e tre");
  const conPartenza: TestoConStili = { text: "arte partenza" };
  const intera = { testo: "arte", maiuscole: false, parolaIntera: true };
  assert.equal(contaOccorrenze(conPartenza.text, "arte", intera), 1, "parola intera: «partenza» non conta");
  // parola intera sulla sostituzione
  const s: TestoConStili = { text: "arte partenza" };
  sostituisciNelTesto(s, "arte", "ARTE", intera);
  assert.equal(s.text, "ARTE partenza", "«partenza» resta intatta");
});

it("tre pagine nel json: le corrispondenze stanno nella pagina giusta", () => {
  const pagine = [
    { id: "p1", json: JSON.stringify({ objects: [{ type: "textbox", text: "uno due" }] }) },
    { id: "p2", json: JSON.stringify({ objects: [{ type: "textbox", text: "niente qui" }] }) },
    { id: "p3", json: JSON.stringify({ objects: [{ type: "textbox", text: "due di nuovo" }] }) },
  ];
  const perPagina = pagine.map((p) => {
    const letti = testiDalJson(p.json);
    if (!letti) return 0;
    return letti.nodi.reduce((s, nodo) => s + contaOccorrenze(nodo.text, "due", { testo: "due", maiuscole: false, parolaIntera: false }), 0);
  });
  assert.deepEqual(perPagina, [1, 0, 1]);
  // e la mutazione del json arriva davvero nel documento
  const letti = testiDalJson(pagine[0].json);
  sostituisciNelTesto(letti!.nodi[0], "due", "TRE", { testo: "due", maiuscole: false, parolaIntera: false });
  assert.ok(pagine[0].json.includes("uno due"), "prima della riserializzazione il json non cambia");
  const riserializzato = JSON.stringify(letti!.documento);
  assert.ok(riserializzato.includes("uno TRE"), "riserializzando il documento la sostituzione resta");
});

it("la sostituzione non introduce mai un fine riga", () => {
  const t: TestoConStili = { text: "una riga sola" };
  sostituisciNelTesto(t, "riga", "due\nrighe", { testo: "riga", maiuscole: false, parolaIntera: false });
  assert.equal(t.text, "una due righe sola", "il \n nella sostituzione diventa spazio");
});
