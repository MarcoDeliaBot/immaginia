import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import { createCanvasAiRoute, livelliDaRisposta } from "../src/app/api/[[...route]]/canvas-ai";
import {
  estraiPrimoJson,
  PROMPT_SISTEMA_CANVAS,
  rispostaCanvasSchema,
} from "../src/lib/server/prompt-italiani";
import { bloccoQuota, type LetturaQuota } from "../src/lib/server/blocco-quota";
import type { RateLimitDecision } from "../src/lib/rate-limit";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 387 — CANVAS AI, SESSIONE 1: LA ROTTA CON I FRENI (piano §4/§5).
//
// Il freno è l'idioma 243/286: Free a muro → 429 e ZERO chiamate al motore;
// Ultra → 200 con UNA chiamata; `aiGiorno` a 0 → bloccato (la 269 governa
// anche questa); motore assente o spazzatura → 200 con la proposta LOCALE
// deterministica e l'origine dichiarata. Nessuna rete, nessun database:
// la factory è iniettabile.
// ─────────────────────────────────────────────────────────────────────────────

const autenticazioneFinta = async (
  c: { set: (chiave: string, valore: unknown) => void },
  prossima: () => Promise<void>,
) => {
  c.set("authUser", { token: { id: "utente-1", email: "t@t.io" } });
  await prossima();
};

const lasciaPassare = { allowed: true, remaining: 9, retryAfter: 1 } as RateLimitDecision;

const appCon = ({
  lettura,
  gateway,
  raffica,
}: {
  lettura?: () => Promise<LetturaQuota>;
  gateway?: () => Promise<string | null>;
  raffica?: () => RateLimitDecision;
}) =>
  createCanvasAiRoute({
    authenticate: autenticazioneFinta,
    ...(raffica ? { raffica: raffica as never } : { raffica: () => lasciaPassare }),
    ...(lettura
      ? { blocco: ((c: never, op: never) => bloccoQuota(c, op, { lettura })) as never }
      : {}),
    ...(gateway ? { llm: gateway } : {}),
    registra: async () => {},
    segna: async () => {},
  });

const richiesta = (
  app: ReturnType<typeof createCanvasAiRoute>,
  corpo: Record<string, unknown> = { prompt: "manifesto per un concerto di rock", larghezza: 1080, altezza: 1080 },
) =>
  app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

const JSON_AI_BUONO =
  "Certo! Ecco la proposta: {\"oggetti\":[" +
  '{"tipo":"titolo","testo":"ROCK LIVE","x":40,"y":30,"larghezza":1000,"altezza":120},' +
  '{"tipo":"sottotitolo","testo":"Sabato 21:00 — Arena","x":40,"y":170,"larghezza":800,"altezza":60}' +
  "]} Spero ti piaccia!";

describe("387: lo schema RispostaCanvas è strict (piano §3.2)", () => {
  test("un JSON buono dentro il discorso del modello passa", () => {
    const risposta = rispostaCanvasSchema.parse(estraiPrimoJson(JSON_AI_BUONO));
    assert.equal(risposta.oggetti.length, 2);
    assert.equal(risposta.oggetti[0]?.tipo, "titolo");
  });

  test("un campo in più, un tipo inventato, un testo lungo: si scarta TUTTO", () => {
    assert.throws(() =>
      rispostaCanvasSchema.parse({ oggetti: [], extra: 1 }),
    );
    assert.throws(() =>
      rispostaCanvasSchema.parse({
        oggetti: [{ tipo: "video", x: 0, y: 0, larghezza: 10, altezza: 10 }],
      }),
    );
    assert.throws(() =>
      rispostaCanvasSchema.parse({
        oggetti: [{ tipo: "corpo", testo: "x".repeat(201), x: 0, y: 0, larghezza: 10, altezza: 10 }],
      }),
    );
    // tredicesimo oggetto → rifiuto
    const tredici = Array.from({ length: 13 }, (_, i) => ({
      tipo: "corpo", x: i * 10, y: 0, larghezza: 10, altezza: 10,
    }));
    assert.throws(() => rispostaCanvasSchema.parse({ oggetti: tredici }));
  });

  test("senza JSON nella risposta non c'è nulla da estrarre", () => {
    assert.throws(() => estraiPrimoJson("mi dispiace, non ho capito"));
  });
});

