// ─────────────────────────────────────────────────────────────────────────────
// CHI RIPARA LE MINIATURE BUTTA LA CACHE (26/8).
//
// ── IL DIFETTO CHE QUESTA PROVA FISSA ──
// Misurato il 26/8: `POST /api/templates/ripara-miniature-seed` risponde
// `righeAggiornate: 23, rimaste: 5`, ma /modelli ne mostra 8 rotte. Le tre in
// più erano GIÀ a posto nel database — la rotta `/api/img/template/[id]` però
// legge attraverso `cachedPublicRead("template-thumb", …)` con TTL di un'ora,
// e nessuno buttava quella cache alla scrittura. Chi ripara guarda, non vede
// niente cambiare, e non sa se ha sbagliato lui o il programma.
//
// Tre cose, nell'ordine in cui si possono sbagliare:
//   · la riparazione e la semina, DOPO aver scritto, invalidano il tag;
//   · un guasto dell'invalidazione NON nega una scrittura confermata
//     (la lezione di `page-content-core.ts`: «Invariant: static generation
//     store missing» fuori da una richiesta Next);
//   · il tag è scritto in UN posto solo (`miniatura-cache.ts`) e importato:
//     due copie a mano prima o poi divergono in silenzio.
//
// ── PERCHÉ COI MOCK E NON COL DATABASE ──
// Su questo clone DATABASE_URL non raggiunge Neon (CLAUDE.md, 7/8): il finto
// drizzle registra le query, il finto `next/cache` registra i tag invalidati.
// È lo stesso banco di `catalogo-semina.mock-test.ts`.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);
const SEMINA = pathToFileURL(f("src/lib/server/templates-semina.ts")).href;
const BUILTIN = pathToFileURL(
  f("src/features/editor/data/builtin-templates.ts"),
).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
};

// ── il finto drizzle: ogni execute finisce nel registro, in ordine ──────────
// Le risposte si mettono in coda prima della chiamata; la coda vuota risponde
// «nessuna riga», che per la semina vuol dire «già presente» e per la
// riparazione «niente da aggiornare».
let risposte: unknown[][] = [];
const registro: string[] = [];
const db = {
  execute: async (_q: unknown) => {
    registro.push("sql");
    return { rows: risposte.shift() ?? [] };
  },
};
M.module(pathToFileURL(f("src/db/drizzle.ts")).href, { namedExports: { db } });

// ── il finto next/cache: i tag invalidati finiscono nello stesso registro ───
// così l'ORDINE si legge: l'invalidazione deve stare DOPO le scritture.
let guasto: Error | null = null;
M.module("next/cache", {
  namedExports: {
    revalidateTag: (tag: string) => {
      if (guasto) throw guasto;
      registro.push(`revalidate:${tag}`);
    },
    unstable_cache: (fn: unknown) => fn,
  },
});

type Semina = {
  seminaBuiltins: () => Promise<Record<string, unknown>>;
  riparaMiniatureSeed: (ids?: string[]) => Promise<Record<string, unknown>>;
};

const pulisci = () => {
  risposte = [];
  registro.length = 0;
  guasto = null;
};

test("⚠️ riparaMiniatureSeed, DOPO aver scritto, butta la cache template-thumb", async () => {
  pulisci();
  const { riparaMiniatureSeed } = (await import(SEMINA)) as Semina;
  // il primo UPDATE trova una riga da riparare, gli altri niente
  risposte = [[{ id: "seed-1", name: "Post · Beauty" }]];
  const esito = await riparaMiniatureSeed();
  assert.equal(esito.righeAggiornate, 1);
  const invalidazioni = registro.filter((r) => r.startsWith("revalidate:"));
  assert.deepEqual(invalidazioni, ["revalidate:template-thumb"]);
  // l'ordine è la sostanza: prima TUTTE le scritture, poi il colpo alla cache
  assert.equal(registro.at(-1), "revalidate:template-thumb");
});

test("⚠️ anche seminaBuiltins butta la cache dopo aver scritto", async () => {
  pulisci();
  const { seminaBuiltins } = (await import(SEMINA)) as Semina;
  const esito = await seminaBuiltins();
  assert.equal(esito.inseriti, 0); // coda vuota = tutte già presenti
  assert.equal(registro.at(-1), "revalidate:template-thumb");
});

test("⚠️ la semina ripara la miniatura SVG di un builtin già presente — e solo quella", async () => {
  // I cinque modelli nati nel database (voce 233) stanno nel file con gli id
  // UUID di produzione: la semina li trova «già presenti» e il DO NOTHING li
  // lascerebbe con la miniatura SVG del vecchio seed, cioè col buco su
  // /modelli. Qui la coda simula: ogni INSERT non inserisce (riga presente),
  // e l'UPDATE guardato (solo se la miniatura è ancora SVG — la guardia sta
  // nella WHERE) ripara SOLO la Storia. Le altre righe non si sfiorano.
  pulisci();
  const { seminaBuiltins } = (await import(SEMINA)) as Semina;
  const { BUILTIN_TEMPLATES } = (await import(BUILTIN)) as {
    BUILTIN_TEMPLATES: Array<{ id: string; name: string }>;
  };
  const STORIA = "d1c0317e-8d03-419b-9970-b2f11b8adae5";
  risposte = [[]]; // l'upsert dell'account ufficiale
  for (const t of BUILTIN_TEMPLATES) {
    risposte.push([]); // INSERT: già presente
    risposte.push(t.id === STORIA ? [{ id: t.id, name: t.name }] : []); // UPDATE guardato
  }
  const esito = await seminaBuiltins();
  assert.equal(esito.inseriti, 0);
  assert.deepEqual(esito.miniatureRiparate, [
    { id: STORIA, name: "Storia · Saldi -40%" },
  ]);
  // e il colpo alla cache resta DOPO tutte le scritture
  assert.equal(registro.at(-1), "revalidate:template-thumb");
});

