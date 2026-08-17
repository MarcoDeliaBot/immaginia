import assert from "node:assert/strict";
import test from "node:test";

import {
  MIN_DIMENSIONE,
  adattaDimensione,
  ricomponi,
  verificaFedelta,
} from "../src/features/editor/utils/traduzione-immagine";
import type { CasellaRilevata } from "../src/features/editor/utils/traduzione-immagine";

const casella = (id: string, testo: string, sovrascritture: Partial<CasellaRilevata> = {}): CasellaRilevata => ({
  id,
  testo,
  box: { x: 10, y: 10, larghezza: 300, altezza: 40 },
  stile: { famiglia: "Inter", dimensione: 24, colore: "#111111", peso: 700, allineamento: "centro" },
  ...sovrascritture,
});

test("156: la fedeltà conta numeri, negazioni e nomi propri", () => {
  assert.deepEqual(verificaFedelta("Solo 9,99 € al mese", "Only 9,99 € per month"), []);
  assert.deepEqual(verificaFedelta("Solo 9,99 € al mese", "Only per month"), [
    { tipo: "numero-mancante", valore: "9,99" },
  ]);
  const negazione = verificaFedelta("Non è un abbonamento", "It is a subscription");
  assert.deepEqual(negazione, [{ tipo: "negazione-persa" }], "perdere il «non» cambia il senso, non lo stile");
  const nome = verificaFedelta("Made with Immaginia Studio", "Fatto con Studio");
  assert.deepEqual(nome, [{ tipo: "nome-mancante", nome: "Immaginia" }]);
});

test("156: una traduzione che mente non entra: la casella mostra l'ORIGINALE", () => {
  const esito = ricomponi(
    [casella("prezzo", "Solo 9,99 € al mese")],
    { prezzo: "Only per month" }, // il prezzo è sparito
  );
  const c = esito.caselle[0]!;
  assert.equal(c.testo, "Solo 9,99 € al mese", "niente di inventato: torna l'originale");
  assert.equal(c.daRivedere, true, "e si dichiara da rivedere");
  assert.equal(c.ripiegata, false);
  assert.equal(c.originale, "Solo 9,99 € al mese");
});

test("156: la casella senza traduzione ripiega all'originale e l'esito lo dice", () => {
  const esito = ricomponi(
    [casella("a", "Benvenuti"), casella("b", "Grazie")],
    { a: "Welcome" },
  );
  assert.equal(esito.caselle[0]!.testo, "Welcome");
  assert.equal(esito.caselle[1]!.testo, "Grazie", "senza traduzione si mostra l'originale");
  assert.equal(esito.caselle[1]!.ripiegata, true);
  assert.equal(esito.incompleta, true, "l'immagine non finge di essere interamente tradotta");
});

test("156: la traduzione buona entra come CASELLA MODIFICABILE, con lo stile suo", () => {
  const esito = ricomponi(
    [casella("titolo", "Grand Opening", {
      box: { x: 40, y: 12, larghezza: 400, altezza: 48 },
      stile: { famiglia: "Playfair", dimensione: 32, colore: "#D9333F", peso: 700, allineamento: "centro" },
    })],
    { titolo: "Grande Apertura" },
  );
  const c = esito.caselle[0]!;
  assert.equal(c.testo, "Grande Apertura");
  assert.equal(c.daRivedere, false);
  assert.equal(c.ripiegata, false);
  assert.equal(c.stile.famiglia, "Playfair", "il font resta quello della scritta originale");
  assert.equal(c.stile.colore, "#D9333F", "e anche il colore");
  assert.deepEqual(c.box, { x: 40, y: 12, larghezza: 400, altezza: 48 }, "la posizione è quella");
});

test("156: il testo che cresce si stringe, ma mai sotto il minimo leggibile", () => {
  const corta = adattaDimensione("Apertura", { x: 0, y: 0, larghezza: 300, altezza: 40 }, 24);
  assert.equal(corta.esito, "entra");
  assert.equal(corta.dimensione, 24);
  const lunga = adattaDimensione("Grande apertura con degustazione gratuita per tutti", { x: 0, y: 0, larghezza: 300, altezza: 60 }, 24);
  assert.equal(lunga.esito, "stringendo");
  assert.ok(lunga.dimensione < 24 && lunga.dimensione >= MIN_DIMENSIONE);
  // e quando nemmeno il minimo basta, lo DICE — non si scende sotto 13
  const chilometrica = adattaDimensione("parola ".repeat(80), { x: 0, y: 0, larghezza: 120, altezza: 20 }, 24);
  assert.equal(chilometrica.esito, "non-entra");
  assert.equal(chilometrica.dimensione, MIN_DIMENSIONE);
});

test("156: la ricomposizione è deterministica", () => {
  const rilevate = [casella("a", "Benvenuti da Marco"), casella("b", "Solo 9,99 €")];
  const traduzioni = { a: "Welcome from Marco", b: "Only 9,99 €" };
  assert.deepEqual(ricomponi(rilevate, traduzioni), ricomponi(rilevate, traduzioni));
});

test("156: la casella da rivedere per lo spazio mantiene la traduzione, ma si dichiara", () => {
  const esito = ricomponi(
    [casella("fitta", "Offerta", {
      box: { x: 0, y: 0, larghezza: 90, altezza: 18 },
      stile: { famiglia: "Inter", dimensione: 16, colore: "#000000", peso: 400, allineamento: "sinistra" },
    })],
    { fitta: "Special offer for everyone today" },
  );
  const c = esito.caselle[0]!;
  assert.equal(c.testo, "Special offer for everyone today", "la traduzione fedele resta: è lo spazio che non basta");
  assert.equal(c.daRivedere, true, "e chi corregge lo sa");
  assert.equal(c.stile.dimensione, MIN_DIMENSIONE);
});
