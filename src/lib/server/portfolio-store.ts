// ─────────────────────────────────────────────────────────────────────────────
// PORTFOLIO, CRITICA, REPUTAZIONE, OPPORTUNITÀ — lato server (25/7).
//
// Le regole sono nei moduli puri (`lib/critique.ts`, `lib/reputation.ts`,
// `lib/opportunities.ts`). Qui c'è solo il database, con la regola di sempre:
// se una tabella non è ancora migrata si torna un valore neutro, mai un 500.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { CRITIQUE_AXES, type Critique } from "@/lib/critique";
import { computeReputation, type Reputation } from "@/lib/reputation";
import { getQuestLevelIndex } from "@/lib/server/quest-metrics";
import {
  cleanSkills,
  isAvailability,
  type Availability,
  type Brief,
  type CreatorProfile,
} from "@/lib/opportunities";

const parseAxes = (raw: unknown): Critique["axes"] | null => {
  try {
    const parsed = JSON.parse(String(raw ?? "{}"));
    const axes = {} as Critique["axes"];
    for (const axis of CRITIQUE_AXES) {
      const value = Number(parsed?.[axis]);
      if (!Number.isInteger(value) || value < 1 || value > 5) return null;
      axes[axis] = value;
    }
    return axes;
  } catch {
    return null;
  }
};

export interface StoredCritique extends Critique {
  id: string;
  designId: string;
  authorId: string;
  authorName: string | null;
  authorHandle: string | null;
  helpful: boolean;
  createdAt: string;
}

export const getCritiques = async (designId: string): Promise<StoredCritique[]> => {
  try {
    const result = await db.execute(sql`
      SELECT c."id", c."designId", c."authorId", c."axes", c."strength",
             c."suggestion", c."helpful",
             to_char(c."createdAt", 'YYYY-MM-DD') AS "createdAt",
             u."name" AS "authorName", u."handle" AS "authorHandle"
      FROM "critique" c
      LEFT JOIN "user" u ON u."id" = c."authorId"
      WHERE c."designId" = ${designId}
      ORDER BY c."createdAt" DESC
      LIMIT 50
    `);
    return rowsOf(result).flatMap((row) => {
      const axes = parseAxes(row.axes);
      if (!axes) return [];
      return [
        {
          id: String(row.id),
          designId: String(row.designId),
          authorId: String(row.authorId),
          authorName: row.authorName ?? null,
          authorHandle: row.authorHandle ?? null,
          axes,
          strength: String(row.strength ?? ""),
          suggestion: String(row.suggestion ?? ""),
          helpful: row.helpful === true,
          createdAt: String(row.createdAt ?? ""),
        },
      ];
    });
  } catch {
    return [];
  }
};

export const saveCritique = async ({
  id,
  designId,
  authorId,
  recipientId,
  focus,
  critique,
}: {
  id: string;
  designId: string;
  authorId: string;
  recipientId: string;
  focus: string;
  critique: Critique;
}): Promise<"ok" | "duplicate" | "unavailable"> => {
  try {
    const result = await db.execute(sql`
      INSERT INTO "critique"
        ("id", "designId", "authorId", "recipientId", "focus", "axes", "strength", "suggestion")
      VALUES (${id}, ${designId}, ${authorId}, ${recipientId}, ${focus},
              ${JSON.stringify(critique.axes)}, ${critique.strength}, ${critique.suggestion})
      ON CONFLICT ("designId", "authorId") DO NOTHING
      RETURNING "id"
    `);
    // Una sola critica per lavoro e per persona: se ne servisse una seconda,
    // è un'altra critica su un'altra versione.
    return rowsOf(result).length ? "ok" : "duplicate";
  } catch {
    return "unavailable";
  }
};

export const markCritiqueHelpful = async (
  critiqueId: string,
  recipientId: string,
): Promise<boolean> => {
  try {
    // Solo chi l'ha ricevuta può dire che è stata utile: è l'unico giudizio
    // che ha senso, ed è ciò che regge la reputazione di chi scrive.
    const result = await db.execute(sql`
      UPDATE "critique" SET "helpful" = true
      WHERE "id" = ${critiqueId} AND "recipientId" = ${recipientId}
      RETURNING "id"
    `);
    return rowsOf(result).length > 0;
  } catch {
    return false;
  }
};

export const getCreatorProfile = async (
  userId: string,
): Promise<{ availability: Availability; skills: string[]; headline: string | null }> => {
  try {
    const result = await db.execute(sql`
      SELECT "availability", "skills", "headline"
      FROM "creator_profile" WHERE "userId" = ${userId} LIMIT 1
    `);
    const row = rowsOf(result)[0];
    return {
      availability: isAvailability(row?.availability) ? row.availability : "su_richiesta",
      skills: cleanSkills(String(row?.skills ?? "").split(",").filter(Boolean)),
      headline: row?.headline ?? null,
    };
  } catch {
    return { availability: "su_richiesta", skills: [], headline: null };
  }
};

