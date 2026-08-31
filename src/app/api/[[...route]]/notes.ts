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
import { getProjectName } from "@/lib/server/project-team";
import {
  destinatariNota,
  notificaNotaDiProgetto,
} from "@/lib/server/notifica-note";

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
<<<<<<< HEAD
        // ── VOCE 170: la nota avvisa gli ALTRI collaboratori del progetto ──
        // Progetto condiviso = c'è un team: una nota è un messaggio fra
        // persone, e se nessuno lo avvisa si scopre per caso. Mai per chi ha
        // scritto (getStageRecipients esclude l'autore; progetto solitario →
        // nessun destinatario, nessuna notifica). Non blocca la risposta.
        void notificaCollaboratori(
          projectId,
          auth.token.id,
          text.trim(),
        ).catch(() => {});
=======
        // VOCE 170 — in un progetto condiviso la nota riguarda tutti: un
        // avviso in campanella per ogni altro collaboratore, mai per chi
        // l'ha scritta. Progetto solitario = nessun destinatario = nulla.
        // L'avviso non fa mai fallire il salvataggio: è un di più.
        try {
          const [titolo, destinatari] = await Promise.all([
            getProjectName(projectId),
            destinatariNota(projectId, auth.token.id),
          ]);
          await notificaNotaDiProgetto({
            projectId,
            actorId: auth.token.id,
            testo: text,
            titolo,
            destinatari,
          });
        } catch {
          /* la campanella non spegne il taccuino */
        }
>>>>>>> origin/voce-245-stili
        return c.json({ data: data[0] });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )

  /** Le notifiche per gli altri collaboratori: fuori dalla risposta, mai
   * lancianti. Un errore qui non nega la nota già salvata. */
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

async function notificaCollaboratori(
  projectId: string,
  autore: string,
  testo: string,
): Promise<void> {
  try {
    const { getStageRecipients } = await import("@/lib/server/project-team");
    const { notify } = await import("@/lib/server/social-graph");
    const destinatari = await getStageRecipients(projectId, autore);
    for (const persona of destinatari) {
      await notify({
        userId: persona.id,
        type: "project_note",
        actorId: autore,
        targetId: projectId,
        meta: primi80(testo),
      });
    }
  } catch {
    /* l'avviso è un di più: la nota è già salvata */
  }
}

/** Le prime 80 caratteri della nota (il capitolato della 170): nel messaggio
 * della campanella non finisce mai la nota intera. */
export const primi80 = (testo: string): string =>
  testo.trim().replace(/\s+/g, " ").slice(0, 80);