// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA VERA, L'AUTENTICAZIONE VERA, IL VERIFICATORE VERO (voce 131, 15/8).
//
// ── IL BUCO CHE QUESTO FILE CHIUDE ──
// `riprova-tenuta-rotta.test.ts` esegue la rotta, ma le INIETTA tre cose:
// `authenticate`, `segreto` e `adesso`. Quindi prova il verificatore della
// ricevuta e non prova: il vero `verifyAuth()`, il vero `segretoDiFirma()` che
// legge l'ambiente, e il vero orologio. Un difetto nel cablaggio fra la rotta e
// l'ambiente — la firma emessa con una chiave e verificata con un'altra, o la
// scadenza confrontata col tempo sbagliato — non sarebbe stato preso da NESSUNA
// prova: le unitarie iniettano, e la prova in browser sostituisce la rotta con
// una finta di Playwright.
//
// Qui non si inietta niente. `creaRottaRiprovaTenuta()` senza argomenti usa
// `verifyAuth()`, `segretoDiFirma()` e `Date.now()` veri. L'unica cosa finta e'
// la configurazione dell'autenticazione, che in produzione mette
// l'applicazione padre (`route.ts`, `initAuthConfig(getAuthConfig)`) e qui
// mettiamo noi con un segreto di prova — lo stesso schema, riga per riga, di
// `tests/scollega-429.test.ts`.
//
// ── COME SI ARRIVA A UN VERDETTO SENZA DATABASE NE' S3 ──
// La rotta risponde 200 o 503 **soltanto dopo** aver chiamato chi conserva.
// Quindi un 4xx e' di per se' la prova che non ci e' arrivata: non serve una
// spia iniettata, e non serve Postgres. E' la stessa strada di `scollega-429`,
// che tocca il 429 prima di qualunque lettura.
//
// ⚠️ Cio' che questo file NON prova, detto invece che lasciato intendere: il
// percorso ACCETTATO, che scrive su R2 e in Neon. Quello in locale non esiste.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { describe, it } from "node:test";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { Hono } from "hono";
import sharp from "sharp";

import { creaRottaRiprovaTenuta } from "@/app/api/[[...route]]/riprova-tenuta";
import {
  SCOPO_RICEVUTA,
  TTL_MASSIMO_MS,
  emettiRicevuta,
} from "@/lib/server/ricevuta-conservazione";

// ⚠️ Un segreto di PROVA, dichiarato tale, come in `scollega-429`. Si mette
// nell'ambiente perche' e' proprio quello il percorso da esercitare: la rotta
// non lo riceve, se lo va a prendere da sola con `segretoDiFirma()`.
const SEGRETO = "prova-locale-voce-131-non-per-produzione";
process.env.AUTH_SECRET = SEGRETO;

const COOKIE = "authjs.session-token";
const UTENTE = "utente-prova-131";
const ALTRO = "utente-prova-131-bis";
const PROMPT = "un faro sulla scogliera al tramonto";

/** L'applicazione vera: nessuna dipendenza iniettata nella rotta. */
const app = new Hono()
  .use(
    "*",
    initAuthConfig(() => ({
      secret: SEGRETO,
      providers: [],
      session: { strategy: "jwt" as const },
    })),
  )
  .route("/ai/immagini/riprova", creaRottaRiprovaTenuta());

const sha = (d: Buffer | string) => createHash("sha256").update(d).digest("hex");

