// ─────────────────────────────────────────────────────────────────────────────
// FABBRICA TEMPLATE (22/7) — POST /api/templates/ingest
// L'endpoint che permette a n8n (self-hosted, in casa) di sfornare template
// in automatico: trend → prompt → JSON → ingest. Autenticazione:
//   1. header X-Admin-Key = ADMIN_SETUP_KEY (il canale per n8n), oppure
//   2. sessione di un utente con ruolo superuser.
// Il proprietario del template è il superuser (o l'utente indicato in
// ownerEmail). Con upsertByName=true un template con lo stesso nome viene
// AGGIORNATO invece di duplicato (idempotenza per i retry di n8n).
// NOTA bug-class 22/7: l'identità va catturata PRIMA che zValidator consumi
// il body → middleware .use("*") in testa, mai getAuthUser nei handler.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getAuthUser } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { projects, users } from "@/db/schema";
import { miniaturaAccettabile, spiegaMiniatura } from "@/lib/miniatura";

const hasSetupKey = (c: any): boolean => {
  const expected = process.env.ADMIN_SETUP_KEY?.trim();
  const provided = c.req.header("x-admin-key")?.trim();
  return Boolean(expected && provided && provided === expected);
};

const authOf = (c: any) => c.get("authUser") ?? null;

const isSuperuser = async (c: any): Promise<boolean> => {
  try {
    const id = (authOf(c) as any)?.token?.id;
    if (!id) return false;
    const r: any = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    return ((r?.rows ?? r ?? []) as any[])[0]?.role === "superuser";
  } catch {
    return false;
  }
};

const IngestSchema = z.object({
  name: z.string().trim().min(1).max(200),
  width: z.number().int().min(50).max(8000),
  height: z.number().int().min(50).max(8000),
  json: z.string().min(2).max(3_000_000),
  thumbnailUrl: z.string().max(4_000_000).optional(),
  isPro: z.boolean().optional(),
  ownerEmail: z.string().email().max(254).optional(),
  upsertByName: z.boolean().optional(),
});

const app = new Hono()
  // identità catturata a body intatto (vedi nota in testa al file)
  .use("*", async (c, next) => {
    let auth: unknown = null;
    try {
      auth = await getAuthUser(c);
    } catch {
      auth = null;
    }
    (c as any).set("authUser", auth);
    await next();
  })
  .post("/ingest", zValidator("json", IngestSchema), async (c) => {
    if (!hasSetupKey(c) && !(await isSuperuser(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const body = c.req.valid("json");

    // la miniatura è ciò che l'utente vede nelle gallerie: o è un'immagine
    // valida (data-URL o https) o niente — mai stringhe arbitrarie nel DB
    // ⚠️ VOCE 193 (20/8): la regola sta in `@/lib/miniatura`, un posto solo.
    // Qui c'era la stessa espressione scritta a mano, e ce n'erano altre due
    // COPIE nelle due strade che leggono: tre copie della stessa regola, che si
    // tenevano allineate a mano. Fra loro non erano nemmeno d'accordo — chi
    // legge accetta anche i GIF, chi scriveva no.
    if (body.thumbnailUrl) {
      const esitoMiniatura = miniaturaAccettabile(body.thumbnailUrl);
      if (!esitoMiniatura.ok) {
        return c.json(
          {
            error: "invalid-thumbnail",
            motivo: esitoMiniatura.motivo,
            spiegazione: spiegaMiniatura(esitoMiniatura.motivo),
          },
          422,
        );
      }
    }

    // il JSON del progetto deve almeno essere JSON valido
    try {
      JSON.parse(body.json);
    } catch {
      return c.json({ error: "invalid-json" }, 422);
    }

    try {
      // proprietario: ownerEmail esplicita, altrimenti il superuser
      let ownerId: string | undefined;
      if (body.ownerEmail) {
        const r = await db
          .select({ id: users.id })
          .from(users)
          .where(sql`lower(${users.email}) = ${body.ownerEmail.trim().toLowerCase()}`)
          .limit(1);
        ownerId = r[0]?.id;
        if (!ownerId) return c.json({ error: "owner-not-found" }, 422);
      } else {
        const r: any = await db.execute(
          sql`SELECT "id" FROM "user" WHERE "role" = 'superuser' LIMIT 1`,
        );
        ownerId = ((r?.rows ?? r ?? []) as any[])[0]?.id;
        if (!ownerId) return c.json({ error: "no-superuser-owner" }, 422);
      }

      // idempotenza per i retry di n8n: stesso nome → aggiorna, non duplicare
      if (body.upsertByName) {
        const existing = await db
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.name, body.name),
              eq(projects.isTemplate, true),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);
        if (existing[0]) {
          await db
            .update(projects)
            .set({
              json: body.json,
              width: body.width,
              height: body.height,
              ...(body.thumbnailUrl ? { thumbnailUrl: body.thumbnailUrl } : {}),
              isPro: body.isPro ?? false,
              updatedAt: new Date(),
            })
            .where(eq(projects.id, existing[0].id));
          return c.json({ ok: true, id: existing[0].id, name: body.name, updated: true });
        }
      }

      const inserted = await db
        .insert(projects)
        .values({
          name: body.name,
          userId: ownerId,
          json: body.json,
          width: body.width,
          height: body.height,
          thumbnailUrl: body.thumbnailUrl ?? null,
          isTemplate: true,
          isPro: body.isPro ?? false,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning({ id: projects.id });
      const id = inserted[0]?.id;
      if (!id) return c.json({ error: "unavailable" }, 503);
      return c.json(
        {
          ok: true,
          id,
          name: body.name,
          updated: false,
          ...(body.thumbnailUrl ? {} : { warning: "no-thumbnail" }),
        },
        201,
      );
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  // ── LA SEMINA DEI BUILT-IN (voce 192) e LA RIPARAZIONE DELLE MINIATURE DEL
  // SEED (voce 191). Stessa autenticazione della fabbrica qui sopra: chiave di
  // setup o superuser. Il lavoro sui dati sta in `lib/server/templates-semina`
  // (import dinamico: non pesa sul cold-start delle altre rotte); qui resta il
  // permesso, che è la sola cosa che una rotta deve sapere. POST, non GET:
  // scrivono — anche se in modo idempotente e rilanciabile.
  .post("/seed-builtins", async (c) => {
    if (!hasSetupKey(c) && !(await isSuperuser(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const { seminaBuiltins } = await import("@/lib/server/templates-semina");
      return c.json({ ok: true, ...(await seminaBuiltins()) });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 300) }, 500);
    }
  })
  .post("/ripara-miniature-seed", async (c) => {
    if (!hasSetupKey(c) && !(await isSuperuser(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const parametroIds = c.req.query("ids");
    let ids: string[] = [];
    if (parametroIds !== undefined) {
      ids = [...new Set(parametroIds.split(",").map((id) => id.trim()))];
      const uuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (
        ids.length === 0 ||
        ids.length > 50 ||
        ids.some((id) => !uuid.test(id))
      ) {
        return c.json(
          { error: "invalid-ids", spiegazione: "ids deve contenere da 1 a 50 UUID separati da virgole" },
          422,
        );
      }
    }
    try {
      const { riparaMiniatureSeed } = await import(
        "@/lib/server/templates-semina"
      );
      return c.json({ ok: true, ...(await riparaMiniatureSeed(ids)) });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 300) }, 500);
    }
  });

export default app;
