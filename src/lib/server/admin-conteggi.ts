// ─────────────────────────────────────────────────────────────────────────────
// I NUMERI IN CIMA AL PANNELLO (2/8).
//
// Usciti da `admin.ts` per la solita ragione — quel file ha un tetto bloccante
// sulle righe e le rotte del voto sulla roadmap (voce 8) l'hanno sfondato.
// Settima estrazione: si sposta, non si alza.
//
// ── PERCHÉ OGNI CONTEGGIO PUÒ VALERE `null` ──
// `null` non è zero. Zero vuol dire «non ce n'è nessuno», `null` vuol dire
// «non sono riuscito a contarli»: una tabella non ancora migrata, il database
// che non risponde. Mostrare `0` al posto di `null` farebbe leggere al
// proprietario «hai zero utenti» in un giorno in cui ne ha trecento — ed è il
// tipo di bugia che non dà nessun errore.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { activityLog, feedback, productEvents, projects, users } from "@/db/schema";

export interface ConteggiAdmin {
  users: number | null;
  projects: number | null;
  feedback: number | null;
  activity: number | null;
  product: number | null;
}

const uno = async (q: Promise<{ n: number }[]>): Promise<number | null> => {
  try {
    const r = await q;
    return Number(r[0]?.n ?? 0);
  } catch {
    return null;
  }
};

export const conteggiAdmin = async (): Promise<ConteggiAdmin> => {
  try {
    await ensureProductAnalyticsTables();
  } catch {}
  const [utenti, progetti, feedbackN, attivita, prodotto] = await Promise.all([
    uno(db.select({ n: sql<number>`count(*)::int` }).from(users)),
    uno(db.select({ n: sql<number>`count(*)::int` }).from(projects)),
    uno(db.select({ n: sql<number>`count(*)::int` }).from(feedback)),
    uno(db.select({ n: sql<number>`count(*)::int` }).from(activityLog)),
    uno(
      db
        .select({
          n: sql<number>`count(DISTINCT COALESCE(${productEvents.userId}, 'anon:' || ${productEvents.anonymousId}))::int`,
        })
        .from(productEvents)
        .where(sql`${productEvents.occurredAt} > now() - interval '7 days'`),
    ),
  ]);
  return {
    users: utenti,
    projects: progetti,
    feedback: feedbackN,
    activity: attivita,
    product: prodotto,
  };
};