describe("387: la bordatura (clamp) porta tutto dentro il foglio", () => {
  test("fuori bordo → dentro, misura oltre il foglio → tagliata", () => {
    const livelli = livelliDaRisposta(
      [
        { tipo: "titolo", testo: "Titolo", x: -50, y: 2000, larghezza: 2000, altezza: 100 },
        { tipo: "forma", x: 500, y: 500, larghezza: 3000, altezza: 3000 },
      ],
      1080,
      1080,
    );
    for (const l of livelli) {
      assert.ok(l.x >= 0 && l.y >= 0, `${l.id} dentro`);
      assert.ok(l.x + l.larghezza <= 1080, `${l.id} largo quanto basta`);
      assert.ok(l.y + l.altezza <= 1080, `${l.id} alto quanto basta`);
    }
  });
});

describe("387: i freni della rotta (idioma 243/286)", () => {
  test("Free a muro → 429 e ZERO chiamate al motore", async () => {
    const chiamate: number[] = [];
    const app = appCon({
      lettura: async () => ({ piano: "gratis", usate: 999, usateOggi: 0 }),
      gateway: async () => {
        chiamate.push(1);
        return JSON_AI_BUONO;
      },
    });
    const res = await richiesta(app);
    assert.equal(res.status, 429);
    assert.deepEqual(chiamate, [], "il motore non deve essere chiamato col freno in atto");
    const corpo = (await res.json()) as { error?: string; finestra?: string };
    assert.equal(corpo.error, "quota-ai");
    assert.equal(corpo.finestra, "mese");
  });

  test("Ultra passa: UNA chiamata, proposta AI con livelli veri, consumo segnato", async () => {
    const chiamate: number[] = [];
    const consumi: string[] = [];
    const registri: Array<{ operazione: string; opzioni: Record<string, unknown>; esito: string }> = [];
    const app = createCanvasAiRoute({
      authenticate: autenticazioneFinta,
      raffica: () => lasciaPassare,
      blocco: ((c: never, op: never) =>
        bloccoQuota(c, op, { lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }) })) as never,
      llm: async () => {
        chiamate.push(1);
        return JSON_AI_BUONO;
      },
      registra: async (r) => {
        registri.push({ operazione: r.operazione, opzioni: r.opzioni ?? {}, esito: r.esito });
      },
      segna: async (_userId, op) => {
        consumi.push(op);
      },
    });
    const res = await richiesta(app);
    assert.equal(res.status, 200);
    assert.deepEqual(chiamate, [1], "il modello viene chiamato UNA volta sola");
    const corpo = (await res.json()) as {
      origine: string;
      suggerimenti: Array<{ livelli: Array<{ tipo: string; testo?: string }>; costo: number; confermato: boolean }>;
    };
    assert.equal(corpo.origine, "ai");
    assert.equal(corpo.suggerimenti.length, 1);
    const proposta = corpo.suggerimenti[0]!;
    assert.equal(proposta.livelli.length, 2);
    assert.equal(proposta.livelli[0]?.testo, "ROCK LIVE");
    assert.equal(proposta.costo, 0, "il costo della proposta è zero, per costruzione");
    assert.equal(proposta.confermato, false, "nasce NON confermato: applica è un gesto della persona");
    // il consumo si segna SOLO a chiamata riuscita (idioma comune delle rotte AI)
    assert.deepEqual(consumi, ["canvas-ai"]);
    assert.equal(registri.length, 1);
    assert.equal(registri[0]?.operazione, "canvas-ai");
    assert.equal(registri[0]?.esito, "ok");
    assert.deepEqual(
      (registri[0]?.opzioni as { prompt?: string }).prompt,
      "manifesto per un concerto di rock",
      "il registro porta il prompt nelle opzioni (idioma 288)",
    );
  });

  test("aiGiorno a 0 → bloccato: la 269 governa anche questa rotta", async () => {
    const chiamate: number[] = [];
    const app = appCon({
      lettura: async () => ({ piano: "gratis", usate: 0, usateOggi: 0, tettoGiorno: 0 }),
      gateway: async () => {
        chiamate.push(1);
        return JSON_AI_BUONO;
      },
    });
    const res = await richiesta(app);
    assert.equal(res.status, 429);
    assert.deepEqual(chiamate, [], "zero chiamate col freno del giorno in atto");
    const corpo = (await res.json()) as { error?: string; finestra?: string };
    assert.equal(corpo.error, "quota-ai-giorno");
    assert.equal(corpo.finestra, "giorno");
  });

  test("la raffica respinge: 10 richieste / 60 s", async () => {
    const app = appCon({
      raffica: () => ({ allowed: false, remaining: 0, retryAfter: 42 }),
    });
    const res = await richiesta(app);
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("Retry-After"), "42");
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "canvas-ai-rate-limit");
  });

  test("motore che non risponde (null, chiave assente) → 200 deterministica, NON vuota", async () => {
    const app = appCon({
      lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }),
      gateway: async () => null,
    });
    const res = await richiesta(app);
    assert.equal(res.status, 200);
    const corpo = (await res.json()) as { origine: string; suggerimenti: unknown[] };
    assert.equal(corpo.origine, "deterministica", "l'origine si dichiara onesta");
    assert.ok(corpo.suggerimenti.length > 0, "il fallback non è mai niente: suggerisciPer");
  });

  test("motore che risponde spazzatura → 200 deterministica con origine dichiarata", async () => {
    const app = appCon({
      lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }),
      gateway: async () => "Ecco! <xml>non-sono-json</xml> scusa.",
    });
    const res = await richiesta(app);
    assert.equal(res.status, 200);
    const corpo = (await res.json()) as { origine: string; suggerimenti: unknown[] };
    assert.equal(corpo.origine, "deterministica");
    assert.ok(corpo.suggerimenti.length > 0);
  });

  test("prompt di 301 caratteri → 400, e il motore non viene chiamato", async () => {
    const chiamate: number[] = [];
    const app = appCon({
      lettura: async () => ({ piano: "ultra", usate: 0, usateOggi: 0 }),
      gateway: async () => {
        chiamate.push(1);
        return JSON_AI_BUONO;
      },
    });
    const res = await richiesta(app, {
      prompt: "x".repeat(301),
      larghezza: 1080,
      altezza: 1080,
    });
    assert.equal(res.status, 400);
    assert.deepEqual(chiamate, []);
  });

  test("senza autenticazione → 401, prima di qualunque freno", async () => {
    const app = createCanvasAiRoute({
      authenticate: async (_c, prossima) => {
        await prossima();
      },
      raffica: () => lasciaPassare,
      llm: async () => JSON_AI_BUONO,
    });
    const res = await richiesta(app);
    assert.equal(res.status, 401);
  });
});

