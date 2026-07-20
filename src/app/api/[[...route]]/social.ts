import { z } from "zod";
import { Hono } from "hono";
import { and, eq, sql } from "drizzle-orm";
import { getAuthUser, verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { logActivity } from "@/lib/activity";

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

const rowsOf = (r: any): any[] => (r?.rows ?? r ?? []) as any[];

// utente in sessione SENZA bloccare (le pagine social sono pubbliche): serve
// solo per sapere quali design ha già "mi piace" l'utente corrente.
const optionalUserId = async (c: any): Promise<string | null> => {
  try {
    const auth = await getAuthUser(c);
    return (auth as any)?.token?.id ?? null;
  } catch {
    return null;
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

const app = new Hono()
  // ── Galleria pubblica (Esplora) ──
  .get(
    "/explore",
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(60).default(24),
        // recent = Esplora (novità) · popular = Scopri (più amati)
        sort: z.enum(["recent", "popular"]).default("recent"),
      }),
    ),
    async (c) => {
      const { page, limit, sort } = c.req.valid("query");
      const order =
        sort === "popular"
          ? sql`pd."likeCount" DESC, pd."publishedAt" DESC`
          : sql`pd."publishedAt" DESC`;
      try {
        const r: any = await db.execute(sql`
          SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
                 pd."width", pd."height", pd."likeCount",
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle"
          FROM "public_design" pd
          LEFT JOIN "user" u ON u."id" = pd."userId"
          ORDER BY ${order}
          LIMIT ${limit} OFFSET ${(page - 1) * limit}
        `);
        const data = await markLiked(rowsOf(r), await optionalUserId(c));
        return c.json({
          data,
          nextPage: data.length === limit ? page + 1 : null,
        });
      } catch {
        // tabella non ancora migrata: galleria vuota, niente errore
        return c.json({ data: [], nextPage: null });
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
        const data = await markLiked(rowsOf(r), await optionalUserId(c));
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
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle"
          FROM "public_design" pd
          JOIN "follow" f
            ON f."followingId" = pd."userId" AND f."followerId" = ${me}
          LEFT JOIN "user" u ON u."id" = pd."userId"
          ORDER BY pd."publishedAt" DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}
        `);
        const data = await markLiked(rowsOf(r), me);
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
        const designs = await markLiked(rowsOf(dr), meId);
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
        await db.execute(sql`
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
        `);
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
      const { projectId } = c.req.valid("param");
      try {
        await db.execute(sql`
          INSERT INTO "design_like" ("id", "userId", "projectId")
          VALUES (${crypto.randomUUID()}, ${id}, ${projectId})
          ON CONFLICT ("userId", "projectId") DO NOTHING
        `);
        const likeCount = await recount(projectId);
        const owner = await publicDesignOwner("projectId", projectId);
        if (owner)
          await notify({
            userId: owner.userId,
            type: "like",
            actorId: id,
            targetId: owner.designId,
            meta: owner.title,
          });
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
        await db.execute(sql`
          DELETE FROM "design_like"
          WHERE "userId" = ${id} AND "projectId" = ${projectId}
        `);
        const likeCount = await recount(projectId);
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
    const handle = c.req.valid("param").handle.toLowerCase().trim();
    const target = await userIdByHandle(handle);
    if (!target) return c.json({ error: "not-found" }, 404);
    if (target === me) return c.json({ error: "self" }, 400);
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
               u."name" AS "authorName", u."image" AS "authorImage",
               u."handle" AS "authorHandle"
        FROM "public_design" pd
        LEFT JOIN "user" u ON u."id" = pd."userId"
        WHERE pd."id" = ${id} LIMIT 1
      `);
      const row = rowsOf(r)[0];
      if (!row) return c.json({ error: "not-found" }, 404);
      const [design] = await markLiked([row], await optionalUserId(c));
      return c.json({ design });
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
      const comments = rowsOf(r).map((x) => ({ ...x, mine: !!meId && x.userId === meId }));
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
    const { designId } = c.req.valid("param");
    const text = c.req.valid("json").text.trim();
    try {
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
      const owner = await publicDesignOwner("id", designId);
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
    const { commentId } = c.req.valid("param");
    try {
      await db.execute(sql`
        INSERT INTO "comment_report" ("id", "commentId", "userId")
        VALUES (${crypto.randomUUID()}, ${commentId}, ${me})
        ON CONFLICT ("commentId", "userId") DO NOTHING
      `);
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

export default app;
