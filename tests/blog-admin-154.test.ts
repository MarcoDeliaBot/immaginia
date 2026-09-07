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

import appRotta from "@/app/api/[[...route]]/blog-admin";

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
  .route("/admin/blog", appRotta);

/** La sessione di prova: firmata qui, vale qui. */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("blog-admin (154): solo chi il database dice superuser entra", () => {
  test("elenco senza sessione: 401", async () => {
    const res = await app.request("/admin/blog");
    assert.equal(res.status, 401);
  });

  test("pubblicazione con corpo che non è JSON: 400 del validatore (prima del ruolo)", async () => {
    const res = await app.request("/admin/blog", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: await cookieDi() },
      body: "non-json",
    });
    assert.equal(res.status, 400);
  });

  test("bozza AI senza i campi obbligatori: 400 del validatore (prima del ruolo)", async () => {
    const res = await app.request("/admin/blog/ai", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: await cookieDi() },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  });

  test("archiviazione senza i gradi: 401 (il ruolo lo dice il database)", async () => {
    const res = await app.request("/admin/blog/articolo-inesistente", {
      method: "DELETE",
      headers: { cookie: await cookieDi() },
    });
    assert.equal(res.status, 401);
  });

  // ⚠️ NON PROVABILE SENZA CAMBIARE LA ROTTA (dichiarato, 154 §3): i casi
  // autenticati (400 articolo-incompleto, 409 articolo-nel-codice, il felice)
  // passano tutti da `allowSuper` → `getAdminRole` che legge il ruolo IN
  // DATABASE (admin-auth.ts) — con un cookie fabbricato il ruolo non c'è, e
  // la chiave d'avvio non apre senza la prova del «nessun superuser esiste»,
  // che è un'altra query. La prima riga che blocca è `getAdminRole`.
});

