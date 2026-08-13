import assert from "node:assert/strict";
import test from "node:test";

import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { encode } from "@auth/core/jwt";

import { consumeRateLimit } from "@/lib/rate-limit";
import usersApp from "@/app/api/[[...route]]/users";

// ─────────────────────────────────────────────────────────────────────────────
// IL RAMO 429 DELLA ROTTA CHE SCOLLEGA, ESERCITATO DAVVERO (voce 57, 13/8)
//
// ── PERCHE' NON BASTAVA GUARDARE IL SORGENTE ──
// Le altre prove di questa voce leggono il codice: valgono come rete contro la
// regressione di scrittura, non come misura del comportamento. Ma «l'intestazione
// `Retry-After` c'e' e porta dei SECONDI» e' una domanda sul comportamento, e
// una riga scritta giusta puo' comunque produrre il numero sbagliato — bastava
// passare i millisecondi della finestra invece dei secondi di attesa, e nessuna
// ricerca testuale se ne accorgerebbe.
//
// Qui la rotta viene CHIAMATA. E' la rotta vera, importata da `users.ts`:
// l'unica cosa finta e' la configurazione dell'autenticazione, che nel prodotto
// la mette l'applicazione padre (`route.ts`) e qui la mettiamo noi con un
// segreto di prova.
//
// ── COME SI ARRIVA AL 429 SENZA UN DATABASE ──
// Il tetto si consuma **dall'esterno**, sulla stessa chiave che usa la rotta
// (`scollega-provider:<indirizzo>`), e poi si manda UNA richiesta. Cosi' il
// controllo del tetto scatta PRIMA di qualunque lettura, e la prova non ha
// bisogno di Postgres. E' anche il motivo per cui e' veloce e non intermittente.
//
// ⚠️ L'indirizzo e' `203.0.113.57`, della gamma riservata alla documentazione
// (RFC 5737): non e' di nessuno, quindi la chiave non puo' pestare i piedi a
// un'altra prova che gira insieme a questa.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-voce-57-non-per-produzione";
const COOKIE = "authjs.session-token";
const INDIRIZZO = "203.0.113.57";
const TETTO = 30;
const FINESTRA_MINUTI = 15;

/** L'applicazione vera, con la sola configurazione dell'autenticazione finta. */
const app = new Hono()
  .use(
    "*",
    initAuthConfig(() => ({
      secret: SEGRETO,
      providers: [],
      session: { strategy: "jwt" as const },
    })),
  )
  .route("/users", usersApp);

const cookieDiSessione = async () => {
  const token = await encode({
    token: { sub: "utente-prova-57", id: "utente-prova-57" },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

const chiamaScollega = async (cookie: string, ip: string) =>
  app.request("/users/me/collegamenti/google", {
    method: "DELETE",
    headers: { cookie, "x-forwarded-for": ip, host: "localhost" },
  });

test("CONTROLLO POSITIVO: senza sessione la rotta risponde 401, quindi e' raggiungibile", async () => {
  // Se questa fosse 404, l'applicazione di prova non starebbe montando la rotta
  // vera e tutto il resto del file non misurerebbe niente.
  const r = await chiamaScollega("", "203.0.113.99");
  assert.equal(r.status, 401, "senza cookie deve rispondere 401, non 404");
});

test("CONTROLLO POSITIVO: con la sessione la rotta entra nel corpo del gestore", async () => {
  // Senza database la cancellazione non puo' riuscire: quello che conta e' che
  // NON sia piu' un 401, cioe' che l'autenticazione finta funzioni.
  const r = await chiamaScollega(await cookieDiSessione(), "203.0.113.98");
  assert.notEqual(r.status, 401, "la sessione di prova non e' stata accettata");
  assert.notEqual(r.status, 404, "la rotta non e' montata dove crediamo");
});

test("esaurito il tetto, la rotta risponde 429 con Retry-After in SECONDI", async () => {
  const cookie = await cookieDiSessione();
  const chiave = `scollega-provider:${INDIRIZZO}`;

  // Si consuma il tetto dall'esterno, sulla chiave della rotta.
  let ultima;
  for (let i = 0; i < TETTO; i += 1) {
    ultima = consumeRateLimit(chiave, TETTO, FINESTRA_MINUTI * 60_000);
  }
  assert.equal(ultima?.allowed, true, "il trentesimo tentativo deve essere ancora permesso");

  const r = await chiamaScollega(cookie, INDIRIZZO);
  assert.equal(r.status, 429, "il trentunesimo deve essere rifiutato");

  // ── L'INTESTAZIONE ──
  const intestazione = r.headers.get("Retry-After");
  assert.ok(intestazione, "manca l'intestazione `Retry-After`");
  assert.match(intestazione, /^\d+$/, `«${intestazione}» non e' un numero intero di secondi`);

  const secondi = Number(intestazione);
  assert.ok(secondi >= 1, `l'attesa deve essere almeno 1 secondo (${secondi})`);

  // ⚠️ **LA MISURA CHE DISTINGUE I SECONDI DAI MILLISECONDI.** La finestra e' di
  // 15 minuti: in secondi l'attesa sta entro 900, in millisecondi sarebbe
  // 900.000. E' l'errore che una lettura del codice non vede, perche' la riga
  // `String(blocked.retryAfter)` sarebbe scritta identica in tutti e due i casi.
  assert.ok(
    secondi <= FINESTRA_MINUTI * 60,
    `${secondi} e' fuori dalla finestra di ${FINESTRA_MINUTI} minuti: sono millisecondi, non secondi`,
  );

  // ── E il corpo dice la stessa cosa dell'intestazione ──
  const corpo = (await r.json()) as { error?: string; retryAfter?: number; esito?: string };
  assert.equal(corpo.error, "rate-limit");
  assert.equal(corpo.retryAfter, secondi, "intestazione e corpo devono concordare");

  // Il tetto scatta PRIMA di toccare il database: nessun esito di scollegamento.
  assert.equal(corpo.esito, undefined, "il ramo 429 non deve aver provato a scollegare niente");
});

test("il tetto e' per indirizzo: un altro indirizzo non e' bloccato", async () => {
  // Se il tetto fosse globale, bastherebbe una persona a impedire a tutti gli
  // altri di scollegare un provider.
  const r = await chiamaScollega(await cookieDiSessione(), "203.0.113.58");
  assert.notEqual(r.status, 429, "un indirizzo diverso non deve trovare il tetto esaurito");
});
