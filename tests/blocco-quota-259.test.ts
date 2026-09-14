import assert from "node:assert/strict";
import { readFileSync, readdirSync, rmSync, mkdtempSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import {
  messaggioMuro,
  prossimoSbloccoGiorno,
  prossimoSbloccoMese,
  statoQuota,
} from "../src/features/ai/quota";
import { createIngrandisciRoute } from "../src/app/api/[[...route]]/ingrandisci";
import { createSegmentaRoute } from "../src/app/api/[[...route]]/segmenta";
import { createRicostruisciRoute } from "../src/app/api/[[...route]]/ricostruisci";
import { createOutpaintRoute } from "../src/app/api/[[...route]]/outpaint";
import { createSchizzoRoute } from "../src/app/api/[[...route]]/genera-da-schizzo";
import { createVettorialeRoute } from "../src/app/api/[[...route]]/vettoriale";
import { createLivelliRoute } from "../src/app/api/[[...route]]/livelli";
import { createVoceRoute } from "../src/app/api/[[...route]]/voce";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO QUOTA UNICO (voce 162 tranche 2, lettera 259).
//
// Prima di oggi il blocco era copiato in 8 rotte e nessuna copia conosceva il
// tetto del giorno. Da oggi c'è `bloccoQuota()` e le prove qui sotto chiedono
// LE STESSE TRE RISPOSTE a tutte le nove rotte AI:
//
//   · Free con 5 usate oggi e 5 nel mese → 429 `quota-ai-giorno`,
//     `finestra:"giorno"`, `sbloccaAlle` ISO valido, ZERO chiamate al
//     generatore (fal non paga per un muro nostro);
//   · Free 40/40 → 429 `quota-ai` con `finestra:"mese"`;
//   · Ultra 999/999 → passa (Ultra non ha tetto del giorno).
//
// Su main le 8 rotte fal con 5 usate oggi PASSAVANO: la prova era rossa lì.
// ─────────────────────────────────────────────────────────────────────────────

const autenticato: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-quota", email: "quota@example.test" },
  });
  await next();
};
const noRateLimit = () => ({ allowed: true, remaining: 4, retryAfter: 1 });
const IMMAGINE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

type Lettura = { piano: "gratis" | "ultra"; usate: number; usateOggi: number };
const LETTURE: Record<"giorno" | "mese" | "ultra", Lettura> = {
  giorno: { piano: "gratis", usate: 5, usateOggi: 5 },
  mese: { piano: "gratis", usate: 40, usateOggi: 0 },
  ultra: { piano: "ultra", usate: 999, usateOggi: 999 },
};

interface Rotta {
  nome: string;
  /** La chiamata al fornitore parte davvero (schizzo è stubbata: 295, Parte A). */
  fornitore: boolean;
  /** Cura alla fusione (ZCode, 12/9): il ritorno accetta l'unione di Hono
   * (request può tornare Response già pronto), così l'assegnazione delle otto
   * fabbriche regge il confronto stretto di strictFunctionTypes. */
  crea: (deps: Record<string, unknown>) => {
    request: (req: Request) => Response | Promise<Response>;
  };
  corpo: () => Record<string, unknown>;
  /** 401: chi non parla fal porta la sua finta del fornitore — l'outpaint
   * prende `chiamata` (Replicate) e conta i colpi sullo stesso contatore
   * del fetcher delle altre. */
  extra?: (colpi: { valore: number }) => Record<string, unknown>;
}

const ROTTE: Rotta[] = [
  { nome: "ingrandisci", fornitore: true, crea: createIngrandisciRoute, corpo: () => ({ image: IMMAGINE, scale: 2 }) },
  { nome: "segmenta", fornitore: true, crea: createSegmentaRoute, corpo: () => ({ image: IMMAGINE }) },
  { nome: "ricostruisci", fornitore: true, crea: createRicostruisciRoute, corpo: () => ({ image: IMMAGINE, mask: IMMAGINE }) },
  {
    nome: "outpaint",
    fornitore: true,
    crea: createOutpaintRoute,
    corpo: () => ({ image: IMMAGINE, direzione: "sinistra", pixel: 256 }),
    // 401: il fornitore è Replicate e passa da `chiamata`, non dal fetcher fal.
    extra: (colpi) => ({
      chiamata: async () => {
        colpi.valore++;
        return { url: "https://replicate.delivery/out.png", width: 1, height: 1 };
      },
    }),
  },
  { nome: "schizzo", fornitore: false, crea: createSchizzoRoute, corpo: () => ({ schizzo: IMMAGINE }) },
  { nome: "vettoriale", fornitore: true, crea: createVettorialeRoute, corpo: () => ({ prompt: "un albero stilizzato" }) },
  { nome: "livelli", fornitore: true, crea: createLivelliRoute, corpo: () => ({ image: IMMAGINE, mask: IMMAGINE }) },
  { nome: "voce", fornitore: true, crea: createVoceRoute, corpo: () => ({ testo: "benvenuti", voce: "if_sara" }) },
];

