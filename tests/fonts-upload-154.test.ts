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

import appRotta from "@/app/api/[[...route]]/fonts-upload";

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
  .route("/fonts-upload", appRotta);

/** La sessione di prova: firmata qui, vale qui. */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("fonts-upload (154): la porta dei font, senza toccare lo storage", () => {
  test("caricamento senza sessione: 401", async () => {
    const res = await app.request("/fonts-upload", { method: "POST" });
    assert.equal(res.status, 401);
  });

  test("corpo che non è multipart: 400 multipart-mancante (comportamento attuale, non c'è zValidator)", async () => {
    const res = await app.request("/fonts-upload", {
      method: "POST",
      headers: { "content-type": "text/plain", cookie: await cookieDi() },
      body: "ciao",
    });
    assert.equal(res.status, 400);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "multipart-mancante");
  });

  test("multipart senza la dichiarazione di licenza: 400 licenza-mancante", async () => {
    const form = new FormData();
    form.set("file", new File([new Uint8Array([0, 1, 0, 0])], "font.ttf"));
    const res = await app.request("/fonts-upload", {
      method: "POST",
      headers: { cookie: await cookieDi() },
      body: form,
    });
    assert.equal(res.status, 400);
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "licenza-mancante");
  });

  test("licenza dichiarata ma il file non è un font: 415 col motivo", async () => {
    const form = new FormData();
    form.set("licenza", "1");
    form.set("file", new File([new TextEncoder().encode("ciao")], "font.ttf"));
    const res = await app.request("/fonts-upload", {
      method: "POST",
      headers: { cookie: await cookieDi() },
      body: form,
    });
    assert.equal(res.status, 415);
    const corpo = (await res.json()) as { error?: string };
    assert.ok(corpo.error?.startsWith("font-"), `motivo mancante: ${corpo.error}`);
  });
});

// ⚠️ COSA RESTA FUORI (dichiarato, 154 §3): il caso felice passa da
// `pianoPerLeQuote(me, …)` (database) e poi `scriviConTetto` (storage vero,
// 0.8) — fonts-upload.ts. La prima riga che blocca è `pianoPerLeQuote`.
// Documentato anche qui sopra: la rotta NON ha zValidator (è della 157) e il
// corpo non-multipart risponde 400 con la sua etichetta, non con uno schema.