const cookieDiSessione = async (id = UTENTE) => {
  const token = await encode({
    token: { sub: id, id },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

const pngVero = (width = 1216, height = 688) =>
  sharp({ create: { width, height, channels: 3, background: { r: 9, g: 18, b: 36 } } })
    .png()
    .toBuffer();

const dataUrl = (byte: Buffer, tipo = "image/png") =>
  `data:${tipo};base64,${byte.toString("base64")}`;

/**
 * Manda la richiesta alla rotta vera.
 *
 * ⚠️ Ogni caso usa un indirizzo diverso della gamma riservata alla
 * documentazione (RFC 5737): il limite a raffica e' quello VERO, per IP, e due
 * casi sullo stesso indirizzo si consumerebbero il tetto a vicenda.
 */
const posta = (corpo: unknown, cookie: string, ip: string) =>
  app.request("/ai/immagini/riprova", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
      host: "localhost",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(corpo),
  });

/** La ricevuta legittima per quei byte, emessa con la chiave VERA d'ambiente. */
const ricevutaPer = async (
  byte: Buffer,
  sovrascrivi: Partial<{
    userId: string; chiave: string; sha256: string; contentType: string;
    width: number; height: number; promptSha256: string;
  }> = {},
  emessaIl: number = Date.now(),
) =>
  emettiRicevuta(
    {
      userId: UTENTE,
      chiave: "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70",
      sha256: sha(byte),
      contentType: "image/png",
      width: 1216,
      height: 688,
      promptSha256: sha(PROMPT),
      ...sovrascrivi,
    },
    // ⚠️ NIENTE `segreto`: si firma con quello che la rotta usera' per
    // verificare. Se i due percorsi divergessero, queste prove cadrebbero.
    { adesso: () => emessaIl },
  );

/** Legge il corpo una volta sola e pretende che NON si sia scritto niente. */
const esito = async (r: Response) => {
  const corpo = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; motivo?: string };
  // 200 e 503 arrivano SOLO dopo aver chiamato chi conserva: qui non devono mai comparire.
  assert.notEqual(r.status, 200, `ha raggiunto la conservazione: ${JSON.stringify(corpo)}`);
  assert.notEqual(r.status, 503, `ha raggiunto la conservazione: ${JSON.stringify(corpo)}`);
  return { stato: r.status, ...corpo };
};

// ═══════════════════════════════════════════════════════════════════════════

describe("⚠️ CONTROLLI POSITIVI: la rotta e' montata e l'autenticazione vera funziona", () => {
  it("stesso corpo, senza cookie: 401 — quindi la rotta c'e' e verifyAuth() morde", async () => {
    // Se fosse 404 l'applicazione non starebbe montando la rotta vera e tutto
    // il resto del file non misurerebbe niente.
    const byte = await pngVero();
    const altra = await pngVero(1024, 1024);
    const corpo = { ricevuta: await ricevutaPer(byte), data: dataUrl(altra), prompt: PROMPT };
    const r = await posta(corpo, "", "203.0.113.11");
    assert.equal(r.status, 401, "senza cookie deve essere 401, non 404 e non 400");
  });

  it("lo STESSO corpo, col cookie firmato: non piu' 401 — cambia solo la sessione", async () => {
    // ⚠️ La coppia e' il punto: identico corpo, unica variabile il cookie. Se
    // questo restasse 401, l'autenticazione finta non sarebbe accettata e ogni
    // rifiuto qui sotto sarebbe verde per il motivo sbagliato.
    const byte = await pngVero();
    const altra = await pngVero(1024, 1024);
    const corpo = { ricevuta: await ricevutaPer(byte), data: dataUrl(altra), prompt: PROMPT };
    const e = await esito(await posta(corpo, await cookieDiSessione(), "203.0.113.12"));
    assert.notEqual(e.stato, 401, "la sessione di prova non e' stata accettata");
    assert.notEqual(e.stato, 404, "la rotta non e' montata dove crediamo");
    assert.equal(e.stato, 400);
    assert.equal(e.error, "immagine-non-corrisponde", "e' passata oltre l'autenticazione");
  });
});

describe("⚠️ IL CONTROESEMPIO, contro la rotta e il verificatore VERI", () => {
  it("utente autenticato + PNG valido + UUID fresco: RIFIUTATO, niente scritture", async () => {
    // L'attacco, in una riga: la persona e' vera, il PNG e' vero, la chiave e'
    // un UUID appena inventato. Prima della ricevuta questo passava.
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: "11111111-2222-4333-8444-555555555555", data: dataUrl(byte), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.13",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.error, "ricevuta-non-valida");
  });

  it("il vecchio campo «chiave» non autorizza piu' niente", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { chiave: "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70", data: dataUrl(byte), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.14",
      ),
    );
    assert.equal(e.stato, 400);
  });

  it("⚠️ FIRMA: una ricevuta firmata con un ALTRO segreto non vale", async () => {
    // Prova che a decidere e' `AUTH_SECRET` dell'ambiente, non una chiave
    // passata dalla prova: qui nessuno inietta niente.
    const byte = await pngVero();
    const buona = await ricevutaPer(byte);
    const chiaro = Buffer.from(buona.split(".")[0], "base64url").toString("utf8");
    const falsa = `${buona.split(".")[0]}.${createHmac("sha256", "un-altro-segreto").update(chiaro).digest("base64url")}`;
    const e = await esito(
      await posta({ ricevuta: falsa, data: dataUrl(byte), prompt: PROMPT }, await cookieDiSessione(), "203.0.113.15"),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.motivo, "firma");
  });

  it("⚠️ CAMPO ALTERATO: payload di una, firma di un'altra", async () => {
    const byte = await pngVero();
    const buona = await ricevutaPer(byte);
    const altra = await ricevutaPer(byte, { width: 1217 });
    const cucita = `${altra.split(".")[0]}.${buona.split(".")[1]}`;
    const e = await esito(
      await posta({ ricevuta: cucita, data: dataUrl(byte), prompt: PROMPT }, await cookieDiSessione(), "203.0.113.16"),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.motivo, "firma");
  });

  it("⚠️ SCOPO: un gettone firmato con la stessa chiave ma altro dominio non entra", async () => {
    const byte = await pngVero();
    const chiaro = Buffer.from((await ricevutaPer(byte)).split(".")[0], "base64url").toString("utf8");
    const altroScopo = chiaro.replace(SCOPO_RICEVUTA, "immaginia/altro-scopo/v1");
    const gettone = `${Buffer.from(altroScopo, "utf8").toString("base64url")}.${createHmac("sha256", SEGRETO).update(altroScopo).digest("base64url")}`;
    const e = await esito(
      await posta({ ricevuta: gettone, data: dataUrl(byte), prompt: PROMPT }, await cookieDiSessione(), "203.0.113.17"),
    );
    assert.equal(e.stato, 400);
  });

  it("⚠️ IDENTITA': la ricevuta di un'altra persona non vale col mio cookie", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte, { userId: ALTRO }), data: dataUrl(byte), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.18",
      ),
    );
    assert.equal(e.stato, 403);
    assert.equal(e.error, "ricevuta-di-un-altro");
  });
});

