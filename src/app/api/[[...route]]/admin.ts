// ─────────────────────────────────────────────────────────────────────────────
// ROTTE ADMIN (19/7) — due modi per entrare, equivalenti:
//   1. la CHIAVE segreta ADMIN_SETUP_KEY nell'header X-Admin-Key;
//   2. la SESSIONE di un utente con ruolo "admin" o "superuser" (19/7,
//      richiesta Marco: "sono super user, fammi entrare da user").
// Ruoli (colonna "role" su user, creata dalla migrate v3, FUORI dallo
// schema drizzle — il login non deve mai dipendere da una colonna nuova):
//   user (default) · admin (vede il pannello) · superuser (vede il
//   pannello E cambia i ruoli). Il superuser si assegna SOLO dalla
//   migrate (seed: SUPERUSER_EMAIL dall'ambiente) — mai via API: nessuno può
//   degradare o impersonare il capo, nemmeno un altro admin.
// - GET  /migrate  → tabelle + colonne + seed superuser (idempotente)
// - GET  /me       → ruolo dell'utente loggato (per il menu utente)
// - GET  /stats | /feedback | /activity | /analytics → letture (allow)
// - POST /set-role → cambia user↔admin (solo chiave o superuser)
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getAuthUser } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import bcrypt from "bcryptjs";

import { db } from "@/db/drizzle";
import {
  activityLog,
  feedback,
  productEvents,
  projects,
  ticketMessages,
  tickets,
  users,
} from "@/db/schema";
import { sendEmail } from "@/lib/send-email";
import {
  ensureProductAnalyticsTables,
  ensureSupportTables,
} from "@/db/ensure-product-tables";
import { logActivity } from "@/lib/activity";
import { getProductKpis } from "@/lib/server/product-kpis";
import {
  attachProjectsToUsers,
  getAdminProjectCatalog,
  getAdminProjectPreview,
} from "@/lib/server/admin-project-catalog";

type AuthEnvelope = { token?: { id?: string } };
const authUserId = (auth: unknown): string | undefined =>
  (auth as AuthEnvelope | null)?.token?.id;

const hasSetupKey = (c: any): boolean => {
  const expected = process.env.ADMIN_SETUP_KEY?.trim();
  const provided = c.req.header("x-admin-key")?.trim();
  return Boolean(expected && provided && provided === expected);
};

// Identità dalla cache del middleware (catturata a body intatto). Il
// fallback diretto resta per sicurezza, ma senza mai propagare l'eccezione.
const authOf = async (c: any) => {
  const cached = c.get("authUser");
  if (cached !== undefined) return cached;
  try {
    return await getAuthUser(c);
  } catch {
    return null;
  }
};

