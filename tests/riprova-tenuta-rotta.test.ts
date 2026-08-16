// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA DELLA RIPROVA, ESEGUITA DAVVERO (voce 131, giro correttivo 15/8).
//
// ── PERCHE' QUESTO FILE NON ESISTEVA, ED E' IL PUNTO ──
// Il gestore di `POST /api/ai/immagini/riprova` non era eseguito da NESSUNA
// prova: le unitarie provavano la funzione pura con le dipendenze iniettate, e
// la prova in browser sostituiva la rotta con una finta di Playwright. Quindi
// 3452 controlli unitari e 74 in browser erano tutti compatibili con una rotta
// che accettava una chiave inventata e byte arbitrari.
//
// Qui la rotta gira per davvero — fabbrica con dipendenze iniettate, come
// `createPlannerExportRoute` — e la domanda e' una sola: si puo' entrare senza
// una ricevuta firmata? La risposta deve essere no, e con ZERO scritture.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";

import type { MiddlewareHandler } from "hono";
import sharp from "sharp";

import { creaRottaRiprovaTenuta } from "../src/app/api/[[...route]]/riprova-tenuta";
import type { EsitoConservazione } from "../src/lib/conservazione-generata";
import { emettiRicevuta } from "../src/lib/server/ricevuta-conservazione";

const SEGRETO = "segreto-di-prova-della-rotta-0123456789abcdef";
const segreto = () => SEGRETO;
const T0 = 1_760_000_000_000;
const UTENTE = "utente-1";
const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";
const PROMPT = "un faro sulla scogliera al tramonto";

const sha = (d: Buffer | string) => createHash("sha256").update(d).digest("hex");

const pngVero = async (width = 1216, height = 688) =>
  sharp({ create: { width, height, channels: 3, background: { r: 9, g: 18, b: 36 } } })
    .png()
    .toBuffer();

const entrato = (id = UTENTE): MiddlewareHandler => async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id, email: "chi@example.test" },
  });
  await next();
};

const anonimo: MiddlewareHandler = async (c) => c.json({ error: "unauthorized" }, 401);

/** Il testimone: se questo contatore sale, qualcosa e' stato scritto. */
const banco = (
  opzioni: {
    authenticate?: MiddlewareHandler;
    esito?: EsitoConservazione;
    adesso?: () => number;
  } = {},
) => {
  const chiamate: Array<{ userId: string; chiave: string; contentType: string }> = [];
  let annotate = 0;
  const app = creaRottaRiprovaTenuta({
    authenticate: opzioni.authenticate ?? entrato(),
    consumeLimit: () => ({ allowed: true, remaining: 99, retryAfter: 1 }),
    segreto,
    adesso: opzioni.adesso ?? (() => T0),
    conserva: async (r) => {
      chiamate.push({ userId: r.userId, chiave: r.chiave, contentType: r.contentType });
      return opzioni.esito ?? { stato: "conservata", indirizzo: `/api/files/generate/${r.userId}/x.png` };
    },
    annota: async () => {
      annotate += 1;
    },
  });
  return { app, chiamate, annotate: () => annotate };
};

const posta = (app: ReturnType<typeof creaRottaRiprovaTenuta>, corpo: unknown) =>
  app.request(
    new Request("http://riprova.test/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  );

/** La ricevuta legittima per QUEI byte, con i campi giusti. */
const ricevutaPer = async (
  byte: Buffer,
  sovrascrivi: Partial<{
    userId: string;
    chiave: string;
    sha256: string;
    contentType: string;
    width: number;
    height: number;
    promptSha256: string;
  }> = {},
  adesso: () => number = () => T0,
) =>
  emettiRicevuta(
    {
      userId: UTENTE,
      chiave: CHIAVE,
      sha256: sha(byte),
      contentType: "image/png",
      width: 1216,
      height: 688,
      promptSha256: sha(PROMPT),
      ...sovrascrivi,
    },
    { segreto, adesso },
  );

const dataUrl = (byte: Buffer, tipo = "image/png") =>
  `data:${tipo};base64,${byte.toString("base64")}`;

// ═══════════════════════════════════════════════════════════════════════════

describe("⚠️ IL CONTROESEMPIO: senza ricevuta non si entra", () => {
  it("una chiave UUID nuova di zecca piu' un PNG valido: RIFIUTATA, zero scritture", async () => {
    // E' esattamente l'attacco: la persona e' autenticata, il PNG e' vero, la
    // chiave e' un UUID appena inventato. Prima questo passava.
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: "11111111-2222-4333-8444-555555555555",
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true, `atteso un rifiuto, arrivato ${risposta.status}`);
    assert.equal(chiamate.length, 0, "NIENTE deve essere stato scritto");
  });

  it("il vecchio campo «chiave» non e' piu' un'autorizzazione", async () => {
    // La rotta accettava `chiave`: se continuasse ad accettarlo, il rinominare
    // sarebbe solo cosmetico.
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, { chiave: CHIAVE, data: dataUrl(byte), prompt: PROMPT });
    assert.equal(risposta.status, 400, "una richiesta senza ricevuta non e' valida");
    assert.equal(chiamate.length, 0);
  });

  it("spazzatura al posto della ricevuta: rifiutata, zero scritture", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    for (const finta of ["", "abc", "abc.def", "...", "a".repeat(4000)]) {
      const risposta = await posta(app, { ricevuta: finta, data: dataUrl(byte), prompt: PROMPT });
      assert.equal(risposta.status >= 400, true, `«${finta.slice(0, 12)}» doveva essere rifiutata`);
    }
    assert.equal(chiamate.length, 0);
  });

  it("senza sessione: 401, e non si arriva nemmeno a guardare la ricevuta", async () => {
    const { app, chiamate } = banco({ authenticate: anonimo });
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte),
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    assert.equal(risposta.status, 401);
    assert.equal(chiamate.length, 0);
  });
});

