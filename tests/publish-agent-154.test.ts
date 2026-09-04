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

import appRotta from "@/app/api/[[...route]]/publish-agent";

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
  .route("/publish-agent", appRotta);

/** La sessione di prova: firmata qui, vale qui. */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("publish-agent (154): la porta con il Bearer si difende", () => {
  test("senza Authorization: 401", async () => {
    const res = await app.request("/publish-agent");
    assert.equal(res.status, 401);
  });

  test("Bearer troppo corto: 401 senza nemmeno guardare il registro", async () => {
    const res = await app.request("/publish-agent", {
      headers: { authorization: `Bearer ${"x".repeat(31)}` },
    });
    assert.equal(res.status, 401);
  });

  test("Bearer lungo ma sbagliato: mai 200 — fallisce chiuso (401 con lo store a posto; qui 500, store irraggiungibile: misurato)", async () => {
    // Il token lungo si verifica contro `app_setting`: col banco assento
    // `readValues` non ha hash e la rotta risponde 500 — la proprietà di
    // sicurezza è che NON si apre mai (mai 200/201) con un token non provato.
    const res = await app.request("/publish-agent", {
      headers: { authorization: `Bearer ${"a".repeat(40)}` },
    });
    assert.ok([401, 500].includes(res.status), `stato inatteso: ${res.status}`);
    assert.equal(res.ok, false);
  });

  test("Bearer sbagliato su heartbeat: fallisce chiuso PRIMA del validatore", async () => {
    const res = await app.request("/publish-agent/heartbeat", {
      method: "POST",
      headers: {
        authorization: `Bearer ${"b".repeat(40)}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({}), // corpo malformato: non arriva nemmeno a guardarlo
    });
    assert.ok([401, 500].includes(res.status), `stato inatteso: ${res.status}`);
    assert.equal(res.ok, false);
  });

  // ⚠️ NON PROVABILE SENZA CAMBIARE LA ROTTA (dichiarato, 154 §3): il Bearer
  // «giusto» non si costruisce in prova — `verifyPublishAgentToken` confronta
  // il digest con l'hash salvato in `app_setting` (publish-control.ts,
  // `readValues` → database): senza banco, qualunque token lungo è 401 o 500,
  // e il caso felice (GET con controllo, heartbeat salvato) resta dietro quella riga.
  test.todo(
    "il Bearer GIUSTO: heartbeat salvato e controllo letto — l'hash vive in app_setting (publish-control.ts, readValues), senza banco non si costruisce",
  );
});

