import assert from "node:assert/strict";
import test from "node:test";

import {
  LIBRO_VUOTO,
  applica,
  daOperazioni,
  fondi,
  puoScrivere,
  vista,
} from "../src/features/editor/utils/libro-collaborativo";
import type { Libro, OperazioneLibro } from "../src/features/editor/utils/libro-collaborativo";

const ruoli = { anna: "autore", bruno: "editore", carla: "lettore" } as const;

let n = 0;
const op = (
  autore: string,
  clock: number,
  pagina: string,
  campo: OperazioneLibro["campo"],
  valore: string | readonly string[],
): OperazioneLibro => ({ id: "op-" + ++n, autore, clock, pagina, campo, valore });

const statoDi = daOperazioni;

test("151: i permessi — il lettore non scrive, l'editore non tocca i titoli", () => {
  assert.equal(puoScrivere("autore", "titolo"), true);
  assert.equal(puoScrivere("editore", "testo"), true);
  assert.equal(puoScrivere("editore", "titolo"), false);
  assert.equal(puoScrivere("lettore", "testo"), false);

  const libro = applica(LIBRO_VUOTO, op("carla", 99, "p1", "testo", "scrive la lettrice"), ruoli);
  assert.equal(vista(libro, "p1"), null, "l'operazione respinta non entra nemmeno nella storia");
  const conTitolo = applica(libro, op("bruno", 1, "p1", "titolo", "titolo di bruno"), ruoli);
  assert.equal(vista(conTitolo, "p1"), null, "l'editore non può intestare la pagina");
  const conTesto = applica(libro, op("bruno", 1, "p1", "testo", "testo di bruno"), ruoli);
  assert.equal(vista(conTesto, "p1")!.testo, "testo di bruno");
});

test("151: due sessioni convergono, qualunque sia l'ordine di fusione", () => {
  const diAnna = [
    op("anna", 1, "copertina", "titolo", "Il nostro viaggio"),
    op("anna", 2, "p1", "testo", "Primo giorno"),
  ];
  const diBruno = [
    op("bruno", 3, "p1", "testo", "Primo giorno (ritoccato)"),
    op("bruno", 2, "p1", "immagini", ["foto-mare.jpg"]),
  ];
  const ab = fondi(statoDi(diAnna), statoDi(diBruno));
  const ba = fondi(statoDi(diBruno), statoDi(diAnna));
  assert.deepEqual(ab, ba, "fondi(a,b) = fondi(b,a): l'ordine non decide");
  assert.equal(vista(ab, "copertina")!.titolo, "Il nostro viaggio");
  assert.equal(vista(ab, "p1")!.testo, "Primo giorno (ritoccato)", "il clock 3 di bruno batte il clock 2 di anna");
  assert.deepEqual(vista(ab, "p1")!.immagini, ["foto-mare.jpg"]);
});

test("151: il conflitto alla pari si spareggia DALL'AUTORE, non dal caso", () => {
  const pari = [
    op("bruno", 5, "p1", "testo", "versione di bruno"),
    op("anna", 5, "p1", "testo", "versione di anna"),
  ];
  const libro = statoDi(pari);
  assert.equal(vista(libro, "p1")!.testo, "versione di anna", "a clock pari vince il nome che viene prima");
  // e converge anche se le storie arrivano in ordine contrario
  const alContrario = statoDi([...pari].reverse());
  assert.deepEqual(libro, alContrario);
});

test("151: la riconnessione non perde niente — l'unione tiene TUTTO", () => {
  const condivise = [
    op("anna", 1, "p1", "titolo", "Capitolo"),
    op("bruno", 1, "p1", "testo", "c'era una volta"),
  ];
  const sincronizzate = statoDi(condivise);
  // bruno va offline, anna continua a scrivere
  const annaAvanti = applica(sincronizzate, op("anna", 2, "p2", "testo", "e poi ancora"), ruoli);
  // bruno torna con il suo stato VECCHIO e una sua operazione nuova
  const brunoOffline = applica(sincronizzate, op("bruno", 2, "p2", "testo", "la sua versione"), ruoli);
  const fuse = fondi(annaAvanti, brunoOffline);
  // tutto quello scritto da entrambi è ancora nella storia
  assert.equal(fuse.operazioni.length, 4, "nessuna operazione buttata");
  // e il risultato è lo stesso che fondendo al contrario
  assert.deepEqual(fuse, fondi(brunoOffline, annaAvanti));
  const p2 = vista(fuse, "p2")!;
  assert.equal(p2.testo.length > 0, true);
});

test("151: la fusione è idempotente — rifonderla non cambia niente", () => {
  const a = statoDi([op("anna", 1, "p1", "titolo", "T")]);
  const b = statoDi([op("bruno", 1, "p1", "testo", "x")]);
  const una = fondi(a, b);
  const due = fondi(una, b);
  assert.deepEqual(una, due, "fondere due volte la stessa storia non aggiunge e non toglie");
});
