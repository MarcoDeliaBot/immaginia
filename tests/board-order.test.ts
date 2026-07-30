// Prove dell'ORDINAMENTO DELLE SCHEDE (30/7).
//
// E' la parte che il trascinamento usa a ogni rilascio, ed e' anche quella che
// si rompe in silenzio: due schede con la stessa posizione non danno errore,
// danno un ordine casuale — che sembra un capriccio dell'interfaccia e non un
// difetto. Per questo si prova qui, dove il caso «cinquanta spostamenti nello
// stesso punto» costa un millisecondo invece di cinquanta trascinamenti.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  COLONNE_INIZIALI,
  DISTANZA_MINIMA,
  PASSO,
  inOrdine,
  posizioneFra,
  posizionePerIndice,
  rinumera,
  serveRinumerare,
} from "../src/features/board/board-order";

const carte = (...pos: number[]) =>
  pos.map((posizione, i) => ({ id: `c${i}`, posizione }));

// ═══ DOVE FINISCE UNA SCHEDA ══════════════════════════════════════════════

test("in una colonna vuota la prima scheda prende un passo intero", () => {
  assert.equal(posizioneFra(undefined, undefined), PASSO);
});

test("in cima e in fondo si scala di un passo, non si dimezza", () => {
  // Se in fondo si dimezzasse, aggiungere mille volte consumerebbe precisione
  // per niente: sotto l'ultima c'e' spazio infinito.
  assert.equal(posizioneFra(1024, undefined), 2048);
  assert.equal(posizioneFra(undefined, 1024), 0);
});

test("in mezzo si prende la meta' esatta", () => {
  assert.equal(posizioneFra(1000, 2000), 1500);
});

test("lasciarla al posto giusto la mette fra i vicini giusti", () => {
  const col = carte(1000, 2000, 3000);
  // Sopra una scheda che sta a 1000 si finisce a -24, non a zero: le posizioni
  // possono essere negative senza che cambi niente — conta solo l'ordine.
  assert.equal(posizionePerIndice(col, 0), 1000 - 1024, "in cima");
  assert.equal(posizionePerIndice(col, 1), 1500, "fra la prima e la seconda");
  assert.equal(posizionePerIndice(col, 2), 2500, "fra la seconda e la terza");
  assert.equal(posizionePerIndice(col, 3), 4024, "in fondo");
});

test("un indice fuori scala non lancia: si aggancia agli estremi", () => {
  // Arriva dal browser, e il browser puo' mandare quello che vuole.
  const col = carte(1000, 2000);
  assert.equal(posizionePerIndice(col, -5), 1000 - 1024);
  assert.equal(posizionePerIndice(col, 99), 3024);
  assert.equal(posizionePerIndice([], 3), PASSO);
});

// ═══ L'ORDINE, ANCHE QUANDO IL DATABASE E' AMBIGUO ════════════════════════

test("a parita' di posizione l'ordine e' stabile, non casuale", () => {
  // Due righe con la stessa posizione possono esistere: due schede aggiunte
  // nello stesso istante da due schede aperte. L'ordine dev'essere comunque
  // SEMPRE lo stesso, altrimenti la colonna si rimescola a ogni caricamento.
  const a = inOrdine([
    { id: "zz", posizione: 100 },
    { id: "aa", posizione: 100 },
  ]);
  assert.deepEqual(a.map((c) => c.id), ["aa", "zz"]);
  const b = inOrdine([
    { id: "aa", posizione: 100 },
    { id: "zz", posizione: 100 },
  ]);
  assert.deepEqual(b.map((c) => c.id), ["aa", "zz"], "stesso ordine da input diverso");
});

// ═══ IL DIFETTO CHE SI ROMPE IN SILENZIO ══════════════════════════════════

test("cinquanta spostamenti nello stesso punto esauriscono lo spazio", () => {
  // La prova che il problema ESISTE. Senza, `serveRinumerare` sarebbe una
  // difesa contro un pericolo raccontato.
  let sotto = 0;
  let sopra = PASSO;
  let passi = 0;
  while (sopra - sotto >= DISTANZA_MINIMA && passi < 500) {
    sopra = posizioneFra(sotto, sopra);
    passi += 1;
  }
  assert.ok(passi < 100, `lo spazio finisce dopo ${passi} spostamenti, non «mai»`);
});

test("l'avvicinamento pericoloso si vede prima che faccia danno", () => {
  assert.equal(serveRinumerare(carte(1000, 2000, 3000)), false);
  assert.equal(serveRinumerare(carte(1000, 1000)), true, "due identiche");
  assert.equal(serveRinumerare(carte(1, 1 + DISTANZA_MINIMA / 2)), true, "troppo vicine");
  assert.equal(serveRinumerare([]), false);
  assert.equal(serveRinumerare(carte(5)), false, "una sola non puo' collidere");
});

test("rinumerare rimette le distanze SENZA cambiare l'ordine", () => {
  const strette = [
    { id: "b", posizione: 1.0000001 },
    { id: "a", posizione: 1 },
    { id: "c", posizione: 9 },
  ];
  const pulite = rinumera(strette);
  assert.deepEqual(pulite.map((c) => c.id), ["a", "b", "c"], "l'ordine e' quello di prima");
  assert.deepEqual(pulite.map((c) => c.posizione), [PASSO, 2 * PASSO, 3 * PASSO]);
  assert.equal(serveRinumerare(pulite), false, "e dopo non serve piu'");
});

// ═══ LA BACHECA NUOVA ═════════════════════════════════════════════════════

test("una bacheca nuova nasce con tre colonne, non vuota", () => {
  // Una bacheca vuota con «aggiungi la prima colonna» e' piu' pulita e molto
  // peggiore: chi la apre deve inventarsi una tassonomia prima di poter fare
  // qualunque cosa.
  assert.equal(COLONNE_INIZIALI.length, 3);
  assert.ok(COLONNE_INIZIALI.every((n) => n.trim().length > 2));
});
