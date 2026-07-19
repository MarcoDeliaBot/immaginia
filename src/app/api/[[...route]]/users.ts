import { z } from "zod";
import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";
import { sendResetEmail } from "@/lib/send-email";
import {
  createResetToken,
  peekEmail,
  verifyResetToken,
} from "@/lib/reset-token";

const app = new Hono()
  // ── Recupero password: invia il link di reset via email ──
  .post(
    "/forgot-password",
    zValidator("json", z.object({ email: z.string().email() })),
    async (c) => {
      const { email } = c.req.valid("json");

      const query = await db
        .select()
        .from(users)
        .where(eq(users.email, email));
      const user = query[0];

      // Risposta identica se l'utente non esiste o è solo-OAuth:
      // mai rivelare quali email sono registrate.
      if (!user?.password) {
        return c.json({ data: { sent: true } });
      }

      const token = createResetToken(email, user.password);
      // Base URL del link di reset (18/7: Immaginia vive su immaginia.com).
      // Priorità: env esplicita → ORIGINE REALE della richiesta (host header,
      // quindi sempre il dominio da cui l'utente ha chiesto il reset, che sia
      // www.immaginia.com o l'anteprima Vercel) → dominio di produzione.
      const reqOrigin = (() => {
        try {
          return new URL(c.req.url).origin;
        } catch {
          return "";
        }
      })();
      const base =
        process.env.NEXTAUTH_URL ||
        (reqOrigin && !reqOrigin.includes("localhost") ? reqOrigin : "") ||
        "https://www.immaginia.com";
      const link = `${base}/reset-password?token=${encodeURIComponent(token)}`;

      const sent = await sendResetEmail(email, link);
      if (!sent) {
        // servizio email non ancora configurato (manca RESEND_API_KEY)
        return c.json({ data: { sent: false, reason: "not-configured" } });
      }

      return c.json({ data: { sent: true } });
    },
  )
  // ── Recupero password: applica la nuova password dal link ──
  .post(
    "/reset-password",
    zValidator(
      "json",
      z.object({
        token: z.string().min(10),
        password: z.string().min(3).max(20),
      }),
    ),
    async (c) => {
      const { token, password } = c.req.valid("json");

      const email = peekEmail(token);
      if (!email) {
        return c.json({ error: "invalid" }, 400);
      }

      const query = await db
        .select()
        .from(users)
        .where(eq(users.email, email));
      const user = query[0];
      if (!user?.password) {
        return c.json({ error: "invalid" }, 400);
      }

      // verifica firma + scadenza contro l'hash ATTUALE (monouso)
      const verified = verifyResetToken(token, user.password);
      if (!verified) {
        return c.json({ error: "invalid" }, 400);
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      await db
        .update(users)
        .set({ password: hashedPassword })
        .where(eq(users.email, verified));

      return c.json({ data: { ok: true } });
    },
  )
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        name: z.string(),
        email: z.string().email(),
        password: z.string().min(3).max(20),
      })
    ),
    async (c) => {
      const { name, email, password } = c.req.valid("json");

      const hashedPassword = await bcrypt.hash(password, 12);

      const query = await db
        .select()
        .from(users)
        .where(eq(users.email, email));

      if (query[0]) {
        return c.json({ error: "Email already in use" }, 400);
      }

      await db.insert(users).values({
        email,
        name,
        password: hashedPassword,
      });
      
      return c.json(null, 200);
    },
  );


// ─────────────────────────────────────────────────────────────────────────────
// PROFILO (Marco 19/7): GET/PATCH /api/users/me — nome, "per cosa usi
// Immaginia" (colonna usage, migrate v5, FUORI dallo schema drizzle come
// role/createdAt: si legge/scrive solo via SQL raw così il login non
// dipende mai da colonne nuove) e avatar (dataURL ridimensionato client-side
// a 256px, ~20-40KB nel campo image).
// ─────────────────────────────────────────────────────────────────────────────
const meApp = new Hono()
  .get("/me", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    const id = auth.token?.id;
    if (!id) return c.json({ error: "Unauthorized" }, 401);
    try {
      const rows = await db
        .select({ name: users.name, email: users.email, image: users.image })
        .from(users)
        .where(eq(users.id, id));
      if (!rows.length) return c.json({ error: "not found" }, 404);
      let usage: string | null = null;
      try {
        const r: any = await db.execute(
          sql`SELECT "usage" FROM "user" WHERE "id" = ${id} LIMIT 1`,
        );
        usage = ((r?.rows ?? r ?? []) as any[])[0]?.usage ?? null;
      } catch {} // colonna non ancora migrata
      return c.json({ data: { ...rows[0], usage } });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  })
  .patch(
    "/me",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        name: z.string().min(1).max(120).optional(),
        usage: z
          .enum(["small-business", "student", "teacher", "big-company", "nonprofit", "personal", ""])
          .optional(),
        // avatar: SOLO data-URL jpeg/png/webp, max ~120KB (256px bastano)
        image: z
          .string()
          .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
          .max(160_000)
          .optional()
          .or(z.literal("")),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      const id = auth.token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { name, usage, image } = c.req.valid("json");
      try {
        const patch: Record<string, unknown> = {};
        if (name !== undefined) patch.name = name.trim();
        if (image !== undefined) patch.image = image || null;
        if (Object.keys(patch).length) {
          await db.update(users).set(patch).where(eq(users.id, id));
        }
        if (usage !== undefined) {
          try {
            await db.execute(
              sql`UPDATE "user" SET "usage" = ${usage || null} WHERE "id" = ${id}`,
            );
          } catch {} // colonna non ancora migrata: il resto salva comunque
        }
        return c.json({ ok: true });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

app.route("/", meApp);

export default app;
