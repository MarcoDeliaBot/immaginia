// ─────────────────────────────────────────────────────────────────────────────
// I CANDIDATI DEL FEED: il database consegna SEGNALI, non punteggi (voce 38).
//
// ── LA DIFFERENZA CON LA QUERY DI PRIMA ──
// `social-explore.ts` calcola il punteggio DENTRO l'SQL: la formula e' scritta
// due volte (una in TypeScript per il replay, una in SQL per il feed vero) e
// nessun controllo le confronta. Qui l'SQL fa una cosa sola — raccogliere i
// numeri — e la formula vive in un posto solo (`lib/feed/punteggio-feed.ts`).
// Cio' che il pannello Admin spiega e' letteralmente cio' che il feed calcola.
//
// ── E COSTA MENO ──
// La query di prima aggrega su TUTTA la tabella dei pubblicati e solo alla fine
// tronca. Qui si sceglie prima un insieme di candidati limitato e dichiarato
// (`candidatiRecenti` + `candidatiStorici`), e le aggregazioni girano solo su
// quello, raggruppate una volta invece che con una sottoquery per riga.
//
// ── IL LIMITE, DETTO INVECE CHE NASCOSTO ──
// Oltre quei due insiemi il feed non guarda. Un lavoro vecchio e poco amato non
// entra fra i candidati: e' un confine reale e va scritto nel pannello, non
// scoperto fra un anno. `diagnostica.candidati` lo riporta a ogni richiesta.
// ─────────────────────────────────────────────────────────────────────────────

import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { parseCanvasCraft } from "@/lib/canvas-signals";
import type { SegnaliFeed } from "@/lib/feed/punteggio-feed";
import type { RegoleFeed } from "@/lib/feed/regole-feed";
import type { Esecutore } from "@/lib/server/feed-scorsa";
import { rowsOf } from "@/lib/server/sql-rows";
import { nienteDemo } from "@/lib/server/demo-sql";

/** Finestre di misura. Sono le stesse della classifica storica: cambiarle renderebbe incomparabili i confronti. */
export const FINESTRE_FEED = Object.freeze({
  eventiGiorni: 30,
  remixGiorni: 180,
  commentiGiorni: 90,
});

export interface CandidatoFeed extends SegnaliFeed {
  pubblicatoMs: number;
  titolo: string;
  anteprima: string | null;
  progettoId: string;
  autoreNome: string | null;
  autoreImmagine: string | null;
  autoreHandle: string | null;
  mipiaceTotali: number;
  usiTotali: number;
}

let colonnaCuraPresente: boolean | null = null;

/**
 * La colonna `canvasSignals` nasce da una migrazione manuale (pannello Admin →
 * Migrazioni). Chiederla su un database che non l'ha ancora fa fallire tutta la
 * query, e il `catch` a monte trasformerebbe il guasto in «galleria vuota»:
 * esattamente il difetto silenzioso che questo repo ha gia' pagato quattro
 * giorni sul supporto. Si guarda una volta e si ricorda.
 */
const curaDisponibileNelDatabase = async (
  esegui?: Esecutore,
): Promise<boolean> => {
  if (colonnaCuraPresente !== null) return colonnaCuraPresente;
  try {
    const query = sql`
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'public_design' AND column_name = 'canvasSignals'
      LIMIT 1
    `;
    const esito = esegui ? await esegui(query) : await db.execute(query);
    colonnaCuraPresente = rowsOf(esito).length > 0;
  } catch {
    colonnaCuraPresente = false;
  }
  return colonnaCuraPresente;
};

/** Solo per le prove: dimentica cio' che si e' visto del database. */
export const dimenticaColonnaCura = (): void => {
  colonnaCuraPresente = null;
};

const numero = (valore: unknown): number => {
  const n = Number(valore);
  return Number.isFinite(n) ? n : 0;
};

