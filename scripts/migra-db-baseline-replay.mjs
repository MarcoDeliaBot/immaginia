import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';
import { fotografia } from './schema-catalogo.mjs';
import { differenzeCatalogo } from './migra-db-piano.mjs';

const self = fileURLToPath(import.meta.url);
export async function rigiocaBaseline(manifest, migrations = []) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-194-'));
  const input = path.join(directory, 'input.json');
  const output = path.join(directory, 'output.json');
  const env = { ...process.env };
  for (const key of ['DATABASE_URL', 'DB_LOCALE_FINTO', 'SUPERUSER_EMAIL', 'NODE_OPTIONS', 'NODE_TEST_CONTEXT']) delete env[key];
  try {
    fs.writeFileSync(input, JSON.stringify({ manifest, migrations }));
    const child = spawnSync(process.execPath, [self, '--child', input, output], {
      env, encoding: 'utf8', timeout: 120_000, maxBuffer: 1024 * 1024,
    });
    if (child.status !== 0) throw new Error('Ricostruzione baseline PGlite fallita');
    const result = JSON.parse(fs.readFileSync(output, 'utf8'));
    if (result.network !== 0 || result.inheritedDatabase) throw new Error('Banco baseline non isolato');
    return result;
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
}

async function child(input, output) {
  const { manifest, migrations } = JSON.parse(fs.readFileSync(input, 'utf8'));
  const inheritedDatabase = Boolean(process.env.DATABASE_URL || process.env.DB_LOCALE_FINTO);
  let network = 0;
  globalThis.fetch = async () => { network++; throw new Error('Rete vietata nel banco baseline'); };
  const db = new PGlite();
  try {
    await db.waitReady;
    for (const sql of manifest.recipe.sql) await db.exec(sql);
    const query = async (sql, params) => (await db.query(sql, params)).rows;
    const before = await fotografia(query);
    if (differenzeCatalogo(manifest.snapshot, before).length) throw new Error('Ricetta diversa dal catalogo approvato');
    let instructions = 0;
    for (const migration of migrations) for (const statement of migration.statements) {
      await db.exec(typeof statement === 'string' ? statement : statement.sql);
      instructions++;
    }
    fs.writeFileSync(output, JSON.stringify({ snapshot: await fotografia(query), instructions, network, inheritedDatabase }));
  } finally { await db.close(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === self && process.argv[2] === '--child') {
  child(process.argv[3], process.argv[4]).catch(() => { console.error('Banco baseline rifiutato'); process.exitCode = 1; });
}
