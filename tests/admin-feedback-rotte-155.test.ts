// ─────────────────────────────────────────────────────────────────────────────
// PROVA DELLA ROTTA ADMIN VERA (incarico 155: questa rotta non ne aveva nessuna).
//
// Stampo `tests/scollega-429.test.ts`: l'applicazione Hono VERA importata e
// montata, con la configurazione d'autenticazione di prova (segreto locale) e
// — dove serve — una sessione firmata al volo con `@auth/core/jwt`.
//
// ⚠️ IL VARCO ADMIN È NEL DATABASE: `allowAdminRead`/`allowAdminSuper` leggono
// il ruolo con `getAdminRole` (admin-auth.ts), e la chiave d'avvio non apre
// senza la query «esiste un superuser?». Senza banco il ruolo non c'è mai:
// la prova di sicurezza pretende 401 su OGNI rotta, i corpi validi fermano al
// validatore dove questo sta PRIMA del varco, e i casi felici sono dichiarati
// con `test.todo` — la riga che li blocca sta nella ricevuta. Nessun difetto
// curato: il territorio di questa lettera è solo questo file.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";

import appRottaImportato from "@/app/api/[[...route]]/admin-feedback-rotte";

// ⚠️ L'interop del transpilatore a volte incarta l'esportazione default
// ({ default: app } invece di app): ci si spalanca, e vale per tutti i casi.
const appRotta = ((appRottaImportato as unknown as { default?: unknown }).default ??
  appRottaImportato) as typeof appRottaImportato;

const SEGRETO = "prova-locale-155-non-per-produzione";
const COOKIE = "authjs.session-token";
const UTENTE = "utente-prova-155";

const app = new Hono()
  .use(
    "*",
    initAuthConfig(() => ({
      secret: SEGRETO,
      providers: [],
      session: { strategy: "jwt" as const },
    })),
  )
  .route("/admin/feedback", appRotta);

/** La sessione di prova: firmata qui, vale qui (ma il ruolo lo dice il database). */
const cookieDi = async (utente = UTENTE): Promise<string> => {
  const token = await encode({
    token: { sub: utente, id: utente },
    secret: SEGRETO,
    salt: COOKIE,
  });
  return `${COOKIE}=${token}`;
};

describe("lettura, letto, accetta, decidi", () => {
    test("senza sessione: 401", async () => {
      const res = await app.request("/admin/feedback", {
        method: "GET",
      });
      assert.equal(res.status, 401);
    });

    test("con sessione ma senza gradi", async () => {
    const cookie = await cookieDi();
    const prove: Array<{ nome: string; percorso: string; req: RequestInit }> = [
      { nome: "lettura", percorso: "/admin/feedback", req: { method: "GET", headers: { cookie } } },
      { nome: "letto", percorso: "/admin/feedback/fb-1/read", req: { method: "POST", headers: { cookie } } },
      { nome: "accetta", percorso: "/admin/feedback/fb-1/accetta", req: { method: "POST", headers: { cookie } } },
      { nome: "decidi", percorso: "/admin/feedback/fb-1/decidi", req: { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({"esito": "accolta"}) } },
    ];
    for (const p of prove) {
      const res = await app.request(p.percorso, p.req);
      assert.equal(res.status, 401, `${p.nome}: la rotta non difende il varco`);
    }
    });

    test("decidi con esito fuori scala: 400 del validatore (prima del varco)", async () => {
      const res = await app.request("/admin/feedback/fb-1/decidi", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: await cookieDi() },
        body: JSON.stringify({"esito": "boh"}),
      });
      assert.equal(res.status, 400);
    });

    test.todo(
      "il felice (leggiFeedback, segnaLetto, decidiSegnalazione) passa dal database: senza banco non si costruisce",
    );
});