/** Il primo hashtag dichiarato dall'autore, o `null`. Serve solo alla varieta' di tema. */
export const primoTema = (grezzo: unknown): string | null => {
  if (typeof grezzo !== "string" || grezzo.length === 0) return null;
  try {
    const elenco = JSON.parse(grezzo);
    if (!Array.isArray(elenco) || elenco.length === 0) return null;
    const primo = String(elenco[0] ?? "").trim().toLowerCase();
    return primo.length > 0 ? primo : null;
  } catch {
    return null;
  }
};

/**
 * La query, COSTRUITA SENZA ESEGUIRLA.
 *
 * Sta separata dall'esecuzione per una ragione sola: cosi' si puo' provare.
 * Una prova la serializza col dialetto di Postgres e verifica che i limiti ci
 * siano davvero — che il catalogo sia congelato all'istante del cursore e che
 * nessun ramo possa leggere la tabella intera. Un SQL che non si puo' guardare
 * senza un database e' la scatola nera della voce 38, spostata di un piano.
 */
export const queryCandidatiFeed = ({
  regole,
  istante,
  filtro,
  conCura,
}: {
  regole: RegoleFeed;
  istante: number;
  /** Condizione aggiuntiva sulla tabella `pd` (ricerca, categoria, hashtag). */
  filtro: SQL | null;
  /** La colonna della cura esiste su QUESTO database? */
  conCura: boolean;
}): SQL => {
  const dove = filtro ?? sql``;
  const soglia = sql`to_timestamp(${istante} / 1000.0)`;
  return sql`
    WITH cand AS (
      (
        SELECT pd."id"
        FROM "public_design" pd
        LEFT JOIN "user" u ON u."id" = pd."userId"
        WHERE pd."publishedAt" <= ${soglia} AND ${nienteDemo("pd")}
        ${dove}
        ORDER BY pd."publishedAt" DESC, pd."id" DESC
        LIMIT ${regole.candidatiRecenti}
      )
      UNION
      (
        SELECT pd."id"
        FROM "public_design" pd
        LEFT JOIN "user" u ON u."id" = pd."userId"
        WHERE pd."publishedAt" <= ${soglia} AND ${nienteDemo("pd")}
        ${dove}
        ORDER BY pd."likeCount" DESC, pd."publishedAt" DESC, pd."id" DESC
        LIMIT ${regole.candidatiStorici}
      )
    ),
    -- Un solo passaggio sugli eventi, raggruppato: qui vive anche la POSIZIONE
    -- media, che e' il dato con cui si toglie a un lavoro il merito di essere
    -- stato messo in alto.
    eventi AS (
      SELECT pe."entityId" AS "id",
             count(*) FILTER (WHERE pe."name" = 'gallery_impression')::float
               AS "impression",
             count(*) FILTER (WHERE pe."name" = 'design_open')::float
               AS "aperture",
             avg(pe."position") FILTER (
               WHERE pe."name" = 'gallery_impression' AND pe."position" IS NOT NULL
             ) AS "posizioneMedia"
      FROM "product_event" pe
      WHERE pe."entityType" = 'design'
        AND pe."entityId" IN (SELECT "id" FROM cand)
        AND pe."occurredAt" > ${soglia} - (${FINESTRE_FEED.eventiGiorni} * interval '1 day')
        AND pe."occurredAt" <= ${soglia}
      GROUP BY pe."entityId"
    ),
    remix AS (
      SELECT pe."entityId" AS "id", count(DISTINCT pe."userId")::float AS "remix"
      FROM "product_event" pe
      JOIN "public_design" owner ON owner."id" = pe."entityId"
      WHERE pe."entityType" = 'design' AND pe."name" = 'design_remix'
        AND pe."entityId" IN (SELECT "id" FROM cand)
        AND pe."userId" IS DISTINCT FROM owner."userId"
        AND pe."occurredAt" > ${soglia} - (${FINESTRE_FEED.remixGiorni} * interval '1 day')
        AND pe."occurredAt" <= ${soglia}
      GROUP BY pe."entityId"
    ),
    commenti AS (
      SELECT dc."designId" AS "id", count(DISTINCT dc."userId")::float AS "commenti"
      FROM "design_comment" dc
      JOIN "public_design" owner ON owner."id" = dc."designId"
      WHERE dc."designId" IN (SELECT "id" FROM cand)
        AND dc."userId" IS DISTINCT FROM owner."userId"
        AND dc."createdAt" > ${soglia} - (${FINESTRE_FEED.commentiGiorni} * interval '1 day')
        AND dc."createdAt" <= ${soglia}
      GROUP BY dc."designId"
    ),
    -- ANTI-ABUSO. Resta qui, dove si leggono i dati, e NON entra mai nella
    -- spiegazione del punteggio: un elenco di regole che dice come sono stati
    -- scartati i mi piace e' un manuale per aggirarle.
    gradimenti AS (
      SELECT pd."id",
             COALESCE(sum(CASE
               WHEN dl."userId" = pd."userId" THEN 0
               WHEN liker."createdAt" > dl."createdAt" - interval '24 hours' THEN 0.25
               ELSE 1
             END), 0)::float AS "gradimenti"
      FROM "public_design" pd
      JOIN "design_like" dl ON dl."projectId" = pd."projectId"
      LEFT JOIN "user" liker ON liker."id" = dl."userId"
      WHERE pd."id" IN (SELECT "id" FROM cand) AND dl."createdAt" <= ${soglia}
      GROUP BY pd."id"
    ),
    autori AS (
      SELECT posseduto."userId" AS "autoreId", count(*)::float AS "impression"
      FROM "product_event" pe
      JOIN "public_design" posseduto ON posseduto."id" = pe."entityId"
      WHERE pe."name" = 'gallery_impression'
        AND pe."occurredAt" > ${soglia} - (${FINESTRE_FEED.eventiGiorni} * interval '1 day')
        AND pe."occurredAt" <= ${soglia}
        AND posseduto."userId" IN (
          SELECT DISTINCT p2."userId" FROM "public_design" p2
          WHERE p2."id" IN (SELECT "id" FROM cand)
        )
      GROUP BY posseduto."userId"
    )
    SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
           pd."width", pd."height", pd."likeCount", pd."useCount",
           pd."tags", pd."userId" AS "autoreId",
           (EXTRACT(EPOCH FROM pd."publishedAt") * 1000)::float AS "pubblicatoMs",
           GREATEST(0, EXTRACT(EPOCH FROM (${soglia} - pd."publishedAt")) / 86400.0)::float
             AS "giorni",
           u."name" AS "autoreNome", u."image" AS "autoreImmagine",
           u."handle" AS "autoreHandle",
           COALESCE(ev."impression", 0)::float AS "impression",
           COALESCE(ev."aperture", 0)::float AS "aperture",
           ev."posizioneMedia",
           COALESCE(rx."remix", 0)::float AS "remix",
           COALESCE(cm."commenti", 0)::float AS "commenti",
           COALESCE(gr."gradimenti", 0)::float AS "gradimenti",
           COALESCE(au."impression", 0)::float AS "impressionAutore",
           ${conCura ? sql`pd."canvasSignals"` : sql`NULL`} AS "cura"
    FROM "public_design" pd
    JOIN cand ON cand."id" = pd."id"
    LEFT JOIN "user" u ON u."id" = pd."userId"
    LEFT JOIN eventi ev ON ev."id" = pd."id"
    LEFT JOIN remix rx ON rx."id" = pd."id"
    LEFT JOIN commenti cm ON cm."id" = pd."id"
    LEFT JOIN gradimenti gr ON gr."id" = pd."id"
    LEFT JOIN autori au ON au."autoreId" = pd."userId"
    ORDER BY pd."publishedAt" DESC, pd."id" DESC
  `;
};

