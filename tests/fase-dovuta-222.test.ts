import assert from "node:assert/strict";
import test from "node:test";

import { faseDovuta, mesiTrascorsi } from "../src/features/prezzi/fase-dovuta";
import { programmaDopoIlPrimoAnno } from "../src/features/prezzi/passaggio-fascia";
import { NOMI_VARIABILI_PREZZO } from "../src/features/prezzi/listino";
import type { Ambiente } from "../src/features/prezzi/listino-prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 100 (8/8): «il prezzo iniziale si applica una volta sola per persona —
// cancellazione, riattivazione, cambio email o cambio di periodicità non lo
// fanno ripartire».
//
// Fino a oggi la fase al checkout usciva da un conteggio di posti soltanto:
// chi disdiceva e riattivava RIPARTEVA dai dodici mesi. Qui la regola è una
// funzione pura con memoria della prima attivazione, e ogni caso della
// lettera è una riga.
// ─────────────────────────────────────────────────────────────────────────────

const ADESSO = new Date("2026-09-15T12:00:00Z");

test("senza storia: con posti liberi è primi500, senza posti è primoAnno — com'è oggi", () => {
  assert.deepEqual(
    faseDovuta({ postiRimasti: 137, periodicita: "mensile", primaAttivazione: null, adesso: ADESSO }),
    { fase: "primi500" },
  );
  assert.deepEqual(
    faseDovuta({ postiRimasti: 0, periodicita: "mensile", primaAttivazione: null, adesso: ADESSO }),
    { fase: "primoAnno" },
  );
  // la promozione illeggibile (database muto) vale «nessun posto»: il verso
  // prudente è lo stesso del codice di ieri
  assert.equal(
    faseDovuta({ periodicita: "mensile", primaAttivazione: null, adesso: ADESSO }).fase,
    "primoAnno",
  );
});

test("mensile a 3 mesi dalla prima attivazione: primoAnno con 9 giri restanti", () => {
  const prima = new Date("2026-06-15T00:00:00Z");
  assert.deepEqual(
    faseDovuta({ postiRimasti: 0, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO }),
    { fase: "primoAnno", giriRimasti: 9 },
  );
});

test("mensile a 11 mesi e 20 giorni: resta UN giro — non si ricomincia per un mese di grazia", () => {
  const prima = new Date("2025-09-25T00:00:00Z");
  assert.deepEqual(
    faseDovuta({ postiRimasti: 0, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO }),
    { fase: "primoAnno", giriRimasti: 1 },
  );
});

test("annuale con storia: rinnovo — un giro annuale al prezzo iniziale sfonderebbe i 12 mesi", () => {
  const prima = new Date("2026-01-10T00:00:00Z");
  assert.deepEqual(
    faseDovuta({ postiRimasti: 500, periodicita: "annuale", primaAttivazione: prima, adesso: ADESSO }),
    { fase: "rinnovo" },
  );
});

test("mensile a 13 mesi: rinnovo — l'orologio è scaduto", () => {
  const prima = new Date("2025-08-01T00:00:00Z");
  assert.deepEqual(
    faseDovuta({ postiRimasti: 0, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO }),
    { fase: "rinnovo" },
  );
});

test("cambio email = stesso userId: la memoria non cambia, la risposta nemmeno", () => {
  // Il cambio email non tocca né la riga `subscription` (stesso userId) né il
  // customerId di Stripe: le due chiamate — prima e dopo — leggono la STESSA
  // prima attivazione e la regola non riparte.
  const prima = new Date("2026-03-01T00:00:00Z");
  const prima_email = faseDovuta({ postiRimasti: 10, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO });
  const dopo_email = faseDovuta({ postiRimasti: 10, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO });
  assert.deepEqual(prima_email, dopo_email);
  assert.equal(prima_email.fase, "primoAnno");
});

test("D1: l'ex-primi500 che torna NON rientra a 5,90, anche con posti «liberi»", () => {
  // Ha già usato il prezzo di lancio: la memoria esiste, quindi primi500 non
  // torna mai — la 101 dice che il posto è bloccato finché l'abbonamento
  // non si interrompe, e per lui si è interrotto TARDI.
  const prima = new Date("2026-02-01T00:00:00Z");
  const esito = faseDovuta({ postiRimasti: 500, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO });
  assert.notEqual(esito.fase, "primi500");
});

test("CONTROLLO POSITIVO: con la memoria persa (null), la regola riparte — ed è il difetto", () => {
  // Se la memoria si perdesse (o qualcuno la ripiegasse a null), lo stesso
  // caso dei 3 mesi tornerebbe «persona nuova» con posti liberi: primi500.
  // È ESATTAMENTE il guasto della voce 100 — la prova che lo mostra rosso.
  const prima = new Date("2026-06-15T00:00:00Z");
  const vera = faseDovuta({ postiRimasti: 137, periodicita: "mensile", primaAttivazione: prima, adesso: ADESSO });
  const rotta = faseDovuta({ postiRimasti: 137, periodicita: "mensile", primaAttivazione: null, adesso: ADESSO });
  assert.deepEqual(vera, { fase: "primoAnno", giriRimasti: 9 });
  assert.deepEqual(rotta, { fase: "primi500" });
  assert.notEqual(vera.fase, rotta.fase);
});

test("mesiTrascorsi conta mesi INTERI, in UTC", () => {
  assert.equal(mesiTrascorsi(new Date("2026-06-15T00:00:00Z"), new Date("2026-09-15T00:00:00Z")), 3);
  // al 14 settembre ne sono passati ancora 2: il mese si compie il 15
  assert.equal(mesiTrascorsi(new Date("2026-06-15T00:00:00Z"), new Date("2026-09-14T23:59:00Z")), 2);
  // zero o negativo: nessun mese immaginario
  assert.equal(mesiTrascorsi(new Date("2026-09-10T00:00:00Z"), new Date("2026-09-15T00:00:00Z")), 0);
});

// l'ambiente configurato, come lo prepara `passaggio-fascia.test.ts`
const AMBIENTE: Ambiente = Object.fromEntries(
  NOMI_VARIABILI_PREZZO.map((n) => [n, `price_${n.toLowerCase()}`]),
);

test("i giri restanti entrano nel programma: giri = 9 → prima fase da 9", () => {
  const programma = programmaDopoIlPrimoAnno(
    AMBIENTE,
    { piano: "pro", periodicita: "mensile", fase: "primoAnno" },
    9,
  );
  assert.ok(programma);
  assert.equal(programma?.giriPrimaFase, 9);
  assert.equal(programma?.fasi[0]?.giri, 9);
});

test("senza giri: il default resta dodici e uno, come da programma dell'8/8", () => {
  const mensile = programmaDopoIlPrimoAnno(AMBIENTE, { piano: "pro", periodicita: "mensile", fase: "primoAnno" });
  assert.equal(mensile?.giriPrimaFase, 12);
  const annuale = programmaDopoIlPrimoAnno(AMBIENTE, { piano: "pro", periodicita: "annuale", fase: "primoAnno" });
  assert.equal(annuale?.giriPrimaFase, 1);
});
