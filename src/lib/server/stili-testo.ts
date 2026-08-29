import type { FontPairing } from "@/features/editor/utils/font-pairings";
import type { TextPreset } from "@/features/editor/utils/text-presets";

// ─────────────────────────────────────────────────────────────────────────────
// STILI DI TESTO SU DATABASE (voce 245) — la logica, fuori dalle rotte e dalla
// migrazione: entrambe la chiamano, le prove la girano in node senza database.
//
// I cataloghi statici (TEXT_PRESETS, FONT_PAIRINGS) restano la FONTE: il
// database li riceve in semina e li arricchisce con ciò che l'Admin crea.
// Nessuna funzione qui conosce SQL: l'esecutore entra come parametro, così la
// semina si prova con un collector finto e il vivo non è l'unico posto dove
// il numero di righe sia mai stato contato.
// ─────────────────────────────────────────────────────────────────────────────

export type Esecutore = (query: string) => Promise<unknown>;

export interface RigaStile {
  id: string;
  tipo: "preset" | "coppia";
  nome: string;
  json: string;
  origine: string;
  modificato: boolean;
}

/** Quante righe produce la semina: 40 preset + 108 coppie al momento. */
export const contaSemina = (
  presets: readonly unknown[],
  coppie: readonly unknown[],
): number => presets.length + coppie.length;

/**
 * La semina dei built-in: INSERT ... ON CONFLICT DO NOTHING per ogni voce.
 * Una riga già presente (soprattutto una modificata dall'Admin) non viene
 * MAI riscritta: è lo stesso contratto della semina dei template (voce 192).
 */
export const seminaStiliTesto = async (
  esegui: Esecutore,
  presets: readonly TextPreset[],
  coppie: readonly FontPairing[],
): Promise<number> => {
  let righe = 0;
  for (const p of presets) {
    await esegui(
      `INSERT INTO "text_style" ("id", "tipo", "nome", "json", "origine") ` +
        `VALUES ('${scappa(p.id)}', 'preset', '${scappa(p.text)}', '${scappa(JSON.stringify(p))}', 'builtin') ` +
        `ON CONFLICT ("id") DO NOTHING`,
    );
    righe += 1;
  }
  for (const f of coppie) {
    await esegui(
      `INSERT INTO "font_pairing_db" ("id", "nome", "json", "origine") ` +
        `VALUES ('${scappa(f.id)}', '${scappa(f.id)}', '${scappa(JSON.stringify(f))}', 'builtin') ` +
        `ON CONFLICT ("id") DO NOTHING`,
    );
    righe += 1;
  }
  return righe;
};

/** Gli apici dentro nomi e JSON non devono diventare SQL. */
const scappa = (valore: string): string => valore.replace(/'/g, "''");

/**
 * Il JSON di uno stile: deve essere un OGGETTO (non array, non scalare) e non
 * un romanzone — il pannello lo rimette in un <textarea>. Torna la stringa
 * normalizzata, o null se va rifiutato.
 */
export const validaJsonStile = (raw: unknown, massimo = 20_000): string | null => {
  if (typeof raw !== "string" || !raw.trim()) return null;
  if (raw.length > massimo) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    return JSON.stringify(parsed);
  } catch {
    return null;
  }
};

/** Il nome della copia: " — copia", e se era già una copia si accoda lo stesso. */
export const nomeDuplicato = (nome: string): string => `${nome} — copia`;

/**
 * Il merge che l'editor vede: i built-in restano, le righe del database SI
 * AGGIUNGONO, e a parità di id VINCE il database (l'Admin ha modificato
 * quello built-in). `null` o lista vuota del database = nessuna risposta:
 * tornano i soli built-in, che è il ripiego quando la rete manca.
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

/** Un id nuovo per uno stile creato o duplicato dall'Admin. */
export const idStileNuovo = (): string =>
  "admin-" +
  (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)).slice(0, 13).toLowerCase();

/** La riga del database rivista per l'editor: il json torna oggetto. */
export const rigaAStile = <T>(riga: { json: string }): T | null => {
  try {
    const parsed: unknown = JSON.parse(riga.json);
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed as T;
  } catch {
    return null;
  }
};
