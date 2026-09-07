// ─────────────────────────────────────────────────────────────────────────────
// PROVA DELLA ROTTA VERA (incarico 154: questa rotta non ne aveva nessuna).
//
// Lo stampo è `tests/scollega-429.test.ts`: si importa l'applicazione Hono
// VERA, l'unica cosa finta è la configurazione dell'autenticazione (un segreto
// di prova al posto di quello dell'applicazione padre) e la sessione è un
// token firmato al momento con `@auth/core/jwt`. Nessun database: arrivano
// qui solo i casi che si fermano PRIMA delle query (401 di sessione, 400 di
// validatore, rifiuti puri) — e dove il caso felice è improbabile senza un
// banco, il file lo dichiara e la ricevuta porta riga e motivo.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";

import appRotta from "@/app/api/[[...route]]/ticket-ciclo-utente";

const SEGRETO = "prova-locale-154-non-per-produzione";
const COOKIE = "authjs.session-token";
const UTENTE = "utente-prova-154";

const app = new Hono()
  .use(
    "*",
    initAuthConfig(() => ({
      secret: SEGRETO,
      providers: [],
      session: { strategy: "jwt" as const },
    })),
  )
  .route("/tickets", appRotta);

/** La sessione di prova: firmata qui, vale qui. */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("ticket-ciclo-utente (154): chiusura e feedback senza database", () => {
  test("chiusura senza sessione: 401", async () => {
    const res = await app.request("/tickets/abc/close", { method: "POST" });
    assert.equal(res.status, 401);
  });

  test("feedback vuoto (né voto né commento): 400 del validatore", async () => {
    const res = await app.request("/tickets/abc/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: await cookieDi() },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  });

  test("chiusura con un id più lungo del tetto: 400 del validatore", async () => {
    const res = await app.request(`/tickets/${"x".repeat(101)}/close`, {
      method: "POST",
      headers: { cookie: await cookieDi() },
    });
    assert.equal(res.status, 400);
  });
});

// ⚠️ COSA RESTA FUORI (dichiarato, 154 §3): il caso felice chiama
// `ensureSupportTables()` e poi `chiudiTicketUtente`/`salvaFeedbackTicket`
// (ticket-ciclo-utente.ts) — letture e scritture vere, dipendenze non
// iniettabili. La prima riga che blocca è `ensureSupportTables()`.

