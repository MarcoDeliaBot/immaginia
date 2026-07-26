// ─────────────────────────────────────────────────────────────────────────────
// CRONOLOGIA ATTIVITÀ — modulo puro (26/7).
//
// Prima l'attività recente era un elenco piatto di venti righe in fondo alla
// Dashboard. Spostandola in una pagina sua serve qualcosa di più: raggruppare
// per giorno, perché «che cosa ho fatto martedì» è la domanda vera, e un
// elenco senza stacchi non la lascia rispondere.
//
// Nessun DOM, nessuna rete, nessuna data di sistema presa da dentro: l'istante
// «oggi» arriva da fuori, così i test non cambiano risultato col passare dei
// giorni.
// ─────────────────────────────────────────────────────────────────────────────

export interface ActivityRow {
  id: string;
  action: string;
  targetId: string | null;
  meta: string | null;
  createdAt: string;
}

export interface ActivityGroup {
  /** `YYYY-MM-DD`: chiave stabile, indipendente dalla lingua. */
  day: string;
  /** `oggi` · `ieri` · `data` — l'etichetta la sceglie chi disegna. */
  kind: "today" | "yesterday" | "date";
  rows: ActivityRow[];
}

const dayKey = (iso: string): string | null => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
};

const shiftDays = (day: string, delta: number): string => {
  const [year, month, date] = day.split("-").map(Number);
  const shifted = new Date(year, month - 1, date + delta);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}-${String(
    shifted.getDate(),
  ).padStart(2, "0")}`;
};

/**
 * Raggruppa per giorno, dal più recente.
 * Le righe con una data illeggibile vengono scartate: mostrarle sotto un
 * giorno inventato sarebbe peggio che non mostrarle.
 */
export const groupActivityByDay = (
  rows: ActivityRow[],
  now: Date,
): ActivityGroup[] => {
  const today = dayKey(now.toISOString()) ?? "";
  const yesterday = today ? shiftDays(today, -1) : "";
  const buckets = new Map<string, ActivityRow[]>();

  for (const row of rows) {
    const day = dayKey(row.createdAt);
    if (!day) continue;
    const list = buckets.get(day);
    if (list) list.push(row);
    else buckets.set(day, [row]);
  }

  return [...buckets.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([day, list]) => ({
      day,
      kind: day === today ? "today" : day === yesterday ? "yesterday" : "date",
      rows: list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    }));
};

/** Quante azioni per tipo: serve al riepilogo in cima alla pagina. */
export const countByAction = (rows: ActivityRow[]): { action: string; count: number }[] => {
  const counts = new Map<string, number>();
  for (const row of rows) {
    // "export.png" e "export.pdf" contano insieme: a chi guarda interessa
    // «quante esportazioni», non quale formato.
    const key = row.action.startsWith("export.") ? "export" : row.action;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([action, count]) => ({ action, count }))
    .sort((a, b) => b.count - a.count || a.action.localeCompare(b.action));
};

/** Il giorno più attivo, se ce n'è uno solo in testa. `null` se è pari. */
export const busiestDay = (groups: ActivityGroup[]): ActivityGroup | null => {
  if (!groups.length) return null;
  const sorted = [...groups].sort((a, b) => b.rows.length - a.rows.length);
  if (sorted.length > 1 && sorted[0].rows.length === sorted[1].rows.length) return null;
  return sorted[0];
};