/**
 * Legge i candidati e i loro segnali all'istante dato.
 *
 * `istante` congela il catalogo: due pagine della stessa scorsa vedono gli
 * stessi lavori anche se nel frattempo qualcuno ne pubblica altri.
 */
export const leggiCandidatiFeed = async ({
  regole,
  istante,
  filtro,
  esegui,
}: {
  regole: RegoleFeed;
  istante: number;
  filtro: SQL | null;
  /** Iniettabile: le prove lo puntano a un Postgres vero, senza passare da Neon. */
  esegui?: Esecutore;
}): Promise<CandidatoFeed[]> => {
  if (!esegui) await ensureProductAnalyticsTables();
  const conCura = await curaDisponibileNelDatabase(esegui);
  const query = queryCandidatiFeed({ regole, istante, filtro, conCura });
  const esito = esegui ? await esegui(query) : await db.execute(query);

  return rowsOf(esito).map((riga) => {
    const grezzaCura = riga.cura;
    const cura = conCura ? parseCanvasCraft(grezzaCura) : 0;
    const posizione = riga.posizioneMedia;
    return {
      id: String(riga.id),
      progettoId: String(riga.projectId),
      autoreId: String(riga.autoreId ?? ""),
      titolo: String(riga.title ?? ""),
      anteprima: riga.thumbnailUrl ? String(riga.thumbnailUrl) : null,
      autoreNome: riga.autoreNome ? String(riga.autoreNome) : null,
      autoreImmagine: riga.autoreImmagine ? String(riga.autoreImmagine) : null,
      autoreHandle: riga.autoreHandle ? String(riga.autoreHandle) : null,
      larghezza: numero(riga.width),
      altezza: numero(riga.height),
      tema: primoTema(riga.tags),
      impression: numero(riga.impression),
      aperture: numero(riga.aperture),
      posizioneMedia:
        posizione === null || posizione === undefined ? null : numero(posizione),
      remix: numero(riga.remix),
      commenti: numero(riga.commenti),
      gradimenti: numero(riga.gradimenti),
      giorni: numero(riga.giorni),
      impressionAutore: numero(riga.impressionAutore),
      cura,
      // Zero «non misurato» e zero «tela sciatta» sono due cose diverse, e il
      // punteggio le tratta diversamente: qui si dice quale delle due e'.
      curaDisponibile: conCura && typeof grezzaCura === "string" && grezzaCura.length > 0,
      pubblicatoMs: numero(riga.pubblicatoMs),
      mipiaceTotali: numero(riga.likeCount),
      usiTotali: numero(riga.useCount),
    };
  });
};


