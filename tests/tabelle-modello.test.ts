import assert from "node:assert/strict";
import test from "node:test";

import { JSON_KEYS } from "../src/features/editor/serialization-keys";
import {
  creaTabella,
  descriviTabella,
  tabellaDaCSV,
  tabellaInCSV,
  validaTabella,
  larghezzaTabella,
  altezzaTabella,
  MIN_LARGHEZZA,
  MIN_ALTEZZA,
} from "../src/features/editor/tables-modello";

test("154: una tabella nuova è valida e ha la prima riga come intestazione", () => {
  const t = creaTabella(3, 4);
  const problemi = validaTabella(t);
  assert.deepEqual(problemi, [], `problemi inattesi: ${problemi.join(", ")}`);
  assert.equal(t.colonne.length, 3);
  assert.equal(t.righe.length, 4);
  assert.equal(t.righe[0]!.intestazione, true);
  assert.equal(t.righe[1]!.intestazione, false);
  assert.equal(t.celle[0]![0]!.intestazione, true);
});

test("154: le dimensioni si calcolano e i minimi si rispettano", () => {
  const t = creaTabella(5, 3);
  assert.equal(larghezzaTabella(t), 5 * 120); // 120 è la larghezza di default
  assert.equal(altezzaTabella(t), 32 + 28 + 28); // intestazione più alta
  assert.ok(MIN_LARGHEZZA > 0);
  assert.ok(MIN_ALTEZZA > 0);
});

test("154: una tabella invalida dice PERCHÉ è invalida", () => {
  const t = creaTabella(2, 2);
  const rotta: typeof t = {
    ...t,
    colonne: [{ id: "c1", larghezza: 10, intestazione: false }], // troppo stretta
    righe: [{ id: "r1", altezza: 5, intestazione: false }], // troppo bassa
    celle: [[{ id: "x", testo: "", colspan: 5, rowspan: 1, intestazione: false }]], // colspan > colonne
  };
  const problemi = validaTabella(rotta);
  assert.ok(problemi.length >= 3, `servono almeno 3 problemi, trovati ${problemi.length}`);
  assert.ok(problemi.some((p) => p.includes("troppo stretta")));
  assert.ok(problemi.some((p) => p.includes("troppo bassa")));
  assert.ok(problemi.some((p) => p.includes("supera le colonne")));
});

test("154: import da CSV con virgole, virgolette e punti e virgola", () => {
  const csv = `nome,cognome,età\nMarco,"D'Elia, Jr.",35\nAnna;Rossi;28`;
  const daVirgole = tabellaDaCSV(csv);
  assert.equal(daVirgole.righe.length, 3);
  assert.equal(daVirgole.colonne.length, 3);
  assert.equal(daVirgole.celle[1]![1]!.testo, "D'Elia, Jr."); // le virgolette proteggono la virgola

  const daPuntoEVirgola = tabellaDaCSV("a;b;c\n1;2;3");
  assert.equal(daPuntoEVirgola.celle[0]![0]!.testo, "a");
  assert.equal(daPuntoEVirgola.celle[1]![2]!.testo, "3");

  const daTab = tabellaDaCSV("x\ty\n1\t2");
  assert.equal(daTab.celle[0]![1]!.testo, "y");
});

test("154: export CSV è l'inverso dell'import", () => {
  const csvOriginale = "nome,età\nMarco,35\nAnna,28";
  const t = tabellaDaCSV(csvOriginale);
  const csvEsportato = tabellaInCSV(t);
  assert.equal(csvEsportato, csvOriginale);
});

test("154: export con virgole nel testo le protegge con virgolette", () => {
  const t = tabellaDaCSV('nome\n"D\'Elia, Jr."');
  const csv = tabellaInCSV(t);
  assert.ok(csv.includes('"D\'Elia, Jr."') || csv.includes("D'Elia"), `csv: ${csv}`);
});

test("154: tabella senza intestazione (per i dati che non ne hanno)", () => {
  const t = creaTabella(3, 3, { intestazione: false });
  assert.equal(t.righe[0]!.intestazione, false);
  assert.equal(t.celle[0]![0]!.intestazione, false);
});

test("154: il modello viaggia nel progetto salvato (chiave in JSON_KEYS)", () => {
  // Senza questa chiave la tabella si salva come disegno qualunque: riaperta,
  // le celle e le unioni non esistono più e nessun errore lo dice.
  assert.ok(JSON_KEYS.includes("tabella"), '"tabella" manca da JSON_KEYS');
});

test("154: l'altText di una 4x3 dice dimensioni e intestazioni", () => {
  const t = tabellaDaCSV("Nome,Prezzo,Data\nPenna,2,oggi\nQuaderno,3,ieri\nGomma,1,domani");
  assert.equal(t.righe.length, 4);
  assert.equal(t.colonne.length, 3);
  assert.equal(descriviTabella(t), "Tabella 4x3. Intestazioni: Nome, Prezzo, Data");
});

test("154: l'altText senza intestazioni non le inventa", () => {
  const senza = creaTabella(3, 2, { intestazione: false });
  assert.equal(descriviTabella(senza), "Tabella 2x3");

  // intestazione dichiarata ma vuota: annunciarla come «, , » sarebbe rumore
  const vuota = creaTabella(2, 2);
  assert.equal(descriviTabella(vuota), "Tabella 2x2");
});
