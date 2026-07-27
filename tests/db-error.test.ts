import assert from "node:assert/strict";
import test from "node:test";

import { classifyDbError, DB_FAILURE_HINT } from "../src/lib/server/db-error";

test("riconosce la quota esaurita — l'errore vero del 27/7", () => {
  // Questo è il messaggio esatto arrivato in produzione, annidato come lo
  // annida Drizzle: fuori «Failed query», e il motivo vero due livelli sotto.
  const dentro = new Error(
    'Server error (HTTP status 402): {"message":"Your project has exceeded the data transfer quota. Upgrade your plan to increase limits."}',
  );
  const fuori = new Error("Failed query: select \"id\" from \"project\"");
  (fuori as { cause?: unknown }).cause = dentro;
  assert.equal(classifyDbError(fuori), "quota-superata");
});

test("la causa vera può stare più in fondo di un livello", () => {
  const radice = new Error("payment required");
  const mezzo = new Error("wrapper");
  (mezzo as { cause?: unknown }).cause = radice;
  const cima = new Error("Failed query");
  (cima as { cause?: unknown }).cause = mezzo;
  assert.equal(classifyDbError(cima), "quota-superata");
});

test("una catena di cause circolare non manda in ciclo infinito", () => {
  const a = new Error("boh");
  const b = new Error("boh2");
  (a as { cause?: unknown }).cause = b;
  (b as { cause?: unknown }).cause = a;
  assert.equal(classifyDbError(a), "sconosciuto");
});

test("distingue le credenziali rifiutate dalla quota", () => {
  assert.equal(
    classifyDbError(new Error('password authentication failed for user "neondb_owner"')),
    "credenziali-rifiutate",
  );
  assert.equal(classifyDbError({ code: "28P01", message: "auth" }), "credenziali-rifiutate");
});

test("riconosce l'istanza spenta", () => {
  assert.equal(
    classifyDbError(new Error("The endpoint has been disabled. Enable it using Neon API and retry.")),
    "istanza-spenta",
  );
  assert.equal(classifyDbError(new Error("connect ECONNREFUSED 10.0.0.1:5432")), "istanza-spenta");
});

test("riconosce le troppe connessioni e la mancata risposta", () => {
  assert.equal(classifyDbError(new Error("sorry, too many clients already: too many connections")), "troppe-connessioni");
  assert.equal(classifyDbError(new Error("Connection terminated due to connection timeout")), "nessuna-risposta");
  assert.equal(classifyDbError(new TypeError("fetch failed")), "nessuna-risposta");
});

test("la quota vince sugli altri indizi presenti nello stesso messaggio", () => {
  // Il caso che rende l'ORDINE dei controlli importante: se «connection»
  // vincesse, si andrebbe a cercare un guasto di rete che non esiste.
  const misto = new Error(
    "connection error: Server error (HTTP status 402): exceeded the data transfer quota",
  );
  assert.equal(classifyDbError(misto), "quota-superata");
});

test("un errore che non dice niente non viene classificato a caso", () => {
  assert.equal(classifyDbError(null), "sconosciuto");
  assert.equal(classifyDbError(new Error("")), "sconosciuto");
  assert.equal(classifyDbError({}), "sconosciuto");
  assert.equal(classifyDbError(new Error("qualcosa è andato storto")), "sconosciuto");
});

test("ogni motivo ha una frase leggibile, non un codice", () => {
  for (const [motivo, frase] of Object.entries(DB_FAILURE_HINT)) {
    assert.ok(frase.length > 30, `${motivo}: la frase è troppo corta per spiegare qualcosa`);
    assert.ok(!frase.includes("undefined"), `${motivo}: frase incompleta`);
  }
});
