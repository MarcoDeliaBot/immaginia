import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  esitoDelTrascinamento,
  sogliaDiChiusura,
  spostamentoVisibile,
  velocitaDelTratto,
  versoDellaFreccia,
  DURATA_MINIMA_VELOCITA,
  RESISTENZA_VERSO_ALTO,
  SPOSTAMENTO_MINIMO_CHIUSURA,
  SPOSTAMENTO_MINIMO_PER_SCATTO,
  VELOCITA_CHIUSURA,
} from "../src/features/editor/utils/tavola-strumenti";

describe("il verso della freccia della tavola degli strumenti", () => {
  it("aperta punta in basso, chiusa punta in alto", () => {
    // È la richiesta di Marco del 16/8, ed è l'unica cosa che la persona
    // guarda per capire dove finirà la tavola se preme.
    assert.equal(versoDellaFreccia(true), "giu");
    assert.equal(versoDellaFreccia(false), "su");
  });

  it("non esiste un terzo verso: il comando fa una cosa sola per volta", () => {
    // La controprova della regressione: se qualcuno rimettesse un'icona fissa,
    // i due valori tornerebbero uguali.
    assert.notEqual(versoDellaFreccia(true), versoDellaFreccia(false));
  });
});

describe("quanto si muove la tavola sotto il dito", () => {
  it("verso il basso segue il dito, pixel per pixel", () => {
    assert.equal(spostamentoVisibile(0), 0);
    assert.equal(spostamentoVisibile(37), 37);
    assert.equal(spostamentoVisibile(240), 240);
  });

  it("verso l'alto frena, perché di là la tavola non va", () => {
    assert.equal(spostamentoVisibile(-80), -80 / RESISTENZA_VERSO_ALTO);
    assert.ok(Math.abs(spostamentoVisibile(-80)) < 80);
  });
});

describe("la soglia di chiusura", () => {
  it("è un quarto dell'altezza sulle tavole alte", () => {
    assert.equal(sogliaDiChiusura(460), 115);
  });

  it("ma non scende sotto il minimo sulle tavole basse", () => {
    // 25% di 200 sono 50 px: un dito che scorre di traverso li percorre per
    // sbaglio, e la tavola sparirebbe senza che nessuno l'abbia chiesto.
    assert.equal(sogliaDiChiusura(200), SPOSTAMENTO_MINIMO_CHIUSURA);
  });
});

describe("la velocità di un tratto", () => {
  it("è px al millisecondo quando il tratto dura abbastanza", () => {
    assert.equal(velocitaDelTratto(60, 120), 0.5);
  });

  it("vale zero quando i campioni sono troppo ravvicinati per dire qualcosa", () => {
    // Due eventi separati da un millisecondo darebbero 40 px/ms — 40.000 px al
    // secondo — per uno spostamento di quaranta pixel. Non è una misura: è
    // rumore, e sarebbe bastato a chiudere la tavola a un semplice tocco.
    assert.equal(velocitaDelTratto(40, DURATA_MINIMA_VELOCITA - 1), 0);
  });
});

describe("cosa succede quando il dito si stacca", () => {
  const altezza = 400; // soglia di distanza: 100 px

  it("sotto la soglia, e senza scatto, la tavola rientra", () => {
    assert.equal(
      esitoDelTrascinamento({ spostamento: 60, altezza, velocita: 0.1 }),
      "rientra",
    );
  });

  it("oltre la soglia la tavola si chiude, anche piano piano", () => {
    assert.equal(
      esitoDelTrascinamento({ spostamento: 140, altezza, velocita: 0.05 }),
      "chiudi",
    );
  });

  it("uno scatto corto e veloce chiude lo stesso", () => {
    // È il gesto naturale per dire «via». Con la sola soglia di distanza
    // resterebbe aperta, e la persona riproverebbe due o tre volte.
    assert.equal(
      esitoDelTrascinamento({
        spostamento: SPOSTAMENTO_MINIMO_PER_SCATTO + 6,
        altezza,
        velocita: VELOCITA_CHIUSURA + 0.2,
      }),
      "chiudi",
    );
  });

  it("uno scatto velocissimo ma fermo — un tocco — non chiude niente", () => {
    assert.equal(
      esitoDelTrascinamento({
        spostamento: SPOSTAMENTO_MINIMO_PER_SCATTO - 2,
        altezza,
        velocita: 3,
      }),
      "rientra",
    );
  });

  it("chi risale di scatto ha cambiato idea: la tavola resta", () => {
    // Il dito è ancora oltre la soglia, ma sta tornando su in fretta.
    // Chiudere qui vorrebbe dire non ascoltare il ripensamento.
    assert.equal(
      esitoDelTrascinamento({ spostamento: 150, altezza, velocita: -1.2 }),
      "rientra",
    );
  });

  it("un trascinamento verso l'alto non chiude mai", () => {
    assert.equal(
      esitoDelTrascinamento({ spostamento: -120, altezza, velocita: -0.1 }),
      "rientra",
    );
  });

  it("su una tavola bassa decide il minimo, non la frazione", () => {
    // altezza 200 → soglia 64. Con la sola frazione (50) sarebbe già chiusa.
    assert.equal(
      esitoDelTrascinamento({ spostamento: 55, altezza: 200, velocita: 0.05 }),
      "rientra",
    );
    assert.equal(
      esitoDelTrascinamento({ spostamento: 70, altezza: 200, velocita: 0.05 }),
      "chiudi",
    );
  });
});
