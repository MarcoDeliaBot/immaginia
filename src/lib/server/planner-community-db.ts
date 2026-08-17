// ─────────────────────────────────────────────────────────────────────────────
// COMMUNITY PLANNER — L'IMPLEMENTAZIONE SU POSTGRES (voce 125).
//
// Sta da sola per una ragione precisa: le rotte devono restare provabili senza
// database, e le proprieta transazionali devono essere provabili CON un
// database vero. Tutto cio che decide vive in `planner-community.ts`; qui c'e'
// solo il modo di chiederlo al db, e da quali porte.
//
// ⚠️ UNA SOLA TABELLA NUOVA. Le segnalazioni riusano `social_report` (che ha
// gia' `targetType` libero) e la stessa coda ticket del supporto, cioe' la
// superficie che l'Admin guarda davvero; l'audit riusa `activity_log`. La sola
// aggiunta e' `planner_style_publication_favorite`, modellata sulla tabella
// gemella delle copie: chiave composta, contatore idempotente.
//
// ── ⚠️ IL DIFETTO CHE QUESTO FILE HA AVUTO, E COME E' STATO CHIUSO ──
// Le tre scritture di una segnalazione erano tre `db.execute` indipendenti su
// `neon-http`, che fa autocommit a ogni istruzione. Se cadeva l'apertura della
// pratica, la riga di `social_report` restava committata: da quel momento
// l'indice unico trasformava OGNI ritentativo in «duplicato», e la moderazione
// non vedeva piu' nulla. Per sempre, e in silenzio. Ora stanno in una
// transazione sola, e — perche' il danno gia' prodotto sia riparabile — la
// pratica si apre anche quando la segnalazione risulta duplicata.
// ─────────────────────────────────────────────────────────────────────────────

import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
import {
  ensureSocialSafetyTables,
  ensureSupportTables,
} from "@/db/ensure-product-tables";
import { rowsOf } from "@/lib/server/sql-rows";
import { parsePlannerStyleCloudJson } from "@/lib/server/planner-style-cloud";
import {
  PLANNER_LIKE_ESCAPE,
  PLANNER_SEARCH_FOLD_FROM,
  PLANNER_SEARCH_FOLD_TO,
  plannerCommunityLicense,
  type PlannerCommunityGateway,
  type PlannerCommunityRow,
} from "@/lib/server/planner-community";

/** Il bersaglio con cui una pubblicazione entra in `social_report`. */
export const PLANNER_COMMUNITY_REPORT_TARGET = "planner-style";

// ─────────────────────────────────────────────────────────────────────────────
// LE PORTE VERSO IL DATABASE, E PERCHE SONO TRE
//
// `db` (neon-http) fa una chiamata HTTP per query: perfetto per leggere, e
// incapace di tenere un BEGIN … COMMIT. `getDbTx()` (neon-serverless, Pool su
// WebSocket) le transazioni le fa davvero — e' gia' cosi' che
// `planner-styles.ts` pubblica e copia. Le scritture della Community passano
// di li'. La terza porta e' la creazione pigra delle tabelle condivise.
//
// Sono ARGOMENTI, non import fissi, e non per eleganza: un PostgreSQL locale si
// raggiunge solo dal driver a WebSocket, e senza questa porta l'atomicita'
// resterebbe un'affermazione invece di una misura.
// ─────────────────────────────────────────────────────────────────────────────

export interface PlannerCommunityReader {
  execute(query: SQL): Promise<unknown>;
}

export interface PlannerCommunityWriter {
  transaction<T>(fn: (tx: PlannerCommunityReader) => Promise<T>): Promise<T>;
}

export interface PlannerCommunityDbPorts {
  read: PlannerCommunityReader;
  write: () => Promise<PlannerCommunityWriter>;
  /**
   * ⚠️ Passa da una porta perche' usa `db` di neon-http: contro un PostgreSQL
   * locale non arriverebbe, e ogni prova morirebbe prima di misurare qualcosa.
   * In produzione resta esattamente la resilienza di prima.
   */
  ensure: () => Promise<void>;
}

