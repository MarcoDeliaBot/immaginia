// ─────────────────────────────────────────────────────────────────────────────
// GRAFO SOCIAL — helper estratti da `api/[[...route]]/social.ts` nel terzo
// refactoring (24/7). Sono le letture e le scritture "di contorno" delle rotte
// social: blocchi/silenziamenti, cuori già messi, alleggerimento delle liste,
// hashtag, amicizie, notifiche e conteggi del profilo.
//
// Regola comune a tutto il modulo: **resilienza**. Ogni funzione lavora su
// tabelle che possono non essere ancora migrate; in quel caso torna il valore
// neutro (lista invariata, zeri, false) e NON propaga mai l'eccezione. Una
// campanella che non parte non deve far fallire il like che l'ha generata.
//
// I tipi di dominio qui sotto sostituiscono gli `any[]` che queste funzioni
// avevano quando vivevano dentro la rotta: le firme sono generiche, così il
// chiamante non perde la forma della propria riga e guadagna i campi aggiunti
// (`liked`, `tags`) nel tipo di ritorno.
// ─────────────────────────────────────────────────────────────────────────────
import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureSocialSafetyTables } from "@/db/ensure-product-tables";
import { REGOLE_CATEGORIA } from "@/lib/feed/formato-foglio";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";
import { nienteDemo } from "@/lib/server/demo-sql";

/** Riga generica che arriva da una `db.execute` in SQL raw. */
export type SocialRow = SqlRow;

/** Come due utenti si vedono fra loro (blocco/silenzio, nei due versi). */
export type SocialSafety = {
  blockedByMe: boolean;
  mutedByMe: boolean;
  blockedMe: boolean;
};

/** Proprietario di un design pubblico, risolto da projectId o da id. */
export type PublicDesignOwner = {
  userId: string;
  designId: string;
  title: string;
};

/** Conteggi follower/seguiti + relazione con chi sta guardando. */
export type FollowStats = {
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  isSelf: boolean;
};

/** none · pending_out (ho chiesto io) · pending_in (posso accettare) · friends */
export type FriendStatus = "none" | "pending_out" | "pending_in" | "friends";

export type FriendInfo = { friendStatus: FriendStatus; friendCount: number };

export type NotificationKind =
  | "follow"
  | "like"
  | "comment"
  | "friend_request"
  | "friend_accept"
  // Lavoro di squadra (26/7, punto 5 della coda). L'email c'era già, ma
  // un'email si legge domani e a volte finisce nello spam: chi collabora su un
  // progetto deve trovare l'avviso **dove sta lavorando**, non solo in casella.
  | "project_invite"
  | "project_stage"
  // Voce 170: una nota scritta da un collaboratore avvisa gli ALTRI (mai
  // l'autore — vedi notes.ts). Il messaggio della campanella porta chi ha
  // scritto e le prime 80 lettere della nota; il link porta al progetto.
  | "project_note"
  // Voce 45: una critica è un lavoro serio fatto sul lavoro di un altro. Chi
  // la riceve deve saperlo, o resta scritta sotto un'opera che nessuno
  // ricarica. Non è un `comment`: la campanella lo dice con parole sue.
  | "critique"
  // Voce 36 (13/8): il contatto fra chi cerca e chi crea. Sono DUE e non tre:
  // «ti ho rifiutato» non esiste di proposito — non aiuta chi lo riceve, e
  // conferma a chi manda volantini che dall'altra parte qualcuno legge.
  | "contatto_richiesta"
  | "contatto_accettato"
// Voce 170: una nota in un progetto condiviso riguarda tutti i collaboratori.
// Non e' un commento (sta sotto un'opera pubblica): e' il taccuino del lavoro.
  | "project_note";

/**
 * Esito di un avviso. `saltata` NON è un errore: è «non andava mandato» —
 * nessun destinatario, o destinatario uguale all'attore. I callsite storici
 * ignorano il valore di ritorno e restano validi.
 */
export type NotifyEsito = "inviata" | "saltata" | "fallita";

/**
 * Chi esegue la scrittura dell'avviso. Esiste per una ragione sola: il ramo
 * del FALLIMENTO è quello che conta di più ed è l'unico che un test non può
 * provocare senza un database. Con questa cucitura si prova iniettando un
 * esecutore che rifiuta — senza rete, senza credenziali finte, senza il
 * rischio che in un ambiente diverso la prova scriva davvero da qualche parte.
 */
export type EsecutoreAvviso = (query: SQL) => Promise<unknown>;