describe("il muro è uguale per tutte le rotte AI (lettera 259)", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  for (const rotta of ROTTE) {
    // 401: il contatore è uno — le rotte fal lo muovono col fetcher, l'outpaint
    // con la sua `chiamata`. Nessuna prova tocca la rete vera.
    const app = (lettura: Lettura, colpi: { valore: number }) => rotta.crea({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => { colpi.valore++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      letturaQuota: async () => lettura,
      ...rotta.extra?.(colpi),
    });

    test(`${rotta.nome}: Free 5/oggi e 5/mese → 429 finestra:"giorno", fornitore non toccato`, async () => {
      const colpi = { valore: 0 };
      const response = await app(LETTURE.giorno, colpi).request(new Request("http://quota.test/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rotta.corpo()),
      }));
      assert.equal(response.status, 429);
      const corpo = await response.json() as Record<string, unknown>;
      assert.equal(corpo.error, "quota-ai-giorno");
      assert.equal(corpo.finestra, "giorno");
      assert.equal(corpo.usate, 5);
      assert.equal(corpo.quota, 5);
      assert.equal(corpo.piano, "gratis");
      assert.ok(typeof corpo.sbloccaAlle === "string" && !Number.isNaN(Date.parse(String(corpo.sbloccaAlle))), "sbloccaAlle ISO valido");
      assert.equal(colpi.valore, 0, "il generatore non deve essere toccato da un muro nostro");
    });

    test(`${rotta.nome}: Free 40/40 → 429 finestra:"mese"`, async () => {
      const response = await app(LETTURE.mese, { valore: 0 }).request(new Request("http://quota.test/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rotta.corpo()),
      }));
      assert.equal(response.status, 429);
      const corpo = await response.json() as Record<string, unknown>;
      assert.equal(corpo.error, "quota-ai");
      assert.equal(corpo.finestra, "mese");
      assert.equal(corpo.usate, 40);
      assert.equal(corpo.quota, 40);
      assert.ok(typeof corpo.sbloccaAlle === "string" && !Number.isNaN(Date.parse(String(corpo.sbloccaAlle))), "sbloccaAlle ISO valido");
    });

    test(`${rotta.nome}: Ultra 999/999 → passa, la chiamata al generatore parte`, async () => {
      const colpi = { valore: 0 };
      const response = await app(LETTURE.ultra, colpi).request(new Request("http://quota.test/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rotta.corpo()),
      }));
      assert.notEqual(response.status, 429, "Ultra non ha tetto del giorno e 999 < 1200 al mese");
      if (rotta.fornitore) assert.equal(colpi.valore, 1, "il muro non doveva fermare la chiamata");
    });
  }
});