interface RigaGrezza {
  id: string;
  sourceStyleId: string;
  authorId: string;
  title: string;
  description: string | null;
  license: string | null;
  style: string;
  snapshotRevision: number;
  revision: number;
  copyCount: number;
  favoriteCount: number;
  publishedAt: string | Date;
  updatedAt: string | Date;
  withdrawnAt: string | Date | null;
  authorName: string | null;
  authorHandle: string | null;
  favorited: boolean | null;
}

const millisecondi = (value: string | Date | null): number | null => {
  if (value === null) return null;
  const istante = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(istante) ? istante : null;
};

/**
 * ⚠️ Uno snapshot illeggibile NON fa cadere l'intera galleria. Prima bastava
 * una riga corrotta perche' `decodeStyle` lanciasse e la pagina intera
 * rispondesse 503. Qui lo stile diventa `null`, la riga resta nel conteggio
 * (cosi' il cursore continua a dire il vero) e a non mostrarla e' chi compone
 * la pagina, che sa anche dirlo.
 */
const riga = (grezza: RigaGrezza): PlannerCommunityRow => ({
  publication: {
    id: grezza.id,
    sourceStyleId: grezza.sourceStyleId,
    authorId: grezza.authorId,
    title: grezza.title,
    description: grezza.description,
    license: plannerCommunityLicense(grezza.license),
    style: parsePlannerStyleCloudJson(grezza.style),
    snapshotRevision: Number(grezza.snapshotRevision),
    revision: Number(grezza.revision),
    copyCount: Number(grezza.copyCount),
    favoriteCount: Number(grezza.favoriteCount ?? 0),
    publishedAt: millisecondi(grezza.publishedAt) ?? 0,
    updatedAt: millisecondi(grezza.updatedAt) ?? 0,
    withdrawnAt: millisecondi(grezza.withdrawnAt),
  },
  authorName: grezza.authorName,
  authorHandle: grezza.authorHandle,
  favorited: grezza.favorited === true,
});

/** `translate(lower(col), FROM, TO)`: la stessa piega che applica JavaScript. */
const piegata = (colonna: SQL) =>
  sql`translate(lower(coalesce(${colonna}, '')), ${PLANNER_SEARCH_FOLD_FROM}, ${PLANNER_SEARCH_FOLD_TO})`;

const COLONNE = sql`
  p."id", p."sourceStyleId", p."authorId", p."title", p."description", p."license",
  p."style", p."snapshotRevision", p."revision", p."copyCount", p."favoriteCount",
  p."publishedAt", p."updatedAt", p."withdrawnAt",
  u."name" AS "authorName", u."handle" AS "authorHandle"
`;

/**
 * ⚠️ Il preferito e' di CHI GUARDA. Senza sessione la colonna e' `false`
 * costante: non esiste un modo di ereditare il preferito di qualcun altro
 * perche' non c'e' nessun join da cui possa arrivare.
 */
const giunzionePreferito = (viewerId: string | null) =>
  viewerId
    ? sql` LEFT JOIN "planner_style_publication_favorite" f
             ON f."publicationId" = p."id" AND f."userId" = ${viewerId}`
    : sql``;

const colonnaPreferito = (viewerId: string | null) =>
  viewerId ? sql`(f."userId" IS NOT NULL) AS "favorited"` : sql`false AS "favorited"`;

