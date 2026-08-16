// ─────────────────────────────────────────────────────────────────────────────
// CORREZIONE E (voce 131): il totale «persone» del pannello Admin e' il DISTINCT
// GLOBALE di userId sui fallimenti del mese — NON la somma dei distinti
// per-motivo, che contava due volte chi aveva due motivi diversi.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EVENTO_CONSERVAZIONE_FALLITA,
  EVENTO_CONSERVAZIONE_RECUPERATA,
} from "../src/lib/conservazione-generata";
import { conservazioniDelMese } from "../src/lib/server/conservazione-telemetria";

describe("E — «persone» e' il distinct GLOBALE, non la somma per-motivo", () => {
  it("CONTROPROVA: stessa persona con DUE motivi diversi conta UNA volta", async () => {
    // Le righe che la query CORRETTA restituisce: `persone` e' il distinto
    // PER-MOTIVO (1 e 1), `persone_globali` e' il distinto GLOBALE (u1 e' una
    // persona sola) = 1. Il vecchio codice sommava `persone` -> 2 (gonfiato).
    const righe = [
      { name: EVENTO_CONSERVAZIONE_FALLITA, motivo: "spazio-pieno", totale: 1, persone: 1, persone_globali: 1 },
      { name: EVENTO_CONSERVAZIONE_FALLITA, motivo: "imprevisto", totale: 1, persone: 1, persone_globali: 1 },
    ];
    const esito = await conservazioniDelMese(async () => righe);
    assert.equal(esito.persone, 1, "sommare i distinti per-motivo gonfierebbe a 2");
    assert.equal(esito.fallite, 2, "i fallimenti restano due");
    assert.equal(esito.perMotivo.length, 2);
    assert.equal(esito.leggibile, true);
  });

  it("persone distinte reali: due persone su tre fallimenti", async () => {
    const righe = [
      { name: EVENTO_CONSERVAZIONE_FALLITA, motivo: "spazio-pieno", totale: 2, persone: 2, persone_globali: 2 },
      { name: EVENTO_CONSERVAZIONE_FALLITA, motivo: "registro", totale: 1, persone: 1, persone_globali: 2 },
    ];
    const esito = await conservazioniDelMese(async () => righe);
    assert.equal(esito.persone, 2, "il globale, non 2+1=3");
    assert.equal(esito.fallite, 3);
  });

  it("i recuperi contano a parte e non gonfiano i fallimenti ne' le persone", async () => {
    const righe = [
      { name: EVENTO_CONSERVAZIONE_FALLITA, motivo: "spazio-pieno", totale: 1, persone: 1, persone_globali: 1 },
      { name: EVENTO_CONSERVAZIONE_RECUPERATA, motivo: "", totale: 3, persone: 1, persone_globali: 1 },
    ];
    const esito = await conservazioniDelMese(async () => righe);
    assert.equal(esito.fallite, 1);
    assert.equal(esito.recuperate, 3);
    assert.equal(esito.persone, 1);
  });

  it("nessuna riga: leggibile, tutto a zero", async () => {
    const esito = await conservazioniDelMese(async () => []);
    assert.equal(esito.leggibile, true);
    assert.equal(esito.persone, 0);
    assert.equal(esito.fallite, 0);
  });

  it("se non si riesce a leggere: NON_LETTO (leggibile:false), non uno zero travestito da verita'", async () => {
    const esito = await conservazioniDelMese(async () => {
      throw new Error("db muto");
    });
    assert.equal(esito.leggibile, false);
    assert.equal(esito.persone, 0);
  });
});
