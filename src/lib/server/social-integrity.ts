import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import type { RateLimitDecision } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";

// «publish» (voce 272, M1): pubblicare copia il disegno intero in public_design
// ed è una scrittura come le altre — prima non aveva nessun freno a raffica.
export type SocialMutation =
  | "like"
  | "follow"
  | "comment"
  | "remix"
  | "report"
  | "contatto"
  | "publish";

const POLICIES: Record<
  SocialMutation,
  { limit: number; windowMs: number }
> = {
  // Ventall'ora: pubblicare è raro per una persona vera (si pubblica una
  // volta finito il lavoro) e pesante per il server (copia il disegno intero).
  publish: { limit: 20, windowMs: 60 * 60_000 },
  like: { limit: 80, windowMs: 15 * 60_000 },
  follow: { limit: 40, windowMs: 60 * 60_000 },
  comment: { limit: 30, windowMs: 15 * 60_000 },
  remix: { limit: 20, windowMs: 60 * 60_000 },
  report: { limit: 20, windowMs: 24 * 60 * 60_000 },
  // ⚠️ Voce 36: cinque al giorno, ed e' il numero piu' basso di tutti apposta.
  // Le altre mutazioni le subisce un contenuto; una richiesta di contatto la
  // subisce una PERSONA, che deve leggerla e decidere. Cinque bastano
  // abbondantemente a chi cerca davvero qualcuno con cui lavorare, e non
  // bastano a chi distribuisce volantini.
  contatto: { limit: 5, windowMs: 24 * 60 * 60_000 },
};

export const consumeSocialMutation = async (
  action: SocialMutation,
  userId: string,
): Promise<RateLimitDecision> => {
  const policy = POLICIES[action];
  // VOCE 10, tranche 2 (lettera 228): le stesse chiavi e gli stessi limiti di
  // sempre, ma sul freno CONDIVISO — con lo store acceso il tetto vale su
  // tutte le istanze, non una volta per istanza. Assente: memoria, com'era.
  return consumeRateLimitCondiviso(
    `social:${action}:user:${userId}`,
    policy.limit,
    policy.windowMs,
    getDbTx,
  );
};

export const normalizeSocialText = (text: string): string =>
  text
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase()
    .slice(0, 500);

export const isDuplicateRecentComment = async ({
  userId,
  designId,
  text,
}: {
  userId: string;
  designId: string;
  text: string;
}): Promise<boolean> => {
  const normalized = normalizeSocialText(text);
  if (!normalized) return true;
  const result = await db.execute(sql`
    SELECT "text"
    FROM "design_comment"
    WHERE "userId" = ${userId}
      AND "designId" = ${designId}
      AND "createdAt" > now() - interval '24 hours'
    ORDER BY "createdAt" DESC
    LIMIT 200
  `);
  return result.rows.some(
    (row) => normalizeSocialText(String(row.text ?? "")) === normalized,
  );
};

export const engagementTrustWeight = ({
  selfInteraction,
  accountAgeHours,
  repeated,
}: {
  selfInteraction: boolean;
  accountAgeHours: number;
  repeated: boolean;
}): number => {
  if (selfInteraction || repeated) return 0;
  if (accountAgeHours < 1) return 0.1;
  if (accountAgeHours < 24) return 0.25;
  if (accountAgeHours < 168) return 0.65;
  return 1;
};
