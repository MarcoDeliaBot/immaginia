import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-segnala-220-0123456789abcdef";
const NOME_COOKIE = "__Secure-authjs.session-token";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 298, LETTERA 220: segnalare un MESSAGGIO ricevuto.
//
// La metà «richiesta» della voce è in produzione dal 16/8 (contatti.ts:237);
// questa prova copre la metà mancante. L'idioma è quello di
// `contatti-rotte.test.ts`: route handler VERO, sessione firmata, e il
// controllo positivo che distingue «fermata dal muro» da «rotta rotta».
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ L'ambiente si dichiara QUI, prima dell'import del handler (idioma
// contatti-rotte): `DATABASE_URL` al ripiego locale (la query muore prima di
// aprire un socket: il 503 qui sotto è deterministico) e `AUTH_SECRET` prima
// del primo import, altrimenti `authjs` risponde 401 per il motivo sbagliato.
const RIPIEGO_LOCALE = "postgresql://build:build@127.0.0.1:5432/immaginia";
process.env.DATABASE_URL = RIPIEGO_LOCALE;
// La 228 ha convertito il freno al condiviso: su una macchina senza database
// il condiviso fallisce chiuso (429 alla prima chiamata) e il 503 deterministico
// della prova non arriva. Lo store in memoria ha il conteggio fresco a processo.
process.env.RATE_LIMIT_STORE = "memoria";

const handler = (() => {
  let caricato: Promise<typeof import("@/app/api/[[...route]]/route")> | null = null;
  return () => {
    if (!caricato) {
      process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
      caricato = import("@/app/api/[[...route]]/route");
    }
    return caricato;
  };
})();

const sessione = async (userId: string): Promise<string> => {
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
  const { encode } = await import("@auth/core/jwt");
  const token = await encode({
    token: { id: userId, sub: userId },
    secret: process.env.AUTH_SECRET as string,
    salt: NOME_COOKIE,
    maxAge: 3_600,
  });
  return `${NOME_COOKIE}=${token}`;
};

const chiama = async (
  percorso: string,
  opzioni: { corpo?: unknown; cookie?: string } = {},
) => {
  const { POST } = await handler();
  const richiesta = new Request(BASE + percorso, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(opzioni.cookie ? { cookie: opzioni.cookie } : {}),
    },
    body: JSON.stringify(opzioni.corpo ?? {}),
  });
  return POST(richiesta);
};

test("401: senza sessione la rotta si ferma prima di guardare qualsiasi cosa", async () => {
  const r = await chiama("/api/social/messages/m1/segnala", {
    corpo: { reason: "spam" },
  });
  assert.equal(r.status, 401);
});

test("400: con sessione, un motivo fuori dall'elenco è rifiutato dal validatore", async () => {
  // Gli stessi sei motivi di /social/report e di contatti: un elenco nuovo qui
  // sarebbe il primo gradino verso due elenchi che divergono.
  const cookie = await sessione("utente-220");
  const r = await chiama("/api/social/messages/m1/segnala", {
    corpo: { reason: "boh" },
    cookie,
  });
  assert.equal(r.status, 400);
});

test("503: corpo buono, la richiesta arriva fino al negozio dati", async () => {
  // Il 503 NON è un guasto: sulla macchina di prova il database non c'è, e
  // arrivare a 503 significa aver attraversato validatore, freno e SELECT.
  // È la stessa misura dichiarata da contatti-rotte e dalla 155.
  const cookie = await sessione("utente-220");
  const r = await chiama("/api/social/messages/m1/segnala", {
    corpo: { reason: "harassment", details: "Messaggio ripetuto e ostile" },
    cookie,
  });
  assert.equal(r.status, 503);
});

// ── IL FRENO CONDIVISO (D1): UN budget di segnalazioni, non due ─────────────
const SORGENTE = "src/app/api/[[...route]]/social-messages.ts";

const estraiRotta = (sorgente: string): string => {
  const inizio = sorgente.indexOf('"/messages/:id/segnala"');
  assert.ok(inizio >= 0, "la rotta non è montata in social-messages.ts");
  const fine = sorgente.indexOf("app.get(", inizio);
  return sorgente.slice(inizio, fine === -1 ? sorgente.length : fine);
};

const frenoPrimaDelDatabase = (rotta: string): boolean => {
  const chiamate = rotta.split('socialMutationLimit("report"').length - 1;
  if (chiamate !== 1) return false;
  const freno = rotta.indexOf('socialMutationLimit("report"');
  const primaScrittura = rotta.indexOf("db.execute");
  return primaScrittura === -1 ? true : freno < primaScrittura;
};

test("D1: il freno è socialMutationLimit('report'), esattamente una, PRIMA del database", () => {
  const rotta = estraiRotta(readFileSync(SORGENTE, "utf8"));
  // Lo stesso contatore di /social/report: chi ha finito il budget lì non
  // ricomincia qui. E sta prima di ogni db.execute: il freno che arriva dopo
  // la SELECT non risparmia il database, che è il suo mestiere.
  assert.equal(frenoPrimaDelDatabase(rotta), true);
});

test("CONTROLLO POSITIVO: il freno spostato dopo la SELECT arrossisce", () => {
  const rotta = estraiRotta(readFileSync(SORGENTE, "utf8"));
  // La mutazione simula lo spostamento del freno dopo la SELECT: se il
  // rilevatore non la vedesse, la prova sopra starebbe verde anche sbagliata.
  const senza = rotta.replace(
    /const rateLimit = socialMutationLimit\("report", me\);\s*if \(rateLimit\) return c\.json\(rateLimit, 429\);/,
    "",
  );
  // Lo sposta DOPO la SELECT, cioè dopo il primo db.execute: il danno che la
  // prova esiste per impedire.
  const mutato = senza.replace(
    "!(await registraSegnalazione(me, {",
    'const rateLimit = socialMutationLimit("report", me);\n      if (rateLimit) return c.json(rateLimit, 429);\n      if (!(await registraSegnalazione(me, {',
  );
  assert.notEqual(mutato, rotta, "la mutazione non ha toccato niente");
  assert.equal(frenoPrimaDelDatabase(mutato), false);
});

// ── PURA: L'OGGETTO DEL TICKET ───────────────────────────────────────────────
test("oggettoSegnalazione: i subject dei ticket vivi non si spostano di una virgola", async () => {
  const { oggettoSegnalazione } = await import("@/lib/server/social-segnalazioni");
  // profile e design sono IDENTICI a come li scriveva la rotta dal 30/8:
  // è il testo con cui le pratiche aperte compaiono nella console.
  assert.equal(oggettoSegnalazione("profile", "p1"), "Profilo segnalato: p1");
  assert.equal(oggettoSegnalazione("design", "d1"), "Design segnalato: d1");
  // E la famiglia si allarga (voce 298).
  assert.equal(oggettoSegnalazione("message", "m1"), "Messaggio segnalato: m1");
});

test("CONTROLLO POSITIVO: la rotta è montata davvero in route.ts", async () => {
  // Se domani qualcuno togliesse registerSocialMessages(app) da social.ts,
  // il 400 qui sopra diventerebbe 404 e queste prove lo direbbero col
  // numero sbagliato. Il montaggio si congela nel sorgente.
  const social = readFileSync("src/app/api/[[...route]]/social.ts", "utf8");
  assert.ok(social.includes("registerSocialMessages(app);"), "montaggio rimosso");
});
