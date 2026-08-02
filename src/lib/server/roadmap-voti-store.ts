// ─────────────────────────────────────────────────────────────────────────────
// IL VOTO SULLA ROADMAP, LATO DATABASE (2/8, voce 8).
//
// Le regole stanno in `lib/roadmap-voti.ts` e sono lì che si leggono. Qui c'è
// solo il modo in cui si applicano al database — e una cosa che vale la pena
// dire: **l'unicità del voto non è controllata qui**. La garantisce l'indice
// `UNIQUE(ticketId, userId)`, e questo modulo si limita a non trattare il
// conflitto come un errore: chi vota due volte ha votato una volta.
//
// Cede a vuoto in lettura: una roadmap che non si carica non deve essere un
// errore, dev'essere una roadmap vuota. In scrittura invece **dice se ha
// fallito**, perché un voto che non entra e un pulsante che si colora sono la
// bugia più facile da fare qui.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  ordinaRichieste,
  titoloPubblicabile,
  type RichiestaRoadmap,
  type StatoRichiesta,
} from "@/lib/roadmap-voti";

/**
 * Le richieste pubbliche, coi voti e con «l'ho votata io».
 *
 * `viewerId` è opzionale: la pagina è pubblica e chi non è entrato la vede
 * lo stesso, solo senza il proprio voto evidenziato.
 *
 * ⚠️ La query NON porta fuori `userId` né l'email del ticket: esce il titolo,
 * lo stato e un numero. Un elenco di chi ha votato cosa è un profilo di
 * opinioni.
 */
export const richiestePubbliche = async (
  viewerId?: string | null,
): Promise<RichiestaRoadmap[]> => {
  try {
    const righe = rowsOf(
      await db.execute(sql`
        SELECT t."id",
               COALESCE(NULLIF(btrim(t."roadmapTitolo"), ''), t."subject") AS "titolo",
               COALESCE(t."roadmapStatus", 'proposto') AS "stato",
               (SELECT count(*)::int FROM "roadmap_vote" v WHERE v."ticketId" = t."id") AS "voti",
               ${viewerId ? sql`EXISTS (
                 SELECT 1 FROM "roadmap_vote" v2
                 WHERE v2."ticketId" = t."id" AND v2."userId" = ${viewerId}
               )` : sql`false`} AS "votata"
        FROM "ticket" t
        WHERE t."roadmapPublic" = true
        LIMIT 60
      `),
    );
    return ordinaRichieste(
      righe.map((r) => ({
        id: String(r.id),
        titolo: String(r.titolo),
        stato: String(r.stato) as StatoRichiesta,
        voti: Number(r.voti) || 0,
        votata: Boolean(r.votata),
      })),
    );
  } catch {
    return [];
  }
};

export interface EsitoVoto {
  ok: boolean;
  /** Quanti voti ha la richiesta DOPO l'operazione. */
  voti: number;
  votata: boolean;
}

const contaVoti = async (ticketId: string): Promise<number> => {
  const r = rowsOf(
    await db.execute(
      sql`SELECT count(*)::int AS "n" FROM "roadmap_vote" WHERE "ticketId" = ${ticketId}`,
    ),
  );
  return Number(r[0]?.n) || 0;
};

/**
 * Vota, o ritira il voto. È un interruttore e non due rotte: chi ha votato per
 * sbaglio deve poter tornare indietro senza cercare dove.
 *
 * `ON CONFLICT DO NOTHING` invece di un controllo prima: fra il controllo e la
 * scrittura ci sta una seconda richiesta, e l'indice è l'unica cosa che non si
 * può superare correndo.
 */
export const cambiaVoto = async (
  ticketId: string,
  userId: string,
  voglioVotare: boolean,
): Promise<EsitoVoto | null> => {
  try {
    if (voglioVotare) {
      await db.execute(sql`
        INSERT INTO "roadmap_vote" ("id", "ticketId", "userId")
        VALUES (${crypto.randomUUID()}, ${ticketId}, ${userId})
        ON CONFLICT ("ticketId", "userId") DO NOTHING
      `);
    } else {
      await db.execute(sql`
        DELETE FROM "roadmap_vote"
        WHERE "ticketId" = ${ticketId} AND "userId" = ${userId}
      `);
    }
    return { ok: true, voti: await contaVoti(ticketId), votata: voglioVotare };
  } catch {
    return null;
  }
};

export interface RichiestaAdmin {
  id: string;
  stato: StatoRichiesta;
  inRoadmap: boolean;
  titoloPubblico: string | null;
  pubblicabile: boolean;
}

/** Lo stato di una richiesta per il pannello: serve a decidere, non a mostrare. */
export const richiestaPerAdmin = async (
  ticketId: string,
): Promise<RichiestaAdmin | null> => {
  try {
    const r = rowsOf(
      await db.execute(sql`
        SELECT "id", "roadmapPublic", "roadmapStatus", "roadmapTitolo"
        FROM "ticket" WHERE "id" = ${ticketId} LIMIT 1
      `),
    )[0];
    if (!r) return null;
    const titolo = r.roadmapTitolo == null ? null : String(r.roadmapTitolo);
    return {
      id: String(r.id),
      stato: (String(r.roadmapStatus ?? "proposto") as StatoRichiesta),
      inRoadmap: Boolean(r.roadmapPublic),
      titoloPubblico: titolo,
      pubblicabile: titoloPubblicabile(titolo),
    };
  } catch {
    return null;
  }
};

/**
 * Chi ha votato una richiesta. Serve **solo** ad avvisarli quando diventa
 * «fatto»: è il pezzo che chiude il ciclo ticket → rilascio. L'elenco non esce
 * mai da qui verso una risposta HTTP.
 */
export const votantiDi = async (ticketId: string): Promise<string[]> => {
  try {
    return rowsOf(
      await db.execute(
        sql`SELECT "userId" FROM "roadmap_vote" WHERE "ticketId" = ${ticketId} LIMIT 500`,
      ),
    ).map((r) => String(r.userId));
  } catch {
    return [];
  }
};

/**
 * Avvisa chi aveva votato che la cosa è arrivata. Una volta sola: la chiave
 * `roadmap:<id>` in `quest_notice` è lo stesso lucchetto delle notifiche dei
 * traguardi — una notifica ripetuta è un assillo, e qui parlerebbe a decine di
 * persone insieme.
 */
export const avvisaChiHaVotato = async (
  ticketId: string,
  titolo: string,
): Promise<number> => {
  let avvisati = 0;
  for (const userId of await votantiDi(ticketId)) {
    try {
      const preso = rowsOf(
        await db.execute(sql`
          INSERT INTO "quest_notice" ("id", "userId", "key")
          VALUES (${crypto.randomUUID()}, ${userId}, ${`roadmap:${ticketId}`})
          ON CONFLICT ("userId", "key") DO NOTHING
          RETURNING "id"
        `),
      );
      if (!preso.length) continue;
      await db.execute(sql`
        INSERT INTO "notification"
          ("id", "userId", "type", "actorId", "targetId", "meta")
        VALUES (${crypto.randomUUID()}, ${userId}, 'roadmap_fatto',
                NULL, ${ticketId}, ${titolo.slice(0, 200)})
      `);
      avvisati++;
    } catch {
      // Un avviso che non parte non deve impedire gli altri, e soprattutto non
      // deve far fallire il passaggio a «fatto»: la cosa è arrivata comunque.
    }
  }
  return avvisati;
};
