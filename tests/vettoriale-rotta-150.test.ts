import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { DipendenzeTetto } from "../src/lib/server/tetto-ai";
import type { RateLimitDecision } from "../src/lib/rate-limit";

// Il segreto finto DEVE esistere prima che il modulo della rotta venga
// importato (verifyAuth lo legge alla creazione della rotta di default),
// e la chiave fal è finta: nessuna chiamata vera esce dal banco.
process.env.AUTH_SECRET ??= "segreto-di-prova-384";
process.env.FAL_KEY ??= "chiave-di-prova-384";

import { createVettorialeRoute } from "../src/app/api/[[...route]]/vettoriale";

// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 150 (voce 60) — LA PROVA DI ROTTA CHE LA RICEVUTA PROMETTEVA E CHE
// MANCAVA (completata dalla lettera 385 della catena, 15/9): i cancelli della
// rotta vettoriale nella STESSA SEQUENZA del binario condiviso —
//   400 richiesta → 401 → 403 Pro → freno a raffica (429, ZERO chiamate a
//   fal) → quota del mese (429) → tetto globale 162 (429) → 200 col file e
//   il consumo segnato UNA volta sola; il fallimento di fal → 502 e NESSUN
//   consumo.
//
// Nessuna rete, nessun database: authenticate, hasPro, raffica, letturaQuota,
// tetto, fetcher e segna sono INIETTABILI (il disegno della rotta).
// ─────────────────────────────────────────────────────────────────────────────

interface Opzioni {
  autenticato?: boolean;
  pro?: boolean;
  raffica?: "ferma" | "passa";
  lettura?: { piano: string; usate: number; usateOggi: number };
  tetto?: DipendenzeTetto;
  fetcherOk?: boolean;
  conteggio?: { fal: number; segna: number };
}

const rispostaFal = {
  images: [{ url: "https://recraft.example/illustrazione.png", width: 1024, height: 1024 }],
};

const appCon = (opzioni: Opzioni = {}) => {
  const conteggio = opzioni.conteggio ?? { fal: 0, segna: 0 };
  const app = createVettorialeRoute({
    authenticate: async (c: unknown, prossima: () => Promise<void>) => {
      const contesto = c as { set: (k: string, v: unknown) => void };
      if (opzioni.autenticato !== false)
        contesto.set("authUser", { token: { id: "utente-1", email: "t@t.io" } });
      await prossima();
    },
    hasPro: async () => opzioni.pro !== false,
    raffica: (async (c: unknown, nome: string, quante: number) => {
      void nome;
      void quante;
      return opzioni.raffica === "ferma"
        ? ((c as { json: (body: unknown, status: number) => Response }).json(
            { data: null, error: "quota-ai" },
            429,
          ) as unknown as Response)
        : null;
    }) as unknown as (c: unknown, nome: string, quante: number) => Promise<Response | null>,
    letturaQuota: opzioni.lettura
      ? (async () => opzioni.lettura as never)
      : undefined,
    tetto: opzioni.tetto,
    fetcher: (async () => {
      conteggio.fal += 1;
      return opzioni.fetcherOk === false
        ? new Response("boom", { status: 500 })
        : new Response(JSON.stringify(rispostaFal), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
    }) as unknown as typeof fetch,
    segna: async () => {
      conteggio.segna += 1;
    },
  });
  return { app, conteggio };
};

const richiesta = (
  app: ReturnType<typeof createVettorialeRoute>,
  corpo: Record<string, unknown> = { prompt: "un'illustrazione vettoriale di una volpe" },
) =>
  app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

describe("la rotta vettoriale usa IL BINARIO CONDIVISO, nella sequenza del rito", () => {
  test("400: corpo non valido, prima di ogni altra cosa", async () => {
    const { app } = appCon();
    const risposta = await richiesta(app, { prompt: "a" });
    assert.equal(risposta.status, 400);
    const corpo = (await risposta.json()) as { error?: string };
    assert.equal(corpo.error, "richiesta-vettoriale-non-valida");
  });

  test("401 chi non è autenticato", async () => {
    const { app } = appCon({ autenticato: false });
    const risposta = await richiesta(app);
    assert.equal(risposta.status, 401);
  });

  test("403 chi non è Pro — la voce è Pro, come ordinato", async () => {
    const { app } = appCon({ pro: false });
    const risposta = await richiesta(app);
    assert.equal(risposta.status, 403);
    const corpo = (await risposta.json()) as { error?: string };
    assert.equal(corpo.error, "premium-required");
  });

  test("il freno a raffica blocca con 429 e ZERO chiamate a fal", async () => {
    const conteggio = { fal: 0, segna: 0 };
    const creato = appCon({ raffica: "ferma", conteggio });
    const risposta = await richiesta(creato.app);
    assert.equal(risposta.status, 429);
    assert.equal(conteggio.fal, 0, "fal chiamato nonostante il freno");
    assert.equal(conteggio.segna, 0);
  });

  test("il tetto del mese blocca con 429 e zero chiamate a fal", async () => {
    const conteggio = { fal: 0, segna: 0 };
    const tetto: DipendenzeTetto = {
      pianoDi: async () => "gratis" as const,
      tettoDi: async () => 16,
      usateDi: async () => 16,
      segna: async () => {},
    };
    const creato = appCon({
      tetto,
      lettura: { piano: "gratis", usate: 16, usateOggi: 0 },
      conteggio,
      fetcherOk: false,
    });
    const risposta = await richiesta(creato.app);
    assert.equal(risposta.status, 429);
    const corpo = (await risposta.json()) as { error?: string; piano?: string };
    assert.equal(corpo.error, "quota-ai");
    assert.equal(conteggio.fal, 0, "fal non è stato chiamato");
  });

  test("200 col file, e il consumo è segnato UNA volta sola", async () => {
    const conteggio = { fal: 0, segna: 0 };
    const creato = appCon({ conteggio });
    const risposta = await richiesta(creato.app);
    assert.equal(risposta.status, 200);
    const corpo = (await risposta.json()) as {
      url?: string;
      width?: number;
      height?: number;
    };
    assert.ok(corpo.url?.includes("recraft.example"), "l'URL dell'illustrazione manca");
    assert.equal(conteggio.fal, 1, "una chiamata sola a fal");
    assert.equal(conteggio.segna, 1, "il consumo è segnato una volta sola");
  });

  test("il fallimento di fal è 502 e NON segna il consumo", async () => {
    const conteggio = { fal: 0, segna: 0 };
    const creato = appCon({ conteggio, fetcherOk: false });
    const risposta = await richiesta(creato.app);
    assert.equal(risposta.status, 502);
    assert.equal(conteggio.segna, 0, "una generazione fallita non mangia la quota");
  });
});
