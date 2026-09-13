import assert from "node:assert/strict";
import test from "node:test";

import {
  CHIAVE_IMPOSTAZIONI,
  leggiImpostazioniScarica,
  pagineScelte,
} from "../src/features/editor/utils/scarica-impostazioni";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 297 (incarico 242) — LE SCELTE DEL PANNELLO SCARICA, IN NUMERI PURI.
//
// pagineScelte: le tre voci di Canva (D2) — «tutte» torna [] perché il
// contratto di filtraPagine è «vuoto = tutte»; «corrente» la pagina sul
// foglio; «personalizza» le scelte valide, deduplicate e in ordine.
// leggiImpostazioniScarica: un JSON rotto o campi assurdi tornano ai
// default — la preferenza non deve mai rompere il pannello.
// ─────────────────────────────────────────────────────────────────────────────

test("pagineScelte: le tre voci del modo", () => {
  assert.deepEqual(pagineScelte("tutte", 2, [], 3), [], "«tutte» = vuoto, cioè tutte (contratto filtraPagine)");
  assert.deepEqual(pagineScelte("corrente", 2, [], 3), [2]);
  assert.deepEqual(pagineScelte("personalizza", 2, [3, 1], 3), [1, 3], "le scelte tornano in ordine");
});

test("pagineScelte: fuori intervallo e doppioni spariscono", () => {
  assert.deepEqual(pagineScelte("personalizza", 1, [9, 2, 2, -1], 3), [2]);
});

test("leggiImpostazioniScarica: i default e la tolleranza ai guasti", () => {
  assert.deepEqual(leggiImpostazioniScarica(null), {
    scheda: "digitale",
    dimensione: 1,
    qualita: 0.92,
    stampa: false,
    segni: false,
    trasparente: false,
    comprimi: false,
    separati: false,
  });
  const rotta = leggiImpostazioniScarica("{\"qualita\":9,\"scheda\":\"stampa\",\"dimensione\":7}");
  assert.equal(rotta.qualita, 0.92, "una qualità assurda torna 0,92");
  assert.equal(rotta.scheda, "stampa");
  assert.equal(rotta.dimensione, 1, "una dimensione fuori dai ×1/×2/×3 torna ×1");
  assert.equal(leggiImpostazioniScarica("non è json").scheda, "digitale", "JSON rotto → default");
});

test("la chiave delle impostazioni è NUOVA e separata dal vecchio menu PDF", () => {
  assert.equal(CHIAVE_IMPOSTAZIONI, "immaginia.export.pannello");
  assert.notEqual(CHIAVE_IMPOSTAZIONI, "immaginia.export.pdf");
});

import { eseguiProtetto } from "../src/features/editor/utils/scarica-impostazioni";
import { readFileSync } from "node:fs";

test("eseguiProtetto: da free l'azione non parte e parte l'invito", () => {
  let scaricato = false;
  let invitato = false;
  const esito = eseguiProtetto(false, () => { scaricato = true; }, () => { invitato = true; });
  assert.equal(esito, undefined);
  assert.equal(scaricato, false);
  assert.equal(invitato, true);
});

test("eseguiProtetto: da Pro l'azione parte", () => {
  let scaricato = false;
  const esito = eseguiProtetto(true, () => { scaricato = true; }, () => {});
  assert.equal(esito, undefined);
  assert.equal(scaricato, true);
});

test("CONTROLLO POSITIVO: il pannello collega protetto alle voci Pro", () => {
  const pannello = readFileSync("src/features/editor/components/pannello-scarica.tsx", "utf8");
  // le tre voci Pro della scheda Digitale e il PDF passano dal cancello
  assert.match(pannello, /id === "pngt" \|\| id === "svg"\) protetto/);
  assert.match(pannello, /protetto\(\(\) => \{\}\)/, "la riga Qualità apre l'invito col clic");
  // il controllo positivo della lettera: SENZA cancello la prova da free arrossisce
  const senzaCancello = pannello.replace('if (id === "pngt" || id === "svg") protetto(() => scaricaRaster(azione));', "scaricaRaster(azione);");
  assert.notEqual(senzaCancello, pannello);
  assert.doesNotMatch(senzaCancello, /id === "pngt" \|\| id === "svg"\) protetto/);
});
