// Prove del CRITERIO delle segnalazioni beta (9/8).
//
// Qui un errore non è un difetto di interfaccia: è una promessa contrattuale.
// I Termini (sez. 23) dichiarano tre condizioni «verificabili, non un giudizio»
// e aggiungono «se non accogliamo una segnalazione ti diciamo quale delle tre
// condizioni manca». Se questo modulo si disallinea da quel testo, il prodotto
// torna a dire una cosa e il contratto un'altra — che è il difetto chiuso oggi.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  CONDIZIONI_SEGNALAZIONE,
  ESITI_SEGNALAZIONE,
  IDS_CONDIZIONE,
  condizioneDi,
  eCondizione,
  eEsito,
  frasePerEsito,
} from "../src/features/premi/segnalazioni";

test("le condizioni sono TRE, come dicono i Termini", () => {
  // Non è pedanteria: il testo del contratto dice «quale delle **tre**
  // condizioni manca». Una quarta condizione renderebbe falsa quella frase.
  assert.equal(CONDIZIONI_SEGNALAZIONE.length, 3);
});

test("⚠️ la tupla per zod e l'elenco vero non possono divergere", () => {
  // `IDS_CONDIZIONE` esiste solo perché `z.enum` pretende una tupla. È l'unica
  // duplicazione del modulo: se qualcuno aggiunge una condizione e si dimentica
  // di qui, il pannello la mostra e la rotta la rifiuta con un 400 — cioè un
  // pulsante che non fa niente, senza nessun errore visibile.
  assert.deepEqual(
    [...IDS_CONDIZIONE].sort(),
    CONDIZIONI_SEGNALAZIONE.map((c) => c.id).sort(),
  );
});

test("ogni condizione dice anche cosa scrivere quando manca", () => {
  // Senza `mancata` la promessa dei Termini non è mantenibile: si potrebbe
  // rifiutare, ma non spiegare.
  for (const c of CONDIZIONI_SEGNALAZIONE) {
    assert.ok(c.titolo.length > 5, `titolo vuoto: ${c.id}`);
    assert.ok(c.spiega.length > 20, `spiegazione troppo corta: ${c.id}`);
    assert.ok(c.mancata.length > 20, `motivo di rifiuto troppo corto: ${c.id}`);
  }
});

test("i tre esiti, e «in attesa» è uno di loro", () => {
  // Il motivo per cui esiste: prima `accettato = false` voleva dire tanto
  // «valutata e non accolta» quanto «nessuno l'ha ancora guardata».
  assert.deepEqual([...ESITI_SEGNALAZIONE], ["in-attesa", "accolta", "non-accolta"]);
  assert.ok(eEsito("in-attesa"));
  assert.ok(!eEsito("boh"));
  assert.ok(!eEsito(null));
});

test("un identificativo inventato non passa", () => {
  assert.ok(eCondizione("riproducibile"));
  assert.ok(!eCondizione("perche-si"));
  assert.ok(!eCondizione(undefined));
});

test("un rifiuto dice SEMPRE quale condizione manca", () => {
  for (const c of CONDIZIONI_SEGNALAZIONE) {
    const frase = frasePerEsito("non-accolta", c.id);
    assert.ok(frase.includes(c.mancata), `il rifiuto non spiega: ${c.id}`);
  }
  assert.ok(frasePerEsito("accolta", null).includes("Accolta"));
  assert.ok(!frasePerEsito("in-attesa", null).includes("Non accolta"));
});

test("⚠️ un rifiuto senza condizione non resta muto", () => {
  // Non dovrebbe accadere — la rotta risponde 400 — ma se accadesse, un «no»
  // senza spiegazione è esattamente la cosa che il contratto esclude. Qui si
  // verifica che almeno dica come farsela dare.
  const frase = frasePerEsito("non-accolta", null);
  assert.ok(frase.includes("tre condizioni"), frase);
});

test("⚠️ i Termini dicono ancora le stesse tre cose", () => {
  // La prova più importante del file, e guarda un ALTRO file: il modulo può
  // restare coerente con sé stesso e avere perso il contatto col contratto, che
  // è il documento vincolante. Le pagine derivano da qui; questo deriva da lì.
  const termini = readFileSync("src/features/legal/legal-testi.ts", "utf8");
  for (const frammento of [
    "riusciamo a riprodurre seguendo i passi",
    "non è già stata segnalata da altri né già nota",
    "riguarda una funzione pubblicata del servizio",
    "ti diciamo quale delle tre condizioni manca",
  ]) {
    assert.ok(termini.includes(frammento), `i Termini non dicono più: ${frammento}`);
  }
});

test("condizioneDi trova sempre la sua", () => {
  for (const id of IDS_CONDIZIONE) assert.equal(condizioneDi(id).id, id);
});
