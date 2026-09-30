import { randomUUID } from "node:crypto";

import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO COMPLETO DELLE GENERAZIONI (voce 117, lettera 331).
//
// `immagine_generata` (v39) è la giacenza: solo le immagini che il Pro
// conserva, potate a tetto per persona. Questa tabella (`generazione_ai`,
// v69) è la CRONOLOGIA: una riga per ogni generazione cara — Pro o gratis,
// riuscita o fallita — con operazione, modello, esito e costo stimato.
//
// ⚠️ APPEND-ONLY: il writer fa solo INSERT e non lancia mai. Nessuna riga si
// aggiorna o si cancella; la retention non è stata decisa e finché non lo è
// il registro ricorda tutto.
//
// ── LE OPZIONI (voce 117 tranche opzioni, lettera 268) ──
// La riga 117 di Marco: «oltre al prompt voglio anche le opzioni che l'utente
// ha selezionato». `opzioni` è jsonb versioneato: `{ v: 1, …scelte }` — la
// versione serve a chi leggerà domani, quando le opzioni cambiano nome. Le
// chiavi sono ID (ratio, stile, …); l'etichetta leggibile la danno i cataloghi
// alla lettura (IMAGE_STYLES e compagnia).
// ─────────────────────────────────────────────────────────────────────────────

export interface RigaGenerazione {
  userId: string | null;
  /** L'operazione cara: "generate-image", "outpaint", "ricostruisci", "segmenta", "schizzo"… */
  operazione: string;
  /** Il modello o il fornitore che ha risposto. */
  modello: string;
  esito: "ok" | "errore";
  /** Costo stimato in euro (dalla lista COSTI_STIMATI_EURO), se misurabile. */
  costoStimatoEuro?: number;
  /** Frase di contesto: il motivo di un fallimento, la scelta di un ripiego. */
  dettaglio?: string;
  /** Le opzioni scelte dall'utente, se la rotta le conosce. Versionate ({v: 1}). */
  opzioni?: Record<string, unknown>;
  // ── LETTERA 450, STRADA B: IL COSTO AL MOMENTO ──
  /** La chiave della giacenza (`immagine_generata`) quando l'operazione ha
   * PRODOTTO un'immagine conservata: il JOIN al posto del duplicato. NULL per
   * le righe senza immagine (fallite) e per tutta la storia pre-migrazione. */
  chiave?: string;
  /** Il costo DELL'OPERAZIONE COME VALE OGGI (COSTI_STIMATI_EURO), scritto
   * quando avviene e mai ricalcolato: la storia non si riscrive. NULL per le
   * righe vecchie; 0 per un fallimento (niente è stato consegnato). */
  costoEuro?: number;
}

/** L'esecuzione iniettabile (idioma quota-persona.ts): le prove passano PGlite. */
export interface DipendenzeRegistro {
  execute: (query: SQL) => Promise<unknown>;
}

const reali: DipendenzeRegistro = {
  execute: (query) => db.execute(query),
};

export const registraGenerazione = async (
  riga: RigaGenerazione,
  dip: DipendenzeRegistro = reali,
): Promise<void> => {
  try {
    const opzioni = JSON.stringify({ v: 1, ...(riga.opzioni ?? {}) });
    await dip.execute(sql`
      INSERT INTO "generazione_ai"
        ("id", "createdAt", "userId", "operazione", "modello", "esito", "costoStimatoEuro", "dettaglio", "opzioni", "chiave", "costoEuro")
      VALUES (
        ${randomUUID()},
        now(),
        ${riga.userId},
        ${riga.operazione},
        ${riga.modello},
        ${riga.esito},
        ${riga.costoStimatoEuro ?? null},
        ${(riga.dettaglio ?? "").slice(0, 500)},
        ${opzioni}::jsonb,
        ${riga.chiave ?? null},
        ${riga.costoEuro ?? null}
      )
    `);
  } catch {
    /* il registro non deve poter rompere la generazione che sta raccontando */
  }
};

// ── IL LETTORE (voce 117 tranche opzioni, lettera 268) ──
// Solo SELECT: la console filtra e pagina; il CSV esporta con gli stessi
// filtri. Lo stile si legge dal jsonb con la sua chiave (ID, non etichetta).
export const RIGHE_PER_PAGINA = 50;

export interface FiltriRegistro {
  operazione?: string;
  esito?: string;
  chi?: string;
  stile?: string;
  da?: string;
  a?: string;
  pagina?: number;
  /** Per le prove: quante righe per pagina (default 50). */
  righeMassime?: number;
}

const estraiRighe = (risultato: unknown): Record<string, unknown>[] => {
  const righe = (risultato as { rows?: unknown })?.rows;
  if (Array.isArray(righe)) return righe as Record<string, unknown>[];
  return Array.isArray(risultato) ? (risultato as Record<string, unknown>[]) : [];
};

export const leggiRegistroGenerazioni = async (
  filtri: FiltriRegistro = {},
  dip: DipendenzeRegistro = reali,
): Promise<{ totale: number; pagina: number; pagine: number; righe: Record<string, unknown>[] }> => {
  const condizioni: SQL[] = [];
  if (filtri.operazione) condizioni.push(sql`"operazione" = ${filtri.operazione}`);
  if (filtri.esito) condizioni.push(sql`"esito" = ${filtri.esito}`);
  if (filtri.chi) condizioni.push(sql`"userId" = ${filtri.chi}`);
  if (filtri.stile) condizioni.push(sql`"opzioni"->>'stile' = ${filtri.stile}`);
  if (filtri.da) condizioni.push(sql`"createdAt" >= ${filtri.da}::timestamptz`);
  if (filtri.a) condizioni.push(sql`"createdAt" < ${filtri.a}::timestamptz`);
  const dove = condizioni.length ? sql` WHERE ${sql.join(condizioni, sql` AND `)}` : sql``;
  const righeMassime = Math.max(1, filtri.righeMassime ?? RIGHE_PER_PAGINA);
  const pagina = Math.max(1, filtri.pagina ?? 1);
  const offset = (pagina - 1) * righeMassime;
  const conteggio = await dip.execute(sql`SELECT count(*)::int AS n FROM "generazione_ai"${dove}`);
  const totale = Number(estraiRighe(conteggio)[0]?.n ?? 0);
  const righe = await dip.execute(
    sql`SELECT "id", "createdAt", "userId", "operazione", "modello", "esito", "costoStimatoEuro", "dettaglio", "opzioni"->>'stile' AS stile FROM "generazione_ai"${dove} ORDER BY "createdAt" DESC LIMIT ${righeMassime} OFFSET ${offset}`,
  );
  return { totale, pagina, pagine: Math.max(1, Math.ceil(totale / righeMassime)), righe: estraiRighe(righe) };
};