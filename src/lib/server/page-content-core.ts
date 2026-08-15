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
// query**, **come si apre una transazione** e **come si invalida la cache**, e
// il resto è codice normale. Le prove iniettano un esecutore finto ed
// esercitano **queste righe**, non una loro imitazione.
//
// Le tre regole che questo modulo custodisce:
//  1. si INSERISCE sempre una riga nuova, non si sovrascrive mai;
//  2. si legge la riga più recente **di quella pagina**, e il contenuto viene
//     ripulito conoscendo la pagina — così una riscrittura che quella pagina
//     non sa applicare non entra e non esce;
//  3. due pubblicazioni sovrapposte sulla stessa pagina si mettono in fila, e
//     la seconda si accorge della prima.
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

/**
 * Il rifiuto quando il database non ha collaborato. Non nomina una causa sola:
 * può essere la tabella non migrata, il database muto o la connessione
 * transazionale che non si apre, e indovinare quale manda a cercare la cosa
 * sbagliata. L'unica cosa certa — ed è quella che serve a chi legge — è che
 * **non si è scritto niente**.
 */
export const NON_SALVATO =
  "non è stato possibile salvare: il database non ha risposto (tabella non migrata, o connessione non disponibile)";

export interface PageContentVersion {
  id: string;
  page: EditablePage;
  content: PageContent;
  authorId: string | null;
  createdAt: string;
}

/** Contenuto e revisione **della stessa riga**, per il pannello. */
export interface LetturaPannello {
  content: PageContent | null;
  revisione: string | null;
}

/** Come si esegue una query. In produzione è `db.execute`. */
export type EsecutoreSql = (query: SQL) => Promise<unknown>;

/**
 * Come si apre una transazione vera: il corpo riceve un esecutore le cui
 * istruzioni stanno tutte dentro lo stesso `BEGIN … COMMIT`, e la transazione
 * si chiude quando il corpo ha finito.
 *
 * ⚠️ Non è un dettaglio di comodo: `pg_advisory_xact_lock` si libera alla fine
 * della transazione, quindi **senza** una transazione vera il lock si
 * scioglierebbe subito e non serializzerebbe nessuno.
 */
export type EsecutoreTransazione = <T>(
  corpo: (esegui: EsecutoreSql) => Promise<T>,
) => Promise<T>;

/** Come si dice al resto del mondo che il contenuto è cambiato. */
export type Invalidatore = () => void;

/**
 * Come si segnala un guasto che **non ferma** l'operazione e **non deve
 * sparire**.
 *
 * ⚠️ ESISTE PER NON AVERE UN `catch` VUOTO. Qui sotto ce n'era uno: teneva
 * buona la scrittura — giusto — e con essa buttava via l'unica notizia del
 * fatto che la cache non si era invalidata. Uno scambio pessimo: il difetto
 * rumoroso diventava silenzioso, e il silenzioso non lo trova nessuno, perché
 * chi ha pubblicato ha letto «Pubblicato» e non sta più guardando, mentre chi
 * visita il sito vede il testo di prima e non ha modo di sapere che è vecchio.
 *
 * È iniettabile per la stessa ragione degli altri tre: perché una prova possa
 * **contarlo**. Il valore predefinito è la convenzione già in uso in tutto
 * `src/lib/server/` — `console.error("[area] …", errore)` — così i chiamanti
 * che c'erano prima non cambiano di una riga e ottengono comunque la voce nel
 * registro.
 */
export type Segnalatore = (messaggio: string, errore: unknown) => void;

/**
 * L'esito di un salvataggio. `conflitto` distingue «non si può salvare questo»
 * da «non si può salvare **adesso**»: il primo è colpa del contenuto, il
 * secondo si risolve ricaricando, e il pannello deve dire cose diverse.
 */
export type EsitoSalvataggio =
  | { ok: true; revisione: string }
  | { ok: false; error: string; conflitto?: boolean };

/**
 * La chiave del lock d'avviso: **una per pagina**. Se fosse una sola per tutto
 * lo store, pubblicare su /prezzi aspetterebbe chi sta pubblicando sulla home —
 * corretto, e inutilmente lento.
 */
export const chiaveLockPagina = (page: EditablePage): string => `page-content:${page}`;