/**
 * I METADATI, E SOLO PER GLI ID CHE FINISCONO IN PAGINA.
 *
 * ⚠️ **Non stanno nella query di ranking, ed e' il punto.** Quella scorre fino a
 * mille candidati: portarsi dietro miniature e avatar per tutti, per poi
 * tagliare a ventiquattro, vuol dire trasferire megabyte a ogni apertura della
 * galleria — e le miniature possono essere `data:`, cioe' l'immagine intera
 * dentro la riga. Qui si leggono i ventiquattro veri, per chiave primaria.
 *
 * ⛔ L'elenco si costruisce con `IN` e `sql.join`, MAI con `= ANY(${array})`:
 * c'e' un cancello apposta perche' Drizzle lo rompe.
 */
export const leggiSchedeFeed = async (
  ids: readonly string[],
  esegui?: Esecutore,
): Promise<Record<string, unknown>[]> => {
  if (ids.length === 0) return [];
  const elenco = sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );
  const query = sql`
    SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
           pd."width", pd."height", pd."likeCount", pd."useCount",
           pd."userId" AS "ownerId",
           u."name" AS "authorName", u."image" AS "authorImage",
           u."handle" AS "authorHandle"
    FROM "public_design" pd
    LEFT JOIN "user" u ON u."id" = pd."userId"
    WHERE pd."id" IN (${elenco}) AND ${nienteDemo("pd")}
  `;
  const esito = esegui ? await esegui(query) : await db.execute(query);
  return rowsOf(esito);
};
