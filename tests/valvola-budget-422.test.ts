import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { DipendenzeTetto } from "../src/lib/server/tetto-ai";
import {
  dimenticaMemoriaProdotto,
  statoTetto,
} from "../src/lib/server/tetto-ai";
import { DEFAULT_BUDGET_MENSILE_EURO } from "../src/lib/server/limiti-piani";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 422 — LA VALVOLA DA 100 € (budget di prodotto, Marco 18/9).
//
// I cinque punti della misura 411 §4, uno per prova:
//   1. sotto budget, tutto come oggi;
//   2. a budget raggiunto, il NON pagante riceve il motore gratuito (lo
//      stesso ripiego «tetto-di-uso»: nessun errore nuovo);
//   3. chi paga prosegue SEMPRE col premium — il prodotto non si spegne mai;
//   4. il tetto personale resta la legge: il budget non aggiunge né toglie;
//   5. il numero si cambia dal documento dei limiti, senza deploy.
// Più la memoria breve: due chiamate ravvicinate = una query (clock finto).
// ─────────────────────────────────────────────────────────────────────────────

const banco = (
  piano: "gratis" | "pro" | "ultra",
  opzioni: {
    tetto?: number;
    usate?: number;
    euroProdotto?: number;
    budget?: number;
    ora?: () => number;
    chiamateCosto?: { valore: number };
  } = {},
): DipendenzeTetto => {
  dimenticaMemoriaProdotto();
  return {
    pianoDi: async () => piano,
    tettoDi: async () => opzioni.tetto ?? 40,
    usateDi: async () => opzioni.usate ?? 0,
    segna: async () => {},
    costoProdottoDi: async () => {
      if (opzioni.chiamateCosto) opzioni.chiamateCosto.valore += 1;
      return opzioni.euroProdotto ?? 0;
    },
    budgetDi: async () => opzioni.budget ?? DEFAULT_BUDGET_MENSILE_EURO,
    ora: opzioni.ora,
  };
};

describe("la valvola da 100 € (lettera 422)", () => {
  test("1 · sotto budget: tutto come oggi — il gratis col suo tetto, il pro premium", async () => {
    const gratis = await statoTetto("u1", banco("gratis", { euroProdotto: 99.99 }));
    assert.equal(gratis.decisione, "premium", "99,99 € su 100: la valvola è aperta");
    const pro = await statoTetto("u2", banco("pro", { euroProdotto: 99.99 }));
    assert.equal(pro.decisione, "premium");
  });

  test("2 · budget pieno: il NON pagante ripiega sul gratuito", async () => {
    const gratis = await statoTetto("u1", banco("gratis", { euroProdotto: 100 }));
    assert.equal(gratis.decisione, "gratuito", "a 100 € su 100 il gratis ripiega");
    // e il motivo che l'utente vede è quello che esiste già: tetto-di-uso
    // (lo scrive eseguiConTetto sulla decisione gratuito — nessuna chiave nuova).
  });

  test("3 · budget pieno: il PAGANTE prosegue sempre col premium", async () => {
    const pro = await statoTetto("u1", banco("pro", { euroProdotto: 500 }));
    assert.equal(pro.decisione, "premium", "500 € su 100: il pro non si ferma mai");
    const ultra = await statoTetto("u2", banco("ultra", { euroProdotto: 500 }));
    assert.equal(ultra.decisione, "premium");
  });

  test("4 · le due leggi non si mescolano: tetto personale pieno ripiega anche a budget vuoto, budget pieno non alza il tetto personale", async () => {
    // il pro a tetto personale pieno: ripiega per il SUO tetto, non per il budget
    const proPieno = await statoTetto("u1", banco("pro", { tetto: 40, usate: 40, euroProdotto: 0 }));
    assert.equal(proPieno.decisione, "gratuito", "il tetto personale resta la legge");
    // e il budget pieno non cambia il CONTO del gratis: usate/quota restano quelle sue
    const gratisPiena = await statoTetto("u2", banco("gratis", { tetto: 40, usate: 10, euroProdotto: 100 }));
    assert.equal(gratisPiena.decisione, "gratuito");
    assert.equal(gratisPiena.usate, 10, "il suo conto non è toccato dalla valvola");
    assert.equal(gratisPiena.tetto, 40);
  });

  test("5 · la memoria breve: due chiamate ravvicinate = una query (clock finto)", async () => {
    let ora = 1_000;
    const chiamateCosto = { valore: 0 };
    const deps = banco("gratis", {
      euroProdotto: 5,
      chiamateCosto,
      ora: () => ora,
    });
    await statoTetto("u1", deps);
    await statoTetto("u2", deps);
    await statoTetto("u3", deps);
    assert.equal(chiamateCosto.valore, 1, "tre stati, una query: la memoria tiene");
    ora += 61_000; // scade il TTL: la prossima lettura ricarica
    await statoTetto("u4", deps);
    assert.equal(chiamateCosto.valore, 2, "scaduto il minuto, si rilegge");
  });

  test("6 · il budget si cambia dal documento dei limiti: la valvola si apre alla scansione dopo, senza deploy", async () => {
    // il caso del vivo non si tocca (il registro vero è del pannello): qui si
    // prova il VERSO — il budget letto dai limiti è quello che la valvola usa.
    const tenuto = { budget: DEFAULT_BUDGET_MENSILE_EURO };
    const deps: DipendenzeTetto = {
      pianoDi: async () => "gratis",
      tettoDi: async () => 40,
      usateDi: async () => 0,
      segna: async () => {},
      costoProdottoDi: async () => 50,
      budgetDi: async () => tenuto.budget,
      ora: () => 5_000,
    };
    const prima = await statoTetto("u1", deps);
    assert.equal(prima.decisione, "premium", "50 € su 100: aperta");
    dimenticaMemoriaProdotto();
    tenuto.budget = 10; // Marco abbassa da Admin: alla scansione dopo, la valvola si chiude
    const dopo = await statoTetto("u1", deps);
    assert.equal(dopo.decisione, "gratuito", "50 € su 10: chiusa, il gratis ripiega");
  });

  test("7 · mese nuovo: il costo torna zero e la valvola riparte", async () => {
    // il costo del mese lo misura la query sul mese corrente: a mese nuovo la
    // SUM riparte da zero di suo — qui si fissa che euro=0 non chiude nulla.
    const deps = banco("gratis", { euroProdotto: 0, budget: 100, ora: () => 1 });
    const stato = await statoTetto("u1", deps);
    assert.equal(stato.decisione, "premium", "mese nuovo, zero euro: valvola aperta");
  });
});