describe("⚠️ SCADENZA, misurata con l'orologio VERO del server", () => {
  // La rotta non riceve nessun `adesso`: usa `Date.now()`. Qui si sposta solo
  // l'istante di EMISSIONE — cioe' si usa l'API legittima — e si guarda che il
  // confronto lo faccia il server.

  it("emessa TTL fa: e' scaduta al limite esatto", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte, {}, Date.now() - TTL_MASSIMO_MS), data: dataUrl(byte), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.19",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.motivo, "scaduta");
  });

  it("emessa ben oltre il TTL: scaduta", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte, {}, Date.now() - TTL_MASSIMO_MS - 60_000), data: dataUrl(byte), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.20",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.motivo, "scaduta");
  });

  it("⚠️ CONTROLLO POSITIVO della scadenza: dentro la finestra NON e' scaduta", async () => {
    // Senza questa riga le due prove qui sopra sarebbero verdi anche con una
    // verifica che dichiara scaduto tutto. Si arriva fino al confronto dei
    // byte — un passo OLTRE la scadenza — e li' ci si ferma, senza scrivere.
    const byte = await pngVero();
    const altra = await pngVero(1024, 1024);
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte, {}, Date.now() - 60_000), data: dataUrl(altra), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.21",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.error, "immagine-non-corrisponde", "e' passata oltre il controllo di scadenza");
    assert.notEqual(e.motivo, "scaduta");
  });
});

describe("⚠️ e cio' che arriva dal browser non decide niente", () => {
  it("prompt diverso da quello firmato: rifiutato", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte), data: dataUrl(byte), prompt: "tutto un altro testo" },
        await cookieDiSessione(),
        "203.0.113.22",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.error, "prompt-non-corrisponde");
  });

  it("tipo dichiarato diverso dal tipo firmato: rifiutato", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte, { contentType: "image/webp" }), data: dataUrl(byte, "image/webp"), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.23",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.error, "tipo-non-corrisponde");
  });

  it("misure firmate diverse da quelle rimisurate: rifiutato", async () => {
    const byte = await pngVero();
    const e = await esito(
      await posta(
        { ricevuta: await ricevutaPer(byte, { width: 1024, height: 1024 }), data: dataUrl(byte), prompt: PROMPT },
        await cookieDiSessione(),
        "203.0.113.24",
      ),
    );
    assert.equal(e.stato, 400);
    assert.equal(e.error, "misure-non-corrispondono");
  });
});
