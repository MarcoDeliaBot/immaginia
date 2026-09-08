import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { firma } from './migra-db-baseline-firma.mjs';
export * from './migra-db-baseline-storage.mjs';
export { firma, jsonCanonico } from './migra-db-baseline-firma.mjs';

export const DEFAULT_MANIFEST = 'docs/migratore-194/baseline-2026-09-08.json';
const digest = /^[a-f0-9]{64}$/;
const commit = /^[a-f0-9]{40}$/;
const plain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const issue = (error, extra = {}) => ({ kind: 'baseline', error, ...extra });

export function validaManifest(manifest) {
  const problems = [];
  if (!plain(manifest)) return [issue('Manifesto assente o non oggetto')];
  if (manifest.metadataSchemaInitiallyAbsent !== true) problems.push(issue('Questa adozione richiede lo schema drizzle inizialmente assente'));
  if (manifest.format !== 1 || typeof manifest.id !== 'string' || !manifest.id.trim()) problems.push(issue('Formato o identita manifesto non validi'));
  if (!commit.test(manifest.sourceCommit ?? '')) problems.push(issue('Commit sorgente non valido'));
  if (typeof manifest.databaseName !== 'string' || !manifest.databaseName || manifest.databaseName.includes('/')) problems.push(issue('Nome database non valido'));
  if (!/^[a-f0-9]{8}$/.test(manifest.endpointFingerprint ?? '')) problems.push(issue('Impronta endpoint non valida'));
  if (!manifest.authorization || !['string', 'object'].includes(typeof manifest.authorization)) problems.push(issue('Autorizzazione dichiarata mancante'));
  if (!plain(manifest.snapshot) || manifest.snapshot.version !== 1
    || ['tables', 'columns', 'constraints', 'indexes'].some((key) => !Array.isArray(manifest.snapshot[key]))) problems.push(issue('Fotografia baseline incompleta'));
  else {
    if (manifest.snapshot.database !== manifest.databaseName) problems.push(issue('Fotografia di un database diverso'));
    if (!digest.test(manifest.snapshotHash ?? '') || firma(manifest.snapshot) !== manifest.snapshotHash) problems.push(issue('Impronta fotografia diversa'));
  }
  if (!Array.isArray(manifest.acceptedHistorical) || manifest.acceptedHistorical.length !== 7) problems.push(issue('Servono i sette riferimenti storici assorbiti, non eseguiti'));
  else {
    const names = new Set();
    for (const [index, item] of manifest.acceptedHistorical.entries()) {
      if (!plain(item) || typeof item.tag !== 'string' || !item.tag || names.has(item.tag)
        || !digest.test(item.hash ?? '') || !Number.isSafeInteger(item.when) || item.when < 0) problems.push(issue('Riferimento storico non valido', { index }));
      if (item?.tag) names.add(item.tag);
    }
  }
  if (!plain(manifest.recipe) || !Array.isArray(manifest.recipe.sql) || !manifest.recipe.sql.length
    || manifest.recipe.sql.some((sql) => typeof sql !== 'string' || !sql.trim())) problems.push(issue('Ricetta di ricostruzione mancante'));
  return problems;
}

export function caricaManifest(root, filename = DEFAULT_MANIFEST) {
  const file = path.resolve(root, filename);
  const relative = path.relative(path.resolve(root), file);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Manifesto fuori dal checkout');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  const differences = validaManifest(manifest);
  if (differences.length) throw new Error('Manifesto baseline non valido: ' + differences.map((item) => item.error).join('; '));
  return { manifest, manifestHash: firma(manifest) };
}

export function verificaStoria(manifest, migrations) {
  const differences = validaManifest(manifest);
  if (differences.length) return differences;
  const accepted = manifest.acceptedHistorical;
  if (!Array.isArray(migrations) || migrations.length < accepted.length) return [issue('La storia congelata e stata accorciata')];
  accepted.forEach((item, index) => {
    const actual = migrations[index];
    if (item.tag !== actual?.tag || item.hash !== actual?.hash || item.when !== actual?.when) differences.push(issue('Migrazione storica assorbita modificata', { index }));
  });
  return differences;
}

export function identitaBaseline(manifest, url, snapshot) {
  try {
    const parsed = new URL(url);
    if (!/^postgres(?:ql)?:$/.test(parsed.protocol)) return false;
    const host = parsed.host.replace('-pooler.', '.');
    const fingerprint = createHash('sha256').update(host).digest('hex').slice(0, 8);
    return decodeURIComponent(parsed.pathname.slice(1)) === manifest.databaseName
      && snapshot.database === manifest.databaseName && fingerprint === manifest.endpointFingerprint;
  } catch { return false; }
}

export function autorizzaAdozione({ manifest, manifestHash, url, snapshot, confirmation, production, approvedHash }) {
  return validaManifest(manifest).length === 0 && manifestHash === firma(manifest)
    && production === true && confirmation === manifest.databaseName
    && typeof approvedHash === 'string' && digest.test(approvedHash) && approvedHash === manifestHash
    && identitaBaseline(manifest, url, snapshot);
}

export function successive(manifest, migrations) {
  const differences = verificaStoria(manifest, migrations);
  if (differences.length) throw new Error('Storia precedente diversa dalla baseline');
  return migrations.slice(manifest.acceptedHistorical.length).map((migration, index) => ({ ...migration, position: index + 1 }));
}

export function verificaRicevuta(manifest, state, migrations) {
  const differences = [...verificaStoria(manifest, migrations), ...(state.differences ?? [])];
  if (differences.length) return differences;
  if (!state.exists || state.receipts?.length !== 1 || !Array.isArray(state.migrations)) return [issue('Serve una sola ricevuta di adozione')];
  const hash = firma(manifest);
  const receipt = state.receipts[0];
  if (!plain(receipt) || !plain(receipt.manifest) || receipt.singleton !== 1 || receipt.manifest_hash !== hash || firma(receipt.manifest) !== hash
    || !commit.test(receipt.adopted_commit ?? '') || !Number.isFinite(Date.parse(receipt.adopted_at ?? ''))) differences.push(issue('Ricevuta baseline diversa o incompleta'));
  const future = successive(manifest, migrations);
  if (state.migrations.length > future.length) differences.push(issue('Registro futuro piu lungo dei file disponibili'));
  state.migrations.forEach((row, index) => {
    const expected = future[index];
    if (!expected || row.position !== index + 1 || row.baseline_hash !== hash || row.name !== expected.tag
      || row.hash !== expected.hash || String(row.created_at) !== String(expected.when)
      || row.statements !== expected.statements.length || !Number.isFinite(Date.parse(row.applied_at ?? ''))) differences.push(issue('Ricevuta futura non corrispondente al SQL', { index }));
  });
  return differences;
}
