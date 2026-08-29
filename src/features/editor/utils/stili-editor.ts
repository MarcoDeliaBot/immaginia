// ─────────────────────────────────────────────────────────────────────────────
// VOCE 245 — il merge che l'editor vede. Modulo CLIENT-SAFE: nessun SQL,
// nessun server — solo la regola di composizione fra i cataloghi statici e le
// righe venute dal database.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * I built-in restano, le righe del database SI AGGIUNGONO, e a parità di id
 * VINCE il database (l'Admin ha modificato quello built-in). `null` o lista
 * vuota = nessuna risposta dal database: tornano i soli built-in, che è il
 * ripiego quando la rete manca o la sessione non c'è.
 */
export const unisciCataloghi = <T extends { id: string }>(
  builtin: readonly T[],
  db: readonly T[] | null | undefined,
): T[] => {
  if (!db || db.length === 0) return [...builtin];
  const perId = new Map<string, T>();
  for (const b of builtin) perId.set(b.id, b);
  for (const d of db) perId.set(d.id, d);
  return [...perId.values()];
};
