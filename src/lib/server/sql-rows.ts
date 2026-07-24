// ─────────────────────────────────────────────────────────────────────────────
// LETTURA DELLE RIGHE SQL GREZZE — estratto nel terzo refactoring (24/7).
// `db.execute` restituisce, a seconda del driver, un array oppure un oggetto
// con `rows`. Prima ogni rotta se lo risolveva da sé con una asserzione `as
// any[]`; ora c'è un solo posto tipizzato, riusato da social e admin.
// ─────────────────────────────────────────────────────────────────────────────

/** Riga di una query in SQL raw: colonne note solo a chi ha scritto la query. */
export type SqlRow = Record<string, any>;

export const rowsOf = <T = SqlRow>(result: unknown): T[] => {
  const value = result as { rows?: T[] } | T[] | null;
  if (Array.isArray(value)) return value;
  return value?.rows ?? [];
};
