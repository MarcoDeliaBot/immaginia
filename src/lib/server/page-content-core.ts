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

/**
 * Il rifiuto quando qualcun altro ha pubblicato mentre il pannello era aperto.
 *
 * Senza questo controllo l'ultimo che preme «Pubblica» vince, e il lavoro
 * dell'altro sparisce **in silenzio**: la riga vecchia resta nello storico, ma
 * la pagina pubblica mostra solo l'ultima. Chi ha perso il proprio testo non
 * riceve nessun segnale.
 */
export const REVISIONE_SUPERATA =
  "qualcun altro ha pubblicato nel frattempo: ricarica la pagina e riprova";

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

/**
 * L'esito di un salvataggio. `conflitto` distingue «non si può salvare questo»
 * da «non si può salvare **adesso**»: il primo è colpa del contenuto, il
 * secondo si risolve ricaricando, e il pannello deve dire cose diverse.
 */
export type EsitoSalvataggio =
  | { ok: true; revisione: string }
  | { ok: false; error: string; conflitto?: boolean };

export interface StorePagine {
  leggiPubblicato: (page: EditablePage) => Promise<PageContent | null>;
  /** L'id dell'ultima versione pubblicata, o `null` se non ce n'è nessuna. */
  revisione: (page: EditablePage) => Promise<string | null>;
  cronologia: (page: EditablePage, limit?: number) => Promise<PageContentVersion[]>;
  salva: (args: {
    page: EditablePage;
    content: unknown;
    authorId: string | null;
    /**
     * La revisione che il pannello aveva sotto gli occhi. Si salva solo se è
     * ancora l'ultima. `null` = «non c'era niente di pubblicato»: se nel
     * frattempo qualcosa è comparso, è comunque un conflitto.
     *
     * **Assente** (`undefined`) = nessun controllo, ultimo che scrive vince.
     * È il comportamento storico, tenuto per chi salva da uno script; la rotta
     * HTTP invece ne dichiara sempre una, quindi dal pannello non ci si passa
     * mai per sbaglio.
     */
    revisioneAttesa?: string | null;
  }) => Promise<EsitoSalvataggio>;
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
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT 1
      `);
      return parsePageContent(rowsOf(risultato)[0]?.content, page);
    } catch {
      // tabella non migrata o database irraggiungibile: testi predefiniti
      return null;
    }
  },

  async revisione(page) {
    try {
      const risultato = await esegui(sql`
        SELECT "id" FROM "page_content"
        WHERE "page" = ${page}
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT 1
      `);
      const id = rowsOf(risultato)[0]?.id;
      return id == null ? null : String(id);
    } catch {
      // Database muto: nessuna revisione da confrontare. Il salvataggio
      // fallirà comunque, e fallirà **chiuso**.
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

  async salva({ page, content, authorId, revisioneAttesa }) {
    // Ripulito **qui**, anche se il chiamante dice di averlo già fatto: è
    // l'ultima porta prima del database, e le porte si chiudono a chiave anche
    // quando c'è già un cancello. `page` non è solo la destinazione: decide
    // quali sezioni sopravvivono e se il tema ha senso su questa pagina.
    const clean = sanitizePageContent(content, page);
    if (!cSonoContenuti(clean)) return { ok: false, error: NIENTE_DA_SALVARE };
    const id = crypto.randomUUID();
    try {
      if (revisioneAttesa === undefined) {
        // Chi non dichiara nessuna revisione non sta chiedendo la protezione:
        // si scrive e basta, come si è sempre fatto. **La rotta ne dichiara
        // sempre una**, anche `null`, quindi tutto ciò che arriva dal
        // pannello passa comunque dal controllo qui sotto.
        await esegui(sql`
          INSERT INTO "page_content" ("id", "page", "content", "authorId")
          VALUES (${id}, ${page}, ${JSON.stringify(clean)}, ${authorId})
        `);
      } else {
        // Controllo e inserimento in **una sola istruzione**: fra un SELECT e
        // un INSERT separati ci sta comodo il salvataggio di qualcun altro, e
        // la protezione sarebbe teatro. `IS NOT DISTINCT FROM` confronta anche
        // il caso «non c'era niente», che con un `=` non funzionerebbe: in SQL
        // NULL non è mai uguale a se stesso. Zero righe tornate = nel
        // frattempo qualcuno ha pubblicato.
        const risultato = await esegui(sql`
          INSERT INTO "page_content" ("id", "page", "content", "authorId")
          SELECT ${id}, ${page}, ${JSON.stringify(clean)}, ${authorId}
          WHERE (
            SELECT "id" FROM "page_content"
            WHERE "page" = ${page}
            ORDER BY "createdAt" DESC, "id" DESC
            LIMIT 1
          ) IS NOT DISTINCT FROM ${revisioneAttesa}
          RETURNING "id"
        `);
        if (!rowsOf(risultato).length) {
          return { ok: false, error: REVISIONE_SUPERATA, conflitto: true };
        }
      }
      // Senza questa riga il contenuto starebbe nel database e la pagina
      // mostrerebbe ancora quello di prima: chi ha premuto «Pubblica»
      // penserebbe che non ha funzionato. È il difetto della voce 90 un piano
      // più sotto.
      invalida();
      return { ok: true, revisione: id };
    } catch {
      return { ok: false, error: "tabella page_content non ancora migrata" };
    }
  },
});
