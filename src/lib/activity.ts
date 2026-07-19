import { db } from "@/db/drizzle";
import { activityLog } from "@/db/schema";

// ─────────────────────────────────────────────────────────────────────────────
// LOG ATTIVITÀ (Marco 18-19/7: "tieni traccia di chi fa cosa, con orario").
// Best-effort consapevole: se la tabella non esiste ancora o il DB non
// risponde, l'azione dell'utente NON deve fallire — il log si perde in
// silenzio. La tabella si crea con GET /api/admin/migrate (idempotente).
// Azioni usate: project.create · project.rename · project.duplicate ·
// project.delete — mostrate nella dashboard, sezione "Attività recente".
// ─────────────────────────────────────────────────────────────────────────────

export const logActivity = async (
  userId: string,
  action: string,
  targetId?: string,
  meta?: string,
) => {
  try {
    await db.insert(activityLog).values({
      userId,
      action,
      targetId: targetId ?? null,
      meta: meta ? meta.slice(0, 300) : null,
      createdAt: new Date(),
    });
  } catch {
    // tabella assente o DB momentaneamente giù: mai bloccare l'azione vera
  }
};
