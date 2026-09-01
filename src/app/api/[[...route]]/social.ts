import { z } from "zod";
import { handleDiUtente, profiloPerHandle } from "@/lib/server/social-profile";
import { Hono } from "hono";
import { and, eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import { eProgettoDemo } from "@/lib/demo";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import {
  ensureSocialSafetyTables,
  ensureSupportTables,
} from "@/db/ensure-product-tables";
import { projects } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { TAG_META_DESIGN, TAG_OG_DESIGN } from "@/lib/server/anteprima-design-cache";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordProductEvent } from "@/lib/server/product-events";
import {
  extractCanvasSignals,
  serializeCanvasSignals,
} from "@/lib/canvas-signals";
import { esploraGalleria } from "@/lib/server/feed-esplora";
import { isDuplicateRecentComment } from "@/lib/server/social-integrity";
import { statoModerazione } from "@/lib/server/moderazione";
import { ritiraPubblicazione } from "@/lib/server/ritiro-pubblicazione";
import {
  notificheDaLeggere,
  notifichePerUtente,
  segnaNotificheLette,
} from "@/lib/server/social-notifiche";
import {
  optionalSocialUserId as optionalUserId,
  rowsOf,
  sanitizeSocialTags as sanitizeTags,
  socialEventContext as eventContextOf,
  socialMutationLimit,
} from "@/lib/server/social-api-helpers";
// Grafo social (blocchi, cuori, hashtag, amicizie, notifiche, profilo):
// estratto in src/lib/server/social-graph.ts col terzo refactoring (24/7).
import {
  areFriends,
  filterHiddenAuthors,
  followStats,
  friendInfo,
  isBlocked,
  kindCond,
  lightThumbs,
  markLiked,
  notify,
  publicDesignOwner,
  safetyBetween,
  userIdByHandle,
  withTags,
} from "@/lib/server/social-graph";
import { registerSocialCollections } from "./social-collections";
import { registerSocialMessages } from "./social-messages";
import { nienteDemo, designPubblicoEDemo, commentoSuDesignDemo } from "@/lib/server/demo-sql";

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
      try {
        const { page, limit, sort, q, kind, tag } = c.req.valid("query");
        const conds = [];
        if (q) {
          const like = `%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`;
          conds.push(sql`(pd."title" ILIKE ${like} OR u."name" ILIKE ${like} OR u."handle" ILIKE ${like} OR pd."tags" ILIKE ${like})`);
        }
        if (tag) {
          const clean = sanitizeTags([tag])[0];
          if (clean) conds.push(sql`pd."tags" ILIKE ${`%"${clean}"%`}`);
        }
        if (kind) conds.push(kindCond(kind));
        const me = await optionalUserId(c);
        const anonymousId = c.req
          .header("x-immaginia-anonymous-id")
          ?.replace(/[^a-zA-Z0-9_-]/g, "")
          .slice(0, 80);
        return c.json(
          await esploraGalleria({
            sort,
            condizioni: conds,
            filtri: { q, kind, tag },
            page,
            limit,
            identita:
              me || anonymousId || getClientIp(c.req.raw.headers) || "guest",
            visitatoreId: me,
            cursoreTesto: c.req.query("cursore") ?? null,
          }),
        );
      } catch {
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
                 pd."userId" AS "ownerId",
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle",
                 COUNT(dl."id")::int AS "weekLikes"
          FROM "public_design" pd
          LEFT JOIN "user" u ON u."id" = pd."userId"
          LEFT JOIN "design_like" dl
            ON dl."projectId" = pd."projectId"
           AND dl."createdAt" > now() - interval '7 days'
          WHERE ${nienteDemo("pd")}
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
          WHERE ${nienteDemo("pd")}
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
        // La raccolta dei dati sta in `lib/server/social-profile.ts`: qui la
        // rotta decide solo CHI sta chiedendo e cosa puo' vedere.
        const meId = await optionalUserId(c);
        const letto = await profiloPerHandle(handle, meId);
        if (!letto) return c.json({ error: "not-found" }, 404);
        const { utente: user, links, attestati, contatto } = letto;
        const safety = await safetyBetween(meId, String(user.id));
        if (safety.blockedMe) return c.json({ error: "not-found" }, 404);
        const designs = safety.blockedByMe || safety.mutedByMe
          ? []
          : lightThumbs(await markLiked(letto.design, meId));
        const follow = await followStats(String(user.id), meId);
        const friend = await friendInfo(String(user.id), meId);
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
            ...friend, ...contatto,
          },
          designs,
          attestati,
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
          WHERE "projectId" = ${projectId} AND "userId" = ${id}
            AND ${nienteDemo()} LIMIT 1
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

      // ── VOCE 272, M1: il freno a raffica ── pubblicare copia il disegno
      // intero: senza limite, un ciclo impazzito del client (o chi chiama a
      // mano) moltiplicava le scritture più pesanti del social.
      const limitePublish = socialMutationLimit("publish", id);
      if (limitePublish) return c.json(limitePublish, 429);

      // MODERAZIONE (31/7, voce 2). Prima di tutto il resto: un account
      // limitato non deve arrivare a scrivere in `public_design`, nemmeno
      // chiamando l'API direttamente.
      const moderazione = await statoModerazione(id);
      if (moderazione.bloccato) {
        return c.json({ error: "account-limitato", motivo: moderazione.motivo }, 403);
      }

      // Il freno, sullo stampo delle altre cinque mutazioni (voce 272, M1):
      // publish era l'unica senza, e ogni chiamata costa una SELECT + un
      // upsert + evento + attività. Sta DOPO la moderazione (un account
      // limitato prende 403, non 429) e PRIMA di ogni lettura dal database.
      const rateLimit = socialMutationLimit("publish", id);
      if (rateLimit) return c.json(rateLimit, 429);

      // deve possedere il progetto · egress-ok: pubblicare significa copiarne il disegno
      const rows = await db
        .select()
        .from(projects)
        .where(and(eq(projects.id, projectId), eq(projects.userId, id)));
      const p = rows[0];
      if (!p) return c.json({ error: "not-found" }, 404);

      // serve l'@handle: è l'URL del profilo su cui compare il design
      const handle = await handleDiUtente(id);
      if (!handle) return c.json({ error: "no-handle" }, 400);

      // MUSA V2 (24/7): i segnali visuali si calcolano QUI, una volta sola,
      // leggendo il JSON che stiamo già pubblicando. Nessun costo a ogni
      // ricerca e nessuna chiamata esterna. Se la colonna non è ancora
      // migrata la INSERT ritenta senza di essa: pubblicare non deve mai
      // fallire per un segnale di ranking.
      const canvasSignals = serializeCanvasSignals(
        extractCanvasSignals(p.json, { width: p.width, height: p.height }),
      );
      const insertPublicDesign = (withSignals: boolean) => db.execute(sql`
          INSERT INTO "public_design"
            ("id","projectId","userId","title","thumbnailUrl","json","width","height","publishedAt"${
              withSignals ? sql`,"canvasSignals"` : sql``
            })
          VALUES
            (${crypto.randomUUID()}, ${projectId}, ${id}, ${p.name},
             ${p.thumbnailUrl}, ${p.json}, ${p.width}, ${p.height}, now()${
               withSignals ? sql`, ${canvasSignals}` : sql``
             })
          ON CONFLICT ("projectId") DO UPDATE SET
            "title" = EXCLUDED."title",
            "thumbnailUrl" = EXCLUDED."thumbnailUrl",
            "json" = EXCLUDED."json",
            "width" = EXCLUDED."width",
            "height" = EXCLUDED."height",
            ${withSignals ? sql`"canvasSignals" = EXCLUDED."canvasSignals",` : sql``}
            "publishedAt" = now()
          RETURNING "id"
        `);
      // L'id pubblico dello snapshot: dichiarato fuori dal try perché il
      // toast di pubblicazione lo usa per il link veloce a /d/<id> (voce 263).
      let designId: string | undefined;
      try {
        const published: any = await insertPublicDesign(true).catch(() =>
          insertPublicDesign(false),
        );
        designId = rowsOf(published)[0]?.id;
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
      return c.json({ ok: true, published: true, handle, id: designId });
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
      // Il ritiro vive in ritiro-pubblicazione.ts (voce 272, M3): la DELETE
      // più le cache d'anteprima buttate — chi ritira si aspetta che sparisca,
      // non che la miniatura resti servita per un'ora. Un guasto della sola
      // invalidazione NON diventa 503: il ritiro c'è stato.
      let esito: { anteprimeInvalidate: boolean };
      try {
        esito = await ritiraPubblicazione(projectId, id);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
      // ── VOCE 272, M3: il ritiro svuota le cache d'anteprima ── senza questo,
      // la pagina /d/<id> e la sua og-image continuavano a usare i dati in
      // cache fino a scadenza: un progetto RITIRATO sembrava online ancora
      // per cinque minuti (pagina) o un'ora (miniatura social). I due nomi
      // sono le COSTANTI di `anteprima-design-cache` — le stesse che legge
      // `d/[id]/page.tsx` e `d/[id]/og-image/route.ts` — quindi non possono
      // divergere per costruzione (incarico 34): prima si riscrivevano a mano
      // qui, e bastavano due stringhe storte a lasciare un progetto ritirato
      // visibile in cache fino a scadenza.
      try {
        const { revalidateTag } = await import("next/cache");
        revalidateTag(TAG_META_DESIGN);
        revalidateTag(TAG_OG_DESIGN);
      } catch (e) {
        // Il ritiro è avvenuto: l'invalidazione mancata non lo nega, si dice.
        console.error("[social] ritirato ma cache anteprima non svuotata", e);
      }
      logActivity(id, "design.unpublish", projectId);
      return c.json({
        ok: true,
        published: false,
        anteprimeInvalidate: esito.anteprimeInvalidate,
      });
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
        WHERE pd."id" = ${id} AND ${nienteDemo("pd")} LIMIT 1
      `);
      const row = rowsOf(r)[0];
      if (!row) return c.json({ error: "not-found" }, 404);
      // ⚠️ Uno snapshot legato al progetto demo non si serve più: se una
      // riga del genere esistesse — pubblicata prima della voce 105, o
      // scritta a mano — questa rotta continuerebbe a mostrarla al mondo.
      if (eProgettoDemo(String(row.projectId ?? ""))) {
        return c.json({ error: "not-found" }, 404);
      }
      const meId = await optionalUserId(c);
      if (meId && await isBlocked(meId, row.ownerId)) {
        return c.json({ error: "not-found" }, 404);
      }
      const [enriched] = lightThumbs(await withTags(await markLiked([row], meId)));
      const { ownerId, ...rest } = enriched;
      const design = { ...rest, mine: !!meId && meId === ownerId, signedIn: !!meId };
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
        WHERE "id" = ${id} AND "userId" = ${me} AND ${nienteDemo()}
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
        SELECT "title", "json", "width", "height", "projectId"
        FROM "public_design" WHERE "id" = ${id} AND ${nienteDemo()} LIMIT 1
      `);
      const d = rowsOf(r)[0];
      if (!d) return c.json({ error: "not-found" }, 404);
      // ⚠️ PRIMA DI CREARE IL PROGETTO NUOVO, non dopo. «Usa questo
      // disegno» COPIA lo snapshot in un progetto di chi chiede: partendo
      // da una riga legata a «demo» avrebbe fatto nascere un progetto vero
      // da un disegno che non doveva essere conservato. La `projectId` non
      // veniva nemmeno letta: è stata aggiunta alla SELECT apposta.
      if (eProgettoDemo(String(d.projectId ?? ""))) {
        return c.json({ error: "not-found" }, 404);
      }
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
        JOIN "public_design" pd ON pd."id" = c."designId"
        WHERE c."designId" = ${designId} AND ${nienteDemo("pd")}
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
      // MODERAZIONE (31/7, voce 2): il controllo sta QUI e non nell'interfaccia.
      // Un account limitato che apra le API a mano deve trovare la stessa porta
      // chiusa — un blocco che vale solo per i pulsanti non è un blocco.
      const moderazione = await statoModerazione(me);
      if (moderazione.bloccato) {
        return c.json({ error: "account-limitato", motivo: moderazione.motivo }, 403);
      }
      const owner = await publicDesignOwner("id", designId);
      // ── ⚠️ `owner === null` VUOL DIRE «QUESTO DESIGN NON C'È» ──────────
      // Prima si tirava dritto: il controllo sul blocco si saltava e il
      // commento veniva inserito lo stesso, su un id che non risolve. Da
      // quando `publicDesignOwner` esclude la demo, quel `null` è anche la
      // risposta per uno snapshot demo — e tirare dritto vorrebbe dire
      // scrivere commenti su un progetto che non esiste.
      if (!owner) return c.json({ error: "not-found" }, 404);
      if (await isBlocked(me, owner.userId)) {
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
    // ⚠️ Anche cancellare è un'azione su un progetto che non esiste. Il
    // «tanto è una pulizia» non regge: una porta che si comporta in modo
    // diverso dalle altre sullo stesso oggetto è una porta incoerente, e
    // domani qualcuno ci appoggia sopra un ragionamento.
    if (await commentoSuDesignDemo(commentId)) {
      return c.json({ error: "not-found" }, 404);
    }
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
    if (await commentoSuDesignDemo(commentId)) {
      return c.json({ error: "not-found" }, 404);
    }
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
      SELECT "projectId" FROM "public_design"
      WHERE "userId" = ${me} AND ${nienteDemo()}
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
  return c.json(await notifichePerUtente(me));
});

app.get("/notifications/count", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ unread: 0 });
  return c.json({ unread: await notificheDaLeggere(me) });
});

app.post("/notifications/read", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  if (!(await segnaNotificheLette(me))) return c.json({ error: "unavailable" }, 503);
  return c.json({ ok: true });
});

// Quarto split (24/7): raccolte e messaggi privati vivono in moduli dedicati.
// I percorsi non cambiano: le funzioni appendono le stesse rotte a questa app.
registerSocialCollections(app);
registerSocialMessages(app);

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
    // ⚠️ PRIMA della segnalazione E del ticket: segnalare uno snapshot
    // legato alla demo aprirebbe una pratica di moderazione su un progetto
    // che non esiste, con dentro il suo id.
    if (input.targetType === "design" && (await designPubblicoEDemo(input.targetId))) {
      return c.json({ error: "not-found" }, 404);
    }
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
