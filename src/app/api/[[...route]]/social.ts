import { z } from "zod";
import { Hono } from "hono";
import { and, eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import {
  ensureSocialSafetyTables,
  ensureSupportTables,
} from "@/db/ensure-product-tables";
import { projects } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  MUSA_RANKING_VERSION,
  RANKING_EXPERIMENT_ID,
  RANKING_VERSION,
} from "@/lib/product-events-shared";
import { recordProductEvent } from "@/lib/server/product-events";
import { getExploreRows } from "@/lib/server/social-explore";
import { assignRankingVariant } from "@/lib/social-ranking";
import { isDuplicateRecentComment } from "@/lib/server/social-integrity";
import {
  decorateRankedRows as decorateRanked,
  optionalSocialUserId as optionalUserId,
  rowsOf,
  sanitizeSocialTags as sanitizeTags,
  socialEventContext as eventContextOf,
  socialMutationLimit,
} from "@/lib/server/social-api-helpers";

// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINIA SOCIAL — Fase S1 (20/7). La "vetrina": profili pubblici e galleria.
// - GET  /explore            galleria pubblica (recenti) — nessun login
// - GET  /profile/:handle    profilo pubblico + i suoi design — nessun login
// - GET  /status/:projectId  il progetto è pubblicato? (per il bottone)
// - POST /publish/:projectId pubblica/aggiorna lo SNAPSHOT (login, deve possederlo)
// - DELETE /publish/:projectId  ritira dalla pubblicazione
// Letture in SQL raw: handle/bio vivono FUORI dallo schema drizzle (colonne v6).
// Tutte resilienti: se la tabella non è ancora migrata tornano vuoto, mai 500.
// ─────────────────────────────────────────────────────────────────────────────

// utente in sessione SENZA bloccare (le pagine social sono pubbliche): serve
// solo per sapere quali design ha già "mi piace" l'utente corrente.
const safetyBetween = async (me: string | null, target: string) => {
  if (!me || me === target) {
    return { blockedByMe: false, mutedByMe: false, blockedMe: false };
  }
  try {
    await ensureSocialSafetyTables();
    const r: any = await db.execute(sql`
      SELECT "userId", "targetUserId", "kind" FROM "user_safety"
      WHERE ("userId" = ${me} AND "targetUserId" = ${target})
         OR ("userId" = ${target} AND "targetUserId" = ${me} AND "kind" = 'block')
    `);
    const rows = rowsOf(r);
    return {
      blockedByMe: rows.some((x) => x.userId === me && x.kind === "block"),
      mutedByMe: rows.some((x) => x.userId === me && x.kind === "mute"),
      blockedMe: rows.some((x) => x.userId === target && x.kind === "block"),
    };
  } catch {
    return { blockedByMe: false, mutedByMe: false, blockedMe: false };
  }
};

const isBlocked = async (a: string, b: string) => {
  const safety = await safetyBetween(a, b);
  return safety.blockedByMe || safety.blockedMe;
};

const filterHiddenAuthors = async (rows: any[], me: string | null) => {
  if (!me || !rows.length) return rows;
  try {
    await ensureSocialSafetyTables();
    const result: any = await db.execute(sql`
      SELECT CASE WHEN "userId" = ${me} THEN "targetUserId" ELSE "userId" END AS "id"
      FROM "user_safety"
      WHERE ("userId" = ${me} AND "kind" IN ('block', 'mute'))
         OR ("targetUserId" = ${me} AND "kind" = 'block')
    `);
    const hidden = new Set(rowsOf(result).map((item) => item.id));
    return rows.filter((item) => !hidden.has(item.ownerId ?? item.userId));
  } catch {
    return rows;
  }
};

// segna `liked:true` sui design che l'utente ha già apprezzato. Query a parte
// e resiliente: se design_like non è ancora migrata, semplicemente niente cuori
// accesi (le card restano visibili lo stesso).
const markLiked = async (
  designs: any[],
  userId: string | null,
): Promise<any[]> => {
  if (!userId || !designs.length) {
    return designs.map((d) => ({ ...d, liked: false }));
  }
  try {
    const ids = designs.map((d) => d.projectId);
    const r: any = await db.execute(sql`
      SELECT "projectId" FROM "design_like"
      WHERE "userId" = ${userId}
        AND "projectId" IN (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})
    `);
    const liked = new Set(rowsOf(r).map((x) => x.projectId));
    return designs.map((d) => ({ ...d, liked: liked.has(d.projectId) }));
  } catch {
    return designs.map((d) => ({ ...d, liked: false }));
  }
};

// ── PERF/EGRESS (S4 + 23/7): nelle LISTE né i thumbnail né gli avatar viaggiano
// come base64 inline (megabyte per 24 card, ripetuti a ogni fetch = egress Neon).
// Le data URL diventano URL a route cacheabili all'edge che servono i byte veri:
//   · thumbnail design → /d/<id>/og-image
//   · avatar autore     → /u/<handle>/og-image
// I null e gli URL http (avatar OAuth già esterni) restano invariati.
const lightThumbs = (rows: any[]): any[] =>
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
        authorImage: `/u/${encodeURIComponent(r.authorHandle)}/og-image`,
      };
    }
    return out;
  });

// ── HASHTAG (S4): normalizza i tag scritti dall'utente. Minuscolo, senza '#',
// solo lettere/numeri/trattino, max 25 char, max 10 tag, senza doppioni/vuoti.
// arricchisce i design con `tags: string[]` leggendo la colonna in una query a
// parte e RESILIENTE (colonna assente / non migrata → tags vuoti, mai crash).
const withTags = async (rows: any[]): Promise<any[]> => {
  if (!rows.length) return rows;
  try {
    const ids = rows.map((r) => r.id);
    const r: any = await db.execute(sql`
      SELECT "id", "tags" FROM "public_design"
      WHERE "id" IN (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})
    `);
    const map = new Map<string, string[]>();
    for (const row of rowsOf(r)) {
      let tags: string[] = [];
      try {
        tags = row.tags ? JSON.parse(row.tags) : [];
      } catch {}
      map.set(row.id, Array.isArray(tags) ? tags : []);
    }
    return rows.map((d) => ({ ...d, tags: map.get(d.id) ?? [] }));
  } catch {
    return rows.map((d) => ({ ...d, tags: [] }));
  }
};

