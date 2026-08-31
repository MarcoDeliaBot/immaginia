import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 192 — LE PROVE CHE IL GOVERNO DEL DATABASE NON È UNA SPERANZA.
//
// Il catalogo (`catalog.ts`) ha il suo file di prove (catalogo-semina.mock-
// test.ts): qui si provano le DUE garanzie restate della voce, con lo stesso
// banco finto (drizzle finto + unstable_cache identità):
//
// 1. DB GIÙ → il catalogo torna con i SOLI built-in dal file, e non lancia
//    (la pagina /modelli non può morire perché Neon tace);
// 2. SEMINA IDEMPOTENTE per contratto sorgente: l'INSERT dei built-in è
//    ON CONFLICT ("id") DO NOTHING e NON esiste un DO UPDATE del json —
//    rilanciare la semina non può disfare una modifica fatta da Marco.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);
const CATALOGO = pathToFileURL(f("src/features/templates/catalog.ts")).href;
const SEMINA = f("src/lib/server/templates-semina.ts");
const BUILTIN = pathToFileURL(
  f("src/features/editor/data/builtin-templates.ts"),
).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
};

// Il drizzle che FALLISCE: ogni select lancia, come Neon irraggiungibile.
class CatenaCheLancia {
  from(): CatenaCheLancia {
    return this;
  }
  where(): CatenaCheLancia {
    return this;
  }
  orderBy(): CatenaCheLancia {
    return this;
  }
  limit(): CatenaCheLancia {
    return this;
  }
  then(
    _resolve: (v: unknown[]) => unknown,
    reject?: (e: unknown) => unknown,
  ) {
    return Promise.reject(new Error("Neon giù (finto)")).then(
      undefined as never,
      reject,
    );
  }
}
const dbCheLancia = { select: () => new CatenaCheLancia() };

M.module(f("src/db/drizzle.ts"), { namedExports: { db: dbCheLancia } });
M.module("next/cache", {
  namedExports: { unstable_cache: (fn: unknown) => fn },
});

type Voce = { id: string; source: string; name: string };
type Catalogo = { getAllTemplates: () => Promise<Voce[]> };
type Builtins = {
  BUILTIN_TEMPLATES: Array<{ id: string; name: string }>;
};

test("⚠️ DB non raggiungibile: il catalogo ripiega sui built-in e non lancia", async () => {
  const catalogo = (await import(CATALOGO)) as unknown as Catalogo;
  const builtins = ((await import(BUILTIN)) as unknown as Builtins)
    .BUILTIN_TEMPLATES;

  const voci = await catalogo.getAllTemplates();
  assert.ok(Array.isArray(voci), "il catalogo è una lista, non un crash");
  assert.equal(voci.length, builtins.length, "una voce per built-in, niente di più");
  for (const v of voci) {
    assert.equal(v.source, "builtin", `${v.id}: senza riga la fonte è il file`);
  }
  // e gli indirizzi sono quelli storici: /modelli non cambia sotto a Google
  const attesi = new Set(builtins.map((b) => b.id));
  for (const v of voci) assert.ok(attesi.has(v.id), v.id);
});

test("⚠️ la semina è idempotente PER CONTRATTO SORGENTE", async () => {
  const sorgente = await import("node:fs").then((fs) =>
    fs.readFileSync(SEMINA, "utf8"),
  );

  // L'INSERT dei built-in deve essere DO NOTHING: una riga già presente può
  // essere stata rinominata o riservata da Marco, e una semina rilanciata non
  // deve disfare il suo lavoro. Il controllo guarda SOLO l'istruzione del
  // project: l'upsert dell'utente ufficiale (sopra) ha un suo DO UPDATE,
  // e c'entra come le scarpe.
  const daInsert = sorgente.indexOf('INSERT INTO "project"');
  assert.ok(daInsert >= 0, "la semina inserisce in project");
  const istruzione = sorgente.slice(daInsert, sorgente.indexOf("RETURNING", daInsert));
  assert.ok(
    /ON CONFLICT \("id"\) DO NOTHING/.test(istruzione),
    'manca ON CONFLICT ("id") DO NOTHING: il rilancio creerebbe doppioni',
  );
  assert.ok(!/DO UPDATE/.test(istruzione), "l'INSERT del project non si riscrive mai");

  // E il json NON si aggiorna MAI senza guardia: l'unico UPDATE del json
  // ammesso in questo modulo è quello della 258 con l'impronta SHA-256 e il
  // confronto nella WHERE — una riga toccata a mano non viene sfiorata.
  assert.ok(
    sorgente.includes('AND "json" = ${attuale}'),
    "la guardia d'impronta della 258 deve restare: confronto e scrittura nella stessa WHERE",
  );
  assert.ok(
    sorgente.includes('AND "json" = ${attuale}'),
    "la guardia d'impronta della 258 deve restare: confronto e scrittura nella stessa WHERE",
  );
});