export const createPlannerCommunityDbGateway = (
  porte: PlannerCommunityDbPorts = {
    read: db as PlannerCommunityReader,
    write: getDbTx as unknown as () => Promise<PlannerCommunityWriter>,
    ensure: async () => {
      await Promise.all([ensureSocialSafetyTables(), ensureSupportTables()]);
    },
  },
): PlannerCommunityGateway => ({
  async list(query) {
    // La ricerca guarda titolo, descrizione, nome E handle dell'autore: sono i
    // quattro testi che la scheda mostra davvero.
    // ⚠️ L'handle non era in elenco, e un account senza nome si legge proprio
    // «@ada»: chi cercava quello che vedeva non trovava niente.
    const filtro = query.pattern
      ? sql` AND (
          ${piegata(sql`p."title"`)} LIKE ${query.pattern} ESCAPE ${PLANNER_LIKE_ESCAPE}
          OR ${piegata(sql`p."description"`)} LIKE ${query.pattern} ESCAPE ${PLANNER_LIKE_ESCAPE}
          OR ${piegata(sql`u."name"`)} LIKE ${query.pattern} ESCAPE ${PLANNER_LIKE_ESCAPE}
          OR ${piegata(sql`u."handle"`)} LIKE ${query.pattern} ESCAPE ${PLANNER_LIKE_ESCAPE}
        )`
      : sql``;
    // Chiave composita: `publishedAt` da solo non ordina due pubblicazioni
    // nello stesso istante, e fra una pagina e l'altra si scambierebbero.
    // ⚠️ I millisecondi bastano perche' la colonna la scrive sempre un `Date`
    // di JavaScript: nessun valore ha microsecondi da perdere nel viaggio.
    const dopo = query.cursor
      ? sql` AND (p."publishedAt", p."id") < (${new Date(query.cursor.publishedAt)}, ${query.cursor.id})`
      : sql``;
    const risultato = await porte.read.execute(sql`
      SELECT ${COLONNE}, ${colonnaPreferito(query.viewerId)}
        FROM "planner_style_publication" p
        LEFT JOIN "user" u ON u."id" = p."authorId"${giunzionePreferito(query.viewerId)}
       WHERE p."withdrawnAt" IS NULL${filtro}${dopo}
       ORDER BY p."publishedAt" DESC, p."id" DESC
       LIMIT ${query.limit + 1}
    `);
    return rowsOf<RigaGrezza>(risultato).map(riga);
  },

  async find(publicationId, viewerId = null) {
    const risultato = await porte.read.execute(sql`
      SELECT ${COLONNE}, ${colonnaPreferito(viewerId ?? null)}
        FROM "planner_style_publication" p
        LEFT JOIN "user" u ON u."id" = p."authorId"${giunzionePreferito(viewerId ?? null)}
       WHERE p."id" = ${publicationId} AND p."withdrawnAt" IS NULL
       LIMIT 1
    `);
    const trovata = rowsOf<RigaGrezza>(risultato)[0];
    return trovata ? riga(trovata) : null;
  },

  async addReport(input) {
    await porte.ensure();
    const connessione = await porte.write();
    return connessione.transaction(async (tx) => {
      // 1. La segnalazione. L'indice unico decide se e' nuova; il risultato NON
      //    interrompe piu' il resto.
      const inserita = await tx.execute(sql`
        INSERT INTO "social_report" ("id", "reporterId", "targetType", "targetId", "reason")
        VALUES (${crypto.randomUUID()}, ${input.reporterId},
                ${PLANNER_COMMUNITY_REPORT_TARGET}, ${input.publicationId}, ${input.reason})
        ON CONFLICT ("reporterId", "targetType", "targetId") DO NOTHING
        RETURNING "id"
      `);
      const nuova = rowsOf(inserita).length > 0;

      // 2. La pratica, SEMPRE. È anche la riparazione di una segnalazione
      //    rimasta orfana da un guasto precedente: se la pratica manca, questo
      //    upsert la crea; se c'è, ne aggiorna solo la data.
      const ticketId = crypto.randomUUID();
      const aperto = await tx.execute(sql`
        INSERT INTO "ticket"
          ("id", "userId", "subject", "category", "status", "priority",
           "source", "refId", "createdAt", "updatedAt")
        VALUES (${ticketId}, ${input.reporterId},
                ${`Tema Community segnalato: ${input.title}`.slice(0, 200)},
                'segnalazione', 'aperto', 'alta',
                ${`community-${PLANNER_COMMUNITY_REPORT_TARGET}`}, ${input.publicationId},
                now(), now())
        ON CONFLICT ("source", "refId") DO UPDATE SET "updatedAt" = now()
        RETURNING "id"
      `);
      const ticketVero = rowsOf<{ id: string }>(aperto)[0]?.id ?? ticketId;

      // 3. Il messaggio, solo per una segnalazione NUOVA: ritentare non deve
      //    riempire la pratica di copie dello stesso testo.
      if (nuova) {
        await tx.execute(sql`
          INSERT INTO "ticket_message" ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
          VALUES (${crypto.randomUUID()}, ${ticketVero}, ${input.reporterId}, false,
                  ${`Motivo: ${input.reason}\nPubblicazione: ${input.publicationId}\nAutore: ${input.authorId}\n${input.details ?? ""}`.trim()},
                  now())
        `);
      }
      return nuova ? "created" : "duplicate";
    });
  },

  async moderate(input) {
    const connessione = await porte.write();
    return connessione.transaction(async (tx) => {
      // 1. Lo stato, CONDIZIONATO: ritirare cio che e' gia' ritirato non e' un
      //    fatto nuovo, e non deve far avanzare la revisione — quella e' il
      //    numero con cui l'AUTORE ritira dalla propria scheda.
      const aggiornata = await tx.execute(sql`
        UPDATE "planner_style_publication"
           SET "withdrawnAt" = ${input.withdrawn ? new Date() : null},
               "updatedAt" = now(),
               "revision" = "revision" + 1
         WHERE "id" = ${input.publicationId}
           AND "withdrawnAt" IS ${input.withdrawn ? sql`NULL` : sql`NOT NULL`}
        RETURNING "id", "revision", "withdrawnAt"
      `);
      const scritta = rowsOf<{ id: string; revision: number; withdrawnAt: string | null }>(aggiornata)[0];

      if (!scritta) {
        // 2a. Nessun cambiamento: o non esiste, o era gia' cosi'.
        const attuale = rowsOf<{ id: string; revision: number; withdrawnAt: string | null }>(
          await tx.execute(sql`
            SELECT "id", "revision", "withdrawnAt"
              FROM "planner_style_publication" WHERE "id" = ${input.publicationId}
          `),
        )[0];
        if (!attuale) return null;
        return {
          id: attuale.id,
          revision: Number(attuale.revision),
          withdrawn: attuale.withdrawnAt !== null,
          changed: false,
        };
      }

      // 2b. Il registro, nella STESSA transazione. Se non si puo' scrivere,
      //     lo stato torna indietro: un ritiro che nessuno ha registrato non e'
      //     moderazione, e' una scheda sparita.
      await tx.execute(sql`
        INSERT INTO "activity_log" ("id", "userId", "action", "targetId", "meta", "createdAt")
        VALUES (${crypto.randomUUID()}, ${input.actorId},
                ${`community.publication.${input.action}`}, ${input.publicationId},
                ${`motivo: ${input.reason}`.slice(0, 300)}, now())
      `);

      return {
        id: scritta.id,
        revision: Number(scritta.revision),
        withdrawn: scritta.withdrawnAt !== null,
        changed: true,
      };
    });
  },

  async setFavorite(publicationId, userId, favorite) {
    const connessione = await porte.write();
    return connessione.transaction(async (tx) => {
      // Una scheda ritirata non e' un bersaglio: nemmeno per i preferiti.
      const esiste = rowsOf<{ id: string }>(
        await tx.execute(sql`
          SELECT "id" FROM "planner_style_publication"
           WHERE "id" = ${publicationId} AND "withdrawnAt" IS NULL
           FOR UPDATE
        `),
      )[0];
      if (!esiste) return null;

      // Idempotente per costruzione: la chiave composta e' il vincolo, e il
      // contatore si muove SOLO quando la riga e' davvero comparsa o sparita.
      const mosso = favorite
        ? rowsOf(await tx.execute(sql`
            INSERT INTO "planner_style_publication_favorite" ("publicationId", "userId")
            VALUES (${publicationId}, ${userId})
            ON CONFLICT ("publicationId", "userId") DO NOTHING
            RETURNING "userId"
          `)).length > 0
        : rowsOf(await tx.execute(sql`
            DELETE FROM "planner_style_publication_favorite"
             WHERE "publicationId" = ${publicationId} AND "userId" = ${userId}
            RETURNING "userId"
          `)).length > 0;

      if (mosso) {
        await tx.execute(sql`
          UPDATE "planner_style_publication"
             SET "favoriteCount" = GREATEST(0, "favoriteCount" + ${favorite ? 1 : -1})
           WHERE "id" = ${publicationId}
        `);
      }
      const totale = rowsOf<{ favoriteCount: number }>(
        await tx.execute(sql`
          SELECT "favoriteCount" FROM "planner_style_publication" WHERE "id" = ${publicationId}
        `),
      )[0];
      return { favorited: favorite, favoriteCount: Number(totale?.favoriteCount ?? 0) };
    });
  },
});

/** L'istanza che usa il prodotto: le porte vere, nessun argomento. */
export const plannerCommunityDbGateway = createPlannerCommunityDbGateway();
