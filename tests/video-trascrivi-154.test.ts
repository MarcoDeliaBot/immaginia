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

import appRotta from "@/app/api/[[...route]]/video-trascrivi";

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
  .route("/video-trascrivi", appRotta);

/** La sessione di prova: firmata qui, vale qui. */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("video-trascrivi (154): chi chiede e che cosa succede senza servizio", () => {
  test("trascrizione senza sessione: 401", async () => {
    const res = await app.request("/video-trascrivi", { method: "POST" });
    assert.equal(res.status, 401);
  });

  test("senza WHISPER_ENDPOINT la risposta è onesta: 503 servizio-assente", async () => {
    // Comportamento attuale documentato: l'endpoint si legge a ogni chiamata e
    // il rifiuto arriva PRIMA del freno e della quota — zero addebiti.
    delete process.env.WHISPER_ENDPOINT;
    const res = await app.request("/video-trascrivi", {
      method: "POST",
      headers: { cookie: await cookieDi() },
    });
    assert.equal(res.status, 503);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "servizio-assente");
  });

  test.todo(
    "il caso felice con il trascrittore finto — `quotaEsaurita` passa dal database e non è iniettabile (video-trascrivi.ts), il corridoio non passa i mock di modulo",
  );

  // ⚠️ NON PROVABILE SENZA CAMBIARE LA ROTTA (dichiarato, 154 §3): il caso
  // felice con il trascrittore finto — la lettura della quota
  // (`quotaEsaurita`, che passa dal database) sta TRA il varco di sessione e
  // la chiamata al servizio, e le dipendenze non sono iniettabili; il corridoio
  // condiviso non passa `--experimental-test-module-mocks`. Il costo della
  // trascrizione segna solo dopo una risposta ricevuta (misurato nel codice).
});

// ⚠️ Documentato e NON curato qui: la rotta non ha zValidator (è della 157);
// un corpo non-multipart con endpoint e quota validi risponde 400
// «multipart-mancante», ma quel caso sta dietro la quota e qui non si raggiunge.

