// ─────────────────────────────────────────────────────────────────────────────
// NOTE DI PROGETTO (Marco 19/7): "le note servono per scrivere informazioni
// importanti esterne — es: il cliente ha detto che vuole vederlo quadrato,
// il cliente vuole un'altra immagine di sfondo". Taccuino del progetto:
// testo + data, salvato nel DB, mai sul foglio né negli export.
// Privacy: ogni query filtra per userId → leggi/scrivi/cancelli SOLO le
// tue note. Se la tabella non esiste ancora (migrate v4 non applicata):
// GET → lista vuota; POST/PATCH/DELETE → 503 con messaggio pulito.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { projectNotes } from "@/db/schema";

const app = new Hono()
  .get(
    "/",
    verifyAuth(),
    zValidator("query", z.object({ projectId: z.string().min(1).max(100) })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("query");
      try {
        const data = await db
          .select()
          .from(projectNotes)
          .where(
            and(
              eq(projectNotes.userId, auth.token.id),
              eq(projectNotes.projectId, projectId),
            ),
          )
          .orderBy(desc(projectNotes.createdAt))
          .limit(100);
        return c.json({ data });
      } catch {
        return c.json({ data: [] }); // tabella non ancora migrata
      }
    },
  )
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        projectId: z.string().min(1).max(100),
        text: z.string().min(1).max(2000),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, text } = c.req.valid("json");
      try {
        const data = await db
          .insert(projectNotes)
          .values({
            projectId,
            userId: auth.token.id,
            text: text.trim(),
            createdAt: new Date(),
            updatedAt: new Date(),
          })
          .returning();
        return c.json({ data: data[0] });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .patch(
    "/:id",
    verifyAuth(),
    zValidator("json", z.object({ text: z.string().min(1).max(2000) })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      const id = c.req.param("id");
      const { text } = c.req.valid("json");
      try {
        const data = await db
          .update(projectNotes)
          .set({ text: text.trim(), updatedAt: new Date() })
          .where(
            and(eq(projectNotes.id, id), eq(projectNotes.userId, auth.token.id)),
          )
          .returning();
        if (!data.length) return c.json({ error: "not found" }, 404);
        return c.json({ data: data[0] });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .delete("/:id", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    try {
      const data = await db
        .delete(projectNotes)
        .where(
          and(eq(projectNotes.id, id), eq(projectNotes.userId, auth.token.id)),
        )
        .returning();
      if (!data.length) return c.json({ error: "not found" }, 404);
      return c.json({ data: { id } });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  });

export default app;
