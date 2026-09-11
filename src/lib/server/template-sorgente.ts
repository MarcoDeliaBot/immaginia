import { sql } from "drizzle-orm";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// IL LETTORE UNICO DEI TEMPLATE — «riga se c'è, file come ripiego» (voce 192,
// tranche 2, lettera 221).
//
// Dal 26/8 la riga del database vince nel catalogo, nella sitemap e nel
// pannello dell'editor. Ma le DUE rotte che APRONO un template leggevano
// ancora il file prima della riga: un predefinito riservato agli abbonati
// restava gratis per chi ne conosceva l'id, uno tolto si apriva ancora, uno
// modificato nell'editor si apriva nella versione vecchia. Da qui in poi le
// rotte non cercano da sole: chiedono qui.
//
// ── D1: LA RIGA GOVERNA ANCHE IL JSON ──
// L'autosave dall'editor scrive sulla riga; quella modifica è quella che
// Marco fa «come gli altri» (criterio della riga 192). Servire il json del
// file quando la riga ne ha uno suo vorrebbe dire aprire il template vecchio.
//
// ── «TOLTO» È UNO STATO, NON UNA ASSENZA ──
// La domanda sulle righe NON filtra `deletedAt`/`isTemplate` (come fa il
// catalogo): deve VEDERE chi è stato tolto dal pannello, altrimenti «tolto»
// vale solo finché qualcuno non conosce l'id. Tolto → `tolto`, e la rotta
// risponde 404.
//
// ── IL DATABASE CHE TACE ──
// Righe irraggiungibili → si serve il FILE, e non si lancia: la pagina e le
// rotte non possono morire perché Neon tace. È lo stesso verso del catalogo.
//
// ⚠️ Un solo `BUILTIN_TEMPLATES.find` in tutto `src/app/api` + `src/lib/server`,
// ed è qui sotto: è il congelamento della prova strutturale della 221.
// ─────────────────────────────────────────────────────────────────────────────

export type SorgenteTemplate =
  | {
      esito: "riga";
      name: string;
      json: string;
      width: number;
      height: number;
      isPro: boolean | null;
    }
  | { esito: "tolto" }
  | {
      esito: "file";
      name: string;
      json: string;
      width: number;
      height: number;
      isPro: boolean;
    };

export const sorgenteTemplate = async (
  id: string,
): Promise<SorgenteTemplate | null> => {
  try {
    // Stessa domanda del catalogo: la riga si vede anche quando è stata tolta
    // (deletedAt non nullo, o non più template).
    const righe = rowsOf<{
      name: string;
      json: string;
      width: number | string;
      height: number | string;
      isPro: boolean | null;
      tolto: boolean;
    }>(
      await db.execute(sql`
        SELECT "name", "json", "width", "height", "isPro",
               ("deletedAt" IS NOT NULL OR "isTemplate" IS NOT TRUE) AS "tolto"
        FROM "project"
        WHERE "id" = ${id}
        LIMIT 1
      `),
    );
    const riga = righe[0];
    if (riga) {
      if (riga.tolto) return { esito: "tolto" };
      return {
        esito: "riga",
        name: riga.name,
        json: riga.json,
        width: Number(riga.width),
        height: Number(riga.height),
        isPro: riga.isPro,
      };
    }
  } catch {
    // Database giù: si scende al file, senza lanciare.
  }
  const builtin = BUILTIN_TEMPLATES.find((t) => t.id === id);
  if (builtin) {
    return {
      esito: "file",
      name: builtin.name,
      json: builtin.json,
      width: builtin.width,
      height: builtin.height,
      isPro: builtin.isPro,
    };
  }
  return null;
};
