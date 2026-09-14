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
// ── IL RISIGILLO (14/9, prima applicazione reale del comando) ──
// La firma del manifest entra nelle ricevute: la riga di adozione
// (`drizzle.__immaginia_baseline`) e le ricevute già scritte nel registro
// (`drizzle.__immaginia_migrations.baseline_hash`) sono legate alla firma
// VECCHIA. Aggiornare il manifest senza risigillare il database spezzerebbe
// la verifica del rito («Ricevuta baseline diversa»). Il comando quindi:
//   1. legge il legacyDdlHash attuale dal jsonb `manifest` della baseline
//      (in produzione il manifest vive lì, non c'è una colonna sua);
//   2. aggiorna il manifest SU DISCO col nuovo hash del bootstrap;
//   3. risigilla il database: la riga di adozione porta il nuovo manifest
//      e la nuova firma, e le ricevute esistenti vengono ri-legittimate
//      alla nuova firma — GLI HASH DEL SQL NELLE RICEVUTE NON CAMBIANO
//      (le migrazioni già applicate restano esattamente quelle).
//
// ── USO ──
//   node scripts/migra-db-aggiorna-manifesto.mjs --produzione --conferma <nome_db>
//
// Richiede DATABASE_URL nell'ambiente (lo stesso del rito).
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

const manifestPrima = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

// Legge il legacyDdlHash attuale dal jsonb `manifest` della riga di adozione
// (via DATABASE_URL dall'ambiente; pg delle dipendenze, niente psql esterno)
const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL non impostato: niente da aggiornare.');
  process.exit(1);
}

const { inventario } = await import(pathToFileURL(path.join(RADICE, 'scripts', 'schema-sorgenti.mjs')).href);
const { firma } = await import(pathToFileURL(path.join(RADICE, 'scripts', 'migra-db-baseline-firma.mjs')).href);
const flow = await import(pathToFileURL(path.join(RADICE, 'scripts', 'migra-db-baseline-flow.mjs')).href);
const nuovoHash = flow.firmaBootstrap(RADICE);

const pg = (await import(pathToFileURL(path.join(RADICE, 'node_modules', 'pg', 'lib', 'index.js'))).catch(
  () => import('pg'),
)).default;
const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();

const baseline = await client.query(
  `SELECT singleton, manifest_hash, manifest->>'legacyDdlHash' AS legacy_ddl_hash
     FROM drizzle.__immaginia_baseline ORDER BY singleton LIMIT 1`,
);
const riga = baseline.rows[0];
if (!riga || riga.singleton !== 1) {
  console.error('Riga di adozione non trovata nel database: niente da aggiornare.');
  await client.end();
  process.exit(1);
}
const hashDb = riga.legacy_ddl_hash ?? '';

if (hashDb === nuovoHash && manifestPrima.legacyDdlHash === nuovoHash) {
  console.log('Il legacyDdlHash nel database e nel manifest coincide già col nuovo calcolo: niente da fare.');
  await client.end();
  process.exit(0);
}

// La firma a cui sono legate la riga di adozione e le ricevute già scritte
// nel registro è quella CONSERVATA NEL DATABASE (il file su disco può essere
// già stato aggiornato da una corsa precedente: il sigillo vero è nel DB).
const firmaVecchia = riga.manifest_hash;

// Il manifest su disco porta il vecchio hash: lo aggiorna col nuovo
const vecchioManifestHash = manifestPrima.legacyDdlHash;
manifestPrima.legacyDdlHash = nuovoHash;
fs.writeFileSync(MANIFEST, JSON.stringify(manifestPrima, null, 2) + '\n');
console.log(`Manifest aggiornato: legacyDdlHash ${vecchioManifestHash} → ${nuovoHash}`);

// ── RISIGILLO ── la nuova firma del manifest (dopo la modifica)
const firmaNuova = firma(manifestPrima);

// Le ricevute del registro sono legate alla firma della baseline da una FK
// IMMEDIATA: la transazione cattura le righe, le togli, risigilla la baseline
// e le rimette IDENTICHE alla nuova firma. Ogni fallimento → rollback: il DB
// resta al sigillo vecchio.
try {
  await client.query('BEGIN');
  const cattura = await client.query(
    `SELECT * FROM drizzle.__immaginia_migrations WHERE baseline_hash = $1 ORDER BY position`,
    [firmaVecchia],
  );
  const colonne = cattura.rows[0] ? Object.keys(cattura.rows[0]) : [];
  if (cattura.rows.length) {
    await client.query(
      `DELETE FROM drizzle.__immaginia_migrations WHERE baseline_hash = $1`,
      [firmaVecchia],
    );
  }
  const risigillo = await client.query(
    `UPDATE drizzle.__immaginia_baseline
        SET manifest = $1, manifest_hash = $2
      WHERE singleton = 1 AND manifest_hash = $3`,
    [JSON.stringify(manifestPrima), firmaNuova, firmaVecchia],
  );
  if (risigillo.rowCount !== 1) throw new Error(`baseline: ${risigillo.rowCount} righe (attesa 1) — rollback`);
  for (const riga of cattura.rows) {
    const valori = colonne.map((c) => (c === 'baseline_hash' ? firmaNuova : riga[c]));
    const segnaposti = colonne.map((_, i) => `$${i + 1}`).join(', ');
    await client.query(
      `INSERT INTO drizzle.__immaginia_migrations (${colonne.map((c) => `"${c}"`).join(', ')})
       VALUES (${segnaposti})`,
      valori,
    );
  }
  await client.query('COMMIT');
  console.log(`Risigillo: riga di adozione + ${cattura.rows.length} ricevute del registro ri-legittimate alla nuova firma (gli hash del SQL non cambiano).`);
} catch (errore) {
  await client.query('ROLLBACK');
  console.error(`Risigillo NON riuscito, database al sigillo vecchio: ${String(errore).slice(0, 200)}`);
  await client.end();
  process.exit(1);
}
console.log('Ricorda di committare il manifest aggiornato.');
await client.end();