// ── RICERCA (S4): condizione SQL per la CATEGORIA/formato, dedotta da
// larghezza×altezza (stessa logica di projectKind lato client). Zero migrate.
const kindCond = (kind: string) => {
  const ratio = sql`(pd."width"::float / NULLIF(pd."height", 0)::float)`;
  switch (kind) {
    case "a4":
      return sql`(pd."width" = 794 AND pd."height" = 1123)`;
    case "post":
      return sql`abs(${ratio} - 1) < 0.02`;
    case "story":
      return sql`abs(${ratio} - 0.5625) < 0.03`;
    case "presentation":
      return sql`abs(${ratio} - 1.7778) < 0.03`;
    case "card":
      return sql`abs(${ratio} - 1.9108) < 0.05`;
    default: // poster
      return sql`abs(${ratio} - 0.75) < 0.03`;
  }
};

// ── MESSAGGI (S4): due utenti sono AMICI (friendship accepted)? Resiliente.
const areFriends = async (a: string, b: string): Promise<boolean> => {
  try {
    const r: any = await db.execute(sql`
      SELECT 1 FROM "friendship"
      WHERE "status" = 'accepted'
        AND (("requesterId" = ${a} AND "addresseeId" = ${b})
          OR ("requesterId" = ${b} AND "addresseeId" = ${a}))
      LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

// ── NOTIFICHE (S4): inserisce una notifica per il DESTINATARIO. "Fire and
// forget": mai a se stessi, e ogni errore è ingoiato — se la tabella non è
// migrata o il DB tossisce, l'azione vera (like/segui/commento) NON si rompe.
const notify = async (opts: {
  userId: string | null | undefined; // destinatario
  type: "follow" | "like" | "comment" | "friend_request" | "friend_accept";
  actorId: string;
  targetId?: string | null;
  meta?: string | null;
}): Promise<void> => {
  try {
    if (!opts.userId || opts.userId === opts.actorId) return; // mai a se stessi
    await db.execute(sql`
      INSERT INTO "notification" ("id", "userId", "type", "actorId", "targetId", "meta")
      VALUES (${crypto.randomUUID()}, ${opts.userId}, ${opts.type},
              ${opts.actorId}, ${opts.targetId ?? null}, ${opts.meta ?? null})
    `);
  } catch {
    /* la campanella non deve MAI far fallire l'azione */
  }
};

// il proprietario di un design pubblico, dato il projectId (per il like) o
// l'id del public_design (per il commento). Ritorna { userId, designId, title }
// o null. Resiliente.
const publicDesignOwner = async (
  by: "projectId" | "id",
  value: string,
): Promise<{ userId: string; designId: string; title: string } | null> => {
  try {
    const r: any =
      by === "projectId"
        ? await db.execute(sql`
            SELECT "id", "userId", "title" FROM "public_design"
            WHERE "projectId" = ${value} LIMIT 1`)
        : await db.execute(sql`
            SELECT "id", "userId", "title" FROM "public_design"
            WHERE "id" = ${value} LIMIT 1`);
    const row = rowsOf(r)[0];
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

// conteggi follower/seguiti + stato "lo seguo?" / "sono io?". Resiliente:
// se la tabella follow non è migrata, zeri e false (il profilo resta intero).
const followStats = async (
  profileUserId: string,
  meId: string | null,
): Promise<{
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  isSelf: boolean;
}> => {
  const base = {
    followerCount: 0,
    followingCount: 0,
    isFollowing: false,
    isSelf: !!meId && meId === profileUserId,
  };
  try {
    const r: any = await db.execute(sql`
      SELECT
        (SELECT COUNT(*)::int FROM "follow" WHERE "followingId" = ${profileUserId}) AS "followers",
        (SELECT COUNT(*)::int FROM "follow" WHERE "followerId" = ${profileUserId}) AS "following",
        (SELECT COUNT(*)::int FROM "follow"
           WHERE "followerId" = ${meId} AND "followingId" = ${profileUserId}) AS "mine"
    `);
    const row = rowsOf(r)[0] ?? {};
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

// risolve un @handle nell'id utente (per i bottoni follow che usano l'handle)
const userIdByHandle = async (handle: string): Promise<string | null> => {
  try {
    const r: any = await db.execute(
      sql`SELECT "id" FROM "user" WHERE lower("handle") = ${handle} LIMIT 1`,
    );
    return rowsOf(r)[0]?.id ?? null;
  } catch {
    return null;
  }
};

// stato amicizia visto da meId verso profileUserId + numero di amici.
// friendStatus: none | pending_out (io ho chiesto) | pending_in (lui ha
// chiesto a me → posso accettare) | friends. Resiliente (tabella non migrata).
const friendInfo = async (
  profileUserId: string,
  meId: string | null,
): Promise<{ friendStatus: string; friendCount: number }> => {
  const base = { friendStatus: "none", friendCount: 0 };
  try {
    const cr: any = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "friendship"
      WHERE ("requesterId" = ${profileUserId} OR "addresseeId" = ${profileUserId})
        AND "status" = 'accepted'
    `);
    base.friendCount = Number(rowsOf(cr)[0]?.n ?? 0);
    if (meId && meId !== profileUserId) {
      const rr: any = await db.execute(sql`
        SELECT "requesterId", "status" FROM "friendship"
        WHERE ("requesterId" = ${meId} AND "addresseeId" = ${profileUserId})
           OR ("requesterId" = ${profileUserId} AND "addresseeId" = ${meId})
        LIMIT 1
      `);
      const row = rowsOf(rr)[0];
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

// Guardrail gratuito contro automazioni e spam su tutte le mutazioni social.
// Le letture pubbliche restano libere e indicizzabili.
const app = new Hono()
  .use("*", async (c, next) => {
    if (["POST", "PATCH", "DELETE"].includes(c.req.method)) {
      const ip = getClientIp(c.req.raw.headers);
      const rate = consumeRateLimit(`social-write:${ip}`, 120, 15 * 60_000);
      c.header("X-RateLimit-Remaining", String(rate.remaining));
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit", retryAfter: rate.retryAfter }, 429);
      }
    }
    await next();
  })
  // ── Galleria pubblica (Esplora) — con RICERCA (q) e CATEGORIE (kind, S4) ──
  .get(
    "/explore",
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(60).default(24),
        // quality = Scopri: qualità/uso/conversazione/CTR/freschezza + diversità
        sort: z.enum(["recent", "popular", "quality"]).default("recent"),
        // S4: ricerca libera su titolo/autore/tag + filtro categoria + tag
        q: z.string().trim().max(80).optional(),
        kind: z
          .enum(["post", "story", "poster", "presentation", "card", "a4"])
          .optional(),
        tag: z.string().trim().max(30).optional(),
      }),
    ),
    async (c) => {
      const { page, limit, sort, q, kind, tag } = c.req.valid("query");
      const conds = [];
      if (q) {
        const like = `%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`;
        // la ricerca libera trova anche nei tag (pd."tags" è JSON string)
        conds.push(
          sql`(pd."title" ILIKE ${like} OR u."name" ILIKE ${like} OR u."handle" ILIKE ${like} OR pd."tags" ILIKE ${like})`,
        );
      }
      if (tag) {
        const clean = sanitizeTags([tag])[0];
        if (clean) conds.push(sql`pd."tags" ILIKE ${`%"${clean}"%`}`);
      }
      if (kind) conds.push(kindCond(kind));
      const where = conds.length
        ? sql`WHERE ${sql.join(conds, sql` AND `)}`
        : sql``;
      try {
        const me = await optionalUserId(c);
        const anonymousId = c.req
          .header("x-immaginia-anonymous-id")
          ?.replace(/[^a-zA-Z0-9_-]/g, "")
          .slice(0, 80);
        const identity =
          me || anonymousId || getClientIp(c.req.raw.headers) || "guest";
        const variant = assignRankingVariant(identity);
        const rankingVersion =
          sort === "quality"
            ? variant === "musa"
              ? MUSA_RANKING_VERSION
              : RANKING_VERSION
            : `${sort}-v1`;
        const r = await getExploreRows({
          sort,
          where,
          page,
          limit,
          rankingVersion,
          identity,
        });
        const visible = await filterHiddenAuthors(rowsOf(r), me);
        const ranked = decorateRanked(
          lightThumbs(await markLiked(visible, me)),
          page,
          limit,
          rankingVersion,
        );
        return c.json({
          ...ranked,
          nextPage: ranked.data.length === limit ? page + 1 : null,
          experiment:
            sort === "quality"
              ? { id: RANKING_EXPERIMENT_ID, variant }
              : null,
        });
      } catch {
        // tabella non ancora migrata: galleria vuota, niente errore
        return c.json({
          data: [],
          nextPage: null,
          feedRequestId: crypto.randomUUID(),
          rankingVersion: sort === "quality" ? RANKING_VERSION : `${sort}-v1`,
        });
      }
    },
  )
  // ── CLASSIFICA settimanale (S4): i design più amati negli ultimi 7 giorni.
  // Ordina per like RICEVUTI nell'ultima settimana (COUNT su design_like con
  // createdAt recente), poi per like totali e recency. `weekLikes` = quanti
  // mi piace ha preso questa settimana. Non si svuota mai (mostra comunque i
  // top), i "caldi" salgono. Pubblico; resiliente (tabella mancante → vuoto).
  .get(
    "/leaderboard",
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(60).default(24),
      }),
    ),
    async (c) => {
      const { page, limit } = c.req.valid("query");
      try {
        const r: any = await db.execute(sql`
          SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
                 pd."width", pd."height", pd."likeCount",
                 pd."userId" AS "ownerId",
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle",
                 COUNT(dl."id")::int AS "weekLikes"
          FROM "public_design" pd
          LEFT JOIN "user" u ON u."id" = pd."userId"
          LEFT JOIN "design_like" dl
            ON dl."projectId" = pd."projectId"
           AND dl."createdAt" > now() - interval '7 days'
          GROUP BY pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
                   pd."width", pd."height", pd."likeCount",
                   u."name", u."image", u."handle"
          ORDER BY "weekLikes" DESC, pd."likeCount" DESC, pd."publishedAt" DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}
        `);
        const me = await optionalUserId(c);
        const visible = await filterHiddenAuthors(rowsOf(r), me);
        const data = lightThumbs(await markLiked(visible, me));
        // generatedAt: quando è stata calcolata la classifica (utile in UI) e
        // insieme prova che la risposta è DINAMICA (cambia a ogni chiamata).
        return c.json({
          data,
          nextPage: data.length === limit ? page + 1 : null,
          generatedAt: Date.now(),
        });
      } catch {
        return c.json({ data: [], nextPage: null, generatedAt: Date.now() });
      }
    },
  )
  // ── Feed "Seguiti": i design pubblicati da chi seguo (login) ──
  .get(
    "/feed/following",
    verifyAuth(),
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(60).default(24),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { page, limit } = c.req.valid("query");
      try {
        const r: any = await db.execute(sql`
          SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
                 pd."width", pd."height", pd."likeCount",
                 pd."userId" AS "ownerId",
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle"
          FROM "public_design" pd
          JOIN "follow" f
            ON f."followingId" = pd."userId" AND f."followerId" = ${me}
          LEFT JOIN "user" u ON u."id" = pd."userId"
          ORDER BY pd."publishedAt" DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}
        `);
        const visible = await filterHiddenAuthors(rowsOf(r), me);
        const data = lightThumbs(await markLiked(visible, me));
        return c.json({ data, nextPage: data.length === limit ? page + 1 : null });
      } catch {
        return c.json({ data: [], nextPage: null });
      }
    },
  )
  // ── Profilo pubblico per @handle ──
  .get(
    "/profile/:handle",
    zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
    async (c) => {
      const handle = c.req.valid("param").handle.toLowerCase().trim();
      try {
        const ur: any = await db.execute(sql`
          SELECT "id", "name", "image", "handle", "bio",
                 "country", "website", "links", "publicEmail"
          FROM "user" WHERE lower("handle") = ${handle} LIMIT 1
        `);
        const user = rowsOf(ur)[0];
        if (!user) return c.json({ error: "not-found" }, 404);

        let links: string[] = [];
        try {
          links = user.links ? JSON.parse(user.links) : [];
        } catch {}

        const dr: any = await db.execute(sql`
          SELECT "id", "projectId", "title", "thumbnailUrl",
                 "width", "height", "likeCount"
          FROM "public_design"
          WHERE "userId" = ${user.id}
          ORDER BY "publishedAt" DESC LIMIT 60
        `);

        const meId = await optionalUserId(c);
        const safety = await safetyBetween(meId, user.id);
        if (safety.blockedMe) return c.json({ error: "not-found" }, 404);
        const designs = safety.blockedByMe || safety.mutedByMe
          ? []
          : lightThumbs(await markLiked(rowsOf(dr), meId));
        const follow = await followStats(user.id, meId);
        const friend = await friendInfo(user.id, meId);
        return c.json({
          profile: {
            name: user.name,
            image: user.image,
            handle: user.handle,
            bio: user.bio,
            country: user.country,
            website: user.website,
            publicEmail: user.publicEmail,
            blockedByMe: safety.blockedByMe,
            mutedByMe: safety.mutedByMe,
            links,
            ...follow,
            ...friend,
          },
          designs,
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ── È pubblicato? (stato per il bottone) ──
  .get(
    "/status/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      try {
        const r: any = await db.execute(sql`
          SELECT "id" FROM "public_design"
          WHERE "projectId" = ${projectId} AND "userId" = ${id} LIMIT 1
        `);
        return c.json({ published: rowsOf(r).length > 0 });
      } catch {
        return c.json({ published: false });
      }
    },
  )
  // ── Pubblica / ripubblica (snapshot dal progetto) ──
  .post(
    "/publish/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");

      // deve possedere il progetto
      const rows = await db
        .select()
        .from(projects)
        .where(and(eq(projects.id, projectId), eq(projects.userId, id)));
      const p = rows[0];
      if (!p) return c.json({ error: "not-found" }, 404);

      // serve l'@handle: è l'URL del profilo su cui compare il design
      let handle: string | null = null;
      try {
        const hr: any = await db.execute(
          sql`SELECT "handle" FROM "user" WHERE "id" = ${id} LIMIT 1`,
        );
        handle = rowsOf(hr)[0]?.handle ?? null;
      } catch {}
      if (!handle) return c.json({ error: "no-handle" }, 400);

      try {
        const published: any = await db.execute(sql`
          INSERT INTO "public_design"
            ("id","projectId","userId","title","thumbnailUrl","json","width","height","publishedAt")
          VALUES
            (${crypto.randomUUID()}, ${projectId}, ${id}, ${p.name},
             ${p.thumbnailUrl}, ${p.json}, ${p.width}, ${p.height}, now())
          ON CONFLICT ("projectId") DO UPDATE SET
            "title" = EXCLUDED."title",
            "thumbnailUrl" = EXCLUDED."thumbnailUrl",
            "json" = EXCLUDED."json",
            "width" = EXCLUDED."width",
            "height" = EXCLUDED."height",
            "publishedAt" = now()
          RETURNING "id"
        `);
        const designId = rowsOf(published)[0]?.id;
        await recordProductEvent({
          name: "design_publish",
          userId: id,
          entityType: "design",
          entityId: designId ?? projectId,
          source: "dashboard",
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }

      logActivity(id, "design.publish", projectId, p.name);
      return c.json({ ok: true, published: true, handle });
    },
  )
  // ── Ritira dalla pubblicazione ──
  .delete(
    "/publish/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      try {
        await db.execute(sql`
          DELETE FROM "public_design"
          WHERE "projectId" = ${projectId} AND "userId" = ${id}
        `);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
      logActivity(id, "design.unpublish", projectId);
      return c.json({ ok: true, published: false });
    },
  )
  // ── MI PIACE: aggiungi (login) ──
  .post(
    "/like/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const rateLimit = socialMutationLimit("like", id);
      if (rateLimit) return c.json(rateLimit, 429);
      const { projectId } = c.req.valid("param");
      try {
        const owner = await publicDesignOwner("projectId", projectId);
        if (owner && await isBlocked(id, owner.userId)) {
          return c.json({ error: "blocked" }, 403);
        }
        await db.execute(sql`
          INSERT INTO "design_like" ("id", "userId", "projectId")
          VALUES (${crypto.randomUUID()}, ${id}, ${projectId})
          ON CONFLICT ("userId", "projectId") DO NOTHING
        `);
        const likeCount = await recount(projectId);
        if (owner) {
          await notify({
            userId: owner.userId,
            type: "like",
            actorId: id,
            targetId: owner.designId,
            meta: owner.title,
          });
          await recordProductEvent({
            name: "design_like",
            userId: id,
            entityType: "design",
            entityId: owner.designId,
            ...eventContextOf(c),
          });
        }
        return c.json({ ok: true, liked: true, likeCount });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ── MI PIACE: togli (login) ──
  .delete(
    "/like/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      try {
        const owner = await publicDesignOwner("projectId", projectId);
        await db.execute(sql`
          DELETE FROM "design_like"
          WHERE "userId" = ${id} AND "projectId" = ${projectId}
        `);
        const likeCount = await recount(projectId);
        if (owner) {
          await recordProductEvent({
            name: "design_unlike",
            userId: id,
            entityType: "design",
            entityId: owner.designId,
            ...eventContextOf(c),
          });
        }
        return c.json({ ok: true, liked: false, likeCount });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

// numero follower ATTUALE di un utente (COUNT vero)
async function followerCountOf(userId: string): Promise<number> {
  const r: any = await db.execute(sql`
    SELECT COUNT(*)::int AS "n" FROM "follow" WHERE "followingId" = ${userId}
  `);
  return Number(rowsOf(r)[0]?.n ?? 0);
}

// ── SEGUI (login): segui l'utente con questo @handle ──
app.post(
  "/follow/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const rateLimit = socialMutationLimit("follow", me);
    if (rateLimit) return c.json(rateLimit, 429);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    if (target === me) return c.json({ error: "self" }, 400);
    if (await isBlocked(me, target)) return c.json({ error: "blocked" }, 403);
    try {
      await db.execute(sql`
        INSERT INTO "follow" ("id", "followerId", "followingId")
        VALUES (${crypto.randomUUID()}, ${me}, ${target})
        ON CONFLICT ("followerId", "followingId") DO NOTHING
      `);
      logActivity(me, "user.follow", target, handle);
      await notify({ userId: target, type: "follow", actorId: me });
      return c.json({
        ok: true,
        following: true,
        followerCount: await followerCountOf(target),
      });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── SMETTI DI SEGUIRE (login) ──
app.delete(
  "/follow/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    try {
      await db.execute(sql`
        DELETE FROM "follow" WHERE "followerId" = ${me} AND "followingId" = ${target}
      `);
      return c.json({
        ok: true,
        following: false,
        followerCount: await followerCountOf(target),
      });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── AMICIZIA: invia richiesta / ACCETTA (se lui ha già chiesto a me) ──
app.post(
  "/friend/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    if (target === me) return c.json({ error: "self" }, 400);
    if (await isBlocked(me, target)) return c.json({ error: "blocked" }, 403);
    try {
      const rr: any = await db.execute(sql`
        SELECT "id", "requesterId", "status" FROM "friendship"
        WHERE ("requesterId" = ${me} AND "addresseeId" = ${target})
           OR ("requesterId" = ${target} AND "addresseeId" = ${me})
        LIMIT 1
      `);
      const row = rowsOf(rr)[0];
      if (row) {
        if (row.status === "accepted")
          return c.json({ ok: true, friendStatus: "friends" });
        if (row.requesterId === target) {
          // lui aveva chiesto a me → ACCETTO
          await db.execute(sql`
            UPDATE "friendship" SET "status" = 'accepted', "updatedAt" = now()
            WHERE "id" = ${row.id}
          `);
          logActivity(me, "friend.accept", target, handle);
          await notify({ userId: target, type: "friend_accept", actorId: me });
          return c.json({ ok: true, friendStatus: "friends" });
        }
        return c.json({ ok: true, friendStatus: "pending_out" });
      }
      await db.execute(sql`
        INSERT INTO "friendship" ("id", "requesterId", "addresseeId", "status")
        VALUES (${crypto.randomUUID()}, ${me}, ${target}, 'pending')
      `);
      logActivity(me, "friend.request", target, handle);
      await notify({ userId: target, type: "friend_request", actorId: me });
      return c.json({ ok: true, friendStatus: "pending_out" });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── AMICIZIA: annulla richiesta / RIFIUTA / rimuovi amico (tutto = via) ──
app.delete(
  "/friend/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    try {
      await db.execute(sql`
        DELETE FROM "friendship"
        WHERE ("requesterId" = ${me} AND "addresseeId" = ${target})
           OR ("requesterId" = ${target} AND "addresseeId" = ${me})
      `);
      return c.json({ ok: true, friendStatus: "none" });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── AMICIZIA: le richieste in ARRIVO (per il proprio profilo) ──
app.get("/friend/requests", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  try {
    const r: any = await db.execute(sql`
      SELECT f."id", u."name" AS "name", u."handle" AS "handle", u."image" AS "image"
      FROM "friendship" f
      LEFT JOIN "user" u ON u."id" = f."requesterId"
      WHERE f."addresseeId" = ${me} AND f."status" = 'pending'
      ORDER BY f."createdAt" DESC
      LIMIT 50
    `);
    return c.json({ requests: rowsOf(r) });
  } catch {
    return c.json({ requests: [] });
  }
});

// ── DESIGN singolo — dettaglio pubblico (/d/<id>): anteprima grande + SEO ──
app.get(
  "/design/:id",
  zValidator("param", z.object({ id: z.string() })),
  async (c) => {
    const { id } = c.req.valid("param");
    try {
      const r: any = await db.execute(sql`
        SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
               pd."width", pd."height", pd."likeCount", pd."useCount",
               pd."userId" AS "ownerId",
               u."name" AS "authorName", u."image" AS "authorImage",
               u."handle" AS "authorHandle"
        FROM "public_design" pd
        LEFT JOIN "user" u ON u."id" = pd."userId"
        WHERE pd."id" = ${id} LIMIT 1
      `);
      const row = rowsOf(r)[0];
      if (!row) return c.json({ error: "not-found" }, 404);
      const meId = await optionalUserId(c);
      if (meId && await isBlocked(meId, row.ownerId)) {
        return c.json({ error: "not-found" }, 404);
      }
      const [enriched] = lightThumbs(await withTags(await markLiked([row], meId)));
      const { ownerId, ...rest } = enriched;
      const design = { ...rest, mine: !!meId && meId === ownerId };
      return c.json({ design });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── HASHTAG: l'AUTORE modifica i tag del proprio design pubblico (S4) ──
app.post(
  "/design/:id/tags",
  verifyAuth(),
  zValidator("param", z.object({ id: z.string() })),
  zValidator("json", z.object({ tags: z.array(z.string()).max(20) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { id } = c.req.valid("param");
    const tags = sanitizeTags(c.req.valid("json").tags);
    try {
      const r: any = await db.execute(sql`
        UPDATE "public_design" SET "tags" = ${JSON.stringify(tags)}
        WHERE "id" = ${id} AND "userId" = ${me}
        RETURNING "id"
      `);
      // niente riga = non è tuo (o non esiste)
      if (rowsOf(r).length === 0) return c.json({ error: "not-found" }, 404);
      return c.json({ ok: true, tags });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── USA COME MODELLO (login): crea un progetto dallo snapshot e conta l'uso ──
app.post(
  "/use/:id",
  verifyAuth(),
  zValidator("param", z.object({ id: z.string() })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const rateLimit = socialMutationLimit("remix", me);
    if (rateLimit) return c.json(rateLimit, 429);
    const { id } = c.req.valid("param");
    try {
      const r: any = await db.execute(sql`
        SELECT "title", "json", "width", "height"
        FROM "public_design" WHERE "id" = ${id} LIMIT 1
      `);
      const d = rowsOf(r)[0];
      if (!d) return c.json({ error: "not-found" }, 404);
      const inserted = await db
        .insert(projects)
        .values({
          name: String(d.title ?? "Design"),
          userId: me,
          json: String(d.json ?? "{}"),
          width: Number(d.width) || 900,
          height: Number(d.height) || 1200,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning({ id: projects.id });
      const projectId = inserted[0]?.id;
      if (!projectId) return c.json({ error: "unavailable" }, 503);
      // contatore "usato N volte" (gamification per chi pubblica)
      await db.execute(
        sql`UPDATE "public_design" SET "useCount" = "useCount" + 1 WHERE "id" = ${id}`,
      );
      logActivity(me, "design.use", id, String(d.title ?? ""));
      await Promise.all([
        recordProductEvent({
          name: "design_remix",
          userId: me,
          entityType: "design",
          entityId: id,
          source: "design-detail",
        }),
        recordProductEvent({
          name: "project_create",
          userId: me,
          entityType: "project",
          entityId: projectId,
          source: "remix",
          properties: { designId: id },
        }),
      ]);
      return c.json({ ok: true, projectId });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── COMMENTI: elenco (pubblico) ──
app.get(
  "/comments/:designId",
  zValidator("param", z.object({ designId: z.string() })),
  async (c) => {
    const { designId } = c.req.valid("param");
    const meId = await optionalUserId(c);
    try {
      const r: any = await db.execute(sql`
        SELECT c."id", c."text", to_char(c."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               c."userId", u."name" AS "authorName", u."handle" AS "authorHandle",
               u."image" AS "authorImage"
        FROM "design_comment" c
        LEFT JOIN "user" u ON u."id" = c."userId"
        WHERE c."designId" = ${designId}
        ORDER BY c."createdAt" DESC LIMIT 100
      `);
      const visible = await filterHiddenAuthors(rowsOf(r), meId);
      const comments = visible.map((x) => ({ ...x, mine: !!meId && x.userId === meId }));
      return c.json({ comments });
    } catch {
      return c.json({ comments: [] });
    }
  },
);

// ── COMMENTI: aggiungi (login) ──
app.post(
  "/comments/:designId",
  verifyAuth(),
  zValidator("param", z.object({ designId: z.string() })),
  zValidator("json", z.object({ text: z.string().trim().min(1).max(500) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const rateLimit = socialMutationLimit("comment", me);
    if (rateLimit) return c.json(rateLimit, 429);
    const { designId } = c.req.valid("param");
    const text = c.req.valid("json").text.trim();
    try {
      const owner = await publicDesignOwner("id", designId);
      if (owner && await isBlocked(me, owner.userId)) {
        return c.json({ error: "blocked" }, 403);
      }
      const recent: any = await db.execute(sql`
        SELECT count(*)::int AS n FROM "design_comment"
        WHERE "userId" = ${me}
          AND "createdAt" > now() - interval '1 minute'
      `);
      if (Number(rowsOf(recent)[0]?.n ?? 0) >= 8) {
        return c.json({ error: "rate-limit", retryAfter: 60 }, 429);
      }
      if (await isDuplicateRecentComment({ userId: me, designId, text })) {
        return c.json({ error: "duplicate-comment" }, 409);
      }
      const id = crypto.randomUUID();
      await db.execute(sql`
        INSERT INTO "design_comment" ("id", "designId", "userId", "text")
        VALUES (${id}, ${designId}, ${me}, ${text})
      `);
      const r: any = await db.execute(sql`
        SELECT c."id", c."text", to_char(c."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               c."userId", u."name" AS "authorName", u."handle" AS "authorHandle",
               u."image" AS "authorImage"
        FROM "design_comment" c
        LEFT JOIN "user" u ON u."id" = c."userId"
        WHERE c."id" = ${id}
      `);
      const comment = { ...(rowsOf(r)[0] ?? {}), mine: true };
      logActivity(me, "comment.add", designId, text.slice(0, 60));
      await recordProductEvent({
        name: "design_comment",
        userId: me,
        entityType: "design",
        entityId: designId,
        source: "design-detail",
      });
      if (owner)
        await notify({
          userId: owner.userId,
          type: "comment",
          actorId: me,
          targetId: owner.designId,
          meta: text.slice(0, 80),
        });
      return c.json({ ok: true, comment });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── COMMENTI: elimina (solo l'AUTORE dal design; l'admin modera da /admin) ──
app.delete(
  "/comment/:commentId",
  verifyAuth(),
  zValidator("param", z.object({ commentId: z.string() })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { commentId } = c.req.valid("param");
    try {
      await db.execute(sql`
        DELETE FROM "design_comment" WHERE "id" = ${commentId} AND "userId" = ${me}
      `);
      await db.execute(sql`DELETE FROM "comment_report" WHERE "commentId" = ${commentId}`);
      return c.json({ ok: true });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── COMMENTI: segnala (login) → alimenta la coda /admin ──
app.post(
  "/comment/:commentId/report",
  verifyAuth(),
  zValidator("param", z.object({ commentId: z.string() })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const rateLimit = socialMutationLimit("report", me);
    if (rateLimit) return c.json(rateLimit, 429);
    const { commentId } = c.req.valid("param");
    try {
      await db.execute(sql`
        INSERT INTO "comment_report" ("id", "commentId", "userId")
        VALUES (${crypto.randomUUID()}, ${commentId}, ${me})
        ON CONFLICT ("commentId", "userId") DO NOTHING
      `);
      // Una sola pratica di moderazione per commento, anche se lo segnalano
      // più persone. La coda storica comment_report resta intatta.
      try {
        await ensureSupportTables();
        await db.execute(sql`
          WITH created AS (
          INSERT INTO "ticket"
            ("id", "userId", "subject", "category", "status", "priority",
             "source", "refId", "createdAt", "updatedAt")
          SELECT ${crypto.randomUUID()}, ${me},
                 left('Commento segnalato: ' || c."text", 160),
                 'segnalazione', 'aperto', 'alta', 'report', c."id", now(), now()
          FROM "design_comment" c
          WHERE c."id" = ${commentId}
          ON CONFLICT ("source", "refId") DO NOTHING
          RETURNING "id"
        )
        INSERT INTO "ticket_message"
          ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
        SELECT ${crypto.randomUUID()}, created."id", ${me}, false,
               'Segnalazione ricevuta dalla moderazione social.', now()
          FROM created
        `);
      } catch {
        // Compatibilità durante il rollout: la segnalazione principale è già
        // salvata anche se la nuova tabella ticket non è ancora migrata.
      }
      return c.json({ ok: true, reported: true });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ricalcola il conteggio VERO dei like e lo scrive su public_design (niente
// deriva: il numero mostrato è sempre COUNT(*) reale). Ritorna il nuovo totale.
async function recount(projectId: string): Promise<number> {
  const r: any = await db.execute(sql`
    SELECT COUNT(*)::int AS "n" FROM "design_like" WHERE "projectId" = ${projectId}
  `);
  const n = Number(rowsOf(r)[0]?.n ?? 0);
  await db.execute(sql`
    UPDATE "public_design" SET "likeCount" = ${n} WHERE "projectId" = ${projectId}
  `);
  return n;
}

// ── S1 rifinitura: quali MIEI progetti sono pubblicati (per il badge
// "Pubblico" sulle card della dashboard). Ritorna la lista dei projectId.
// Login; resiliente (tabella assente → lista vuota, niente badge).
app.get("/my-published", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ projectIds: [] });
  try {
    const r: any = await db.execute(sql`
      SELECT "projectId" FROM "public_design" WHERE "userId" = ${me}
    `);
    return c.json({ projectIds: rowsOf(r).map((x) => x.projectId) });
  } catch {
    return c.json({ projectIds: [] });
  }
});

// ── NOTIFICHE (S4): la campanella. Lista (con dati dell'actor), conteggio
// non lette (badge), e "segna tutte lette". Tutte richiedono il login;
// resilienti (se la tabella non è migrata tornano vuoto, mai crash).
app.get("/notifications", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  try {
    const r: any = await db.execute(sql`
      SELECT n."id", n."type", n."targetId", n."meta", n."read",
             to_char(n."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
             u."name" AS "actorName", u."handle" AS "actorHandle",
             u."image" AS "actorImage"
      FROM "notification" n
      LEFT JOIN "user" u ON u."id" = n."actorId"
      WHERE n."userId" = ${me}
      ORDER BY n."createdAt" DESC
      LIMIT 50
    `);
    const notifications = rowsOf(r).map((x) => ({ ...x, read: !!x.read }));
    const unread = notifications.filter((x) => !x.read).length;
    return c.json({ notifications, unread });
  } catch {
    return c.json({ notifications: [], unread: 0 });
  }
});

app.get("/notifications/count", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ unread: 0 });
  try {
    const r: any = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "notification"
      WHERE "userId" = ${me} AND "read" = false
    `);
    return c.json({ unread: Number(rowsOf(r)[0]?.n ?? 0) });
  } catch {
    return c.json({ unread: 0 });
  }
});

app.post("/notifications/read", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  try {
    await db.execute(sql`
      UPDATE "notification" SET "read" = true
      WHERE "userId" = ${me} AND "read" = false
    `);
    return c.json({ ok: true });
  } catch {
    return c.json({ error: "unavailable" }, 503);
  }
});

// ── RACCOLTE (S4, alla Pinterest): board PERSONALI dove salvare i design
// pubblici altrui. Tutte con login; resilienti (tabella assente → vuoto).
// proprietario di una raccolta?
const ownCollection = async (id: string, me: string): Promise<boolean> => {
  try {
    const r: any = await db.execute(sql`
      SELECT 1 FROM "collection" WHERE "id" = ${id} AND "userId" = ${me} LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};

app.get("/collections", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  const designId = c.req.query("designId") ?? "";
  try {
    const r: any = await db.execute(sql`
      SELECT col."id", col."name",
             count(i."id")::int AS "itemCount",
             COALESCE(bool_or(i."designId" = ${designId}), false) AS "has"
      FROM "collection" col
      LEFT JOIN "collection_item" i ON i."collectionId" = col."id"
      WHERE col."userId" = ${me}
      GROUP BY col."id", col."name", col."createdAt"
      ORDER BY col."createdAt" ASC
    `);
    const collections = rowsOf(r).map((x) => ({ ...x, has: !!x.has }));
    return c.json({ collections });
  } catch {
    return c.json({ collections: [] });
  }
});

app.post(
  "/collections",
  verifyAuth(),
  zValidator("json", z.object({ name: z.string().trim().min(1).max(60) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { name } = c.req.valid("json");
    try {
      const id = crypto.randomUUID();
      await db.execute(sql`
        INSERT INTO "collection" ("id", "userId", "name")
        VALUES (${id}, ${me}, ${name})
      `);
      return c.json({ ok: true, collection: { id, name, itemCount: 0, has: false } });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

app.delete(
  "/collections/:id",
  verifyAuth(),
  zValidator("param", z.object({ id: z.string() })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { id } = c.req.valid("param");
    if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
    try {
      await db.execute(sql`DELETE FROM "collection_item" WHERE "collectionId" = ${id}`);
      await db.execute(sql`DELETE FROM "collection" WHERE "id" = ${id}`);
      return c.json({ ok: true });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

app.get(
  "/collections/:id/items",
  verifyAuth(),
  zValidator("param", z.object({ id: z.string() })),
  zValidator(
    "query",
    z.object({
      page: z.coerce.number().min(1).default(1),
      limit: z.coerce.number().min(1).max(60).default(24),
    }),
  ),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { id } = c.req.valid("param");
    const { page, limit } = c.req.valid("query");
    if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
    try {
      const r: any = await db.execute(sql`
        SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
               pd."width", pd."height", pd."likeCount",
               u."name" AS "authorName", u."image" AS "authorImage",
               u."handle" AS "authorHandle"
        FROM "collection_item" ci
        JOIN "public_design" pd ON pd."id" = ci."designId"
        LEFT JOIN "user" u ON u."id" = pd."userId"
        WHERE ci."collectionId" = ${id}
        ORDER BY ci."createdAt" DESC
        LIMIT ${limit} OFFSET ${(page - 1) * limit}
      `);
      const data = lightThumbs(await markLiked(rowsOf(r), me));
      return c.json({ data, nextPage: data.length === limit ? page + 1 : null });
    } catch {
      return c.json({ data: [], nextPage: null });
    }
  },
);

app.post(
  "/collections/:id/items",
  verifyAuth(),
  zValidator("param", z.object({ id: z.string() })),
  zValidator("json", z.object({ designId: z.string().min(1) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { id } = c.req.valid("param");
    const { designId } = c.req.valid("json");
    if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
    try {
      await db.execute(sql`
        INSERT INTO "collection_item" ("id", "collectionId", "designId")
        VALUES (${crypto.randomUUID()}, ${id}, ${designId})
        ON CONFLICT ("collectionId", "designId") DO NOTHING
      `);
      return c.json({ ok: true, saved: true });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

app.delete(
  "/collections/:id/items/:designId",
  verifyAuth(),
  zValidator("param", z.object({ id: z.string(), designId: z.string() })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const { id, designId } = c.req.valid("param");
    if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
    try {
      await db.execute(sql`
        DELETE FROM "collection_item"
        WHERE "collectionId" = ${id} AND "designId" = ${designId}
      `);
      return c.json({ ok: true, saved: false });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// ── MESSAGGI PRIVATI (S4): SOLO tra AMICI (friendship accepted). Login
// obbligatorio; chi non è amico riceve friend:false (GET) o 403 (POST).
app.get("/messages/threads", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  try {
    const r: any = await db.execute(sql`
      SELECT m."id", m."text", m."read", m."senderId", m."recipientId",
             to_char(m."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
             su."name" AS "senderName", su."handle" AS "senderHandle", su."image" AS "senderImage",
             ru."name" AS "recipName", ru."handle" AS "recipHandle", ru."image" AS "recipImage"
      FROM "message" m
      LEFT JOIN "user" su ON su."id" = m."senderId"
      LEFT JOIN "user" ru ON ru."id" = m."recipientId"
      WHERE m."senderId" = ${me} OR m."recipientId" = ${me}
      ORDER BY m."createdAt" DESC
      LIMIT 500
    `);
    // riduzione in JS: una conversazione per interlocutore, ultimo messaggio
    // in testa + conteggio non letti (destinatario = io)
    const seen = new Map<string, any>();
    const threads: any[] = [];
    for (const m of rowsOf(r)) {
      const mine = m.senderId === me;
      const handle = mine ? m.recipHandle : m.senderHandle;
      if (!handle) continue;
      let t = seen.get(handle);
      if (!t) {
        t = {
          handle,
          name: mine ? m.recipName : m.senderName,
          image: mine ? m.recipImage : m.senderImage,
          lastText: m.text,
          lastAt: m.createdAt,
          unread: 0,
        };
        seen.set(handle, t);
        threads.push(t);
      }
      if (!mine && !m.read) t.unread += 1;
    }
    return c.json({ threads });
  } catch {
    return c.json({ threads: [] });
  }
});

app.get("/messages/unread-count", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ unread: 0 });
  try {
    const r: any = await db.execute(sql`
      SELECT COUNT(*)::int AS "n" FROM "message"
      WHERE "recipientId" = ${me} AND "read" = false
    `);
    return c.json({ unread: Number(rowsOf(r)[0]?.n ?? 0) });
  } catch {
    return c.json({ unread: 0 });
  }
});

app.get(
  "/messages/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    try {
      if (await isBlocked(me, target)) {
        return c.json({ messages: [], friend: false, other: null, blocked: true });
      }
      const ur: any = await db.execute(sql`
        SELECT "name", "handle", "image" FROM "user" WHERE "id" = ${target} LIMIT 1
      `);
      const other = rowsOf(ur)[0] ?? null;
      const friend = await areFriends(me, target);
      if (!friend) return c.json({ messages: [], friend: false, other });
      const r: any = await db.execute(sql`
        SELECT "id", "text", "senderId",
               to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
        FROM "message"
        WHERE ("senderId" = ${me} AND "recipientId" = ${target})
           OR ("senderId" = ${target} AND "recipientId" = ${me})
        ORDER BY "createdAt" ASC
        LIMIT 200
      `);
      // aprendo la conversazione, i suoi messaggi diventano LETTI
      await db.execute(sql`
        UPDATE "message" SET "read" = true
        WHERE "senderId" = ${target} AND "recipientId" = ${me} AND "read" = false
      `);
      const messages = rowsOf(r).map((m) => ({
        id: m.id,
        text: m.text,
        mine: m.senderId === me,
        createdAt: m.createdAt,
      }));
      return c.json({ messages, friend: true, other });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

app.post(
  "/messages/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  zValidator("json", z.object({ text: z.string().trim().min(1).max(1000) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    if (target === me) return c.json({ error: "self" }, 400);
    if (await isBlocked(me, target)) return c.json({ error: "blocked" }, 403);
    if (!(await areFriends(me, target))) {
      return c.json({ error: "not-friends" }, 403);
    }
    const text = c.req.valid("json").text.trim();
    try {
      const recent: any = await db.execute(sql`
        SELECT count(*)::int AS n FROM "message"
        WHERE "senderId" = ${me}
          AND "createdAt" > now() - interval '1 minute'
      `);
      if (Number(rowsOf(recent)[0]?.n ?? 0) >= 20) {
        return c.json({ error: "rate-limit", retryAfter: 60 }, 429);
      }
      const id = crypto.randomUUID();
      await db.execute(sql`
        INSERT INTO "message" ("id", "senderId", "recipientId", "text")
        VALUES (${id}, ${me}, ${target}, ${text})
      `);
      logActivity(me, "message.send", target, handle);
      return c.json({
        ok: true,
        message: { id, text, mine: true, createdAt: new Date().toISOString() },
      });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

// Sicurezza personale: blocca o silenzia un profilo. Il blocco interrompe
// follow/amicizia e impedisce nuove interazioni in entrambe le direzioni.
app.post(
  "/safety/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  zValidator("json", z.object({ kind: z.enum(["block", "mute"]) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    if (target === me) return c.json({ error: "self" }, 400);
    const { kind } = c.req.valid("json");
    try {
      await ensureSocialSafetyTables();
      await db.execute(sql`
        INSERT INTO "user_safety" ("id", "userId", "targetUserId", "kind")
        VALUES (${crypto.randomUUID()}, ${me}, ${target}, ${kind})
        ON CONFLICT ("userId", "targetUserId", "kind") DO NOTHING
      `);
      if (kind === "block") {
        await Promise.all([
          db.execute(sql`DELETE FROM "follow"
            WHERE ("followerId" = ${me} AND "followingId" = ${target})
               OR ("followerId" = ${target} AND "followingId" = ${me})`),
          db.execute(sql`DELETE FROM "friendship"
            WHERE ("requesterId" = ${me} AND "addresseeId" = ${target})
               OR ("requesterId" = ${target} AND "addresseeId" = ${me})`),
        ]);
      }
      logActivity(me, `user.${kind}`, target, handle);
      return c.json({ ok: true, kind, active: true });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

app.delete(
  "/safety/:handle",
  verifyAuth(),
  zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
  zValidator("query", z.object({ kind: z.enum(["block", "mute"]) })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const target = await userIdByHandle(c.req.valid("param").handle.toLowerCase().trim());
    if (!target) return c.json({ error: "not-found" }, 404);
    try {
      await ensureSocialSafetyTables();
      await db.execute(sql`DELETE FROM "user_safety"
        WHERE "userId" = ${me} AND "targetUserId" = ${target}
          AND "kind" = ${c.req.valid("query").kind}`);
      return c.json({ ok: true, active: false });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

app.get("/safety", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  try {
    await ensureSocialSafetyTables();
    const r: any = await db.execute(sql`
      SELECT s."id", s."kind", s."createdAt",
             u."name", u."handle", u."image"
      FROM "user_safety" s
      JOIN "user" u ON u."id" = s."targetUserId"
      WHERE s."userId" = ${me}
      ORDER BY s."createdAt" DESC
    `);
    return c.json({ data: rowsOf(r) });
  } catch {
    return c.json({ data: [] });
  }
});

// Segnalazioni di profili e design: tracciate e inoltrate automaticamente
// alla stessa coda ticket usata dal supporto.
app.post(
  "/report",
  verifyAuth(),
  zValidator("json", z.object({
    targetType: z.enum(["profile", "design"]),
    targetId: z.string().trim().min(1).max(100),
    reason: z.enum(["spam", "harassment", "inappropriate", "impersonation", "copyright", "other"]),
    details: z.string().trim().max(1_000).optional(),
  })),
  async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const rateLimit = socialMutationLimit("report", me);
    if (rateLimit) return c.json(rateLimit, 429);
    const input = c.req.valid("json");
    try {
      await Promise.all([ensureSocialSafetyTables(), ensureSupportTables()]);
      const reportId = crypto.randomUUID();
      const inserted: any = await db.execute(sql`
        INSERT INTO "social_report"
          ("id", "reporterId", "targetType", "targetId", "reason")
        VALUES (${reportId}, ${me}, ${input.targetType}, ${input.targetId}, ${input.reason})
        ON CONFLICT ("reporterId", "targetType", "targetId") DO NOTHING
        RETURNING "id"
      `);
      if (!rowsOf(inserted).length) return c.json({ ok: true, reported: true });

      const subject = `${input.targetType === "profile" ? "Profilo" : "Design"} segnalato: ${input.targetId}`;
      const ticketId = crypto.randomUUID();
      const ticketResult: any = await db.execute(sql`
        INSERT INTO "ticket"
          ("id", "userId", "subject", "category", "status", "priority",
           "source", "refId", "createdAt", "updatedAt")
        VALUES (${ticketId}, ${me}, ${subject}, 'segnalazione', 'aperto', 'alta',
                ${"social-" + input.targetType}, ${input.targetId}, now(), now())
        ON CONFLICT ("source", "refId") DO UPDATE SET "updatedAt" = now()
        RETURNING "id"
      `);
      const actualTicketId = rowsOf(ticketResult)[0]?.id ?? ticketId;
      await db.execute(sql`
        INSERT INTO "ticket_message"
          ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
        VALUES (${crypto.randomUUID()}, ${actualTicketId}, ${me}, false,
                ${`Motivo: ${input.reason}\n${input.details ?? ""}`.trim()}, now())
      `);
      return c.json({ ok: true, reported: true });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

export default app;
