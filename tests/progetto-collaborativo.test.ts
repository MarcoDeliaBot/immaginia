import assert from "node:assert/strict";
import test from "node:test";

import {
  CAMPO_CREA,
  CAMPO_ELIMINA,
  CAMPO_ORDINA,
  PROGETTO_VUOTO,
  applicaProgetto,
  daOperazioniProgetto,
  diffFoto,
  eVivo,
  fondiProgetto,
  oggettiVivi,
  prossimoClock,
  puoScrivereProgetto,
  vistaOggetto,
} from "../src/features/editor/utils/progetto-collaborativo";
import type { OperazioneProgetto } from "../src/features/editor/utils/progetto-collaborativo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 134 — le prove di convergenza, fotocopiate dalle 5/5 del libro
// (tests/libro-collaborativo.test.ts) e portate agli oggetti del canvas.
// Le domande sono le stesse: i permessi respinti alla fonte, la convergenza
// in qualunque ordine, lo spareggio senza moneta, la riconnessione che non
// perde, l'idempotenza. In più: i campi speciali (crea/elimina/ordina) e la
// granularità per campo che salva il lavoro di tutti e due.
// ─────────────────────────────────────────────────────────────────────────────

const ruoli = {
  anna: "owner",
  bruno: "editor",
  carla: "commenter",
  dario: "approver",
} as const;

let n = 0;
const op = (
  autore: string,
  clock: number,
  oggetto: string,
  campo: string,
  valore: unknown,
): OperazioneProgetto => ({ id: "op-" + ++n, autore, clock, oggetto, campo, valore });

const statoDi = daOperazioniProgetto;

test("134: i permessi — chi guarda non scrive, e l'operazione respinta non entra nella storia", () => {
  assert.equal(puoScrivereProgetto("owner"), true);
  assert.equal(puoScrivereProgetto("editor"), true);
  assert.equal(puoScrivereProgetto("commenter"), false);
  assert.equal(puoScrivereProgetto("approver"), false, "l'approver approva, non tocca il canvas");
  assert.equal(puoScrivereProgetto(null), false);

  const stato = applicaProgetto(
    PROGETTO_VUOTO,
    op("carla", 99, "ret-1", CAMPO_CREA, { type: "rect" }),
    ruoli,
  );
  assert.equal(stato.operazioni.length, 0, "l'operazione respinta non entra nemmeno nella storia");
  assert.equal(eVivo(stato, "ret-1"), false);
  const diDario = applicaProgetto(
    PROGETTO_VUOTO,
    op("dario", 99, "ret-1", CAMPO_CREA, { type: "rect" }),
    ruoli,
  );
  assert.equal(diDario.operazioni.length, 0, "nemmeno l'approver entra nella storia");
  const diBruno = applicaProgetto(
    PROGETTO_VUOTO,
    op("bruno", 1, "ret-1", CAMPO_CREA, { type: "rect" }),
    ruoli,
  );
  assert.equal(eVivo(diBruno, "ret-1"), true, "l'editor invece scrive");
});

test("134: uno sposta e uno colora LO STESSO oggetto — sopravvivono tutte e due", () => {
  const diAnna = [
    op("anna", 1, "ret-1", CAMPO_CREA, { type: "rect" }),
    op("anna", 2, "ret-1", "left", 320),
    op("anna", 2, "ret-1", "top", 40),
  ];
  const diBruno = [op("bruno", 2, "ret-1", "fill", "#c0ffee")];
  const ab = fondiProgetto(statoDi(diAnna), statoDi(diBruno));
  const ba = fondiProgetto(statoDi(diBruno), statoDi(diAnna));
  assert.deepEqual(ab, ba, "fondi(a,b) = fondi(b,a): l'ordine non decide");
  const vista = vistaOggetto(ab, "ret-1")!;
  assert.equal(vista.campi.left, 320, "lo spostamento di anna c'è");
  assert.equal(vista.campi.fill, "#c0ffee", "e il colore di bruno pure: granularità per campo");
});

test("134: il conflitto sullo STESSO campo si spareggia dall'autore, non dal caso", () => {
  const pari = [
    op("bruno", 5, "ret-1", "fill", "versione di bruno"),
    op("anna", 5, "ret-1", "fill", "versione di anna"),
    op("anna", 1, "ret-1", CAMPO_CREA, { type: "rect" }),
  ];
  const stato = statoDi(pari);
  assert.equal(
    vistaOggetto(stato, "ret-1")!.campi.fill,
    "versione di anna",
    "a clock pari vince il nome che viene prima",
  );
  const alContrario = statoDi([...pari].reverse());
  assert.deepEqual(stato, alContrario, "e converge anche se le storie arrivano al contrario");
});