export const saveCreatorProfile = async ({
  userId,
  availability,
  skills,
  headline,
}: {
  userId: string;
  availability: Availability;
  skills: string[];
  headline: string | null;
}): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "creator_profile" ("userId", "availability", "skills", "headline", "updatedAt")
      VALUES (${userId}, ${availability}, ${skills.join(",")}, ${headline}, now())
      ON CONFLICT ("userId") DO UPDATE SET
        "availability" = EXCLUDED."availability",
        "skills" = EXCLUDED."skills",
        "headline" = EXCLUDED."headline",
        "updatedAt" = now()
    `);
    return true;
  } catch {
    return false;
  }
};

/**
 * Raccoglie i fatti verificabili su cui si calcola la reputazione.
 * Ogni conteggio ha il suo try/catch: se una tabella manca, quella voce vale
 * zero e le altre restano vere — meglio un punteggio parziale e onesto che
 * una pagina rotta.
 */
export const getReputation = async (userId: string): Promise<Reputation> => {
  const one = async (query: Promise<unknown>): Promise<number> => {
    try {
      const rows = rowsOf(await (query as Promise<never>));
      return Number(rows[0]?.n ?? 0) || 0;
    } catch {
      return 0;
    }
  };

  const [helpfulCritiques, totalCritiques, approvedProjects, publishedDesigns, remixesReceived, accountAgeDays] =
    await Promise.all([
      one(db.execute(sql`SELECT count(*)::int AS n FROM "critique" WHERE "authorId" = ${userId} AND "helpful" = true`)),
      one(db.execute(sql`SELECT count(*)::int AS n FROM "critique" WHERE "authorId" = ${userId}`)),
      one(db.execute(sql`SELECT count(*)::int AS n FROM "project" WHERE "userId" = ${userId} AND "stage" = 'approvato'`)),
      one(db.execute(sql`SELECT count(*)::int AS n FROM "public_design" WHERE "userId" = ${userId}`)),
      one(db.execute(sql`SELECT COALESCE(sum("useCount"), 0)::int AS n FROM "public_design" WHERE "userId" = ${userId}`)),
      one(db.execute(sql`SELECT COALESCE(EXTRACT(DAY FROM now() - MIN("createdAt")), 0)::int AS n FROM "project" WHERE "userId" = ${userId}`)),
    ]);

  // Il livello Quest arriva dalla stessa fonte che alimenta /api/quest: due
  // calcoli diversi darebbero due Quest diverse.
  const questLevel = await getQuestLevelIndex(userId);
  const upheldReports = await one(
    db.execute(sql`SELECT count(*)::int AS n FROM "abuse_review" WHERE "userId" = ${userId} AND "outcome" = 'confirmed'`),
  );

  return computeReputation({
    helpfulCritiques,
    totalCritiques,
    approvedProjects,
    publishedDesigns,
    remixesReceived,
    questLevel,
    upheldReports,
    accountAgeDays,
  });
};

export const getOpenBriefs = async (): Promise<(Brief & { description: string; authorId: string })[]> => {
  try {
    const result = await db.execute(sql`
      SELECT "id", "authorId", "title", "description", "skills", "deadlineDays"
      FROM "brief" WHERE "open" = true
      ORDER BY "createdAt" DESC LIMIT 50
    `);
    return rowsOf(result).map((row) => ({
      id: String(row.id),
      authorId: String(row.authorId),
      title: String(row.title ?? ""),
      description: String(row.description ?? ""),
      skills: cleanSkills(String(row.skills ?? "").split(",").filter(Boolean)),
      deadlineDays: Number(row.deadlineDays ?? 7) || 7,
    }));
  } catch {
    return [];
  }
};

export const createBrief = async ({
  id,
  authorId,
  title,
  description,
  skills,
  deadlineDays,
}: {
  id: string;
  authorId: string;
  title: string;
  description: string;
  skills: string[];
  deadlineDays: number;
}): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "brief" ("id", "authorId", "title", "description", "skills", "deadlineDays")
      VALUES (${id}, ${authorId}, ${title}, ${description}, ${skills.join(",")}, ${deadlineDays})
    `);
    return true;
  } catch {
    return false;
  }
};

/** I profili candidabili: chi si è dichiarato, con la sua reputazione. */
export const getCandidateProfiles = async (): Promise<CreatorProfile[]> => {
  try {
    const result = await db.execute(sql`
      SELECT p."userId", p."availability", p."skills", u."handle",
             COALESCE(EXTRACT(DAY FROM now() - p."updatedAt"), 0)::int AS "lastActiveDays"
      FROM "creator_profile" p
      LEFT JOIN "user" u ON u."id" = p."userId"
      WHERE p."availability" <> 'non_disponibile'
      LIMIT 100
    `);
    const rows = rowsOf(result);
    return Promise.all(
      rows.map(async (row) => {
        const reputation = await getReputation(String(row.userId));
        return {
          userId: String(row.userId),
          handle: row.handle ?? null,
          skills: cleanSkills(String(row.skills ?? "").split(",").filter(Boolean)),
          availability: isAvailability(row.availability) ? row.availability : "su_richiesta",
          reputationScore: reputation.score,
          reputationLevel: reputation.level,
          lastActiveDays: Number(row.lastActiveDays ?? 0) || 0,
        };
      }),
    );
  } catch {
    return [];
  }
};
