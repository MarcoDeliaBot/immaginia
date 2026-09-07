// ─────────────────────────────────────────────────────────────────────────────
// CHI RITIRA UNA PUBBLICAZIONE BUTTA LE CACHE D'ANTEPRIMA (voce 272 — M3).
//
// ── IL DIFETTO CHE QUESTA PROVA FISSA ──
// Misurato dalla revisione sicurezza del 30/8: alla DELETE la riga di
// `public_design` sparisce e /d/<id> risponde 404, ma le anteprime già in
// cache restavano — titolo e autore in `design-meta` per cinque minuti, la
// miniatura in `design-og` per un'ora. E la voce 263 ha messo l'id dello
// snapshot in mano a chi pubblica: quel link sopravviveva al ritiro. Chi
// ritira si aspetta che sparisca.
//
// Tre cose, nell'ordine in cui si possono sbagliare (lo stesso banco di
// `miniature-cache.mock-test.ts`, voce 232):
//   · il ritiro, DOPO aver cancellato, invalida i DUE tag;
//   · un guasto dell'invalidazione NON nega una cancellazione confermata
//     (la lezione di `page-content-core.ts`: «Invariant: static generation
//     store missing» fuori da una richiesta Next);
//   · i tag sono scritti in UN posto solo (`anteprima-design-cache.ts`) e
//     importati: due copie a mano prima o poi divergono in silenzio.
//
// ── PERCHÉ COI MOCK E NON COL DATABASE ──
// Su questo clone DATABASE_URL non raggiunge Neon (CLAUDE.md, 7/8): il finto
// drizzle registra le query, il finto `next/cache` registra i tag invalidati.
// La prova col server vero e la cache vera è `e2e/test-ritiro-anteprime.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);
const RITIRO = pathToFileURL(f("src/lib/server/ritiro-pubblicazione.ts")).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
};

// SELECT e DELETE sono effetti distinti: la lettura degli snapshot precede
// il ritiro, poi le cache devono essere invalidate dopo la sola DELETE.
const registro: string[] = [];
let dbGuasto: Error | null = null;
const dialect = new PgDialect();
const db = {
  execute: async (query: SQL) => {
    const sql = dialect.sqlToQuery(query).sql.trim();
    const kind = /^SELECT\b/i.test(sql) ? "select" : /^DELETE\b/i.test(sql) ? "delete" : null;
    assert.ok(kind, "il ritiro può soltanto leggere gli snapshot e cancellarli");
    if (kind === "delete" && dbGuasto) throw dbGuasto;
    registro.push(`sql:${kind}`);
    return { rows: [] };
  },
};
M.module(pathToFileURL(f("src/db/drizzle.ts")).href, { namedExports: { db } });

// ── il finto next/cache: i tag invalidati nello stesso registro ─────────────
// così l'ORDINE si legge: l'invalidazione deve stare DOPO la cancellazione.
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

type Ritiro = {
  ritiraPubblicazione: (
    projectId: string,
    userId: string,
  ) => Promise<{ anteprimeInvalidate: boolean }>;
};

const pulisci = () => {
  registro.length = 0;
  guasto = null;
  dbGuasto = null;
};

test("⚠️ il ritiro, DOPO la DELETE, butta design-meta E design-og — in quest'ordine", async () => {
  pulisci();
  const { ritiraPubblicazione } = (await import(RITIRO)) as Ritiro;
  const esito = await ritiraPubblicazione("p1", "u1");
  assert.equal(esito.anteprimeInvalidate, true);
  assert.deepEqual(registro, [
    "sql:select",
    "sql:delete",
    "revalidate:design-meta",
    "revalidate:design-og",
  ]);
});

test("⚠️ il guasto dell'invalidazione NON nega un ritiro riuscito", async () => {
  pulisci();
  const { ritiraPubblicazione } = (await import(RITIRO)) as Ritiro;
  guasto = new Error("Invariant: static generation store missing");
  const zitto = mock.method(console, "error", () => {});
  try {
    const esito = await ritiraPubblicazione("p1", "u1");
    // la riga è sparita e si dice: nessuna eccezione risale al chiamante
    assert.equal(esito.anteprimeInvalidate, false);
    assert.deepEqual(registro, ["sql:select", "sql:delete"]);
    // il guasto si dice, una volta: le sue conseguenze durano fino alla scadenza
    assert.equal(zitto.mock.callCount(), 1);
  } finally {
    zitto.mock.restore();
  }
});

test("⚠️ ma un guasto della DELETE risale al chiamante: il ritiro NON c'è stato", async () => {
  pulisci();
  const { ritiraPubblicazione } = (await import(RITIRO)) as Ritiro;
  dbGuasto = new Error("connessione caduta");
  await assert.rejects(() => ritiraPubblicazione("p1", "u1"));
  // e nessun tag si butta: le anteprime dicono ancora la verità
  assert.deepEqual(registro, ["sql:select"]);
});

test("i tag vivono in UN posto solo e gli altri li importano", () => {
  const sorgente = (rel: string) => readFileSync(f(rel), "utf8");
  // l'unico posto dove le stringhe possono stare scritte
  const posto = sorgente("src/lib/server/anteprima-design-cache.ts");
  assert.ok(posto.includes('"design-meta"'), "anteprima-design-cache.ts possiede design-meta");
  assert.ok(posto.includes('"design-og"'), "anteprima-design-cache.ts possiede design-og");
  // gli altri li importano, non li riscrivono
  for (const [rel, tag] of [
    ["src/app/d/[id]/page.tsx", '"design-meta"'],
    ["src/app/d/[id]/og-image/route.ts", '"design-og"'],
  ] as const) {
    assert.ok(!sorgente(rel).includes(tag), `${rel} non riscrive il tag a mano`);
    assert.ok(
      sorgente(rel).includes("anteprima-design-cache"),
      `${rel} importa dal posto unico`,
    );
  }
  assert.ok(
    !sorgente("src/lib/server/ritiro-pubblicazione.ts").includes('"design-'),
    "il ritiro non riscrive i tag a mano",
  );
});

test("la rotta DELETE passa dal ritiro, e la DELETE inline non esiste più", () => {
  const rotta = readFileSync(f("src/app/api/[[...route]]/social.ts"), "utf8");
  assert.ok(rotta.includes("ritiraPubblicazione("), "la rotta chiama il ritiro");
  assert.ok(
    !rotta.includes('DELETE FROM "public_design"'),
    "la DELETE vive solo in ritiro-pubblicazione.ts: due copie divergono in silenzio",
  );
});
