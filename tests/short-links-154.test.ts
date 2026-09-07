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

import appRotta from "@/app/api/[[...route]]/short-links";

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
  .route("/short-links", appRotta);

/** La sessione di prova: firmata qui, vale qui. */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("short-links (154): la rotta rifiuta prima di toccare il database", () => {
  test("elenco senza sessione: 401", async () => {
    const res = await app.request("/short-links");
    assert.equal(res.status, 401);
  });

  test("creazione con corpo malformato (manca `percorso`): 400 del validatore", async () => {
    const res = await app.request("/short-links", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: await cookieDi() },
      body: JSON.stringify({ sbagliato: true }),
    });
    assert.equal(res.status, 400);
  });

  test("creazione con un percorso che non è nostro: 400 percorso-non-consentito", async () => {
    // Il rifiuto è PURO (PERCORSO_CORTO) e sta prima del tetto e della
    // creazione della tabella: è il punto più lontano dal database raggiungibile.
    const res = await app.request("/short-links", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: await cookieDi() },
      body: JSON.stringify({ percorso: "https://esempio.it/pagina" }),
    });
    assert.equal(res.status, 400);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "percorso-non-consentito");
  });
});

// ⚠️ COSA RESTA FUORI (dichiarato, 154 §3): il caso felice (creazione ed
// elenco) passa da `ensureShortLinkTables()` + `db.execute` (short-links.ts) e
// l'elenco anche da `puoUsareIlPro` — dipendenze non iniettabili e nessun
// `mock.module` nel corridoio condiviso. La prima riga che blocca è
// `ensureShortLinkTables()` dentro POST /. Non è un difetto: è il confine.