const NEUTRAL_SAFETY: SocialSafety = {
  blockedByMe: false,
  mutedByMe: false,
  blockedMe: false,
};

/**
 * Relazione di sicurezza fra chi guarda e chi è guardato. Chi non è loggato —
 * o guarda se stesso — non ha nulla da nascondere.
 */
export const safetyBetween = async (
  me: string | null,
  target: string,
): Promise<SocialSafety> => {
  if (!me || me === target) return { ...NEUTRAL_SAFETY };
  try {
    await ensureSocialSafetyTables();
    const result = await db.execute(sql`
      SELECT "userId", "targetUserId", "kind" FROM "user_safety"
      WHERE ("userId" = ${me} AND "targetUserId" = ${target})
         OR ("userId" = ${target} AND "targetUserId" = ${me} AND "kind" = 'block')
    `);
    const rows = rowsOf<SocialRow>(result);
    return {
      blockedByMe: rows.some((x) => x.userId === me && x.kind === "block"),
      mutedByMe: rows.some((x) => x.userId === me && x.kind === "mute"),
      blockedMe: rows.some((x) => x.userId === target && x.kind === "block"),
    };
  } catch {
    return { ...NEUTRAL_SAFETY };
  }
};

/** Blocco in uno qualsiasi dei due versi: l'azione va rifiutata. */
export const isBlocked = async (a: string, b: string): Promise<boolean> => {
  const safety = await safetyBetween(a, b);
  return safety.blockedByMe || safety.blockedMe;
};

/**
 * Toglie dalle liste i design degli autori che ho bloccato/silenziato e di
 * quelli che hanno bloccato me. Chi non è loggato vede tutto.
 */
export const filterHiddenAuthors = async <T extends SocialRow>(
  rows: T[],
  me: string | null,
): Promise<T[]> => {
  if (!me || !rows.length) return rows;
  try {
    await ensureSocialSafetyTables();
    const result = await db.execute(sql`
      SELECT CASE WHEN "userId" = ${me} THEN "targetUserId" ELSE "userId" END AS "id"
      FROM "user_safety"
      WHERE ("userId" = ${me} AND "kind" IN ('block', 'mute'))
         OR ("targetUserId" = ${me} AND "kind" = 'block')
    `);
    const hidden = new Set(rowsOf<SocialRow>(result).map((item) => item.id));
    return rows.filter((item) => !hidden.has(item.ownerId ?? item.userId));
  } catch {
    return rows;
  }
};

/**
 * Segna `liked:true` sui design che l'utente ha già apprezzato. Query a parte
 * e resiliente: se `design_like` non è ancora migrata, semplicemente niente
 * cuori accesi (le card restano visibili lo stesso).
 */
export const markLiked = async <T extends SocialRow>(
  designs: T[],
  userId: string | null,
): Promise<(T & { liked: boolean })[]> => {
  if (!userId || !designs.length) {
    return designs.map((d) => ({ ...d, liked: false }));
  }
  try {
    const ids = designs.map((d) => d.projectId);
    const result = await db.execute(sql`
      SELECT "projectId" FROM "design_like"
      WHERE "userId" = ${userId}
        AND "projectId" IN (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})
    `);
    const liked = new Set(rowsOf<SocialRow>(result).map((x) => x.projectId));
    return designs.map((d) => ({ ...d, liked: liked.has(d.projectId) }));
  } catch {
    return designs.map((d) => ({ ...d, liked: false }));
  }
};

/**
 * PERF/EGRESS (S4 + 23/7): nelle LISTE né i thumbnail né gli avatar viaggiano
 * come base64 inline (megabyte per 24 card, ripetuti a ogni fetch = egress
 * Neon). Le data URL diventano URL a route cacheabili all'edge che servono i
 * byte veri:
 *   · thumbnail design → /d/<id>/og-image
 *   · avatar autore     → /u/<handle>/og-image
 * I null e gli URL http (avatar OAuth già esterni) restano invariati.
 */
export const lightThumbs = <T extends SocialRow>(rows: T[]): T[] =>
  rows.map((r) => {
    if (!r) return r;
    let out = r;
    if (typeof r.thumbnailUrl === "string" && r.thumbnailUrl.startsWith("data:")) {
      out = { ...out, thumbnailUrl: `/d/${r.id}/og-image` };
    }
    if (
      r.authorHandle &&
      typeof r.authorImage === "string" &&
      r.authorImage.startsWith("data:")
    ) {
      out = {
        ...out,
        authorImage: `/u/${encodeURIComponent(String(r.authorHandle))}/og-image`,
      };
    }
    return out;
  });

