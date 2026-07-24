// ─────────────────────────────────────────────────────────────────────────────
// QUEST V2 · NOTIFICHE SOBRIE (blocco 5 della coda autonoma, 24/7).
//
// "Sobrio" qui è una regola tecnica, non un'intenzione: ogni traguardo ha una
// chiave, l'inserimento è protetto da un indice UNICO e la notifica parte
// **solo** se l'inserimento è nuovo. Niente promemoria, niente insistenza,
// niente "ti manca poco": si avvisa quando qualcosa è successo davvero, una
// volta sola, per sempre.
//
// Resiliente come il resto del server: se la tabella non è migrata non parte
// nulla e la pagina Quest continua a funzionare.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

/** Registra il traguardo; `true` solo la PRIMA volta. */
const claimNotice = async (userId: string, key: string): Promise<boolean> => {
  try {
    const result = await db.execute(sql`
      INSERT INTO "quest_notice" ("id", "userId", "key")
      VALUES (${crypto.randomUUID()}, ${userId}, ${key})
      ON CONFLICT ("userId", "key") DO NOTHING
      RETURNING "id"
    `);
    return rowsOf(result).length > 0;
  } catch {
    return false;
  }
};

/** Notifica "fire and forget": non deve mai far fallire la lettura di Quest. */
const notifySelf = async (userId: string, meta: string): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "notification" ("id", "userId", "type", "actorId", "targetId", "meta")
      VALUES (${crypto.randomUUID()}, ${userId}, 'quest', ${userId}, NULL, ${meta})
    `);
  } catch {
    /* la campanella non deve mai rompere la pagina */
  }
};

/**
 * Confronta i traguardi correnti con quelli già annunciati e avvisa soltanto
 * per le novità. Ritorna le chiavi effettivamente annunciate (utile ai test e
 * alla diagnostica), mai un errore.
 */
export const announceQuestMilestones = async ({
  userId,
  levelName,
  completedPaths,
  completedChallenges,
}: {
  userId: string;
  levelName: string;
  completedPaths: string[];
  completedChallenges: string[];
}): Promise<string[]> => {
  const keys = [
    `level:${levelName}`,
    ...completedPaths.map((path) => `path:${path}`),
    ...completedChallenges.map((challenge) => `challenge:${challenge}`),
  ];
  const announced: string[] = [];
  for (const key of keys) {
    if (await claimNotice(userId, key)) {
      await notifySelf(userId, key);
      announced.push(key);
    }
  }
  return announced;
};