describe("ai.ts risponde come le rotte fal (stesso blocco, db intercettato)", () => {
  test("quotaEsaurita: giorno → 429 quota-ai-giorno; mese → 429 quota-ai; ultra → null", () => {
    const cartella = mkdtempSync(join(tmpdir(), "blocco-259-"));
    const bambino = join(cartella, "bambino.mjs");
    writeFileSync(bambino, `
import { mock } from "node:test";
import { pathToFileURL } from "node:url";
const radice = ${JSON.stringify(RADICE)};
const p = (rel) => pathToFileURL(radice + "/" + rel).href;
const scena = { piano: "gratis", mese: 5, oggi: 5 };
const M = mock;
M.module(p("src/lib/server/abbonamento.ts"), { namedExports: { pianoPerLeQuote: async () => scena.piano, puoUsareIlPro: async () => true } });
M.module(p("src/lib/server/consumo-ai.ts"), { namedExports: { consumoDelMese: async () => scena.mese, consumoDelGiorno: async () => scena.oggi, segnaConsumo: async () => {} } });
M.module(p("src/lib/server/quota-persona.ts"), { namedExports: { tettoAiDi: async () => undefined, tettoAiGiornoDi: async () => undefined } }); // 269: anche il tetto del giorno
M.module(p("src/lib/server/interruttore-ai.ts"), { namedExports: { statoAiOra: async () => ({ acceso: true }) } });
const { quotaEsaurita } = await import(p("src/app/api/[[...route]]/ai.ts"));
const contesto = () => {
  const header = {};
  return {
    header: (n, v) => { header[n] = v; },
    headers: header,
    get: (k) => k === "authUser" ? { token: { id: "u1" } } : undefined,
    json: (body, status) => ({ body, status }),
  };
};
const esiti = [];
for (const scenaCorrente of [
  { nome: "giorno", piano: "gratis", mese: 5, oggi: 5 },
  { nome: "mese", piano: "gratis", mese: 40, oggi: 0 },
  { nome: "ultra", piano: "ultra", mese: 999, oggi: 999 },
]) {
  Object.assign(scena, scenaCorrente);
  const esito = await quotaEsaurita(contesto(), "generate-image");
  esiti.push({ nome: scenaCorrente.nome, status: esito?.status ?? null, body: esito?.body ?? null });
}
console.log("ESITI259 " + JSON.stringify(esiti));
`);
    try {
      const tsx = join(RADICE, "node_modules", process.platform === "win32" ? "tsx/dist/cli.mjs" : ".bin/tsx");
      const env = { ...process.env };
      delete env.DATABASE_URL;
      delete env.DB_LOCALE_FINTO;
      delete env.NODE_OPTIONS;
      delete env.NODE_TEST_CONTEXT;
      const corsa = spawnSync(process.execPath, [tsx, "--experimental-test-module-mocks", bambino], {
        cwd: RADICE, env, encoding: "utf8", timeout: 120_000, maxBuffer: 8 * 1024 * 1024,
      });
      const riga = (corsa.stdout ?? "").split("\n").find((r) => r.startsWith("ESITI259 "));
      assert.ok(riga, "il bambino non ha risposto: " + (corsa.stderr ?? "").slice(0, 800));
      const esiti = JSON.parse(riga.slice("ESITI259 ".length)) as Array<{ nome: string; status: number | null; body: Record<string, unknown> | null }>;
      const giorno = esiti.find((e) => e.nome === "giorno");
      assert.equal(giorno?.status, 429);
      assert.equal(giorno?.body?.error, "quota-ai-giorno");
      assert.equal(giorno?.body?.finestra, "giorno");
      assert.ok(!Number.isNaN(Date.parse(String(giorno?.body?.sbloccaAlle))), "sbloccaAlle ISO valido");
      const mese = esiti.find((e) => e.nome === "mese");
      assert.equal(mese?.status, 429);
      assert.equal(mese?.body?.error, "quota-ai");
      assert.equal(mese?.body?.finestra, "mese");
      assert.equal(mese?.body?.usate, 40);
      const ultra = esiti.find((e) => e.nome === "ultra");
      assert.equal(ultra?.status, null, "Ultra passa: quotaEsaurita torna null");
    } finally {
      rmSync(cartella, { recursive: true, force: true });
    }
  });
});