export interface StorePagine {
  leggiPubblicato: (page: EditablePage) => Promise<PageContent | null>;
  /** L'id dell'ultima versione pubblicata, o `null` se non ce n'è nessuna. */
  revisione: (page: EditablePage) => Promise<string | null>;
  /**
   * Contenuto **e** revisione dalla stessa riga, in una sola istruzione.
   *
   * ⚠️ ESISTE PER NON POTER DISCORDARE. Il pannello prendeva il contenuto da
   * `getPublishedPageContent` — che passa dalla cache pubblica e può rispondere
   * con un valore calcolato prima — e la revisione da una lettura fresca. Con
   * quella coppia in mano il pannello ripubblicava un contenuto vecchio
   * dichiarando la revisione nuova: il controllo del 409 lo lasciava passare, e
   * la protezione contro le sovrascritture diventava il timbro che le
   * autorizzava. Una riga sola non può essere vecchia a metà.
   */
  leggiPerPannello: (page: EditablePage) => Promise<LetturaPannello>;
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
     * ── ⚠️ OBBLIGATORIA, E NON È PEDANTERIA ──
     * Finché è stata facoltativa, ometterla apriva un ramo che scriveva senza
     * controllo, senza lock e senza transazione. Quel ramo si dichiarava «il
     * comportamento storico, tenuto per chi salva da uno script», e non era
     * vero due volte: nel main canonico questo parametro **non esiste
     * affatto** — è nato insieme al controllo — e **nessuno script** scrive
     * contenuti di pagina. Non aveva un chiamante il giorno in cui è stato
     * scritto, e non ne ha mai avuto uno.
     *
     * Il pericolo però era reale e a un operatore di distanza. La rotta passa
     * `revision ?? null`: togliendo quel `?? null`, un corpo JSON senza
     * `revision` — che lo schema permette — sarebbe arrivato qui come
     * `undefined` e avrebbe riacceso l'ultimo-che-scrive-vince sulla rotta di
     * pubblicazione, in silenzio e senza far cadere nessuna prova. Nessuno
     * sceglie di sovrascrivere il lavoro di un altro: si dimentica un campo.
     * Adesso quella modifica non compila.
     */
    revisioneAttesa: string | null;
  }) => Promise<EsitoSalvataggio>;
}

