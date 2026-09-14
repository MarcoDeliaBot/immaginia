import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { ROOT } from '../scripts/schema-mappa.mjs';
import { migrazioni } from '../scripts/schema-sorgenti.mjs';
import { fotografia } from '../scripts/schema-catalogo.mjs';
import { differenzeCatalogo } from '../scripts/migra-db-piano.mjs';
import { caricaManifest } from '../scripts/migra-db-baseline.mjs';

// G1 della T3a (201 §3.2, lettera 257): la 0012_assorbimento_dichiarate ha
// EFFETTO ZERO su un banco che è già la produzione. Il banco si ricostruisce
// come fa `migra-db-baseline-flow.mjs`: la ricetta della baseline (il
// bootstrap storico A2+B+C+altro), poi le future già registrate (0007-0011).
// ⚠️ Niente hash congelati: manifesto e file si confrontano solo per dati
// (ricetta, fotografia, istruzioni). Gli hash dei byte cambiano per piattaforma
// (CRLF su Windows, LF sul box): `verificaStoria` qui non si chiama.
const TAG = '0012_assorbimento_dichiarate';
const FUTURE_REGISTRATE = [
  '0007_registro_generazioni',
  '0008_consumo_ai_giorno',
  '0009_moderazione_propostoda',
  '0010_quota_persona',
  '0011_rimozione_raccolta',
] as const;

const fetchOriginale = globalThis.fetch;
let network = 0;
before(() => { globalThis.fetch = async () => { network++; throw new Error('194: rete vietata'); }; });
after(() => { globalThis.fetch = fetchOriginale; assert.equal(network, 0); });

type Istruzioni = { tag: string; statements: Array<{ sql: string }> };
type Banco = { query: (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>; chiudi: () => Promise<void> };
type Differenza = { column?: string; section?: string; object?: string; kind: string };

async function esegui(db: PGlite, statements: Array<{ sql: string }>) {
  for (const s of statements) await db.exec(s.sql);
}

const migrazioniConTag = () => {
  const migrations = migrazioni(ROOT) as unknown as Istruzioni[];
  return new Map<string, Istruzioni>(migrations.map((m) => [m.tag, m]));
};

// Banco «produzione»: ricetta della baseline + le future già registrate.
async function bancoProduzione() {
  const { manifest } = caricaManifest(ROOT);
  const perTag = migrazioniConTag();
  const db = new PGlite();
  await db.waitReady;
  for (const sql of manifest.recipe.sql) await db.exec(sql);
  const query = async (sql: string, params: unknown[] = []) => (await db.query<Record<string, unknown>>(sql, params)).rows;
  // La ricetta deve ricostruire la fotografia approvata, altrimenti il banco non è la produzione.
  assert.deepEqual(differenzeCatalogo(manifest.snapshot, await fotografia(query)), [],
    'la ricetta della baseline non ricostruisce la fotografia dell\'8/9');
  for (const tag of FUTURE_REGISTRATE) await esegui(db, perTag.get(tag)!.statements);
  return { db, query, perTag, manifest };
}

test('194 T3a G1: la 0012 su un banco già produzione non cambia nulla', async () => {
  const { db, query, perTag } = await bancoProduzione();
  try {
    const prima = await fotografia(query);
    await esegui(db, perTag.get(TAG)!.statements);
    const dopo = await fotografia(query);
    assert.deepEqual(differenzeCatalogo(prima, dopo), [], 'la 0012 ha cambiato il catalogo');
    // Seconda corsa: ancora effetto zero e nessun errore (idempotenza).
    await esegui(db, perTag.get(TAG)!.statements);
    assert.deepEqual(differenzeCatalogo(prima, await fotografia(query)), []);
  } finally { await db.close(); }
});

test('194 T3a G1: su banco drizzle puro la 0012 gira dopo 0008-0011 e completa lo schema', async () => {
  const db = new PGlite();
  await db.waitReady;
  try {
    const perTag = migrazioniConTag();
    // ⚠️ Lo scope di questo subtest è la 0012 e le sue contemporanee: le
    // migrazioni POSTERIORI (0018 della 393 in poi) possono dipendere dalle
    // tabelle che la 0012 assorbe (planner_style_publication nasce qui), e
    // hanno le loro prove — girarle qui sarebbe un ordine falso.
    const prefisso = (tag: string) => Number(tag.slice(0, 4));
    const limite = prefisso(TAG);
    for (const [tag, m] of perTag) if (tag !== TAG && prefisso(tag) <= limite) await esegui(db, m.statements);
    const query = async (sql: string, params: unknown[] = []) => (await db.query<Record<string, unknown>>(sql, params)).rows;
    const prima = await fotografia(query);
    await esegui(db, perTag.get(TAG)!.statements);
    const dopo = await fotografia(query);
    // Le 27 CREATE della 0012 (23 assorbite + quota_persona + le tre D4) e le
    // 8 colonne addizionali si materializzano qui; nulla di meno.
    const nomi = new Set(dopo.tables.map((t: { name: string }) => t.name));
    for (const t of ['brand_kit', 'feed_scorsa', 'oauth_client', 'oauth_code', 'oauth_token', 'piano_assegnato',
      'planner_calendar_connection', 'planner_calendar_oauth_state', 'planner_calendar_snapshot',
      'planner_calendar_source', 'planner_calendar_sync', 'planner_document', 'planner_live_page',
      'planner_live_revision', 'planner_style_publication', 'planner_style_publication_copy',
      'planner_style_publication_favorite', 'planner_style', 'project_ops', 'project_presence',
      'quota_persona', 'richiesta_contatto', 'ticket_event', 'ticket_feedback',
      'consumo_ai_giorno', 'moderation_action', 'immagine_generata']) {
      assert.ok(nomi.has(t), `manca ${t} dopo la 0012 sul banco drizzle`);
    }
    assert.equal(dopo.columns.length - prima.columns.length, 222, 'le colonne nuove del banco drizzle');
    // E una seconda corsa resta idempotente.
    await esegui(db, perTag.get(TAG)!.statements);
  } finally { await db.close(); }
});

test('194 T3a G1 controllo positivo: un indice rinominato produce una differenza', async () => {
  const { db, query, perTag } = await bancoProduzione();
  try {
    const prima = await fotografia(query);
    // Copia della 0012 con UN indice rinominato: su produzione quell'indice
    // esiste già con il nome vero, il CREATE IF NOT EXISTS con nome finto lo crea.
    const mutata = perTag.get(TAG)!.statements.map((s) => ({
      ...s,
      sql: s.sql.replace('CREATE INDEX IF NOT EXISTS "brand_kit_user_idx"', 'CREATE INDEX IF NOT EXISTS "brand_kit_user_idx_controllo"'),
    }));
    await esegui(db, mutata);
    const differenze = differenzeCatalogo(prima, await fotografia(query)) as unknown as Differenza[];
    assert.equal(differenze.length, 1, JSON.stringify(differenze));
    assert.equal(differenze[0].section, 'indexes');
    assert.match(differenze[0].object!, /brand_kit_user_idx_controllo/);
  } finally { await db.close(); }
});

test('194 T3a G1 controllo positivo: senza IF NOT EXISTS la 0012 esplode su produzione', async () => {
  const { db, perTag } = await bancoProduzione();
  try {
    const nuda = perTag.get(TAG)!.statements.map((s) => ({
      ...s,
      sql: s.sql.replace('CREATE TABLE IF NOT EXISTS "brand_kit"', 'CREATE TABLE "brand_kit"'),
    }));
    await assert.rejects(() => esegui(db, nuda), /already exists/);
  } finally { await db.close(); }
});
