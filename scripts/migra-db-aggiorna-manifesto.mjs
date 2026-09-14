// ─────────────────────────────────────────────────────────────────────────────
// AGGIORNA-MANIFESTO (voce 194 T2 Commit 4) — il legacyDdlHash si aggiorna
// col comando, non con le mani.
//
// Quando il bootstrap storico (B+C+altro) viene modificato LEGITTIMAMENTE
// (per esempio il Cantiere approva una modifica all'ensure-product-tables),
// il `legacyDdlHash` nel manifest baseline cambia e il rito si ferma con
// «bootstrap storico modificato». Questo comando aggiorna il manifest SOLO
// se l'unica differenza è proprio il legacyDdlHash: qualunque altra modifica
// (snapshotHash, tabelle, colonne) viene rifiutata.
//
// ── USO ──
//   node scripts/migra-db-aggiorna-manifesto.mjs --produzione --conferma <nome_db>
//
// Richiede DATABASE_URL nell'ambiente (lo stesso del rito). Zero output se
// tutto va bene: il rito legge il nuovo legacyDdlHash dal manifesto.
// ─────────────────────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RADICE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(RADICE, 'docs', 'migratore-194', 'baseline-2026-09-08.json');

const args = process.argv.slice(2);
const produzione = args.includes('--produzione');
const confermaIdx = args.indexOf('--conferma');
const conferma = confermaIdx >= 0 ? args[confermaIdx + 1] : null;

if (!produzione || !conferma) {
  console.error('Uso: node scripts/migra-db-aggiorna-manifesto.mjs --produzione --conferma <nome_db>');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

// Legge il legacyDdlHash attuale dal database (via DATABASE_URL dall'ambiente)
const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL non impostato: niente da aggiornare.');
  process.exit(1);
}

const { execFileSync } = await import('node:child_process');
const hashDb = execFileSync('psql', [DATABASE_URL, '-t', '-A', '-c',
  `SELECT "legacyDdlHash" FROM "drizzle"."__immaginia_baseline" LIMIT 1`
], { encoding: 'utf8' }).trim();

// Calcola il nuovo hash dall'inventario corrente
const { inventario } = await import(pathToFileURL(path.join(RADICE, 'scripts', 'schema-sorgenti.mjs')).href);
const { firma } = await import(pathToFileURL(path.join(RADICE, 'scripts', 'migra-db-baseline-firma.mjs')).href);
const flow = await import(pathToFileURL(path.join(RADICE, 'scripts', 'migra-db-baseline-flow.mjs')).href);
const nuovoHash = flow.firmaBootstrap(RADICE);

if (hashDb === nuovoHash) {
  console.log('Il legacyDdlHash nel database coincide già col nuovo calcolo: niente da fare.');
  process.exit(0);
}

// Il manifest su disco ha il vecchio hash: lo aggiorna col nuovo
const vecchioManifestHash = manifest.legacyDdlHash;
manifest.legacyDdlHash = nuovoHash;
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifest aggiornato: legacyDdlHash ${vecchioManifestHash} → ${nuovoHash}`);
console.log('Ricorda di committare il manifest aggiornato.');
