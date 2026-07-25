// ─────────────────────────────────────────────────────────────────────────────
// TEAM E BOARD DI PROGETTO — lato server (25/7).
//
// Le regole di chi-può-cosa vivono in `lib/project-workflow.ts` e sono pure.
// Qui c'è solo il database, e vale la regola di sempre: se una tabella non è
// migrata o il database tace, si torna un valore neutro — mai un 500 che
// spegne la dashboard.
//
// Il proprietario **non** è una riga di `project_member`: è già
// `project.userId`. Duplicarlo creerebbe due verità sullo stesso fatto, e
// prima o poi divergerebbero.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  isProjectRole,
  isProjectStage,
  type ProjectRole,
  type ProjectStage,
} from "@/lib/project-workflow";

export interface ProjectMember {
  userId: string;
  role: ProjectRole;
  name: string | null;
  email: string | null;
  handle: string | null;
}

/**
 * Il ruolo di una persona su un progetto, `null` se non ne ha nessuno.
 * Il proprietario è riconosciuto dal progetto stesso, non dalla tabella.
 */
export const getProjectRole = async (
  projectId: string,
  userId: string | null,
): Promise<ProjectRole | null> => {
  if (!userId) return null;
  try {
    const owner = await db.execute(sql`
      SELECT 1 FROM "project"
      WHERE "id" = ${projectId} AND "userId" = ${userId} LIMIT 1
    `);
    if (rowsOf(owner).length) return "owner";

    const member = await db.execute(sql`
      SELECT "role" FROM "project_member"
      WHERE "projectId" = ${projectId} AND "userId" = ${userId} LIMIT 1
    `);
    const role = rowsOf(member)[0]?.role;
    return isProjectRole(role) ? role : null;
  } catch {
    return null;
  }
};

export const getProjectMembers = async (
  projectId: string,
): Promise<ProjectMember[]> => {
  try {
    const result = await db.execute(sql`
      SELECT m."userId", m."role",
             u."name", u."email", u."handle"
      FROM "project_member" m
      LEFT JOIN "user" u ON u."id" = m."userId"
      WHERE m."projectId" = ${projectId}
      ORDER BY m."createdAt" ASC
      LIMIT 100
    `);
    return rowsOf(result).flatMap((row) =>
      isProjectRole(row.role)
        ? [
            {
              userId: String(row.userId),
              role: row.role,
              name: row.name ?? null,
              email: row.email ?? null,
              handle: row.handle ?? null,
            },
          ]
        : [],
    );
  } catch {
    return [];
  }
};

/** Aggiunge o aggiorna un membro. Idempotente sulla coppia progetto+persona. */
export const upsertProjectMember = async ({
  projectId,
  userId,
  role,
  invitedBy,
}: {
  projectId: string;
  userId: string;
  role: ProjectRole;
  invitedBy: string | null;
}): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "project_member" ("id", "projectId", "userId", "role", "invitedBy")
      VALUES (${crypto.randomUUID()}, ${projectId}, ${userId}, ${role}, ${invitedBy})
      ON CONFLICT ("projectId", "userId") DO UPDATE SET "role" = EXCLUDED."role"
    `);
    return true;
  } catch {
    return false;
  }
};

export const removeProjectMember = async (
  projectId: string,
  userId: string,
): Promise<boolean> => {
  try {
    await db.execute(sql`
      DELETE FROM "project_member"
      WHERE "projectId" = ${projectId} AND "userId" = ${userId}
    `);
    return true;
  } catch {
    return false;
  }
};

export const getProjectStage = async (
  projectId: string,
): Promise<ProjectStage> => {
  try {
    const result = await db.execute(sql`
      SELECT "stage" FROM "project" WHERE "id" = ${projectId} LIMIT 1
    `);
    const stage = rowsOf(result)[0]?.stage;
    return isProjectStage(stage) ? stage : "bozza";
  } catch {
    // colonna non ancora migrata: tutto è bozza, ed è vero
    return "bozza";
  }
};

export const setProjectStage = async (
  projectId: string,
  stage: ProjectStage,
): Promise<boolean> => {
  try {
    await db.execute(sql`
      UPDATE "project" SET "stage" = ${stage}, "updatedAt" = now()
      WHERE "id" = ${projectId}
    `);
    return true;
  } catch {
    return false;
  }
};

export interface BoardEntry {
  id: string;
  name: string;
  stage: ProjectStage;
  updatedAt: string;
  /** Il ruolo di chi guarda su quel progetto: la board mostra solo ciò che può. */
  role: ProjectRole;
}

/**
 * I progetti che una persona vede sulla board: i propri più quelli in cui è
 * stata invitata. Una sola query per non moltiplicare i viaggi.
 */
export const getBoardForUser = async (
  userId: string,
): Promise<BoardEntry[]> => {
  try {
    const result = await db.execute(sql`
      SELECT p."id", p."name",
             COALESCE(p."stage", 'bozza') AS "stage",
             to_char(p."updatedAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt",
             CASE WHEN p."userId" = ${userId} THEN 'owner'
                  ELSE COALESCE(m."role", 'commenter') END AS "role"
      FROM "project" p
      LEFT JOIN "project_member" m
        ON m."projectId" = p."id" AND m."userId" = ${userId}
      WHERE p."deletedAt" IS NULL
        AND (p."userId" = ${userId} OR m."userId" = ${userId})
      ORDER BY p."updatedAt" DESC
      LIMIT 200
    `);
    return rowsOf(result).map((row) => ({
      id: String(row.id),
      name: String(row.name ?? "Senza titolo"),
      stage: isProjectStage(row.stage) ? row.stage : "bozza",
      updatedAt: String(row.updatedAt ?? ""),
      role: isProjectRole(row.role) ? row.role : "commenter",
    }));
  } catch {
    // Prima della migrazione mancano `project_member` e `project.stage`: la
    // bacheca deve comunque mostrare i propri progetti, tutti in Bozza. Una
    // pagina vuota farebbe pensare a un guasto invece che a un passo mancante.
    return fallbackBoard(userId);
  }
};

const fallbackBoard = async (userId: string): Promise<BoardEntry[]> => {
  try {
    const result = await db.execute(sql`
      SELECT "id", "name",
             to_char("updatedAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt"
      FROM "project"
      WHERE "userId" = ${userId} AND "deletedAt" IS NULL
      ORDER BY "updatedAt" DESC
      LIMIT 200
    `);
    return rowsOf(result).map((row) => ({
      id: String(row.id),
      name: String(row.name ?? "Senza titolo"),
      stage: "bozza" as ProjectStage,
      updatedAt: String(row.updatedAt ?? ""),
      role: "owner" as ProjectRole,
    }));
  } catch {
    return [];
  }
};
