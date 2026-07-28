import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  KIT_VUOTO,
  MAX_COLORI,
  completezza,
  daRiga,
  kitVuoto,
  normalizzaColore,
  normalizzaKit,
  normalizzaTavolozza,
} from "../src/features/brand/brand-kit";

describe("Brand Kit · i colori", () => {
  it("accetta le forme che una persona incolla davvero", () => {
    assert.equal(normalizzaColore("#FF0000"), "#ff0000");
    assert.equal(normalizzaColore("ff0000"), "#ff0000");
    assert.equal(normalizzaColore("#f00"), "#ff0000");
    assert.equal(normalizzaColore("  #F00  "), "#ff0000");
    // È la forma che esce dal selettore dell'editor: se non la accettassimo,
    // copiare un colore dal proprio disegno al proprio kit non funzionerebbe.
    assert.equal(normalizzaColore("rgb(255, 0, 0)"), "#ff0000");
    assert.equal(normalizzaColore("rgba(255,0,0,0.5)"), "#ff0000");
  });

  it("rifiuta ciò che non è un colore, invece di indovinare", () => {
    assert.equal(normalizzaColore(""), null);
    assert.equal(normalizzaColore("rosso"), null);
    assert.equal(normalizzaColore("#12345"), null);
    assert.equal(normalizzaColore("#ggg"), null);
    // Fuori scala NON si aggiusta in silenzio: `rgb(300,0,0)` non è un rosso
    // più intenso, è un errore di chi lo ha scritto.
    assert.equal(normalizzaColore("rgb(300,0,0)"), null);
  });

  it("toglie i doppioni anche quando sono scritti in modo diverso", () => {
    // Due pallini identici affiancati sembrano un errore di disegno, e chi li
    // vede prova a capire una differenza che non c'è.
    assert.deepEqual(normalizzaTavolozza(["#FFF", "#ffffff", "rgb(255,255,255)"]), [
      "#ffffff",
    ]);
  });

  it("si ferma a otto: una tavolozza di venti è la cronologia dei tentativi", () => {
    const venti = Array.from({ length: 20 }, (_, i) =>
      `#${i.toString(16).padStart(2, "0")}0000`,
    );
    assert.equal(normalizzaTavolozza(venti).length, MAX_COLORI);
  });

  it("conserva l'ordine di inserimento", () => {
    // È l'ordine in cui compariranno nell'editor: riordinarli da soli sarebbe
    // una sorpresa per chi li ha messi in quell'ordine apposta.
    assert.deepEqual(normalizzaTavolozza(["#000000", "#ff0000", "#00ff00"]), [
      "#000000",
      "#ff0000",
      "#00ff00",
    ]);
  });

  it("ignora le voci non valide senza buttare via le buone", () => {
    assert.deepEqual(normalizzaTavolozza(["#000", "banana", 42, null, "#fff"]), [
      "#000000",
      "#ffffff",
    ]);
  });

  it("da un valore che non è un elenco torna una tavolozza vuota", () => {
    assert.deepEqual(normalizzaTavolozza("#fff"), []);
    assert.deepEqual(normalizzaTavolozza(null), []);
  });
});

describe("Brand Kit · il kit intero", () => {
  it("un contatto non messo è null, non stringa vuota", () => {
    // «Non l'ho messo» e «è vuoto» sono cose diverse, e la pagina le mostra
    // in modo diverso.
    const kit = normalizzaKit({ email: "   ", telefono: "02 1234567" });
    assert.equal(kit.email, null);
    assert.equal(kit.telefono, "02 1234567");
  });

  it("non lancia mai su dati rovinati: una riga rotta dà un kit vuoto", () => {
    // Una pagina che non si apre per un JSON malformato nel database è peggio
    // di una pagina che mostra un modulo da riempire.
    assert.deepEqual(normalizzaKit(null), KIT_VUOTO);
    assert.deepEqual(normalizzaKit("non un oggetto"), KIT_VUOTO);
    assert.deepEqual(daRiga({ colors: "{ questo non è json" }), KIT_VUOTO);
    assert.deepEqual(daRiga(null), KIT_VUOTO);
  });

  it("legge una riga vera del database", () => {
    const kit = daRiga({
      name: "Panificio Aurora",
      logoUrl: "https://esempio/logo.png",
      colors: JSON.stringify(["#8B1A1A", "#f5deb3"]),
      fontHeading: "Fraunces",
      fontBody: "Inter",
      contactEmail: "ciao@aurora.it",
      contactPhone: null,
      contactSite: "aurora.it",
    });
    assert.equal(kit.nome, "Panificio Aurora");
    assert.deepEqual(kit.colori, ["#8b1a1a", "#f5deb3"]);
    assert.equal(kit.fontTitoli, "Fraunces");
    assert.equal(kit.telefono, null);
  });

  it("riconosce il kit che non c'è ancora", () => {
    assert.equal(kitVuoto(KIT_VUOTO), true);
    assert.equal(kitVuoto(normalizzaKit({ colori: ["#000"] })), false);
    // Anche il solo nome basta: se qualcuno ha scritto qualcosa, il kit esiste.
    assert.equal(kitVuoto(normalizzaKit({ nome: "Aurora" })), false);
  });

  it("la completezza dice che cosa manca, e pesa i colori più del telefono", () => {
    assert.equal(completezza(KIT_VUOTO), 0);
    // I colori sono la ragione per cui questa pagina esiste: sono quelli che si
    // ricercano ogni volta.
    assert.equal(completezza(normalizzaKit({ colori: ["#000"] })), 30);
    assert.equal(completezza(normalizzaKit({ telefono: "02 1234567" })), 20);
    const pieno = normalizzaKit({
      nome: "Aurora",
      logoUrl: "https://esempio/logo.png",
      colori: ["#000"],
      fontTitoli: "Inter",
      email: "ciao@aurora.it",
    });
    assert.equal(completezza(pieno), 100);
  });
});