/**
 * HASHTAG (S4): arricchisce i design con `tags: string[]` leggendo la colonna
 * in una query a parte e RESILIENTE (colonna assente / non migrata → tags
 * vuoti, mai crash).
 */
export const withTags = async <T extends SocialRow>(
  rows: T[],
): Promise<(T & { tags: string[] })[]> => {
  if (!rows.length) return [];
  try {
    const ids = rows.map((r) => r.id);
    const result = await db.execute(sql`
      SELECT "id", "tags" FROM "public_design"
      WHERE "id" IN (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})
    `);
    const map = new Map<string, string[]>();
    for (const row of rowsOf<SocialRow>(result)) {
      let tags: string[] = [];
      try {
        tags = row.tags ? JSON.parse(row.tags) : [];
      } catch {}
      map.set(row.id, Array.isArray(tags) ? tags : []);
    }
    return rows.map((d) => ({ ...d, tags: map.get(d.id) ?? [] }));
  } catch {
    return rows.map((d) => ({ ...d, tags: [] as string[] }));
  }
};

/**
 * RICERCA (S4): condizione SQL per la CATEGORIA/formato, dedotta da
 * larghezza×altezza (stessa logica di projectKind lato client). Zero migrate.
 */
// ⚠️ Le soglie NON stanno più qui (voce 38, 13/8). Erano scritte a mano in SQL,
// e il feed ne ha bisogno anche in TypeScript per distribuire le categorie
// dentro una finestra: due copie sarebbero derivate al primo formato nuovo. Ora
// la tabella vive in `lib/feed/formato-foglio.ts` e questa funzione la TRADUCE
// in SQL invece di riscriverla. Un `kind` sconosciuto continua a valere
// «locandina», come prima.
export const kindCond = (kind: string): SQL => {
  const ratio = sql`(pd."width"::float / NULLIF(pd."height", 0)::float)`;
  const regola =
    REGOLE_CATEGORIA.find((r) => r.categoria === kind) ??
    REGOLE_CATEGORIA.filter((r) => r.categoria === "poster")[0];
  if ("misura" in regola) {
    return sql`(pd."width" = ${regola.misura.larghezza} AND pd."height" = ${regola.misura.altezza})`;
  }
  return sql`abs(${ratio} - ${regola.proporzione}) < ${regola.tolleranza}`;
};

/** MESSAGGI (S4): due utenti sono AMICI (friendship accepted)? Resiliente. */
export const areFriends = async (a: string, b: string): Promise<boolean> => {
  try {
    const result = await db.execute(sql`
      SELECT 1 FROM "friendship"
      WHERE "status" = 'accepted'
        AND (("requesterId" = ${a} AND "addresseeId" = ${b})
          OR ("requesterId" = ${b} AND "addresseeId" = ${a}))
      LIMIT 1
    `);
    return rowsOf(result).length > 0;
  } catch {
    return false;
  }
};

/**
 * NOTIFICHE (S4): inserisce una notifica per il DESTINATARIO. "Fire and
 * forget": mai a se stessi, e nessun errore risale — se la tabella non è
 * migrata o il DB tossisce, l'azione vera (like/segui/commento) NON si rompe.
 *
 * 13/8, voce 45 — RESTITUISCE l'esito invece di `void`. L'azione non si rompe
 * lo stesso (l'eccezione resta catturata qui dentro), ma «ingoiato» e
 * «invisibile» sono due cose diverse: chi vuole sapere se l'avviso è partito
 * ora può chiederlo. I callsite che non lo chiedono non cambiano di una riga.
 */
export const notify = async (
  opts: {
    userId: string | null | undefined; // destinatario
    type: NotificationKind;
    actorId: string;
    targetId?: string | null;
    meta?: string | null;
  },
  esegui: EsecutoreAvviso = (query) => db.execute(query),
): Promise<NotifyEsito> => {
  try {
    if (!opts.userId || opts.userId === opts.actorId) return "saltata"; // mai a se stessi
    await esegui(sql`
      INSERT INTO "notification" ("id", "userId", "type", "actorId", "targetId", "meta")
      VALUES (${crypto.randomUUID()}, ${opts.userId}, ${opts.type},
              ${opts.actorId}, ${opts.targetId ?? null}, ${opts.meta ?? null})
    `);
    return "inviata";
  } catch {
    /* la campanella non deve MAI far fallire l'azione */
    return "fallita";
  }
};

/**
 * Il proprietario di un design pubblico, dato il projectId (per il like) o
 * l'id del public_design (per il commento). Resiliente.
 */
