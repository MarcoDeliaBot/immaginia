// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA A VUOTO DEL CESTINO (voce 79, 7/8) — conta, non cancella.
//
// ── PERCHE' ESISTE ──
// La cancellazione di un progetto scaduto tocca **quattro livelli** di tabelle
// e nessuno di loro ha un vincolo a cascata: sui progetti non ce n'e' nessuno,
// solo su `users.id`. Scrivere quella cancellazione e accenderla senza averla
// mai vista girare vorrebbe dire scoprire gli errori quando i dati non ci sono
// piu'. E non c'e' un database di prova su cui esercitarla.
//
// Questa funzione fa il giro completo — trova i progetti scaduti, segue tutte
// le catene, somma i file — e **restituisce i numeri senza toccare niente**.
// Marco legge il conto e solo dopo si accende la cancellazione.
//
// ⚠️ LA REGOLA CHE RENDE UTILE QUESTO FILE: le query qui sotto sono le STESSE
// che user� la cancellazione, cambiando `SELECT count(*)` in `DELETE`. Se la
// prova a vuoto usasse una selezione diversa non proverebbe niente: direbbe
// solo che *un'altra* query trova *altri* dati. Chi accendera' la
// cancellazione parta da qui e non riscriva le condizioni.
//
// ── LA CATENA, MISURATA SULLE MIGRAZIONI IL 7/8 ──
// livello 1  `project`               — i progetti scaduti
// livello 2  9 tabelle con `projectId`
// livello 3  cio' che punta a `public_design.id` (i commenti, le raccolte)
// livello 4  `comment_report`, che punta ai commenti del livello 3
// piu'       `user_file`: le righe dei file, che pesano nello spazio
//
// Un livello dimenticato non da' errore: lascia righe che puntano al vuoto, e
// si scoprono mesi dopo come conteggi sbagliati o pagine che non si aprono.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { AVVISO_CESTINO_DAL, GIORNI_CESTINO } from "@/lib/cestino";
import { rowsOf } from "@/lib/server/sql-rows";

/** Le nove tabelle che puntano direttamente a un progetto. */
const LIVELLO_2 = [
  "board_card",
  "design_like",
  "project_member",
  "project_note",
  "project_review_state",
  "project_share_link",
  "project_version",
  "public_design",
  "review_comment",
] as const;

export interface AnalisiCestino {
  /** `true` se la lettura e' andata a buon fine. */
  ok: boolean;
  errore?: string;
  /** Il giorno da cui parte il conto, e quanti giorni dura. */
  avvisoDal: string;
  giorni: number;
  /** Quanti progetti sono nel cestino in tutto, scaduti o no. */
  nelCestino: number;
  /** Quanti sono gia' scaduti, cioe' quanti ne cancellerebbe adesso. */
  scaduti: number;
  /** Il primo che scadra', se nessuno e' ancora scaduto. */
  prossimaScadenza: string | null;
  /** Riga per riga, che cosa sparirebbe. */
  righe: { tabella: string; quante: number }[];
  /** I file legati, e quanto pesano. */
  file: { quanti: number; byte: number };
}

/**
 * Che cosa sparirebbe se la cancellazione fosse accesa **adesso**.
 *
 * Non scrive niente. Nessuna `DELETE`, nessuna `UPDATE`.
 */
