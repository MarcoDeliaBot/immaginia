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

/** `pubblicata` la vedono i visitatori, `bozza` solo l'anteprima del pannello. */
export type StatoVersione = "pubblicata" | "bozza";

export interface PageContentVersion {
  id: string;
  page: EditablePage;
  content: PageContent;
  authorId: string | null;
  createdAt: string;
  stato: StatoVersione;
}

/** Come si esegue una query. In produzione è `db.execute`. */
export type EsecutoreSql = (query: SQL) => Promise<unknown>;

/** Come si dice al resto del mondo che il contenuto è cambiato. */
export type Invalidatore = () => void;

export interface EsitoSalvataggio {
  ok: boolean;
  error?: string;
  /**
   * Il contenuto **ripulito**, quando il salvataggio è riuscito. Serve al
   * pannello per vedere subito che cosa è stato davvero salvato invece di
   * credere di aver salvato altro: se una destinazione è stata scartata perché
   * esterna, si deve vedere in quel momento, non alla visita successiva.
   */
  content?: PageContent;
}

export interface StorePagine {
  leggiPubblicato: (page: EditablePage) => Promise<PageContent | null>;
  /** L'ultima riga, qualunque sia il suo stato: è ciò che il pannello prepara. */
  leggiBozza: (page: EditablePage) => Promise<PageContent | null>;
  cronologia: (page: EditablePage, limit?: number) => Promise<PageContentVersion[]>;
  /** Una versione precisa, per ripristinarla. */
  leggiVersione: (page: EditablePage, id: string) => Promise<PageContent | null>;
  salva: (args: {
    page: EditablePage;
    content: unknown;
    authorId: string | null;
    stato?: StatoVersione;
  }) => Promise<EsitoSalvataggio>;
  /** Ripristina una versione pubblicandone una **copia**: non cancella niente. */
  ripristina: (args: {
    page: EditablePage;
    versionId: string;
    authorId: string | null;
  }) => Promise<EsitoSalvataggio>;
}

