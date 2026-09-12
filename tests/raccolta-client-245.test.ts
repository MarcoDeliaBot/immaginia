import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  esitoRimozione,
  esitoRipristino,
  indirizzoImmagine,
  reinserisci,
  senzaChiave,
} from "../src/lib/raccolta-elenco";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 135, tranche 1 interfaccia (245) — LA RACCOLTA LATO CLIENT.
//
// La pagina /genera-immagini parla con le rotte della 227 con `fetch` grezzo.
// Qui si misura la logica che quel fetch muove: togliere una voce dall'elenco,
// rimetterla DOV'ERA quando qualcuno preme «Annulla», leggere l'esito del
// server, e costruire l'indirizzo della chiave SENZA spezzarla — le barre
// della chiave (`generate/<utente>/<id>.png`) sono parte dell'indirizzo, il
// `{.+}` delle rotte è scritto per loro.
// ─────────────────────────────────────────────────────────────────────────────

const voce = (chiave: string) => ({
  chiave,
  url: `/api/files/${chiave}`,
  prompt: `prompt di ${chiave}`,
  width: 100,
  height: 100,
  createdAt: "2026-09-12T10:00:00Z",
});

describe("senzaChiave: togliere una voce dall'elenco", () => {
  it("tolge una sola voce e tiene l'ordine delle altre", () => {
    const elenco = [voce("a"), voce("b"), voce("c")];
    const dopo = senzaChiave(elenco, "b");
    assert.deepEqual(
      dopo.map((v) => v.chiave),
      ["a", "c"],
    );
    // l'elenco di partenza non è toccato (la rimozione è morbida anche qui)
    assert.equal(elenco.length, 3);
  });
});

describe("reinserisci: «Annulla» la rimette dov'era", () => {
  it("al posto di prima", () => {
    const elenco = [voce("a"), voce("c")];
    const dopo = reinserisci(elenco, voce("b"), 1);
    assert.deepEqual(
      dopo.map((v) => v.chiave),
      ["a", "b", "c"],
    );
  });

  it("in coda se l'indice è oltre la fine (l'elenco è cresciuto nel frattempo)", () => {
    const elenco = [voce("a"), voce("c")];
    const dopo = reinserisci(elenco, voce("b"), 99);
    assert.deepEqual(
      dopo.map((v) => v.chiave),
      ["a", "c", "b"],
    );
  });

  it("in testa se l'indice è negativo", () => {
    const elenco = [voce("b"), voce("c")];
    const dopo = reinserisci(elenco, voce("a"), -3);
    assert.deepEqual(
      dopo.map((v) => v.chiave),
      ["a", "b", "c"],
    );
  });
});

describe("gli esiti del server, letti dallo status", () => {
  it("rimozione: 200 fatto, 404 non-trovata, altro errore", () => {
    assert.equal(esitoRimozione(200), "fatto");
    assert.equal(esitoRimozione(404), "non-trovata");
    assert.equal(esitoRimozione(500), "errore");
    assert.equal(esitoRimozione(401), "errore");
  });

  it("ripristino: in più il 410, che è «scaduto»", () => {
    assert.equal(esitoRipristino(200), "fatto");
    assert.equal(esitoRipristino(404), "non-trovata");
    assert.equal(esitoRipristino(410), "scaduto");
    assert.equal(esitoRipristino(500), "errore");
  });
});

describe("indirizzoImmagine: la chiave resta intera", () => {
  it("le barre passano in chiaro, nessun %2F", () => {
    assert.equal(
      indirizzoImmagine("generate/u1/2-b.png"),
      "/api/ai/immagini/generate/u1/2-b.png",
    );
  });

  it("i caratteri fuori dall'ASCII sicuro si codificano, segmento per segmento", () => {
    assert.equal(
      indirizzoImmagine("generate/u due/a b.png"),
      "/api/ai/immagini/generate/u%20due/a%20b.png",
    );
  });
});