export const analizzaCestino = async (): Promise<AnalisiCestino> => {
  const base: AnalisiCestino = {
    ok: true,
    avvisoDal: AVVISO_CESTINO_DAL.toISOString().slice(0, 10),
    giorni: GIORNI_CESTINO,
    nelCestino: 0,
    scaduti: 0,
    prossimaScadenza: null,
    righe: [],
    file: { quanti: 0, byte: 0 },
  };

  try {
    // ⚠️ LA CONDIZIONE E' LA REGOLA, TRADOTTA IN SQL: il conto parte dal PIU'
    // TARDI fra la data di cancellazione e il giorno dell'avviso. E' la stessa
    // cosa che fa `scadenzaCestino()` in `lib/cestino.ts`, e devono restare
    // d'accordo — se un giorno divergessero, la scheda direbbe a una persona
    // «ti restano 12 giorni» mentre il server cancella stanotte.
    const avviso = AVVISO_CESTINO_DAL.toISOString();
    const scadenza = sql`(GREATEST("deletedAt", ${avviso}::timestamp) + ${sql.raw(
      `INTERVAL '${GIORNI_CESTINO} days'`,
    )})`;

    const conteggio = await db.execute(sql`
      SELECT
        count(*) FILTER (WHERE "deletedAt" IS NOT NULL) AS "nel_cestino",
        count(*) FILTER (WHERE "deletedAt" IS NOT NULL AND ${scadenza} <= now()) AS "scaduti",
        min(${scadenza}) FILTER (WHERE "deletedAt" IS NOT NULL) AS "prossima"
      FROM "project"
    `);
    const c = rowsOf(conteggio)[0] ?? {};
    base.nelCestino = Number(c.nel_cestino ?? 0);
    base.scaduti = Number(c.scaduti ?? 0);
    base.prossimaScadenza = c.prossima ? new Date(String(c.prossima)).toISOString() : null;

    if (base.scaduti === 0) return base;

    const scadutiIds = sql`
      SELECT "id" FROM "project"
      WHERE "deletedAt" IS NOT NULL AND ${scadenza} <= now()
    `;

    // ── LIVELLO 2 ──
    for (const tabella of LIVELLO_2) {
      const r = await db.execute(sql`
        SELECT count(*) AS "n" FROM ${sql.raw(`"${tabella}"`)}
        WHERE "projectId" IN (${scadutiIds})
      `);
      const n = Number(rowsOf(r)[0]?.n ?? 0);
      if (n > 0) base.righe.push({ tabella, quante: n });
    }

    // ── LIVELLO 3 e 4 — cio' che punta alle PUBBLICAZIONI, non ai progetti ──
    // ⚠️ Il livello che si dimentica. `design_comment` e `collection_item`
    // portano `designId`, non `projectId`: cancellando `public_design` senza
    // seguirli restano commenti e raccolte che puntano al vuoto.
    const design = sql`
      SELECT "id" FROM "public_design" WHERE "projectId" IN (${scadutiIds})
    `;
    for (const [tabella, colonna] of [
      ["design_comment", "designId"],
      ["collection_item", "designId"],
    ] as const) {
      const r = await db.execute(sql`
        SELECT count(*) AS "n" FROM ${sql.raw(`"${tabella}"`)}
        WHERE ${sql.raw(`"${colonna}"`)} IN (${design})
      `);
      const n = Number(rowsOf(r)[0]?.n ?? 0);
      if (n > 0) base.righe.push({ tabella, quante: n });
    }
    const segnalazioni = await db.execute(sql`
      SELECT count(*) AS "n" FROM "comment_report"
      WHERE "commentId" IN (
        SELECT "id" FROM "design_comment" WHERE "designId" IN (${design})
      )
    `);
    const nSeg = Number(rowsOf(segnalazioni)[0]?.n ?? 0);
    if (nSeg > 0) base.righe.push({ tabella: "comment_report", quante: nSeg });

    // ── I FILE ──
    // Le chiavi dei file di un progetto cominciano per `thumbs/<id>` o
    // `assets/<id>/`. Si sommano i pesi gia' registrati in `user_file`: e'
    // lo stesso conto che governa lo spazio di una persona, quindi il numero
    // qui e' anche quanto spazio le tornerebbe libero.
    const file = await db.execute(sql`
      SELECT count(*) AS "n", COALESCE(sum("peso"), 0)::bigint AS "byte"
      FROM "user_file"
      WHERE EXISTS (
        SELECT 1 FROM "project" p
        WHERE p."deletedAt" IS NOT NULL
          AND (GREATEST(p."deletedAt", ${avviso}::timestamp) + ${sql.raw(
            `INTERVAL '${GIORNI_CESTINO} days'`,
          )}) <= now()
          AND ("user_file"."chiave" LIKE 'thumbs/' || p."id" || '%'
            OR "user_file"."chiave" LIKE 'assets/' || p."id" || '/%')
      )
    `);
    const f = rowsOf(file)[0] ?? {};
    base.file = { quanti: Number(f.n ?? 0), byte: Number(f.byte ?? 0) };

    return base;
  } catch (errore) {
    // Una lettura che fallisce si DICE. Un riquadro vuoto verrebbe letto come
    // «non c'e' niente da cancellare», che e' l'opposto di «non lo so».
    return {
      ...base,
      ok: false,
      errore: errore instanceof Error ? errore.message.slice(0, 200) : "errore sconosciuto",
    };
  }
};
