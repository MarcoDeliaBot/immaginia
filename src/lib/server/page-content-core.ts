// ─────────────────────────────────────────────────────────────────────────────
// IL CUORE DELLO STORE DEI CONTENUTI DI PAGINA, SENZA NEXT E SENZA DATABASE.
//
// ── PERCHÉ È SEPARATO ──
// `page-content-store.ts` importa `@/db/drizzle` e `next/cache`: chi lo importa
// si porta dietro il driver del database e il runtime di Next. Una prova che
// volesse esercitarlo dovrebbe quindi o avviare Next, o rinunciare — e
// «rinunciare» è come si finisce a scrivere una copia del contratto dentro il
// test, che poi diverge dall'originale senza che nessuno se ne accorga.
//
// Qui dentro non c'è niente di tutto ciò: si riceve **come si esegue una
// query** e **come si invalida la cache**, e il resto è codice normale. Le
// prove iniettano un esecutore finto ed esercitano **queste righe**, non una
// loro imitazione.
//
// Le due regole che questo modulo custodisce:
//  1. si INSERISCE sempre una riga nuova, non si sovrascrive mai;
//  2. si legge la riga più recente **di quella pagina**, e il contenuto viene
//     ripulito conoscendo la pagina — così una riscrittura che quella pagina
//     non sa applicare non entra e non esce.
// ─────────────────────────────────────────────────────────────────────────────
import { sql, type SQL } from "drizzle-orm";

import { rowsOf } from "@/lib/server/sql-rows";
import {
  NIENTE_DA_SALVARE,
  cSonoContenuti,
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

/** Come si esegue una query. In produzione è `db.execute`. */
export type EsecutoreSql = (query: SQL) => Promise<unknown>;

/** Come si dice al resto del mondo che il contenuto è cambiato. */
export type Invalidatore = () => void;

export interface StorePagine {
  leggiPubblicato: (page: EditablePage) => Promise<PageContent | null>;
  cronologia: (page: EditablePage, limit?: number) => Promise<PageContentVersion[]>;
  salva: (args: {
    page: EditablePage;
    content: unknown;
    authorId: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export const creaStorePagine = ({
  esegui,
  invalida,
}: {
  esegui: EsecutoreSql;
  invalida: Invalidatore;
}): StorePagine => ({
  async leggiPubblicato(page) {
    try {
      const risultato = await esegui(sql`
        SELECT "content" FROM "page_content"
        WHERE "page" = ${page}
        ORDER BY "createdAt" DESC
        LIMIT 1
      `);
      return parsePageContent(rowsOf(risultato)[0]?.content, page);
    } catch {
      // tabella non migrata o database irraggiungibile: testi predefiniti
      return null;
    }
  },

  async cronologia(page, limit = 10) {
    try {
      const risultato = await esegui(sql`
        SELECT "id", "page", "content", "authorId",
               to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
        FROM "page_content"
        WHERE "page" = ${page}
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      `);
      return rowsOf(risultato).flatMap((riga) => {
        const content = parsePageContent(riga.content, page);
        if (!content) return [];
        return [
          {
            id: String(riga.id),
            page,
            content,
            authorId: riga.authorId ?? null,
            createdAt: String(riga.createdAt ?? ""),
          },
        ];
      });
    } catch {
      return [];
    }
  },

  async salva({ page, content, authorId }) {
    // Ripulito **qui**, anche se il chiamante dice di averlo già fatto: è
    // l'ultima porta prima del database, e le porte si chiudono a chiave anche
    // quando c'è già un cancello. `page` non è solo la destinazione: decide
    // quali sezioni sopravvivono e se il tema ha senso su questa pagina.
    const clean = sanitizePageContent(content, page);
    if (!cSonoContenuti(clean)) return { ok: false, error: NIENTE_DA_SALVARE };
    try {
      await esegui(sql`
        INSERT INTO "page_content" ("id", "page", "content", "authorId")
        VALUES (${crypto.randomUUID()}, ${page}, ${JSON.stringify(clean)},
                ${authorId})
      `);
      // Senza questa riga il contenuto starebbe nel database e la pagina
      // mostrerebbe ancora quello di prima: chi ha premuto «Pubblica»
      // penserebbe che non ha funzionato. È il difetto della voce 90 un piano
      // più sotto.
      invalida();
      return { ok: true };
    } catch {
      return { ok: false, error: "tabella page_content non ancora migrata" };
    }
  },
});
