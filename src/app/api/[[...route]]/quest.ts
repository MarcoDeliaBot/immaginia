import { verifyAuth } from "@hono/auth-js";
import { Hono } from "hono";

import { calculateQuest } from "@/lib/quest";
import {
  getQuestMetricsRow,
  questMetricsOf,
} from "@/lib/server/quest-metrics";

import {
  evaluateWeeklyChallenges,
  isoWeekKey,
} from "@/lib/quest-challenges";
import { attestatiDaQuest } from "@/lib/quest-certificates-build";
import { announceQuestMilestones } from "@/lib/server/quest-notices";
import { traguardiDi } from "@/lib/server/traguardi-store";

const app = new Hono().get("/", verifyAuth(), async (c) => {
  const userId = c.get("authUser").token?.id;
  if (!userId) return c.json({ error: "Unauthorized" }, 401);
  try {
    const row = await getQuestMetricsRow(userId);
    // La riga porta anche le metriche settimanali di Quest V2 e l'@handle,
    // che non fanno parte di QuestMetrics (sono ingressi delle challenge e
    // degli attestati, non traguardi).
    const metrics = questMetricsOf(row);
    const quest = calculateQuest(metrics);

    // ── Quest V2: challenge della settimana ──
    const weekly = evaluateWeeklyChallenges(isoWeekKey(new Date()), {
      projects: Number(row.weekProjects) || 0,
      exports: Number(row.weekExports) || 0,
      published: Number(row.weekPublished) || 0,
      commentsGiven: Number(row.weekComments) || 0,
      likesGiven: Number(row.weekLikes) || 0,
      remixesGiven: Number(row.weekRemixes) || 0,
      opens: Number(row.weekOpens) || 0,
      following: Number(row.weekFollowing) || 0,
    });

    // ── Quest V2: attestati verificabili ──
    // Ne emettiamo uno per il livello raggiunto e uno per ogni percorso
    // completato. Servono un @handle (l'attestato è pubblico e non deve mai
    // portare l'email) e un risultato vero: senza handle niente attestati.
    const handle = typeof row.handle === "string" ? row.handle : "";
    const issuedAt = Date.now();
    // La regola («uno per il livello, uno per ogni percorso completato, nessuno
    // senza @handle») sta in `quest-certificates-build.ts`: dal 30/7 la usa
    // anche il profilo pubblico, e due copie della stessa regola vogliono dire
    // che una delle due resta indietro.
    const certificates = attestatiDaQuest(quest, handle, issuedAt);

    // Notifiche sobrie: una sola volta per traguardo, mai promemoria.
    // Non blocca la risposta se la tabella non è ancora migrata.
    const announced = await announceQuestMilestones({
      userId,
      levelName: quest.level.name,
      completedPaths: quest.paths
        .filter((path) => path.total > 0 && path.achieved === path.total)
        .map((path) => path.path),
      completedChallenges: weekly.challenges
        .filter((challenge) => challenge.achieved)
        .map((challenge) => `${weekly.weekKey}:${challenge.id}`),
    });

    return c.json({
      ok: true,
      metrics,
      quest,
      version: "quest-v2.0",
      weekly,
      certificates,
      announced,
      // ── LA CRONOLOGIA (1/8, voce 3) ──
      // `quest_notice` esisteva dal 30/7 per non ripetere una notifica, e
      // nessuno l'aveva mai letta per mostrarla: un registro tenuto e mai
      // aperto. Si legge DOPO `announceQuestMilestones`, cosi' un traguardo
      // raggiunto adesso compare gia' in questa risposta invece che al
      // caricamento successivo.
      traguardi: await traguardiDi(userId),
    });
  } catch {
    return c.json({ error: "unavailable" }, 503);
  }
});

export default app;