export const creaStorePagine = ({
  esegui,
  inTransazione,
  invalida,
  segnala = (messaggio, errore) => console.error(messaggio, errore),
}: {
  esegui: EsecutoreSql;
  inTransazione: EsecutoreTransazione;
  invalida: Invalidatore;
  segnala?: Segnalatore;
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

  async leggiPerPannello(page) {
    try {
      const risultato = await esegui(sql`
        SELECT "id", "content" FROM "page_content"
        WHERE "page" = ${page}
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT 1
      `);
      const riga = rowsOf(risultato)[0];
      if (!riga) return { content: null, revisione: null };
      // Il contenuto può essere illeggibile e la revisione restare valida: sono
      // la stessa riga, e il pannello che mostra i testi predefiniti deve
      // comunque sapere sopra che cosa sta scrivendo.
      return {
        content: parsePageContent(riga.content, page),
        revisione: riga.id == null ? null : String(riga.id),
      };
    } catch {
      return { content: null, revisione: null };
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
      // ── ⚠️ PERCHÉ SERVE UN LOCK, E PERCHÉ IN UN'ISTRUZIONE A SÉ ──
      //
      // Il controllo dentro la INSERT, da solo, NON è una protezione. Sotto
      // `READ COMMITTED` ogni istruzione fotografa il database quando
      // comincia: due INSERT … SELECT sovrapposte fotografano lo stesso
      // «ultimo id», lo trovano tutte e due uguale alla revisione attesa, e
      // inseriscono tutte e due. Non si bloccano a vicenda, perché due
      // inserimenti si ostacolano solo su un vincolo di unicità, e qui non ce
      // n'è nessuno sulla coppia (pagina, revisione precedente). Un'istruzione
      // sola è ATOMICA — o tutta o niente — e l'atomicità non è l'isolamento.
      //
      // Serve quindi mettere in fila i due scrittori **sulla pagina**:
      // `pg_advisory_xact_lock` fa esattamente questo e si libera solo alla
      // fine della transazione, mai prima.
      //
      // E il lock deve stare in un'ISTRUZIONE SEPARATA, prima. È il confine
      // fra le due istruzioni che compra la lettura fresca: quando il secondo
      // scrittore viene ammesso, la sua INSERT **comincia adesso** e quindi
      // fotografa un database che contiene già la riga del primo. Lock e
      // INSERT nella stessa istruzione userebbero la fotografia presa prima
      // dell'attesa, e saremmo di nuovo al punto di partenza.
      //
      // ⚠️ `SELECT … FOR UPDATE` sulla riga più recente non basterebbe: mette
      // in fila, ma al risveglio PostgreSQL ricontrolla solo quella riga, non
      // rifà `ORDER BY … LIMIT 1` su una fotografia nuova. Il secondo
      // continuerebbe a vedere il vecchio «ultimo» e inserirebbe lo stesso.
      //
      // ⚠️ ED È L'UNICA STRADA CHE SCRIVE. Non esiste più un ramo «scrivi e
      // basta»: `revisioneAttesa` è obbligatoria, quindi non c'è modo di
      // arrivare al database saltando il lock, nemmeno dimenticandosi un
      // campo. Vedi il commento su `revisioneAttesa`.
      const inserita = await inTransazione(async (dentro) => {
        await dentro(sql`
          SELECT pg_advisory_xact_lock(hashtextextended(${chiaveLockPagina(page)}, 0))
        `);
        const risultato = await dentro(sql`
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
        // `IS NOT DISTINCT FROM` confronta anche il caso «non c'era niente»,
        // che con un `=` non funzionerebbe: in SQL NULL non è mai uguale a se
        // stesso. Zero righe tornate = nel frattempo qualcuno ha pubblicato.
        return rowsOf(risultato).length > 0;
      });
      if (!inserita) {
        return { ok: false, error: REVISIONE_SUPERATA, conflitto: true };
      }
      // Senza questa riga il contenuto starebbe nel database e la pagina
      // mostrerebbe ancora quello di prima: chi ha premuto «Pubblica»
      // penserebbe che non ha funzionato. È il difetto della voce 90 un piano
      // più sotto. Sta **dopo** la transazione: si annuncia una scrittura solo
      // quando è confermata.
      // ── ⚠️ E IL SUO GUASTO NON PUO' NEGARE UNA SCRITTURA CONFERMATA ──
      // Qui la riga c'e' gia': la transazione ha confermato. Finche' questa
      // chiamata stava nuda dentro il `try`, un `invalida()` che lanciava
      // finiva nel `catch` qui sotto e la pubblicazione riuscita veniva
      // raccontata come «il database non ha risposto».
      //
      // Misurato il 15/8 contro un PostgreSQL 16 vero, con il trasporto vero:
      // riga inserita, contenuto giusto, esito `NON_SALVATO`. A lanciare era
      // `revalidateTag` fuori da una richiesta Next («Invariant: static
      // generation store missing»). In produzione quel contesto c'e', quindi
      // il difetto e' latente — ma la forma e' comunque rovesciata rispetto
      // alla promessa scritta due righe piu' su: si annuncia una scrittura
      // solo quando e' confermata, non si NEGA una scrittura confermata.
      //
      // E costa il doppio, perche' chi legge «non salvato» ripubblica: la
      // revisione nel frattempo e' cambiata sul serio, e al secondo tentativo
      // si sente rispondere che «qualcun altro ha pubblicato». Non e' vero:
      // era lui, la prima volta.
      //
      // Il prezzo di questo confine e' che la pagina pubblica puo' restare
      // indietro fino alla scadenza della cache. E' il male minore: il
      // contenuto e' salvo e si rivede da solo, mentre l'altra strada manda a
      // cercare un guasto del database che non esiste.
      try {
        invalida();
      } catch (errore) {
        // La riga c'è: la scrittura resta riuscita, e questo non è
        // negoziabile. Ma il guasto **si dice**, perché le sue conseguenze
        // durano: il sito pubblico continua a mostrare il testo di prima fino
        // a quando la cache non scade da sola. Una volta sola, qui: questo
        // ramo si attraversa una volta per pubblicazione riuscita.
        segnala(
          "[contenuto-pagine] pubblicato, ma la cache non si è invalidata: " +
            "il sito pubblico resta indietro fino alla scadenza",
          errore,
        );
      }
      return { ok: true, revisione: id };
    } catch {
      // ⚠️ Anche la transazione che non si apre finisce qui, e finisce CHIUSA:
      // mai `ok: true` senza aver scritto, e mai `conflitto` — che manderebbe a
      // ricaricare per un guasto che ricaricare non risolve.
      return { ok: false, error: NON_SALVATO };
    }
  },
});