// Colonna "readAt" dei feedback (letti/da leggere) — assicurata LAZY perché
// la /migrate richiede la chiave, che in produzione può non essere
// configurata. Idempotente, una volta per processo.
let feedbackReadReady = false;
const ensureFeedbackRead = async () => {
  if (feedbackReadReady) return;
  try {
    await db.execute(
      sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "readAt" timestamp`,
    );
    feedbackReadReady = true;
  } catch {}
};

// ruolo dell'utente in sessione (null se non loggato / colonna assente)
const roleOf = async (c: any): Promise<string | null> => {
  try {
    const auth = await authOf(c);
    const id = authUserId(auth);
    if (!id) return null;
    const r: any = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const rows = (r?.rows ?? r ?? []) as { role?: string }[];
    return rows[0]?.role ?? null;
  } catch {
    return null;
  }
};

// può LEGGERE il pannello: chiave, admin o superuser
const allow = async (c: any): Promise<boolean> => {
  if (hasSetupKey(c)) return true;
  const role = await roleOf(c);
  return role === "admin" || role === "superuser";
};

// può CAMBIARE i ruoli: chiave o superuser (un admin semplice no)
const allowSuper = async (c: any): Promise<boolean> => {
  if (hasSetupKey(c)) return true;
  return (await roleOf(c)) === "superuser";
};

const app = new Hono()
  // ── IDENTITÀ CATTURATA SUBITO, a body ancora intatto (fix 22/7).
  // Bug trovato: getAuthUser RICOSTRUISCE la Request; su una POST il cui
  // body è già stato consumato da zValidator("json") il runtime lancia
  // ("body disturbed or locked") → roleOf tornava null e OGNI mutation
  // admin rispondeva 401 anche al superuser vero. Questo middleware gira
  // PRIMA dei validatori, quindi il body non è ancora stato letto. ──
  .use("*", async (c, next) => {
    let auth: unknown = null;
    try {
      auth = await getAuthUser(c);
    } catch {
      auth = null;
    }
    (
      c as unknown as { set(key: "authUser", value: unknown): void }
    ).set("authUser", auth);
    await next();
  })
  .get("/migrate", async (c) => {
    if (!hasSetupKey(c)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "feedback" (
          "id" text PRIMARY KEY,
          "userId" text,
          "email" text,
          "message" text NOT NULL,
          "page" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "activity_log" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "action" text NOT NULL,
          "targetId" text,
          "meta" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "activity_user_idx"
        ON "activity_log" ("userId", "createdAt")
      `);
      // v16 (22/7): feedback letti/da leggere nel pannello admin
      await db.execute(sql`
        ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "readAt" timestamp
      `);
      // v2: data d'iscrizione (le righe esistenti prendono now())
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT now()
      `);
      // v3 (19/7): ruoli + seed del superuser (idempotente)
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'user'
      `);
      const superuserEmail = process.env.SUPERUSER_EMAIL?.trim().toLowerCase();
      if (superuserEmail) {
        await db.execute(sql`
          UPDATE "user" SET "role" = 'superuser'
          WHERE lower("email") = ${superuserEmail}
        `);
      }
      // v5 (19/7): "per cosa usi Immaginia" (profilo account)
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "usage" text
      `);
      // v6 (19/7): campi profilo social — Tranche 1 (studio in
      // docs/STUDIO-PROFILO-SOCIAL.md). Tutte raw, fuori dallo schema drizzle.
      for (const col of [
        "handle",
        "bio",
        "gender",
        '"publicEmail"',
        "country",
        "website",
        "links",
      ]) {
        await db.execute(
          sql.raw(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS ${col} text`),
        );
      }
      await db.execute(sql`
        ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "birthdate" date
      `);
      // @handle UNICO e case-insensitive; indice PARZIALE così i NULL non
      // contano (chi non ha ancora scelto l'handle non blocca gli altri)
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "user_handle_unique"
        ON "user" (lower("handle")) WHERE "handle" IS NOT NULL
      `);
      // v15 (21/7): centro assistenza con coda e thread bidirezionale.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "ticket" (
          "id" text PRIMARY KEY,
          "userId" text,
          "email" text,
          "subject" text NOT NULL,
          "category" text NOT NULL DEFAULT 'altro',
          "status" text NOT NULL DEFAULT 'aperto',
          "priority" text NOT NULL DEFAULT 'media',
          "assigneeId" text,
          "source" text NOT NULL DEFAULT 'supporto',
          "refId" text,
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "ticket_message" (
          "id" text PRIMARY KEY,
          "ticketId" text NOT NULL,
          "authorId" text,
          "fromAdmin" boolean NOT NULL DEFAULT false,
          "text" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "ticket_user_idx"
        ON "ticket" ("userId", "updatedAt")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "ticket_queue_idx"
        ON "ticket" ("status", "priority", "updatedAt")
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "ticket_source_unique"
        ON "ticket" ("source", "refId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "ticket_message_idx"
        ON "ticket_message" ("ticketId", "createdAt")
      `);
      // Email univoca senza distinzione maiuscole/minuscole: evita account
      // duplicati e chiude la race tra due registrazioni contemporanee.
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique"
        ON "user" (lower("email"))
      `);
      // v4 (19/7): note di progetto (taccuino richieste cliente)
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "project_note" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL,
          "userId" text NOT NULL,
          "text" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "project_note_idx"
        ON "project_note" ("userId", "projectId", "createdAt")
      `);
      // v7 (20/7): IMMAGINIA SOCIAL S1 — snapshot pubblici dei progetti.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "public_design" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL UNIQUE,
          "userId" text NOT NULL,
          "title" text NOT NULL,
          "thumbnailUrl" text,
          "json" text NOT NULL,
          "width" integer NOT NULL,
          "height" integer NOT NULL,
          "likeCount" integer NOT NULL DEFAULT 0,
          "useCount" integer NOT NULL DEFAULT 0,
          "publishedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "public_design_recent_idx"
        ON "public_design" ("publishedAt")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "public_design_user_idx"
        ON "public_design" ("userId", "publishedAt")
      `);
      // v8 (20/7): SOCIAL S2 — "mi piace" (un like per utente+progetto).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "design_like" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "projectId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "design_like_unique"
        ON "design_like" ("userId", "projectId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "design_like_project_idx"
        ON "design_like" ("projectId")
      `);
      // v9 (20/7): SOCIAL S2 — "segui" (follower → following, coppia UNICA).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "follow" (
          "id" text PRIMARY KEY,
          "followerId" text NOT NULL,
          "followingId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "follow_unique"
        ON "follow" ("followerId", "followingId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "follow_following_idx" ON "follow" ("followingId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "follow_follower_idx" ON "follow" ("followerId")
      `);
      // v10 (20/7): SOCIAL S2 — amicizia (richiesta→accetta).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "friendship" (
          "id" text PRIMARY KEY,
          "requesterId" text NOT NULL,
          "addresseeId" text NOT NULL,
          "status" text NOT NULL DEFAULT 'pending',
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "friendship_pair"
        ON "friendship" ("requesterId", "addresseeId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "friendship_addressee_idx"
        ON "friendship" ("addresseeId", "status")
      `);
      // v11 (20/7): SOCIAL S3 — commenti + segnalazioni.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "design_comment" (
          "id" text PRIMARY KEY,
          "designId" text NOT NULL,
          "userId" text NOT NULL,
          "text" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "design_comment_idx"
        ON "design_comment" ("designId", "createdAt")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "comment_report" (
          "id" text PRIMARY KEY,
          "commentId" text NOT NULL,
          "userId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "comment_report_unique"
        ON "comment_report" ("commentId", "userId")
      `);
      // v12 (20/7): SOCIAL S4 — notifiche (la campanella).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "notification" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "type" text NOT NULL,
          "actorId" text,
          "targetId" text,
          "meta" text,
          "read" boolean NOT NULL DEFAULT false,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "notification_idx"
        ON "notification" ("userId", "createdAt")
      `);
      // v13 (20/7): SOCIAL S4 — raccolte (alla Pinterest) + messaggi privati.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "collection" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "name" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "collection_user_idx"
        ON "collection" ("userId")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "collection_item" (
          "id" text PRIMARY KEY,
          "collectionId" text NOT NULL,
          "designId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "collection_item_unique"
        ON "collection_item" ("collectionId", "designId")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "message" (
          "id" text PRIMARY KEY,
          "senderId" text NOT NULL,
          "recipientId" text NOT NULL,
          "text" text NOT NULL,
          "read" boolean NOT NULL DEFAULT false,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "message_recipient_idx"
        ON "message" ("recipientId", "createdAt")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "message_sender_idx"
        ON "message" ("senderId", "createdAt")
      `);
      // v14 (20/7): SOCIAL S4 — hashtag scritti dall'autore sui design pubblici.
      await db.execute(sql`
        ALTER TABLE "public_design" ADD COLUMN IF NOT EXISTS "tags" text
      `);
      // v16 (21/7): collaborazione privata, revisione e versioni.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "project_share_link" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL,
          "userId" text NOT NULL,
          "tokenHash" text NOT NULL UNIQUE,
          "role" text NOT NULL DEFAULT 'commenter',
          "expiresAt" timestamp NOT NULL,
          "revokedAt" timestamp,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "project_share_project_idx"
        ON "project_share_link" ("projectId", "createdAt")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "review_comment" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL,
          "shareId" text NOT NULL,
          "authorId" text,
          "guestName" text,
          "text" text NOT NULL,
          "x" integer,
          "y" integer,
          "pageId" text,
          "elementId" text,
          "status" text NOT NULL DEFAULT 'open',
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "review_comment_project_idx"
        ON "review_comment" ("projectId", "createdAt")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "project_review_state" (
          "projectId" text PRIMARY KEY,
          "status" text NOT NULL DEFAULT 'draft',
          "actorName" text,
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "project_version" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL,
          "userId" text NOT NULL,
          "name" text NOT NULL,
          "json" text NOT NULL,
          "width" integer NOT NULL,
          "height" integer NOT NULL,
          "thumbnailUrl" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "project_version_idx"
        ON "project_version" ("projectId", "createdAt")
      `);
      // v17 (21/7): blocca/silenzia e report su profili/design.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "user_safety" (
          "id" text PRIMARY KEY, "userId" text NOT NULL,
          "targetUserId" text NOT NULL, "kind" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "user_safety_unique"
        ON "user_safety" ("userId", "targetUserId", "kind")`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS "user_safety_target_idx"
        ON "user_safety" ("targetUserId", "kind")`);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "social_report" (
          "id" text PRIMARY KEY, "reporterId" text NOT NULL,
          "targetType" text NOT NULL, "targetId" text NOT NULL,
          "reason" text NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "social_report_unique"
        ON "social_report" ("reporterId", "targetType", "targetId")`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS "social_report_target_idx"
        ON "social_report" ("targetType", "targetId")`);
      return c.json({
        ok: true,
        tables: [
          "feedback",
          "ticket",
          "ticket_message",
          "activity_log",
          "user.createdAt",
          "user.role+seed",
          "project_note",
          "user.usage",
          "user.profile-v6",
          "user.email-unique",
          "public_design",
          "design_like",
          "follow",
          "friendship",
          "design_comment",
          "comment_report",
          "notification",
          "collection",
          "collection_item",
          "message",
          "public_design.tags",
          "project_share_link",
          "review_comment",
          "project_review_state",
          "project_version",
          "user_safety",
          "social_report",
        ],
      });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  // ── SEED GALLERIA (20/7): semina /esplora coi nostri template built-in così
  // non è mai vuota (piano Social S1). Attribuiti a un account UFFICIALE
  // @immaginia (creato qui; "immaginia" è riservato via API). Idempotente:
  // ON CONFLICT aggiorna → rilanciabile senza duplicati. Import dinamico dei
  // template: non pesa sul cold-start delle altre rotte API.
  .get("/seed-gallery", async (c) => {
    if (!hasSetupKey(c)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const { BUILTIN_TEMPLATES } = await import(
        "@/features/editor/data/builtin-templates"
      );
      await db.execute(sql`
        INSERT INTO "user" ("id", "name", "email", "handle")
        VALUES ('immaginia-official', 'Immaginia', 'gallery@immaginia.com', 'immaginia')
        ON CONFLICT ("id") DO UPDATE SET "name" = 'Immaginia', "handle" = 'immaginia'
      `);
      let seeded = 0;
      for (const tpl of BUILTIN_TEMPLATES) {
        await db.execute(sql`
          INSERT INTO "public_design"
            ("id", "projectId", "userId", "title", "thumbnailUrl", "json", "width", "height", "publishedAt")
          VALUES
            (${"pd-seed-" + tpl.id}, ${"seed-" + tpl.id}, 'immaginia-official',
             ${tpl.name}, ${tpl.thumbnailUrl}, ${tpl.json}, ${tpl.width}, ${tpl.height}, now())
          ON CONFLICT ("projectId") DO UPDATE SET
            "title" = EXCLUDED."title",
            "thumbnailUrl" = EXCLUDED."thumbnailUrl",
            "json" = EXCLUDED."json",
            "width" = EXCLUDED."width",
            "height" = EXCLUDED."height"
        `);
        seeded++;
      }
      return c.json({ ok: true, seeded, author: "immaginia" });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 300) }, 500);
    }
  })
  // ruolo dell'utente loggato — la usa il menu utente per decidere se
  // mostrare "Pannello di controllo". Mai 401: {role:null} se anonimo.
  .get("/me", async (c) => {
    const role = await roleOf(c);
    return c.json({ role });
  })
  // DIAGNOSI trasparente della PROPRIA sessione (nessun segreto altrui): chi
  // sono, che ruolo ho DAVVERO nel database, la chiave è valida? Serve a
  // capire al volo perché un'azione è bloccata (Marco 22/7).
  .get("/whoami", async (c) => {
    try {
      const auth = await authOf(c);
      const id = authUserId(auth);
      let email: string | null = null;
      let role: string | null = null;
      if (id) {
        const r: any = await db.execute(
          sql`SELECT lower("email") AS email, "role" AS role FROM "user" WHERE "id" = ${id} LIMIT 1`,
        );
        const row = (r?.rows ?? r ?? [])[0];
        email = row?.email ?? null;
        role = row?.role ?? null;
      }
      return c.json({ ok: true, loggedIn: Boolean(id), email, role, hasValidKey: hasSetupKey(c) });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) });
    }
  })
  // ── DIAGNOSI STORAGE R2 (Marco 23/7): round-trip VERO su R2 per capire perché
  // le miniature non finiscono nel bucket. Fa put→get→delete di un oggetto di
  // test e riporta OGNI passo + l'errore preciso se qualcosa fallisce. Riservato
  // (admin/chiave). NON espone chiavi: solo host dell'endpoint (già pubblico in
  // ogni URL R2) e nome bucket. È qui che l'errore R2 — altrimenti ingoiato dal
  // fallback silenzioso dell'autosave — diventa finalmente visibile.
  .get("/storage-health", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const { getStorage, readStorageEnv, isStorageConfigured } = await import(
      "@/lib/storage"
    );
    const env = readStorageEnv();
    const present = {
      endpoint: Boolean(env.endpoint?.trim()),
      region: Boolean(env.region?.trim()),
      bucket: Boolean(env.bucket?.trim()),
      accessKey: Boolean(env.accessKeyId?.trim()),
      secret: Boolean(env.secretAccessKey?.trim()),
      publicUrl: Boolean(env.publicUrl?.trim()),
    };
    let endpointHost: string | null = null;
    try {
      endpointHost = env.endpoint ? new URL(env.endpoint).host : null;
    } catch {}
    const base = {
      present,
      endpointHost,
      bucket: env.bucket ?? null,
      region: env.region ?? null,
    };
    if (!isStorageConfigured(env)) {
      return c.json({
        ok: false,
        configured: false,
        step: "config",
        error:
          "Env STORAGE_* incomplete: mancano una o più chiavi indispensabili (vedi 'present').",
        ...base,
      });
    }
    const storage = getStorage();
    const key = `_diagnostica/health-${Date.now()}.txt`;
    const payload = `immaginia storage health ${new Date().toISOString()}`;
    const steps: Record<string, string> = {};
    try {
      const t0 = Date.now();
      await storage.put(key, payload, { contentType: "text/plain" });
      steps.put = `ok (${Date.now() - t0}ms)`;
      const got = await storage.get(key);
      const text = got ? Buffer.from(got).toString("utf8") : null;
      steps.get = !got
        ? "null — scritto ma non rileggo l'oggetto"
        : text === payload
          ? "ok (contenuto combacia)"
          : "letto ma contenuto DIVERSO";
      await storage.delete(key);
      steps.delete = "ok";
      const roundTrip = got != null && text === payload;
      return c.json({
        ok: roundTrip,
        configured: true,
        provider: storage.name,
        keyTested: key,
        steps,
        message: roundTrip
          ? "Round-trip R2 riuscito: scrittura, rilettura e cancellazione OK. Lo storage funziona."
          : "Storage configurato ma il round-trip NON combacia: controlla permessi del token e nome bucket.",
        ...base,
      });
    } catch (e) {
      return c.json({
        ok: false,
        configured: true,
        provider: storage.name,
        keyTested: key,
        steps,
        error: e instanceof Error ? `${e.name}: ${e.message}` : String(e),
        ...base,
      });
    }
  })
  // AUTO-PROMOZIONE a superuser — SICURA, senza email nel codice:
  //   • va già essere admin (allow): un utente qualunque non può tentare;
  //   • se SUPERUSER_EMAIL è configurata, promuove SOLO chi ha quell'email
  //     (la decisione di CHI è capo sta nella config, non in una lista che
  //     scelgo io);
  //   • se NON è configurata, funziona come BOOTSTRAP: promuove l'admin
  //     richiedente SOLO finché nel sistema non esiste ancora ALCUN superuser,
  //     poi si chiude da sé (409 "already-set").
  .get("/claim-superuser", async (c) => {
    if (!(await allow(c))) return c.json({ ok: false, error: "Unauthorized" }, 401);
    const envOwners = (process.env.SUPERUSER_EMAIL ?? "")
      .toLowerCase()
      .split(/[,\s]+/)
      .filter(Boolean);
    try {
      const auth = await authOf(c);
      const id = authUserId(auth);
      if (!id) return c.json({ ok: false, error: "no-session" }, 401);
      const r: any = await db.execute(
        sql`SELECT lower("email") AS email FROM "user" WHERE "id" = ${id} LIMIT 1`,
      );
      const email = (r?.rows ?? r ?? [])[0]?.email as string | undefined;
      if (!email) return c.json({ ok: false, error: "not-found" }, 404);

      if (envOwners.length > 0) {
        // config esplicita: solo l'email indicata nell'ambiente
        if (!envOwners.includes(email)) {
          return c.json({ ok: false, error: "not-owner", email }, 403);
        }
      } else {
        // bootstrap: consentito solo finché il trono è vuoto
        const s: any = await db.execute(
          sql`SELECT count(*)::int AS n FROM "user" WHERE "role" = 'superuser'`,
        );
        const already = Number((s?.rows ?? s ?? [])[0]?.n ?? 0);
        if (already > 0) return c.json({ ok: false, error: "already-set" }, 409);
      }
      await db.execute(sql`UPDATE "user" SET "role" = 'superuser' WHERE "id" = ${id}`);
      return c.json({ ok: true, email, role: "superuser" });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  // Pubblicazione template dinamici: un admin trasforma un proprio progetto
  // già salvato in modello senza SQL, file o deploy. La chiave setup conserva
  // l'accesso operativo a qualunque progetto per emergenze/automazioni.
  .post(
    "/templates/:projectId",
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      const auth = await authOf(c);
      const userId = authUserId(auth);
      if (!userId && !hasSetupKey(c)) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const found = await db
        .select({
          id: projects.id,
          name: projects.name,
          thumbnailUrl: projects.thumbnailUrl,
        })
        .from(projects)
        .where(
          and(
            eq(projects.id, projectId),
            ...(userId ? [eq(projects.userId, userId)] : []),
          ),
        )
        .limit(1);
      const project = found[0];
      if (!project) return c.json({ error: "not-found" }, 404);
      if (!project.thumbnailUrl?.trim()) {
        return c.json({ error: "missing-thumbnail" }, 422);
      }
      const data = await db
        .update(projects)
        .set({ isTemplate: true, isPro: false, updatedAt: new Date() })
        .where(eq(projects.id, projectId))
        .returning({ id: projects.id, isTemplate: projects.isTemplate });
      if (userId) {
        await logActivity(userId, "template.publish", projectId, project.name);
      }
      return c.json({ data: data[0] });
    },
  )
  .delete(
    "/templates/:projectId",
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      const auth = await authOf(c);
      const userId = authUserId(auth);
      if (!userId && !hasSetupKey(c)) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const data = await db
        .update(projects)
        .set({ isTemplate: false, isPro: false, updatedAt: new Date() })
        .where(
          and(
            eq(projects.id, projectId),
            ...(userId ? [eq(projects.userId, userId)] : []),
          ),
        )
        .returning({
          id: projects.id,
          name: projects.name,
          isTemplate: projects.isTemplate,
        });
      if (!data[0]) return c.json({ error: "not-found" }, 404);
      if (userId) {
        await logActivity(userId, "template.unpublish", projectId, data[0].name);
      }
      return c.json({ data: data[0] });
    },
  )
  .get("/stats", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const one = async (q: Promise<{ n: number }[]>) => {
      try {
        const r = await q;
        return Number(r[0]?.n ?? 0);
      } catch {
        return null;
      }
    };
    try {
      await ensureProductAnalyticsTables();
    } catch {}
    const [nUsers, nProjects, nFeedback, nActivity, nProduct] = await Promise.all([
      one(db.select({ n: sql<number>`count(*)::int` }).from(users)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(projects)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(feedback)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(activityLog)),
      one(
        db
          .select({
            n: sql<number>`count(DISTINCT COALESCE(${productEvents.userId}, 'anon:' || ${productEvents.anonymousId}))::int`,
          })
          .from(productEvents)
          .where(sql`${productEvents.occurredAt} > now() - interval '7 days'`),
      ),
    ]);
    return c.json({
      ok: true,
      users: nUsers,
      projects: nProjects,
      feedback: nFeedback,
      activity: nActivity,
      product: nProduct,
    });
  })
  .get("/feedback", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      await ensureFeedbackRead();
      const r: any = await db.execute(sql`
        SELECT "id", "userId", "email", "message", "page",
               to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               to_char("readAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "readAt"
        FROM "feedback" ORDER BY "createdAt" DESC LIMIT 200
      `);
      return c.json({ ok: true, data: (r?.rows ?? r ?? []) as unknown[] });
    } catch {
      // fallback pre-migrazione: stessa risposta di prima, senza readAt
      try {
        const data = await db
          .select()
          .from(feedback)
          .orderBy(desc(feedback.createdAt))
          .limit(200);
        return c.json({ ok: true, data });
      } catch (e) {
        return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
      }
    }
  })
  // segna un feedback come LETTO (?on=0 per riportarlo «da leggere»).
  // Volutamente senza body JSON: immune per costruzione al bug
  // «getAuthUser dopo zValidator(json)» bonificato il 22/7.
  .post(
    "/feedback/:id/read",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const on = c.req.query("on") !== "0";
      try {
        await ensureFeedbackRead();
        const r: any = await db.execute(
          on
            ? sql`UPDATE "feedback" SET "readAt" = now() WHERE "id" = ${id} RETURNING "id"`
            : sql`UPDATE "feedback" SET "readAt" = NULL WHERE "id" = ${id} RETURNING "id"`,
        );
        if (!((r?.rows ?? r ?? []) as unknown[]).length) {
          return c.json({ error: "not-found" }, 404);
        }
        return c.json({ ok: true, id, read: on });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  .get("/activity", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const data = await db
        .select()
        .from(activityLog)
        .orderBy(desc(activityLog.createdAt))
        .limit(200);
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  .get("/projects/:id/preview", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    if (!id || id.length > 100) return c.json({ error: "invalid-id" }, 400);
    const project = await getAdminProjectPreview(id);
    if (!project) return c.json({ error: "not-found" }, 404);
    return c.json({ ok: true, project });
  })
  // ── ANALITICA (19/7): una rotta, 4 sezioni. SQL raw, try/catch per
  // blocco: se una colonna/tabella manca torna vuoto, il resto arriva. ──
  .get("/analytics", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const section = c.req.query("section") ?? "";
    const rows = async (q: any): Promise<any[]> => {
      try {
        const r: any = await db.execute(q);
        return (r?.rows ?? r ?? []) as any[];
      } catch {
        return [];
      }
    };

    if (section === "users") {
      const [list, perDay, projectList] = await Promise.all([
        rows(sql`
          SELECT u."id", u."name", u."email",
                 to_char(u."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
                 COALESCE(u."role", 'user') AS "role",
                 u."usage" AS "usage",
                 count(p."id")::int AS "projects"
          FROM "user" u
          LEFT JOIN "project" p ON p."userId" = u."id"
          GROUP BY u."id", u."name", u."email", u."createdAt", u."role", u."usage"
          ORDER BY "projects" DESC, u."email" ASC
          LIMIT 200
        `),
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "user"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        getAdminProjectCatalog(),
      ]);
      // fallback pre-migrazione (senza createdAt/role)
      const listSafe = list.length
        ? list
        : await rows(sql`
            SELECT u."id", u."name", u."email", NULL AS "createdAt",
                   'user' AS "role",
                   count(p."id")::int AS "projects"
            FROM "user" u
            LEFT JOIN "project" p ON p."userId" = u."id"
            GROUP BY u."id", u."name", u."email"
            ORDER BY "projects" DESC
            LIMIT 200
          `);
      return c.json({
        ok: true,
        list: attachProjectsToUsers(listSafe, projectList),
        perDay,
      });
    }

    if (section === "projects") {
      const [perDay, formats, topUsers, latest, catalog] = await Promise.all([
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "project"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        rows(sql`
          SELECT "width", "height", count(*)::int AS "n"
          FROM "project"
          GROUP BY "width", "height"
          ORDER BY "n" DESC
          LIMIT 10
        `),
        rows(sql`
          SELECT COALESCE(u."email", p."userId") AS "who", count(*)::int AS "n"
          FROM "project" p
          LEFT JOIN "user" u ON u."id" = p."userId"
          GROUP BY 1 ORDER BY "n" DESC
          LIMIT 10
        `),
        rows(sql`
          SELECT p."name", p."width", p."height",
                 to_char(p."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
                 COALESCE(u."email", p."userId") AS "who"
          FROM "project" p
          LEFT JOIN "user" u ON u."id" = p."userId"
          ORDER BY p."createdAt" DESC
          LIMIT 15
        `),
        getAdminProjectCatalog(),
      ]);
      return c.json({ ok: true, perDay, formats, topUsers, latest, catalog });
    }

    if (section === "feedback") {
      const [perDay, perPage] = await Promise.all([
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "feedback"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        rows(sql`
          SELECT COALESCE("page", '—') AS "page", count(*)::int AS "n"
          FROM "feedback"
          GROUP BY 1 ORDER BY "n" DESC
          LIMIT 10
        `),
      ]);
      return c.json({ ok: true, perDay, perPage });
    }

    if (section === "activity") {
      const [perAction, perDay, topUsers] = await Promise.all([
        rows(sql`
          SELECT "action", count(*)::int AS "n"
          FROM "activity_log"
          GROUP BY "action" ORDER BY "n" DESC
          LIMIT 20
        `),
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "activity_log"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        rows(sql`
          SELECT COALESCE(u."email", a."userId") AS "who", count(*)::int AS "n"
          FROM "activity_log" a
          LEFT JOIN "user" u ON u."id" = a."userId"
          GROUP BY 1 ORDER BY "n" DESC
          LIMIT 10
        `),
      ]);
      return c.json({ ok: true, perAction, perDay, topUsers });
    }

    if (section === "product") {
      return c.json(await getProductKpis());
    }

    return c.json({ error: "unknown section" }, 400);
  })
  // ── MODERAZIONE COMMENTI (20/7, Fase S3): coda dei commenti SEGNALATI.
  // Un commento appare qui appena riceve ≥1 segnalazione (comment_report).
  // reportCount = quante persone l'hanno segnalato. L'admin decide:
  //   • "delete"  → cancella il commento e le sue segnalazioni;
  //   • "dismiss" → tiene il commento, azzera le segnalazioni (falso allarme).
  // Resiliente: se le tabelle non sono migrate torna lista vuota, mai 500.
  .get("/reports", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const r: any = await db.execute(sql`
        SELECT c."id", c."text", c."designId",
               to_char(c."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               c."userId",
               u."name" AS "authorName", u."handle" AS "authorHandle",
               d."title" AS "designTitle",
               count(r."id")::int AS "reportCount",
               to_char(max(r."createdAt"), 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "lastReportAt"
        FROM "comment_report" r
        JOIN "design_comment" c ON c."id" = r."commentId"
        LEFT JOIN "user" u ON u."id" = c."userId"
        LEFT JOIN "public_design" d ON d."id" = c."designId"
        GROUP BY c."id", c."text", c."designId", c."createdAt", c."userId",
                 u."name", u."handle", d."title"
        ORDER BY "reportCount" DESC, "lastReportAt" DESC
        LIMIT 200
      `);
      const data = (r?.rows ?? r ?? []) as unknown[];
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  .post(
    "/reports/:commentId/resolve",
    zValidator("param", z.object({ commentId: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { commentId } = c.req.valid("param");
      const action = c.req.query("action") === "delete" ? "delete" : "dismiss";
      try {
        // in entrambi i casi le segnalazioni vengono chiuse
        await db.execute(
          sql`DELETE FROM "comment_report" WHERE "commentId" = ${commentId}`,
        );
        if (action === "delete") {
          await db.execute(
            sql`DELETE FROM "design_comment" WHERE "id" = ${commentId}`,
          );
        }
        return c.json({ ok: true, action });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // ── CAMBIO RUOLO (19/7): user ↔ admin. Il superuser è INTOCCABILE via
  // API (né degradabile né assegnabile): vive solo nel seed della migrate.
  // Ticketing: coda, dettaglio, presa in carico e risposta.
  .get("/tickets", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      await ensureSupportTables();
      const r: any = await db.execute(sql`
        SELECT t.*,
               u."name" AS "userName", u."email" AS "userEmail",
               a."name" AS "assigneeName",
               count(m."id")::int AS "messageCount"
        FROM "ticket" t
        LEFT JOIN "user" u ON u."id" = t."userId"
        LEFT JOIN "user" a ON a."id" = t."assigneeId"
        LEFT JOIN "ticket_message" m ON m."ticketId" = t."id"
        GROUP BY t."id", u."name", u."email", a."name"
        ORDER BY
          CASE t."status"
            WHEN 'aperto' THEN 0 WHEN 'in_lavorazione' THEN 1
            WHEN 'risolto' THEN 2 ELSE 3 END,
          CASE t."priority"
            WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END,
          t."updatedAt" DESC
        LIMIT 500
      `);
      return c.json({ ok: true, data: (r?.rows ?? r ?? []) as unknown[] });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  .get(
    "/tickets/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      try {
        await ensureSupportTables();
        const data = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        const messages = await db
          .select()
          .from(ticketMessages)
          .where(eq(ticketMessages.ticketId, id))
          .orderBy(asc(ticketMessages.createdAt));
        return c.json({ data: data[0], messages });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .patch(
    "/tickets/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        status: z.enum(["aperto", "in_lavorazione", "risolto", "chiuso"]).optional(),
        priority: z.enum(["bassa", "media", "alta"]).optional(),
        category: z.enum(["bug", "suggerimento", "segnalazione", "account", "altro"]).optional(),
        assigneeId: z.string().max(100).nullable().optional(),
        // Prototipo roadmap-da-ticket (Marco 23/7): l'admin promuove/rimuove un
        // ticket dalla roadmap pubblica e ne imposta lo stato mostrato.
        roadmapPublic: z.boolean().optional(),
        roadmapStatus: z
          .enum(["proposto", "in-arrivo", "fatto"])
          .nullable()
          .optional(),
      }),
    ),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const input = c.req.valid("json");
      try {
        await ensureSupportTables();
        const data = await db
          .update(tickets)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(tickets.id, id))
          .returning();
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        return c.json({ data: data[0] });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/tickets/:id/messages",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator("json", z.object({ text: z.string().trim().min(1).max(8_000) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const { text } = c.req.valid("json");
      try {
        await ensureSupportTables();
        const found = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
        const ticket = found[0];
        if (!ticket) return c.json({ error: "not-found" }, 404);

        let actorId: string | null = null;
        try {
          const auth = await authOf(c);
          actorId = authUserId(auth) ?? null;
        } catch {}
        const now = new Date();
        const data = await db
          .insert(ticketMessages)
          .values({ ticketId: id, authorId: actorId, fromAdmin: true, text, createdAt: now })
          .returning();
        await db
          .update(tickets)
          .set({
            status: ticket.status === "chiuso" ? "chiuso" : "in_lavorazione",
            assigneeId: ticket.assigneeId ?? actorId,
            updatedAt: now,
          })
          .where(eq(tickets.id, id));

        if (ticket.userId) {
          try {
            await db.execute(sql`
              INSERT INTO "notification"
                ("id", "userId", "type", "actorId", "targetId", "meta")
              VALUES (${crypto.randomUUID()}, ${ticket.userId}, 'support_reply',
                      ${actorId}, ${id}, ${ticket.subject})
            `);
          } catch {}
        }

        let recipient = ticket.email;
        if (!recipient && ticket.userId) {
          const owner = await db
            .select({ email: users.email })
            .from(users)
            .where(eq(users.id, ticket.userId))
            .limit(1);
          recipient = owner[0]?.email ?? null;
        }
        if (recipient) {
          const baseUrl =
            process.env.AUTH_URL ||
            process.env.NEXTAUTH_URL ||
            new URL(c.req.url).origin;
          void sendEmail({
            to: recipient,
            subject: `Immaginia — risposta: ${ticket.subject}`,
            text: `${text}\n\nApri il ticket: ${baseUrl}/support?ticket=${encodeURIComponent(id)}`,
          });
        }
        return c.json({ data: data[0] }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/set-role",
    zValidator(
      "json",
      z.object({
        userId: z.string().min(1).max(100),
        role: z.enum(["user", "admin"]),
      }),
    ),
    async (c) => {
      if (!(await allowSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { userId, role } = c.req.valid("json");
      try {
        // mai toccare un superuser
        const cur: any = await db.execute(
          sql`SELECT "role" FROM "user" WHERE "id" = ${userId} LIMIT 1`,
        );
        const curRows = (cur?.rows ?? cur ?? []) as any[];
        if (!curRows.length) return c.json({ error: "not found" }, 404);
        if (curRows[0]?.role === "superuser") {
          return c.json({ error: "superuser is untouchable" }, 403);
        }
        await db.execute(
          sql`UPDATE "user" SET "role" = ${role} WHERE "id" = ${userId}`,
        );
        return c.json({ ok: true, userId, role });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // ── CREA UTENTE (Marco 22/7): il super-admin aggiunge utenti a mano.
  //    Stessa logica del sign-up (bcrypt 12) ma riservata al superuser, con
  //    ruolo iniziale opzionale (user/admin, mai superuser). ──
  .post(
    "/users",
    zValidator(
      "json",
      z.object({
        name: z.string().trim().min(1).max(120),
        email: z.string().email().max(254),
        password: z.string().min(8).max(72),
        role: z.enum(["user", "admin"]).optional(),
      }),
    ),
    async (c) => {
      if (!(await allowSuper(c))) {
        // diagnosi precisa: sessione non vista ≠ ruolo insufficiente
        const auth = await authOf(c);
        const id = authUserId(auth);
        return c.json(
          { error: "Unauthorized", reason: id ? "not-superuser" : "no-session" },
          401,
        );
      }
      const { name, email: rawEmail, password, role } = c.req.valid("json");
      const email = rawEmail.trim().toLowerCase();
      try {
        const exists = await db
          .select({ id: users.id })
          .from(users)
          .where(sql`lower(${users.email}) = ${email}`)
          .limit(1);
        if (exists[0]) return c.json({ error: "email-in-use" }, 409);
        const hashed = await bcrypt.hash(password, 12);
        const created = await db
          .insert(users)
          .values({ email, name: name.trim(), password: hashed })
          .returning({ id: users.id });
        const id = created[0]?.id;
        // ruolo iniziale (colonna raw "role"): solo user→admin
        if (id && role && role !== "user") {
          await db.execute(sql`UPDATE "user" SET "role" = ${role} WHERE "id" = ${id}`);
        }
        return c.json({ ok: true, id, email, role: role ?? "user" }, 201);
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // ── GESTIONE TEMPLATE (Marco 22/7): verifica/rinomina/riassegna/cancella,
  //    su template di QUALUNQUE proprietario (a differenza di /templates/:id,
  //    queste rotte NON filtrano per l'utente in sessione). ──
  .get("/manage-templates", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const r: any = await db.execute(sql`
        SELECT p."id", p."name", p."thumbnailUrl" AS "thumbnailUrl",
               p."width", p."height", p."isPro" AS "isPro", p."userId" AS "userId",
               u."email" AS "ownerEmail", u."name" AS "ownerName",
               to_char(p."updatedAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt"
        FROM "project" p
        LEFT JOIN "user" u ON u."id" = p."userId"
        WHERE p."isTemplate" = true AND p."deletedAt" IS NULL
        ORDER BY p."updatedAt" DESC
        LIMIT 300
      `);
      const list = (r?.rows ?? r ?? []) as any[];
      return c.json({ ok: true, list });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200), list: [] });
    }
  })
  // elenco compatto (id + email) per la tendina "assegna a"
  .get("/users-list", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const r: any = await db.execute(sql`
        SELECT "id", "email", "name" FROM "user" ORDER BY "email" ASC LIMIT 500
      `);
      const list = (r?.rows ?? r ?? []) as any[];
      return c.json({ ok: true, list });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200), list: [] });
    }
  })
  // rinomina e/o riassegna il proprietario di un template
  .patch(
    "/manage-templates/:projectId",
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        name: z.string().trim().min(1).max(200).optional(),
        userId: z.string().min(1).max(100).optional(),
      }),
    ),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      const { name, userId } = c.req.valid("json");
      if (!name && !userId) return c.json({ error: "nothing-to-update" }, 400);
      try {
        // riassegnare l'owner è azione forte → solo superuser/chiave
        if (userId && !(await allowSuper(c))) {
          return c.json({ error: "reassign-forbidden" }, 403);
        }
        if (userId) {
          const u = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);
          if (!u[0]) return c.json({ error: "target-user-not-found" }, 404);
        }
        const patch: Record<string, unknown> = { updatedAt: new Date() };
        if (name) patch.name = name;
        if (userId) patch.userId = userId;
        const data = await db
          .update(projects)
          .set(patch)
          .where(and(eq(projects.id, projectId), eq(projects.isTemplate, true)))
          .returning({ id: projects.id, name: projects.name, userId: projects.userId });
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        return c.json({ ok: true, data: data[0] });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // cancella: ?mode=unpublish (toglie da template, il progetto resta all'owner)
  // oppure ?mode=purge (soft-delete: sparisce ovunque; solo superuser)
  .delete(
    "/manage-templates/:projectId",
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      const mode = c.req.query("mode") === "purge" ? "purge" : "unpublish";
      try {
        if (mode === "purge" && !(await allowSuper(c))) {
          return c.json({ error: "purge-forbidden" }, 403);
        }
        const patch: Record<string, unknown> =
          mode === "purge"
            ? { deletedAt: new Date(), isTemplate: false, updatedAt: new Date() }
            : { isTemplate: false, updatedAt: new Date() };
        const data = await db
          .update(projects)
          .set(patch)
          .where(eq(projects.id, projectId))
          .returning({ id: projects.id, name: projects.name });
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        return c.json({ ok: true, mode, data: data[0] });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  );

export default app;
