import assert from "node:assert/strict";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — LE PROVE DELLE OPERAZIONI (terza tranche).
//
// La domanda che queste prove fanno non è «la funzione torna qualcosa»: è
// «dopo l'operazione la tabella è ancora una tabella?». Ogni prova finisce
// controllando che `validaTabella` non abbia niente da dire e che la griglia
// sia PIENA — nessuna posizione scoperta, nessuna coperta due volte. È lì che
// si nascondono i difetti delle unioni, e si vedono solo contando.
// ─────────────────────────────────────────────────────────────────────────────

import {
  ancoreTabella,
  creaTabella,
  validaTabella,
  type TabellaV1,
} from "../src/features/editor/tables-modello";
import {
  aggiungiColonna,
  aggiungiRiga,
  allineaColonna,
  altezzaRiga,
  ancoraIn,
  dividi,
  eliminaColonna,
  eliminaRiga,
  haUnioni,
  impostaIntestazioneColonna,
  impostaIntestazioneRiga,
  impostaTesto,
  larghezzaColonna,
  unisciDestra,
  unisciSotto,
} from "../src/features/editor/tables-operazioni";

/** La griglia è coperta UNA volta sola, tutta. È l'invariante di ogni operazione. */
const grigliaSana = (t: TabellaV1, dove: string) => {
  const conta = t.righe.map(() => t.colonne.map(() => 0));
  for (const a of ancoreTabella(t))
    for (let r = a.riga; r < a.riga + a.rowspan; r++)
      for (let c = a.colonna; c < a.colonna + a.colspan; c++) conta[r]![c]! += 1;
  for (let r = 0; r < t.righe.length; r++)
    for (let c = 0; c < t.colonne.length; c++)
      assert.equal(conta[r]![c], 1, `${dove}: la posizione ${r},${c} è coperta ${conta[r]![c]} volte`);
  assert.deepEqual(validaTabella(t), [], `${dove}: tabella non valida`);
};

/** Il testo scritto in ogni cella: «r,c» — così si vede se qualcosa si sposta. */
const numerata = (righe: number, colonne: number): TabellaV1 => {
  let t = creaTabella(colonne, righe);
  for (let r = 0; r < righe; r++)
    for (let c = 0; c < colonne; c++) t = impostaTesto(t, r, c, `${r},${c}`);
  return t;
};

test("154: il controllo positivo — una tabella appena creata è sana", () => {
  grigliaSana(creaTabella(4, 3), "creaTabella");
  // ⚠️ E la sonda deve saper vedere: una griglia rotta a mano DEVE fallire.
  const rotta = creaTabella(3, 2);
  const buca: TabellaV1 = { ...rotta, celle: [rotta.celle[0]!.slice(0, 1), rotta.celle[1]!] };
  const coperte = ancoreTabella(buca).reduce((n, a) => n + a.colspan * a.rowspan, 0);
  assert.ok(coperte < 6, "la sonda non vede i buchi: è rotta");
});

test("154: si aggiunge una riga e le celle non si spostano", () => {
  const t = numerata(3, 3);
  const dopo = aggiungiRiga(t, 0);
  assert.equal(dopo.righe.length, 4);
  grigliaSana(dopo, "aggiungiRiga");
  assert.equal(ancoraIn(dopo, 0, 0)!.testo, "0,0");
  assert.equal(ancoraIn(dopo, 1, 0)!.testo, "", "la riga nuova nasce vuota");
  assert.equal(ancoraIn(dopo, 2, 2)!.testo, "1,2", "le righe sotto sono scivolate giù intere");
});

test("154: si aggiunge una colonna e le celle non si spostano", () => {
  const t = numerata(3, 3);
  const dopo = aggiungiColonna(t, 1);
  assert.equal(dopo.colonne.length, 4);
  grigliaSana(dopo, "aggiungiColonna");
  assert.equal(ancoraIn(dopo, 1, 1)!.testo, "1,1");
  assert.equal(ancoraIn(dopo, 1, 2)!.testo, "", "la colonna nuova nasce vuota");
  assert.equal(ancoraIn(dopo, 1, 3)!.testo, "1,2");
});

test("154: si tolgono righe e colonne, ma mai l'ultima", () => {
  const t = numerata(3, 3);
  const senzaRiga = eliminaRiga(t, 1);
  assert.equal(senzaRiga.righe.length, 2);
  assert.equal(ancoraIn(senzaRiga, 1, 0)!.testo, "2,0");
  grigliaSana(senzaRiga, "eliminaRiga");

  const senzaColonna = eliminaColonna(t, 0);
  assert.equal(senzaColonna.colonne.length, 2);
  assert.equal(ancoraIn(senzaColonna, 0, 0)!.testo, "0,1");
  grigliaSana(senzaColonna, "eliminaColonna");

  const minima = creaTabella(1, 1);
  assert.equal(eliminaRiga(minima, 0), minima, "l'ultima riga non si toglie");
  assert.equal(eliminaColonna(minima, 0), minima, "l'ultima colonna non si toglie");
});