test("⚠️ il guasto dell'invalidazione NON nega la riparazione riuscita", async () => {
  pulisci();
  const { riparaMiniatureSeed } = (await import(SEMINA)) as Semina;
  guasto = new Error("Invariant: static generation store missing");
  risposte = [[{ id: "seed-1", name: "Post · Beauty" }]];
  // spegni il console.error del ramo di segnalazione: il guasto è voluto
  const zitto = mock.method(console, "error", () => {});
  try {
    const esito = await riparaMiniatureSeed();
    // la scrittura c'è stata e si dice: il chiamante vede le righe aggiornate
    assert.equal(esito.righeAggiornate, 1);
    // e vede anche che la cache NON si è buttata: /modelli resta indietro
    assert.equal(esito.cacheInvalidata, false);
    // il guasto si dice, una volta: le sue conseguenze durano un'ora
    assert.equal(zitto.mock.callCount(), 1);
  } finally {
    zitto.mock.restore();
  }
});

test("quando l'invalidazione riesce, il chiamante lo legge nell'esito", async () => {
  pulisci();
  const { riparaMiniatureSeed } = (await import(SEMINA)) as Semina;
  const esito = await riparaMiniatureSeed();
  assert.equal(esito.cacheInvalidata, true);
});

test("gli id espliciti riparano la miniatura versionata senza passare dal seed", async () => {
  pulisci();
  const { riparaMiniatureSeed } = (await import(SEMINA)) as Semina;
  const STORIA = "d1c0317e-8d03-419b-9970-b2f11b8adae5";
  // UPDATE per id riuscito; SELECT finale: nessun SVG residuo.
  risposte = [[{ id: STORIA, name: "Storia · Saldi -40%" }], []];
  const esito = await riparaMiniatureSeed([STORIA, STORIA]);
  assert.equal(esito.modalita, "ids-espliciti");
  assert.deepEqual(esito.idsRichiesti, [STORIA]);
  assert.equal(esito.righeAggiornate, 1);
  assert.deepEqual(esito.aggiornate, [
    { id: STORIA, name: "Storia · Saldi -40%" },
  ]);
  assert.equal(registro.at(-1), "revalidate:template-thumb");
});

test("l'id 3b52574b sostituisce solo il JPEG 404 noto, senza toccare la tela", async () => {
  pulisci();
  const { riparaMiniatureSeed } = (await import(SEMINA)) as Semina;
  const ORFANA = "3b52574b-17b1-4fb5-810e-f994f1ff5652";
  risposte = [[{ id: ORFANA, name: "Progetto senza titolo" }], [], []];
  const esito = await riparaMiniatureSeed([ORFANA]);
  assert.equal(esito.righeAggiornate, 1);
  assert.deepEqual(esito.aggiornate, [
    { id: ORFANA, name: "Progetto senza titolo" },
  ]);
  assert.deepEqual(esito.rimaste, []);
  assert.deepEqual(esito.miniatureNoteRotte, []);
  assert.equal(registro.at(-1), "revalidate:template-thumb");
});

test("la riparazione per id può scrivere SOLO thumbnailUrl", () => {
  const sorgente = readFileSync(f("src/lib/server/templates-semina.ts"), "utf8");
  const blocco = sorgente.slice(
    sorgente.indexOf('UPDATE "project"', sorgente.indexOf("if (perId)")),
    sorgente.indexOf('RETURNING "id", "name"', sorgente.indexOf("if (perId)")),
  );
  assert.match(blocco, /SET "thumbnailUrl"/);
  assert.doesNotMatch(blocco, /SET "json"|SET "name"|"updatedAt"\s*=/);
});

test("il tag vive in UN posto solo e gli altri lo importano", () => {
  const sorgente = (rel: string) => readFileSync(f(rel), "utf8");
  // l'unico posto dove la stringa può stare scritta
  assert.ok(
    sorgente("src/lib/server/miniatura-cache.ts").includes('"template-thumb"'),
    "miniatura-cache.ts possiede il tag",
  );
  // gli altri due la importano, non la riscrivono
  for (const rel of [
    "src/app/api/img/template/[id]/route.ts",
    "src/lib/server/templates-semina.ts",
  ]) {
    assert.ok(
      !sorgente(rel).includes('"template-thumb"'),
      `${rel} non riscrive il tag a mano`,
    );
    assert.ok(
      sorgente(rel).includes("miniatura-cache"),
      `${rel} importa dal posto unico`,
    );
  }
});
