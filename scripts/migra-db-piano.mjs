import { banco } from './schema-mappa.mjs';
import { confronta } from './schema-catalogo.mjs';

// Accept only complete, actually replayed stages. Partial legacy bootstrap is
// reported as drift, never waved through by allowing all missing columns.
export function modello(root, applied) {
  const order = ['A', 'B', 'C', 'altro'];
  const replay = banco(root, order, applied);
  if (replay.network || !replay.checkpoints.length) throw new Error('Banco incompleto');
  if (replay.trace.some((q) => q.ddl && !q.source.length)) throw new Error('DDL eseguito senza origine statica');
  return {
    profiles: replay.checkpoints,
    failures: replay.failures,
    legacy: replay.trace.filter((q) => q.ddl && ['B', 'C'].includes(q.parent)),
    preflight(stage) {
      const result = banco(root, [...order.slice(0, order.indexOf(stage) + 1), 'pending'], applied);
      if (result.trace.some((q) => q.ddl && !q.source.length)) throw new Error('DDL eseguito senza origine statica');
      if (result.network || result.failures.length) return { failures: result.failures, snapshot: null };
      return { failures: [], snapshot: result.snapshot };
    },
  };
}

export function differenzeCatalogo(expected, actual) {
  const differences = confronta(expected, actual);
  // Also guard empty tables, constraints and indexes; column-only checks miss
  // a dropped unique index or an unrelated empty table.
  for (const section of ['tables', 'constraints', 'indexes']) {
    const key = (r) => `${r.schema}.${r.table ?? ''}.${r.name}`;
    const a = new Map(expected[section].map((r) => [key(r), r]));
    const b = new Map(actual[section].map((r) => [key(r), r]));
    for (const [name, row] of a) {
      if (!b.has(name)) differences.push({ section, object: name, kind: 'missing' });
      else if (JSON.stringify(row) !== JSON.stringify(b.get(name))) differences.push({ section, object: name, kind: 'definition', expected: row, actual: b.get(name) });
    }
    for (const name of b.keys()) if (!a.has(name)) differences.push({ section, object: name, kind: 'unknown' });
  }
  // Preserve type parameters/generated state (both sides here are real catalogs).
  const fields = ['udt', 'length', 'precision', 'scale', 'datetimePrecision', 'identity', 'generated', 'expression', 'collation'];
  const columns = new Map(expected.columns.map((c) => [`${c.schema}.${c.table}.${c.name}`, c]));
  for (const c of actual.columns) {
    const column = `${c.schema}.${c.table}.${c.name}`;
    const before = columns.get(column);
    if (before && fields.some((f) => before[f] !== c[f])) differences.push({ column, kind: 'attributes', expected: before, actual: c });
  }
  return differences;
}

export function scegliProfilo(profiles, snapshot, detector = differenzeCatalogo) {
  const candidates = profiles.map((p) => ({ stage: p.stage, differences: detector(p.snapshot, snapshot) }));
  candidates.sort((a, b) => a.differences.length - b.differences.length);
  return candidates[0];
}