describe("strutturale: le copie non tornano", () => {
  const leggi = (rel: string) => readFileSync(join(RADICE, rel), "utf8");
  const ROTTE_FAL = [
    "src/app/api/[[...route]]/genera-da-schizzo.ts",
    "src/app/api/[[...route]]/ingrandisci.ts",
    "src/app/api/[[...route]]/livelli.ts",
    "src/app/api/[[...route]]/outpaint.ts",
    "src/app/api/[[...route]]/ricostruisci.ts",
    "src/app/api/[[...route]]/segmenta.ts",
    "src/app/api/[[...route]]/vettoriale.ts",
    "src/app/api/[[...route]]/voce.ts",
    "src/app/api/[[...route]]/ai.ts",
  ] as const;

  const trovaCopie = (sorgenti: Record<string, string>): string[] =>
    Object.entries(sorgenti)
      .filter(([, testo]) => /const quotaEsaurita/.test(testo))
      .map(([file]) => file);

  test("`const quotaEsaurita` in src/app/api → 0; `bloccoQuota(` in 9 file", () => {
    const sorgenti = Object.fromEntries(ROTTE_FAL.map((f) => [f, leggi(f)]));
    assert.deepEqual(trovaCopie(sorgenti), [], "una copia del blocco è tornata");
    for (const f of ROTTE_FAL) assert.ok(leggi(f).includes("bloccoQuota("), `manca la chiamata in ${f}`);
    assert.match(leggi("src/app/api/[[...route]]/ai.ts"), /export function quotaEsaurita/);
  });

  test("`statoQuotaGiorno` lo importa solo il blocco (e la rotta di lettura quota-ai)", () => {
    const cheLoImportano: string[] = [];
    for (const f of ROTTE_FAL) if (/import \{[^}]*statoQuotaGiorno/.test(leggi(f))) cheLoImportano.push(f);
    assert.deepEqual(cheLoImportano, [], "le rotte non devono più importare il conto del giorno da sole");
  });

  test("controllo positivo: rimetti la copia in segmenta.ts → il rilevatore la vede", () => {
    const conCopia = { ...Object.fromEntries(ROTTE_FAL.map((f) => [f, leggi(f)])) };
    conCopia["src/app/api/[[...route]]/segmenta.ts"] += '\r\nconst quotaEsaurita = async () => null;\r\n';
    assert.deepEqual(trovaCopie(conCopia), ["src/app/api/[[...route]]/segmenta.ts"]);
  });
});

describe("le pure dello sblocco e del messaggio (D1, D2)", () => {
  test("prossimoSbloccoMese: 31/12 → 1/1, 28/2 → 1/3 (UTC)", () => {
    assert.equal(prossimoSbloccoMese(new Date(Date.UTC(2026, 11, 31, 23, 59))).toISOString(), "2027-01-01T00:00:00.000Z");
    assert.equal(prossimoSbloccoMese(new Date(Date.UTC(2027, 1, 28, 10))).toISOString(), "2027-03-01T00:00:00.000Z");
    assert.equal(prossimoSbloccoMese(new Date(Date.UTC(2026, 0, 1))).toISOString(), "2026-02-01T00:00:00.000Z");
  });

  test("prossimoSbloccoGiorno: mezzanotte UTC del giorno dopo", () => {
    assert.equal(prossimoSbloccoGiorno(new Date(Date.UTC(2026, 8, 12, 23, 59))).toISOString(), "2026-09-13T00:00:00.000Z");
    assert.equal(prossimoSbloccoGiorno(new Date(Date.UTC(2026, 8, 13))).toISOString(), "2026-09-14T00:00:00.000Z");
  });

  test("messaggioMuro: mese, giorno, e rate-limit → null", () => {
    assert.deepEqual(messaggioMuro({ error: "quota-ai", usate: 40, quota: 40, finestra: "mese", sbloccaAlle: "2026-10-01T00:00:00.000Z" }), {
      chiave: "ai.muro.mese",
      params: { usate: 40, quota: 40, quando: "2026-10-01T00:00:00.000Z" },
    });
    assert.deepEqual(messaggioMuro({ error: "quota-ai-giorno", usate: 5, quota: 5, finestra: "giorno", sbloccaAlle: "2026-09-13T00:00:00.000Z" }), {
      chiave: "ai.muro.giorno",
      params: { usate: 5, quota: 5, quando: "2026-09-13T00:00:00.000Z" },
    });
    assert.equal(messaggioMuro({ error: "rate-limit", retryAfter: 3 }), null);
    assert.equal(messaggioMuro({}), null);
  });

  test("il muro del mese è il tetto del lettore unico (voce 161), non il listino secco", () => {
    // override 0 = persona frenata: 0 è un tetto, non un valore da ignorare.
    const frenata = statoQuota(1, "gratis", 0);
    assert.equal(frenata.esaurita, true);
  });
});

describe("le chiavi del muro sono nei 36 dizionari", () => {
  test("36 file portano `ai.muro.mese`", () => {
    const cartella = join(RADICE, "src/lib/i18n");
    const file = readdirSync(cartella).filter((f) => f.endsWith(".ts"));
    const conChiave = file.filter((f) => readFileSync(join(cartella, f), "utf8").includes("ai.muro.mese"));
    assert.equal(conChiave.length, 36, "i dizionari con la chiave: " + conChiave.join(","));
  });
});