export const creaStorePagine = ({
  esegui,
  invalida,
}: {
  esegui: EsecutoreSql;
  invalida: Invalidatore;
}): StorePagine => {
  /**
   * L'ultima riga di una pagina, **ignorando lo stato**. È due cose insieme: la
   * bozza in lavorazione, e il ripiego di ogni lettura per i minuti in cui la
   * colonna `stato` non esiste ancora.
   *
   * ⚠️ Quel ripiego non è una rete generica: è **la finestra della migrazione**.
   * Fra il momento in cui questo codice arriva in produzione e quello in cui la
   * migrazione viene eseguita dal pannello passano dei minuti, e in quei minuti
   * `stato` non c'è. Senza, ogni visita alla homepage in quella finestra
   * perderebbe i contenuti redazionali — non per un guasto, ma per una colonna
   * che sta per nascere.
   */
  const ultimaRiga = async (page: EditablePage) => {
    const risultato = await esegui(sql`
      SELECT "content" FROM "page_content"
      WHERE "page" = ${page}
      ORDER BY "createdAt" DESC
      LIMIT 1
    `);
    return parsePageContent(rowsOf(risultato)[0]?.content, page);
  };

  const store: StorePagine = {
    async leggiPubblicato(page) {
      try {
        const risultato = await esegui(sql`
          SELECT "content" FROM "page_content"
          WHERE "page" = ${page} AND "stato" = 'pubblicata'
          ORDER BY "createdAt" DESC
          LIMIT 1
        `);
        return parsePageContent(rowsOf(risultato)[0]?.content, page);
      } catch {
        try {
          return await ultimaRiga(page);
        } catch {
          // tabella non migrata o database irraggiungibile: testi predefiniti
          return null;
        }
      }
    },

    async leggiBozza(page) {
      try {
        return await ultimaRiga(page);
      } catch {
        return null;
      }
    },

    async cronologia(page, limit = 10) {
      // ⚠️ Anche qui il secondo tentativo è la finestra della migrazione: senza,
      // nei minuti in cui `stato` non esiste il pannello direbbe «nessuna
      // versione conservata» proprio mentre ce ne sono — e chi lo legge crede
      // di aver perso la storia.
      //
      // ⚠️ E non si legge lo stato con `to_jsonb(riga)`, che pure eviterebbe il
      // doppio tentativo: quella funzione serializza la riga INTERA, cioè anche
      // la colonna `content` con tutto il JSON dei contenuti.
      const leggi = (conStato: boolean) =>
        esegui(sql`
          SELECT "id", "page", "content", "authorId",
                 to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
                 ${conStato ? sql`COALESCE("stato", 'pubblicata')` : sql`'pubblicata'`} AS "stato"
          FROM "page_content"
          WHERE "page" = ${page}
          ORDER BY "createdAt" DESC
          LIMIT ${limit}
        `);
      try {
        let risultato: unknown;
        try {
          risultato = await leggi(true);
        } catch {
          risultato = await leggi(false);
        }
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
              stato: riga.stato === "bozza" ? ("bozza" as const) : ("pubblicata" as const),
            },
          ];
        });
      } catch {
        return [];
      }
    },

    async leggiVersione(page, id) {
      try {
        const risultato = await esegui(sql`
          SELECT "content" FROM "page_content"
          WHERE "page" = ${page} AND "id" = ${id}
          LIMIT 1
        `);
        return parsePageContent(rowsOf(risultato)[0]?.content, page);
      } catch {
        return null;
      }
    },

    async salva({ page, content, authorId, stato = "pubblicata" }) {
      // Ripulito **qui**, anche se il chiamante dice di averlo già fatto: è
      // l'ultima porta prima del database, e le porte si chiudono a chiave anche
      // quando c'è già un cancello. `page` non è solo la destinazione: decide
      // quali sezioni sopravvivono e se il tema ha senso su questa pagina.
      const clean = sanitizePageContent(content, page);
      if (!cSonoContenuti(clean)) return { ok: false, error: NIENTE_DA_SALVARE };
      // Una bozza non cambia niente per il pubblico: invalidare la cache del
      // sito per una bozza sarebbe una query in più a ogni visita in cambio di
      // niente.
      const fatto = () => {
        // Senza questa riga il contenuto starebbe nel database e la pagina
        // mostrerebbe ancora quello di prima: chi ha premuto «Pubblica»
        // penserebbe che non ha funzionato. È il difetto della voce 90 un piano
        // più sotto.
        if (stato === "pubblicata") invalida();
        return { ok: true, content: clean };
      };
      try {
        await esegui(sql`
          INSERT INTO "page_content" ("id", "page", "content", "authorId", "stato")
          VALUES (${crypto.randomUUID()}, ${page}, ${JSON.stringify(clean)},
                  ${authorId}, ${stato})
        `);
        return fatto();
      } catch {
        // ⚠️ Secondo tentativo **senza** la colonna `stato`: se la migrazione
        // non è ancora passata, una bozza non si può distinguere e viene salvata
        // come pubblicata — che è il comportamento di prima del 13/8, non una
        // perdita. Meglio questo che un pannello che dice «non migrata» a chi ha
        // appena scritto venti righe.
        try {
          await esegui(sql`
            INSERT INTO "page_content" ("id", "page", "content", "authorId")
            VALUES (${crypto.randomUUID()}, ${page}, ${JSON.stringify(clean)},
                    ${authorId})
          `);
          return fatto();
        } catch {
          return { ok: false, error: "tabella page_content non ancora migrata" };
        }
      }
    },

    async ripristina({ page, versionId, authorId }) {
      const vecchia = await store.leggiVersione(page, versionId);
      // Un identificativo sbagliato non deve MAI poter pubblicare «niente».
      if (!vecchia) return { ok: false, error: "versione non trovata" };
      return store.salva({
        page,
        content: vecchia,
        authorId,
        stato: "pubblicata",
      });
    },
  };

  return store;
};