test("154: togliendo la prima riga l'intestazione passa a quella dopo", () => {
  const t = numerata(3, 3);
  assert.equal(t.righe[0]!.intestazione, true);
  const dopo = eliminaRiga(t, 0);
  assert.equal(dopo.righe[0]!.intestazione, true, "la tabella resterebbe muta al lettore di schermo");
  assert.equal(ancoraIn(dopo, 0, 0)!.intestazione, true, "e la marcatura deve stare anche sulla cella");
  grigliaSana(dopo, "eliminaRiga(0)");
});

test("154: unione a destra — una cella sola, i due testi conservati", () => {
  const t = numerata(3, 3);
  const unita = unisciDestra(t, 1, 0);
  grigliaSana(unita, "unisciDestra");
  const a = ancoraIn(unita, 1, 0)!;
  assert.equal(a.colspan, 2);
  assert.equal(a.testo, "1,0 1,1", "un testo buttato è un dato perso");
  assert.equal(ancoraIn(unita, 1, 1)!.id, a.id, "la posizione coperta risponde con l'ancora");
  assert.equal(unita.celle[1]!.length, 2, "la riga ha una cella in meno");
  assert.ok(haUnioni(unita));
});

test("154: unione verso il basso e divisione che rimette le celle vuote", () => {
  const t = numerata(3, 3);
  const unita = unisciSotto(t, 0, 2);
  grigliaSana(unita, "unisciSotto");
  assert.equal(ancoraIn(unita, 0, 2)!.rowspan, 2);
  assert.equal(ancoraIn(unita, 1, 2)!.testo, "0,2 1,2");

  const divisa = dividi(unita, 1, 2);
  grigliaSana(divisa, "dividi");
  assert.equal(ancoraIn(divisa, 0, 2)!.rowspan, 1);
  assert.equal(ancoraIn(divisa, 1, 2)!.testo, "", "la posizione liberata è una cella vuota vera");
  assert.equal(haUnioni(divisa), false);
});

test("154: un'unione che non si può fare NON rompe la tabella", () => {
  const t = numerata(2, 2);
  const bordo = unisciDestra(t, 0, 1); // non c'è nessuna vicina a destra
  assert.equal(bordo, t, "senza vicina si torna la stessa tabella");
  const sotto = unisciSotto(t, 1, 0); // non c'è nessuna riga sotto
  assert.equal(sotto, t);
  const altezze = unisciDestra(unisciSotto(t, 0, 0), 0, 0);
  grigliaSana(altezze, "unione incompatibile");
});

test("154: aggiungere una riga ALLUNGA l'unione che la attraversa", () => {
  const t = numerata(3, 3);
  const unita = unisciSotto(t, 0, 0); // copre le righe 0 e 1 della colonna 0
  const dopo = aggiungiRiga(unita, 0); // la riga nuova cade DENTRO l'unione
  grigliaSana(dopo, "aggiungiRiga dentro un'unione");
  assert.equal(ancoraIn(dopo, 0, 0)!.rowspan, 3, "l'unione si spezzava in due");
});

test("154: togliere una colonna dentro un'unione la accorcia invece di bucarla", () => {
  const t = numerata(3, 3);
  const unita = unisciDestra(t, 1, 0); // colonne 0 e 1 della riga 1
  const dopo = eliminaColonna(unita, 1);
  grigliaSana(dopo, "eliminaColonna dentro un'unione");
  assert.equal(ancoraIn(dopo, 1, 0)!.colspan, 1);
  assert.equal(dopo.colonne.length, 2);
});

test("154: l'allineamento si dà a tutta la colonna, ed è quello che serve ai numeri", () => {
  const t = numerata(3, 3);
  const dopo = allineaColonna(t, 2, "destra");
  grigliaSana(dopo, "allineaColonna");
  for (let r = 0; r < 3; r++) assert.equal(ancoraIn(dopo, r, 2)!.allineamento, "destra");
  assert.equal(ancoraIn(dopo, 0, 0)!.allineamento, undefined, "le altre colonne non si toccano");
});

test("154: le intestazioni si accendono su riga E colonna, cella compresa", () => {
  const t = numerata(3, 3);
  const senza = impostaIntestazioneRiga(t, false);
  assert.equal(senza.righe[0]!.intestazione, false);
  assert.equal(ancoraIn(senza, 0, 0)!.intestazione, false, "la cella resterebbe un th muto");

  const conColonna = impostaIntestazioneColonna(t, true);
  grigliaSana(conColonna, "impostaIntestazioneColonna");
  assert.equal(conColonna.colonne[0]!.intestazione, true);
  for (let r = 0; r < 3; r++) assert.equal(ancoraIn(conColonna, r, 0)!.intestazione, true);
  assert.equal(ancoraIn(conColonna, 0, 1)!.intestazione, true, "la prima riga resta intestazione");
  assert.equal(ancoraIn(conColonna, 1, 1)!.intestazione, false);
});

test("154: larghezze e altezze non scendono sotto il leggibile", () => {
  const t = creaTabella(2, 2);
  const stretta = larghezzaColonna(t, 0, 2);
  assert.ok(stretta.colonne[0]!.larghezza >= 24);
  const bassa = altezzaRiga(t, 1, 1);
  assert.ok(bassa.righe[1]!.altezza >= 18);
  assert.deepEqual(validaTabella(stretta), []);
  assert.deepEqual(validaTabella(bassa), []);
});
