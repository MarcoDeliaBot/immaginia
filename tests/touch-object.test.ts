// Prove di INDICARE L'OGGETTO COL DITO (29/7, ultimo passo della voce 2i).
//
// Si prova la parte che ha una regola — il giudizio sulla selezione e il nome
// del livello — e non il disegno sul canvas: quello si verifica nel browser
// (`e2e/smoke-tocca-oggetto.mjs`), perche' e' li' che si vede se succede
// qualcosa.
//
// Le due guardie esistono per un motivo preciso, e senza di loro la funzione
// farebbe piu' danni che altro: una selezione da tre pixel diventa un livello
// che nel pannello sembra un guasto, e una che prende quasi tutta la foto la
// svuota lasciando uno sfondo ricostruito dal niente.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  FRAZIONE_MASSIMA,
  FRAZIONE_MINIMA,
  giudicaSelezione,
  prossimaEtichetta,
} from "../src/features/editor/utils/editor-touch-object";

const TOTALE = 100_000;

test("una selezione normale passa", () => {
  const g = giudicaSelezione(TOTALE * 0.2, TOTALE);
  assert.equal(g.ok, true);
  assert.equal(g.motivo, undefined);
});

test("zero pixel: non c'e' niente da fare, e si dice", () => {
  const g = giudicaSelezione(0, TOTALE);
  assert.equal(g.ok, false);
  assert.equal(g.motivo, "niente-da-fare");
});

test("una briciola non diventa un livello", () => {
  const g = giudicaSelezione(Math.floor(TOTALE * (FRAZIONE_MINIMA / 2)), TOTALE);
  assert.equal(g.ok, false);
  assert.equal(g.motivo, "troppo-piccolo");
});

test("quasi tutta la foto non e' un oggetto", () => {
  // Toccare il cielo di una foto di cielo: «staccare l'oggetto» svuoterebbe
  // l'immagine. Meglio un rifiuto che spiega che un livello inservibile.
  const g = giudicaSelezione(Math.floor(TOTALE * 0.95), TOTALE);
  assert.equal(g.ok, false);
  assert.equal(g.motivo, "quasi-tutto");
});

test("ai confini esatti si passa: le soglie sono ESCLUSIVE", () => {
  // Sui confini si accetta. Se un giorno diventassero inclusive, una selezione
  // esattamente allo 0,3% verrebbe rifiutata senza che nessuno lo abbia deciso.
  assert.equal(giudicaSelezione(TOTALE * FRAZIONE_MINIMA, TOTALE).ok, true);
  assert.equal(giudicaSelezione(TOTALE * FRAZIONE_MASSIMA, TOTALE).ok, true);
});

test("le due soglie sono i numeri dichiarati, e restano provati", () => {
  assert.equal(FRAZIONE_MINIMA, 0.003);
  assert.equal(FRAZIONE_MASSIMA, 0.9);
});

test("un'immagine illeggibile non fa dividere per zero", () => {
  const g = giudicaSelezione(10, 0);
  assert.equal(g.ok, false);
  assert.equal(g.motivo, "non-leggibile");
  assert.equal(Number.isFinite(g.frazione), true);
});

test("la frazione si riporta sempre: serve a spiegare il rifiuto", () => {
  assert.equal(giudicaSelezione(25_000, 100_000).frazione, 0.25);
});

// ── IL NOME DEL LIVELLO ──────────────────────────────────────────────────────

test("il primo oggetto si chiama «Oggetto 1»", () => {
  assert.equal(prossimaEtichetta([]), "Oggetto 1");
  assert.equal(prossimaEtichetta(["Sfondo (ricostruito)"]), "Oggetto 1");
});

test("il secondo non si chiama come il primo", () => {
  // Tre livelli chiamati tutti «Soggetto» sono tre righe che non si
  // distinguono nel pannello Livelli: e' il difetto delle sette icone grigie,
  // in un altro posto.
  assert.equal(prossimaEtichetta(["Oggetto 1"]), "Oggetto 2");
  assert.equal(prossimaEtichetta(["Oggetto 1", "Oggetto 2"]), "Oggetto 3");
});

test("si conta il MASSIMO, non quanti sono: cancellarne uno non crea un doppione", () => {
  // Con «Oggetto 1» cancellato, contando gli elementi si tornerebbe a
  // «Oggetto 2» — che esiste gia'.
  assert.equal(prossimaEtichetta(["Oggetto 2", "Oggetto 5"]), "Oggetto 6");
});

test("un «Soggetto» del pulsante grande conta come il primo", () => {
  // Chi ha gia' scomposto con BiRefNet ha un livello «Soggetto»: il tocco
  // successivo deve chiamarsi «Oggetto 2», non «Oggetto 1».
  assert.equal(prossimaEtichetta(["Sfondo (ricostruito)", "Soggetto"]), "Oggetto 2");
});

test("le etichette sporche non fanno sbagliare il conto", () => {
  assert.equal(
    prossimaEtichetta(["", "  Oggetto 3  ", "Oggetto", "Oggetto x", "Testo 9"]),
    "Oggetto 4",
  );
});
