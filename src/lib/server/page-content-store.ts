// ─────────────────────────────────────────────────────────────────────────────
// LETTURA E SCRITTURA DEI CONTENUTI DI PAGINA (25/7).
//
// Regola non negoziabile: **la pagina pubblica non deve mai dipendere da questa
// tabella per esistere**. Se il database è muto, se la migrazione non è ancora
// passata, se il JSON salvato è illeggibile — la homepage mostra i suoi testi
// predefiniti, esattamente come oggi. Il contenuto redazionale è un
// *miglioramento*, non un requisito.
//
// Ogni salvataggio **inserisce una riga nuova** invece di sovrascrivere: la
// versione precedente resta e si può ripristinare. Costa qualche kilobyte e
// vale un ripensamento alle undici di sera.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  parsePageContent,
  sanitizePageContent,
  type EditablePage,
  type PageContent,
} from "@/lib/page-content";

export interface PageContentVersion {
  id: string;
  page: EditablePage;
  content: PageContent;
  authorId: string | null;
  createdAt: string;
}

/**
 * Contenuto pubblicato di una pagina, oppure `null` se non ne esiste uno.
 * `null` significa "usa i testi predefiniti", mai "mostra una pagina vuota".
 */
export const getPublishedPageContent = async (
  page: EditablePage,
): Promise<PageContent | null> => {
  try {
    const result = await db.execute(sql`
      SELECT "content" FROM "page_content"
      WHERE "page" = ${page}
      ORDER BY "createdAt" DESC
      LIMIT 1
    `);
    return parsePageContent(rowsOf(result)[0]?.content);
  } catch {
    // tabella non migrata o database irraggiungibile: testi predefiniti
    return null;
  }
};

/** Le ultime versioni di una pagina, per poter tornare indietro. */
export const getPageContentHistory = async (
  page: EditablePage,
  limit = 10,
): Promise<PageContentVersion[]> => {
  try {
    const result = await db.execute(sql`
      SELECT "id", "page", "content", "authorId",
             to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
      FROM "page_content"
      WHERE "page" = ${page}
      ORDER BY "createdAt" DESC
      LIMIT ${limit}
    `);
    return rowsOf(result).flatMap((row) => {
      const content = parsePageContent(row.content);
      if (!content) return [];
      return [
        {
          id: String(row.id),
          page,
          content,
          authorId: row.authorId ?? null,
          createdAt: String(row.createdAt ?? ""),
        },
      ];
    });
  } catch {
    return [];
  }
};

/**
 * Salva una nuova versione. Il contenuto viene **sempre** ripulito qui, anche
 * se il chiamante dice di averlo già fatto: è l'ultima porta prima del
 * database, e le porte si chiudono a chiave anche quando c'è già un cancello.
 */
export const savePageContent = async ({
  page,
  content,
  authorId,
}: {
  page: EditablePage;
  content: unknown;
  authorId: string | null;
}): Promise<{ ok: boolean; error?: string }> => {
  const clean = sanitizePageContent(content);
  if (!clean.blocks.length) {
    return { ok: false, error: "servono almeno un blocco di contenuto" };
  }
  try {
    await db.execute(sql`
      INSERT INTO "page_content" ("id", "page", "content", "authorId")
      VALUES (${crypto.randomUUID()}, ${page}, ${JSON.stringify(clean)},
              ${authorId})
    `);
    return { ok: true };
  } catch {
    return { ok: false, error: "tabella page_content non ancora migrata" };
  }
};
