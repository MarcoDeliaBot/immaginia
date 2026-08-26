// ─────────────────────────────────────────────────────────────────────────────
// LA SEMINA NON SPOSTA GLI INDIRIZZI (voce 192, 26/8).
//
// ── CHE COSA FISSA QUESTA PROVA ──
// Il criterio di Marco, non negoziabile: quando i built-in vengono seminati
// nel database, le pagine pubbliche /modelli/<categoria>/<slug> devono
// restare LE STESSE — stessi indirizzi, stesso ordine, nessun doppione.
// Qui il catalogo viene costruito due volte con lo stesso codice di
// produzione: prima senza righe di database (com'è oggi), poi con le righe
// che `POST /api/templates/seed-builtins` scrive. Le due sequenze di
// indirizzi devono combaciare voce per voce.
//
// E le tre conseguenze della «riga che governa»:
//   · un built-in RINOMINATO dal pannello cambia solo il proprio slug;
//   · un built-in TOLTO dal pannello sparisce — il file non lo resuscita;
//   · una riga con id da built-in NON compare fra i dinamici (mai doppioni).
//
// ── PERCHÉ COI MOCK E NON COL DATABASE ──
// Su questo clone DATABASE_URL non raggiunge Neon (CLAUDE.md, 7/8). La prova
// a fuoco con un Postgres vero c'è comunque — il banco di
// `scripts/db-locale-finto.mjs`, usato il 26/8: sitemap identica riga per
// riga prima e dopo la semina. Qui resta la versione che gira in `check`
// a ogni giro, senza server e senza browser.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);
const CATALOGO = pathToFileURL(f("src/features/templates/catalog.ts")).href;
const BUILTIN = pathToFileURL(
  f("src/features/editor/data/builtin-templates.ts"),
).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
};

// ── il finto drizzle: due select per costruzione del catalogo ──────────────
// La prima select di buildCatalog legge le righe con id da built-in, la
// seconda i template dinamici. Le risposte si mettono in coda prima di ogni
// chiamata; la catena fluida (from/where/orderBy/limit) è un thenable.
let code: unknown[][] = [];

class Catena {
  righe: unknown[];
  constructor() {
    this.righe = code.shift() ?? [];
  }
  from() {
    return this;
  }
  where() {
    return this;
  }
  orderBy() {
    return this;
  }
  limit() {
    return this;
  }
  then(
    resolve: (v: unknown[]) => unknown,
    reject?: (e: unknown) => unknown,
  ) {
    return Promise.resolve(this.righe).then(resolve, reject);
  }
}

const db = { select: () => new Catena() };
M.module(f("src/db/drizzle.ts"), { namedExports: { db } });
// unstable_cache diventa identità: ogni chiamata ricostruisce il catalogo,
// così ogni caso di prova vede le SUE righe e non la cache del precedente.
M.module("next/cache", {
  namedExports: { unstable_cache: (fn: unknown) => fn },
});

type Voce = {
  id: string;
  categorySlug: string;
  slug: string;
  source: string;
  thumb: string;
  name: string;
};
type Catalogo = { getAllTemplates: () => Promise<Voce[]> };
type Builtins = {
  BUILTIN_TEMPLATES: Array<{
    id: string;
    name: string;
    width: number;
    height: number;
    isPro: boolean;
    thumbnailUrl: string;
  }>;
};

let catalogo: Catalogo | null = null;
let builtins: Builtins["BUILTIN_TEMPLATES"] | null = null;
const carica = async () => {
  if (!catalogo) catalogo = (await import(CATALOGO)) as Catalogo;
  if (!builtins)
    builtins = ((await import(BUILTIN)) as Builtins).BUILTIN_TEMPLATES;
  return { catalogo, builtins };
};