export const publicDesignOwner = async (
  by: "projectId" | "id",
  value: string,
): Promise<PublicDesignOwner | null> => {
  try {
    const result =
      by === "projectId"
        ? await db.execute(sql`
            SELECT "id", "userId", "title" FROM "public_design"
            WHERE "projectId" = ${value} AND ${nienteDemo()} LIMIT 1`)
        : await db.execute(sql`
            SELECT "id", "userId", "title" FROM "public_design"
            WHERE "id" = ${value} AND ${nienteDemo()} LIMIT 1`);
    const row = rowsOf<SocialRow>(result)[0];
    if (!row) return null;
    return {
      userId: String(row.userId),
      designId: String(row.id),
      title: String(row.title ?? ""),
    };
  } catch {
    return null;
  }
};

/**
 * Conteggi follower/seguiti + stato "lo seguo?" / "sono io?". Resiliente: se
 * la tabella follow non è migrata, zeri e false (il profilo resta intero).
 */
export const followStats = async (
  profileUserId: string,
  meId: string | null,
): Promise<FollowStats> => {
  const base: FollowStats = {
    followerCount: 0,
    followingCount: 0,
    isFollowing: false,
    isSelf: !!meId && meId === profileUserId,
  };
  try {
    const result = await db.execute(sql`
      SELECT
        (SELECT COUNT(*)::int FROM "follow" WHERE "followingId" = ${profileUserId}) AS "followers",
        (SELECT COUNT(*)::int FROM "follow" WHERE "followerId" = ${profileUserId}) AS "following",
        (SELECT COUNT(*)::int FROM "follow"
           WHERE "followerId" = ${meId} AND "followingId" = ${profileUserId}) AS "mine"
    `);
    const row = rowsOf<SocialRow>(result)[0] ?? {};
    return {
      followerCount: Number(row.followers ?? 0),
      followingCount: Number(row.following ?? 0),
      isFollowing: Number(row.mine ?? 0) > 0,
      isSelf: base.isSelf,
    };
  } catch {
    return base;
  }
};

/**
 * Come `userIdByHandle`, ma **un guasto del database risale** invece di
 * diventare «questa persona non esiste».
 *
 * ⚠️ La differenza non è di stile. Con la versione morbida, una rotta che
 * cerca un destinatario e non lo trova risponde 404 — e 404 vuol dire «hai
 * sbagliato l'indirizzo», cioè manda una persona a ricontrollare una @ che era
 * giusta mentre il vero problema era che il database non rispondeva. Le rotte
 * che devono distinguere le due cose (per esempio l'invio di una richiesta di
 * contatto) usano questa; quelle a cui basta «niente da mostrare» usano
 * l'altra.
 */
export const userIdByHandleStretto = async (
  handle: string,
): Promise<string | null> => {
  const result = await db.execute(
    sql`SELECT "id" FROM "user" WHERE lower("handle") = ${handle} LIMIT 1`,
  );
  return rowsOf<SocialRow>(result)[0]?.id ?? null;
};

/** Risolve un @handle nell'id utente (i bottoni follow usano l'handle). */
export const userIdByHandle = async (
  handle: string,
): Promise<string | null> => {
  try {
    return await userIdByHandleStretto(handle);
  } catch {
    return null;
  }
};

/**
 * Stato amicizia visto da meId verso profileUserId + numero di amici.
 * Resiliente (tabella non migrata → "none" e zero).
 */
export const friendInfo = async (
  profileUserId: string,
  meId: string | null,
): Promise<FriendInfo> => {
  const base: FriendInfo = { friendStatus: "none", friendCount: 0 };
  try {
    const counted = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "friendship"
      WHERE ("requesterId" = ${profileUserId} OR "addresseeId" = ${profileUserId})
        AND "status" = 'accepted'
    `);
    base.friendCount = Number(rowsOf<SocialRow>(counted)[0]?.n ?? 0);
    if (meId && meId !== profileUserId) {
      const related = await db.execute(sql`
        SELECT "requesterId", "status" FROM "friendship"
        WHERE ("requesterId" = ${meId} AND "addresseeId" = ${profileUserId})
           OR ("requesterId" = ${profileUserId} AND "addresseeId" = ${meId})
        LIMIT 1
      `);
      const row = rowsOf<SocialRow>(related)[0];
      if (row) {
        base.friendStatus =
          row.status === "accepted"
            ? "friends"
            : row.requesterId === meId
            ? "pending_out"
            : "pending_in";
      }
    }
    return base;
  } catch {
    return base;
  }
};