describe("⚠️ la ricevuta e' vera ma non descrive QUESTA richiesta", () => {
  it("byte diversi da quelli firmati: rifiutata, zero scritture", async () => {
    // Il caso che conta: ricevuta legittima riusata per caricare un'altra
    // immagine. Senza il confronto sullo sha, questa e' la falla intera.
    const { app, chiamate } = banco();
    const firmata = await pngVero();
    const altra = await pngVero(1024, 1024);
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(firmata),
      data: dataUrl(altra),
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });

  it("ricevuta di un'altra persona: rifiutata, zero scritture", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte, { userId: "utente-2" }),
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });

  it("misure firmate diverse da quelle rimisurate: rifiutata, zero scritture", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte, { width: 1024, height: 1024 }),
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });

  it("tipo firmato diverso dal tipo vero dei byte: rifiutata, zero scritture", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte, { contentType: "image/webp" }),
      data: dataUrl(byte, "image/webp"),
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });

  it("⚠️ prompt diverso da quello firmato: rifiutata, zero scritture", async () => {
    // Il prompt finisce nella riga del database che la persona rilegge: se non
    // fosse legato, si potrebbe riscrivere la didascalia di una conservazione.
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte),
      data: dataUrl(byte),
      prompt: "tutto un altro testo",
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });

  it("ricevuta scaduta: rifiutata, zero scritture", async () => {
    const { app, chiamate } = banco({ adesso: () => T0 + 15 * 60_000 });
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte),
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });

  it("il corpo non e' un'immagine: rifiutata, zero scritture", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte),
      data: "data:text/html;base64,PHNjcmlwdD4x",
      prompt: PROMPT,
    });
    assert.equal(risposta.status >= 400, true);
    assert.equal(chiamate.length, 0);
  });
});

describe("⚠️ CONTROLLO POSITIVO: la riprova legittima passa e resta idempotente", () => {
  it("una ricevuta valida conserva, e la chiave viene dalla RICEVUTA", async () => {
    // Senza questa prova, tutti i rifiuti qui sopra sarebbero verdi anche con
    // la riprova spenta del tutto — cioe' con la funzione tolta.
    const { app, chiamate, annotate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte),
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    // ⚠️ Il corpo si legge UNA volta sola: `Response` e' a consumo singolo, e
    // leggerlo nel messaggio di un assert lo rende illeggibile all'assert dopo.
    const corpo = (await risposta.json()) as { ok?: boolean; tenuta?: string };
    assert.equal(risposta.status, 200, JSON.stringify(corpo));
    assert.equal(corpo.ok, true);
    assert.equal(chiamate.length, 1);
    assert.equal(chiamate[0].chiave, CHIAVE, "la chiave non arriva dal browser");
    assert.equal(chiamate[0].userId, UTENTE);
    assert.equal(chiamate[0].contentType, "image/png");
    assert.equal(annotate(), 1, "il lieto fine si registra");
  });

  it("due riprove dentro la finestra: stessa chiave, nessun secondo nome", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const ricevuta = await ricevutaPer(byte);
    const corpo = { ricevuta, data: dataUrl(byte), prompt: PROMPT };
    const a = await posta(app, corpo);
    const b = await posta(app, corpo);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(chiamate.length, 2);
    assert.equal(new Set(chiamate.map((x) => x.chiave)).size, 1, "una chiave sola");
    assert.equal(chiamate[0].chiave, CHIAVE);
  });

  it("e due partite insieme finiscono sulla stessa chiave", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const corpo = { ricevuta: await ricevutaPer(byte), data: dataUrl(byte), prompt: PROMPT };
    await Promise.all([posta(app, corpo), posta(app, corpo)]);
    assert.equal(new Set(chiamate.map((x) => x.chiave)).size, 1);
  });

  it("un prompt vuoto e' un prompt: la sua impronta e' quella del vuoto", async () => {
    const { app, chiamate } = banco();
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte, { promptSha256: sha("") }),
      data: dataUrl(byte),
    });
    assert.equal(risposta.status, 200, JSON.stringify(await risposta.json()));
    assert.equal(chiamate.length, 1);
  });

  it("conservazione fallita davvero: 503 col motivo, e non si annota un lieto fine", async () => {
    const { app, chiamate, annotate } = banco({
      esito: { stato: "fallita", motivo: "spazio-pieno" },
    });
    const byte = await pngVero();
    const risposta = await posta(app, {
      ricevuta: await ricevutaPer(byte),
      data: dataUrl(byte),
      prompt: PROMPT,
    });
    assert.equal(risposta.status, 503);
    assert.equal(chiamate.length, 1, "ci ha provato: non e' un rifiuto di sicurezza");
    assert.equal(annotate(), 0);
  });
});
