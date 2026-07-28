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
import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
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
import { describeRateLimitStore } from "@/lib/rate-limit-store";
import { getAbuseQueue, recordAbuseReview } from "@/lib/server/abuse-queue";
import {
  getPageContentHistory,
  getPublishedPageContent,
  savePageContent,
} from "@/lib/server/page-content-store";
import {
  EDITABLE_PAGES,
  isEditablePage,
  sanitizePageContent,
} from "@/lib/page-content";
import {
  MIGRATED_TABLES,
  runAdminMigrations,
} from "@/lib/server/admin-migrations";
import { getProductKpis } from "@/lib/server/product-kpis";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";
import {
  attachProjectsToUsers,
  getAdminProjectCatalog,
  getAdminProjectPreview,
  getAdminProjectThumbnail,
} from "@/lib/server/admin-project-catalog";
import {
  adminAuthUserId as authUserId,
  allowAdminRead as allow,
  allowAdminSuper as allowSuper,
  getAdminAuth as authOf,
  getAdminRole as roleOf,
  hasAdminSetupKey as hasSetupKey,
  type AdminVariables,
} from "@/lib/server/admin-auth";

// Identità dalla cache del middleware (catturata a body intatto). Il
// fallback diretto resta per sicurezza, ma senza mai propagare l'eccezione.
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
const app = new Hono<{ Variables: AdminVariables }>()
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
    // Chiave OPPURE superuser (26/7): su Vercel la chiave è «Sensitive» e non
    // rileggibile, e bloccava l'unica persona autorizzata. Resta la via di
    // bootstrap, quando nessun ruolo esiste ancora. Perché: ROADMAP 26/7.
    if (!(await allowSuper(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      await runAdminMigrations();
      return c.json({ ok: true, tables: [...MIGRATED_TABLES] });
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
    // Quali env sono davvero indispensabili (isStorageConfigured) e quali no.
    // Senza questa distinzione il pannello mostrava STORAGE_PUBLIC_URL con la
    // croce accanto a "chiavi indispensabili", facendo sembrare bloccante una
    // variabile facoltativa (segnalato da Marco il 24/7).
    const REQUIRED = ["endpoint", "bucket", "accessKey", "secret", "publicUrl"] as const;
    const missingRequired = REQUIRED.filter((name) => !present[name]);
    const base = {
      present,
      required: REQUIRED,
      // `publicUrl` NON e' piu' opzionale (28/7): senza, le immagini vengono
      // spostate su R2 e nel progetto finisce l'endpoint API, che risponde 401
      // a chi non firma la richiesta — cioe' il browser. Il pannello deve
      // mostrarla fra le OBBLIGATORIE, altrimenti dice che va tutto bene
      // mentre le immagini dei progetti non si aprono.
      optional: ["region"],
      missingRequired,
      endpointHost,
      bucket: env.bucket ?? null,
      region: env.region ?? null,
    };
    if (!isStorageConfigured(env)) {
      const names = missingRequired
        .map((name) =>
          name === "accessKey"
            ? "STORAGE_ACCESS_KEY"
            : name === "secret"
            ? "STORAGE_SECRET_KEY"
            : `STORAGE_${name.toUpperCase()}`,
        )
        .join(", ");
      // `pending`: previsto, non guasto — un rosso su uno stato normale
      // insegna a ignorare i rossi (26/7).
      return c.json({
        ok: false,
        configured: false,
        pending: true,
        step: "config",
        error: `Storage non ancora configurato: manca ${names}. È previsto — le miniature restano nel database. Questa variabile conterrà il segreto di SeaweedFS al cutover sul VPS.`,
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
  .get("/projects/:id/thumbnail", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    if (!id || id.length > 100) return c.json({ error: "invalid-id" }, 400);
    const thumbnail = await getAdminProjectThumbnail(id);
    if (!thumbnail) return c.json({ error: "not-found" }, 404);
    if (/^https?:\/\//i.test(thumbnail)) return c.redirect(thumbnail, 302);
    if (thumbnail.startsWith("/")) {
      return c.redirect(new URL(thumbnail, c.req.url).toString(), 302);
    }
    const match = thumbnail.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/,
    );
    if (!match) return c.json({ error: "invalid-thumbnail" }, 422);
    return new Response(Buffer.from(match[2].replace(/\s/g, ""), "base64"), {
      headers: {
        "Content-Type": match[1],
        "Cache-Control": "private, max-age=300",
      },
    });
  })
  // ── ANALITICA (19/7): una rotta, 4 sezioni. SQL raw, try/catch per
  // blocco: se una colonna/tabella manca torna vuoto, il resto arriva. ──
  .get("/analytics", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const section = c.req.query("section") ?? "";
    // Lettura tollerante: se una colonna/tabella manca, la sezione torna
    // vuota e le altre arrivano lo stesso. Generica, così chi conosce la
    // forma della propria query non perde il tipo.
    const rows = async <T = SqlRow>(q: SQL): Promise<T[]> => {
      try {
        return rowsOf<T>(await db.execute(q));
      } catch {
        return [];
      }
    };

    if (section === "users") {
      const [list, perDay, projectList] = await Promise.all([
        rows<{ id: string }>(sql`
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
        : await rows<{ id: string }>(sql`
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
  // ── NOTIFICA TICKET (richiesta Marco 24/7): quanti ticket aspettano una
  // risposta, adesso. Rotta minuscola apposta: il badge la interroga ogni
  // minuto, quindi deve costare due COUNT e nulla più — niente join, niente
  // elenco. Resiliente: tabella non migrata → zeri, mai un 500 che farebbe
  // sparire il badge. ──
  .get("/tickets/count", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      await ensureSupportTables();
      const result = await db.execute(sql`
        SELECT
          count(*) FILTER (WHERE "status" = 'aperto')::int AS "open",
          count(*) FILTER (WHERE "status" = 'in_lavorazione')::int AS "working",
          count(*) FILTER (
            WHERE "status" = 'aperto' AND "priority" = 'alta'
          )::int AS "urgent"
        FROM "ticket"
      `);
      const row = rowsOf(result)[0] ?? {};
      return c.json({
        ok: true,
        open: Number(row.open ?? 0),
        working: Number(row.working ?? 0),
        urgent: Number(row.urgent ?? 0),
      });
    } catch {
      return c.json({ ok: false, open: 0, working: 0, urgent: 0 });
    }
  })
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
        const curRows = rowsOf(
          await db.execute(
            sql`SELECT "role" FROM "user" WHERE "id" = ${userId} LIMIT 1`,
          ),
        );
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
      const list = rowsOf(r);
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
      const list = rowsOf(r);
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
  )
  // ── ANTIFRODE (blocco 3, 24/7): coda di revisione + diagnostica del
  // limitatore. Sola lettura: nessun account viene toccato da qui. ──
  .get("/abuse", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const queue = await getAbuseQueue();
    return c.json({ ...queue, rateLimit: describeRateLimitStore() });
  })
  // Decisione umana su un account segnalato. "false-positive" alza l'asticella
  // per quell'account nelle valutazioni successive; "confirmed" la conferma.
  .post(
    "/abuse/review",
    zValidator(
      "json",
      z.object({
        userId: z.string().min(1).max(80),
        outcome: z.enum(["confirmed", "false-positive"]),
        note: z.string().trim().max(500).optional(),
      }),
    ),
    async (c) => {
      if (!(await allowSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { userId, outcome, note } = c.req.valid("json");
      const reviewerId = authUserId(await authOf(c));
      const saved = await recordAbuseReview({
        userId,
        outcome,
        note: note ?? null,
        reviewerId: reviewerId ?? null,
      });
      if (!saved) {
        return c.json({ ok: false, error: "coda non ancora migrata" }, 503);
      }
      await logActivity(reviewerId ?? "admin", "abuse_review", userId, outcome);
      return c.json({ ok: true, outcome });
    },
  )
  // ── PAGINE DEL SITO (25/7): contenuti a blocchi + tema, MAI markup libero.
  // Il perché della scelta è in lib/page-content.ts. Sola lettura per admin,
  // scrittura solo superuser. ──
  .get("/pages/:page", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const page = c.req.param("page");
    if (!isEditablePage(page)) return c.json({ error: "unknown page" }, 400);
    const [content, history] = await Promise.all([
      getPublishedPageContent(page),
      getPageContentHistory(page),
    ]);
    return c.json({
      ok: true,
      page,
      label: EDITABLE_PAGES[page].label,
      path: EDITABLE_PAGES[page].path,
      pages: Object.entries(EDITABLE_PAGES).map(([key, value]) => ({
        key,
        ...value,
      })),
      // `null` = la pagina usa i suoi testi predefiniti: il pannello lo dice.
      content,
      history: history.map((version) => ({
        id: version.id,
        createdAt: version.createdAt,
        blocks: version.content.blocks.length,
      })),
    });
  })
  .post(
    "/pages/:page",
    zValidator("json", z.object({ content: z.unknown() })),
    async (c) => {
      if (!(await allowSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const page = c.req.param("page");
      if (!isEditablePage(page)) return c.json({ error: "unknown page" }, 400);
      const authorId = authUserId(await authOf(c)) ?? null;
      const result = await savePageContent({
        page,
        content: c.req.valid("json").content,
        authorId,
      });
      if (!result.ok) return c.json({ ok: false, error: result.error }, 503);
      await logActivity(authorId ?? "admin", "page_content_publish", page);
      // Restituisce il contenuto ripulito: il pannello vede subito che cosa è
      // stato davvero salvato, invece di credere di aver salvato altro.
      return c.json({
        ok: true,
        content: sanitizePageContent(c.req.valid("json").content),
      });
    },
  );

export default app;