test("134: la riconnessione non perde niente — l'unione tiene TUTTO", () => {
  const condivise = [
    op("anna", 1, "ret-1", CAMPO_CREA, { type: "rect" }),
    op("bruno", 2, "ret-1", "left", 10),
  ];
  const sincronizzate = statoDi(condivise);
  // bruno va offline, anna continua a lavorare
  const annaAvanti = applicaProgetto(sincronizzate, op("anna", 3, "ret-1", "top", 99), ruoli);
  // bruno torna con il suo stato VECCHIO e una sua operazione nuova
  const brunoOffline = applicaProgetto(sincronizzate, op("bruno", 3, "ret-1", "angle", 45), ruoli);
  const fuse = fondiProgetto(annaAvanti, brunoOffline);
  assert.equal(fuse.operazioni.length, 4, "nessuna operazione buttata");
  assert.deepEqual(fuse, fondiProgetto(brunoOffline, annaAvanti));
  const vista = vistaOggetto(fuse, "ret-1")!;
  assert.equal(vista.campi.top, 99);
  assert.equal(vista.campi.angle, 45);
});

test("134: la fusione è idempotente — rifonderla non cambia niente", () => {
  const a = statoDi([op("anna", 1, "ret-1", CAMPO_CREA, { type: "rect" })]);
  const b = statoDi([op("bruno", 1, "ret-1", "fill", "#123456")]);
  const una = fondiProgetto(a, b);
  const due = fondiProgetto(una, b);
  assert.deepEqual(una, due, "fondere due volte la stessa storia non aggiunge e non toglie");
});

test("134: crea/elimina — fra la vita e la morte vince (clock, autore), deterministico", () => {
  const nascita = op("anna", 1, "ret-1", CAMPO_CREA, { type: "rect" });
  const morte = op("bruno", 2, "ret-1", CAMPO_ELIMINA, true);
  const spento = statoDi([nascita, morte]);
  assert.equal(eVivo(spento, "ret-1"), false, "l'eliminazione più forte spegne");
  assert.equal(vistaOggetto(spento, "ret-1"), null);
  // una ri-creazione con clock più alto riaccende l'oggetto
  const rinascita = op("anna", 3, "ret-1", CAMPO_CREA, { type: "rect", fill: "red" });
  const riacceso = statoDi([nascita, morte, rinascita]);
  assert.equal(eVivo(riacceso, "ret-1"), true, "la creazione più forte riaccende");
  // e le due sessioni leggono la stessa vita in qualunque ordine
  assert.deepEqual(riacceso, statoDi([rinascita, nascita, morte]));
});

test("134: l'ordine dei piani è un campo come gli altri, e la lista dei vivi lo rispetta", () => {
  const stato = statoDi([
    op("anna", 1, "sfondo", CAMPO_CREA, { type: "rect" }),
    op("anna", 1, "scritta", CAMPO_CREA, { type: "textbox" }),
    op("anna", 2, "sfondo", CAMPO_ORDINA, 0),
    op("bruno", 2, "scritta", CAMPO_ORDINA, 1),
  ]);
  assert.deepEqual(oggettiVivi(stato), ["sfondo", "scritta"]);
  assert.equal(vistaOggetto(stato, "scritta")!.ordine, 1);
});

test("134: il diff fra due fotografie — nascita, campo cambiato, piano, morte", () => {
  const prima = {
    "obj_a": { campi: { type: "rect", left: 10, fill: "#111111" }, indice: 0 },
    "obj_b": { campi: { type: "textbox", text: "ciao" }, indice: 1 },
  };
  const dopo = {
    "obj_a": { campi: { type: "rect", left: 99, fill: "#111111" }, indice: 1 },
    "obj_c": { campi: { type: "circle", radius: 5 }, indice: 0 },
  };
  const cambi = diffFoto(prima, dopo);
  const per = (oggetto: string, campo: string) =>
    cambi.find((c) => c.oggetto === oggetto && c.campo === campo);
  assert.equal(per("obj_a", "left")!.valore, 99, "il campo cambiato produce l'operazione sul campo");
  assert.equal(per("obj_a", "fill"), undefined, "il campo IMMUTATO non produce niente");
  assert.equal(per("obj_a", CAMPO_ORDINA)!.valore, 1, "il piano cambiato produce `ordina`");
  assert.deepEqual(per("obj_c", CAMPO_CREA)!.valore, { type: "circle", radius: 5 }, "chi appare nasce");
  assert.equal(per("obj_b", CAMPO_ELIMINA)!.valore, true, "chi sparisce muore");
  assert.equal(diffFoto(dopo, dopo).length, 0, "due fotografie uguali: nessun cambio");
});

test("134: il prossimo clock supera tutto ciò che la sessione ha visto", () => {
  assert.equal(prossimoClock(PROGETTO_VUOTO), 1);
  const stato = statoDi([
    op("anna", 1, "ret-1", CAMPO_CREA, {}),
    op("bruno", 7, "ret-1", "left", 5),
  ]);
  assert.equal(prossimoClock(stato), 8, "chi ha visto di più scrive più forte");
});