describe("387: la rotta è cablata coi freni condivisi (strutturale, piano §5)", () => {
  const sorgente = readFileSync("src/app/api/[[...route]]/canvas-ai.ts", "utf8");

  test("la rotta chiama bloccoQuota con «canvas-ai»", () => {
    assert.ok(sorgente.includes('blocco(c, "canvas-ai")'));
  });
  test("«canvas-ai» è tra le operazioni care, con costo stimato zero", () => {
    const quota = readFileSync("src/features/ai/quota.ts", "utf8");
    assert.ok(quota.includes('"canvas-ai"'));
    const tetto = readFileSync("src/features/ai/tetto.ts", "utf8");
    assert.match(tetto, /"canvas-ai": 0/);
  });
  test("la rotta è montata sotto /api/canvas-ai", () => {
    const route = readFileSync("src/app/api/[[...route]]/route.ts", "utf8");
    assert.ok(route.includes('.route("/canvas-ai", canvasAi)'));
  });
  test("il prompt di sistema dice SOLO JSON e cita i 12 oggetti (piano §3.4)", () => {
    assert.match(PROMPT_SISTEMA_CANVAS, /SOLO con un JSON valido/);
    assert.match(PROMPT_SISTEMA_CANVAS, /massimo 12 oggetti/);
    assert.match(PROMPT_SISTEMA_CANVAS, /mai Lorem/);
  });
});