/** Le righe che `seminaBuiltins` scrive, come le rilegge la prima select. */
const righeSeminate = (b: Builtins["BUILTIN_TEMPLATES"]) =>
  b.map((t) => ({
    id: t.id,
    name: t.name,
    width: t.width,
    height: t.height,
    isPro: t.isPro,
    tolto: false,
    thumbPercorso: t.thumbnailUrl as string | null,
    updatedAt: new Date("2026-08-26T10:00:00Z"),
  }));

const indirizzi = (voci: Voce[]) =>
  voci.map((v) => `/modelli/${v.categorySlug}/${v.slug}`);

test("⚠️ prima e dopo la semina gli indirizzi sono GLI STESSI, nello stesso ordine", async () => {
  const { catalogo, builtins } = await carica();

  code = [[], []]; // com'è oggi: nessuna riga nel database
  const prima = await catalogo.getAllTemplates();

  // dopo la semina: le 20 righe ci sono, e le ritorna anche la select dei
  // dinamici (isTemplate=true, miniatura presente) — vanno filtrate là
  const seminate = righeSeminate(builtins);
  code = [
    seminate,
    seminate.map((r) => ({ ...r, isPro: false })),
  ];
  const dopo = await catalogo.getAllTemplates();

  assert.deepEqual(indirizzi(dopo), indirizzi(prima));
  assert.equal(dopo.length, prima.length, "il catalogo non conta due volte");
  // e la fonte è diventata la riga, che è il senso della voce 192
  for (const v of dopo) assert.equal(v.source, "db", v.id);
});

test("le miniature dopo la semina restano i file /templates/* che già funzionano", async () => {
  const { catalogo, builtins } = await carica();
  code = [righeSeminate(builtins), []];
  const dopo = await catalogo.getAllTemplates();
  for (const t of builtins) {
    const voce = dopo.find((v) => v.id === t.id);
    assert.ok(voce, t.id);
    assert.equal(voce!.thumb, t.thumbnailUrl);
  }
});

test("un built-in rinominato dal pannello cambia solo il proprio indirizzo", async () => {
  const { catalogo, builtins } = await carica();
  const seminate = righeSeminate(builtins);
  seminate[0] = { ...seminate[0], name: "Mega Sale rinominato" };
  code = [seminate, []];
  const dopo = await catalogo.getAllTemplates();
  const rinominato = dopo.find((v) => v.id === builtins[0].id);
  assert.equal(rinominato?.name, "Mega Sale rinominato");
  assert.equal(rinominato?.slug, "mega-sale-rinominato");
  for (const t of builtins.slice(1)) {
    const voce = dopo.find((v) => v.id === t.id);
    assert.equal(voce?.slug, (await slugAtteso(t.name)), t.id);
  }
});

test("⚠️ un built-in TOLTO dal pannello sparisce: il file non lo resuscita", async () => {
  const { catalogo, builtins } = await carica();
  const seminate = righeSeminate(builtins);
  seminate[2] = { ...seminate[2], tolto: true };
  code = [seminate, []];
  const dopo = await catalogo.getAllTemplates();
  assert.equal(dopo.length, builtins.length - 1);
  assert.ok(!dopo.some((v) => v.id === builtins[2].id));
});

test("una miniatura data-URL sulla riga non viaggia nell'HTML: la serve la rotta", async () => {
  const { catalogo, builtins } = await carica();
  const seminate = righeSeminate(builtins);
  // l'autosave dell'editor può scrivere una data-URL: il catalogo non deve
  // incollarla nella pagina, deve puntare alla rotta che sa servirla
  seminate[1] = { ...seminate[1], thumbPercorso: null };
  code = [seminate, []];
  const dopo = await catalogo.getAllTemplates();
  const voce = dopo.find((v) => v.id === builtins[1].id);
  assert.equal(voce?.thumb, `/api/img/template/${builtins[1].id}`);
});

// lo slug atteso col codice vero del catalogo, non con una copia della formula
const slugAtteso = async (nome: string) => {
  const m = (await import(CATALOGO)) as unknown as {
    slugify: (s: string) => string;
  };
  return m.slugify(nome);
};
