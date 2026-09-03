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
import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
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

/**
 * La chiave del lucchetto del PROGETTO (corsa 3, tranche 0 della 248, 3/9).
 * La prendono in due: chi scrive operazioni (`collaboration.ts`, la rotta
 * `/projects/:id/ops`) e chi cambia i membri, qui sotto. E' del progetto,
 * non della persona: due progetti non si aspettano a vicenda.
 */
export const chiaveLucchettoProgetto = (projectId: string): string => `collab:${projectId}`;

/**
 * Una scrittura sui membri, sotto il lucchetto del progetto. Prima queste
 * due scritture andavano con `db` (neon-http), cioe' su una connessione
 * dove nessun lucchetto vale: una revoca poteva infilarsi fra la lettura del
 * ruolo e l'INSERT di un'operazione, che poi restava nella storia.
 * Stesso idioma di `contatti-store.ts` (`scriviSottoIlTetto`).
 * Il contratto di questo file non cambia: guasto → `false`, mai un 500.
 */
const sottoIlLucchettoDelProgetto = async (
  projectId: string,
  scrivi: (tx: { execute: (q: SQL) => Promise<unknown> }) => Promise<void>,
): Promise<boolean> => {
  try {
    const connessione = await getDbTx();
    await connessione.transaction(async (tx) => {
      await tx.execute(sql`
        SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoProgetto(projectId)}))
      `);
      await scrivi(tx);
    });
    return true;
  } catch {
    return false;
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
}): Promise<boolean> =>
  // Un cambio di ruolo e' una revoca parziale (editor → commenter): stesso lucchetto.
  sottoIlLucchettoDelProgetto(projectId, async (tx) => {
    await tx.execute(sql`
      INSERT INTO "project_member" ("id", "projectId", "userId", "role", "invitedBy")
      VALUES (${crypto.randomUUID()}, ${projectId}, ${userId}, ${role}, ${invitedBy})
      ON CONFLICT ("projectId", "userId") DO UPDATE SET "role" = EXCLUDED."role"
    `);
  });

export const removeProjectMember = async (
  projectId: string,
  userId: string,
): Promise<boolean> =>
  sottoIlLucchettoDelProgetto(projectId, async (tx) => {
    await tx.execute(sql`
      DELETE FROM "project_member"
      WHERE "projectId" = ${projectId} AND "userId" = ${userId}
    `);
  });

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

/** Nome e email di una persona: servono agli avvisi, non alla logica. */
export const getUserContact = async (
  userId: string,
): Promise<{ name: string; email: string | null } | null> => {
  try {
    const result = await db.execute(sql`
      SELECT "name", "email" FROM "user" WHERE "id" = ${userId} LIMIT 1
    `);
    const row = rowsOf(result)[0];
    if (!row) return null;
    return {
      name: String(row.name ?? row.email ?? "Qualcuno"),
      email: row.email ? String(row.email) : null,
    };
  } catch {
    return null;
  }
};

/** Il nome del progetto, per scriverlo nell'avviso invece dell'id. */
export const getProjectName = async (projectId: string): Promise<string> => {
  try {
    const result = await db.execute(sql`
      SELECT "name" FROM "project" WHERE "id" = ${projectId} LIMIT 1
    `);
    return String(rowsOf(result)[0]?.name ?? "Progetto");
  } catch {
    return "Progetto";
  }
};

/**
 * Chi va avvisato quando un progetto cambia colonna: il proprietario e i
 * membri, tranne chi ha fatto la mossa — avvisare qualcuno di ciò che ha
 * appena fatto lui è il modo più veloce per far ignorare le notifiche.
 */
export const getStageRecipients = async (
  projectId: string,
  actorId: string,
): Promise<{ id: string; name: string; email: string }[]> => {
  try {
    const result = await db.execute(sql`
      SELECT DISTINCT u."id", u."name", u."email"
      FROM "user" u
      WHERE u."id" IN (
        SELECT "userId" FROM "project" WHERE "id" = ${projectId}
        UNION
        SELECT "userId" FROM "project_member" WHERE "projectId" = ${projectId}
      )
      AND u."id" <> ${actorId}
      AND u."email" IS NOT NULL
      LIMIT 20
    `);
    return rowsOf(result).map((row) => ({
      // `id` serve alla notifica in-app (26/7): l'email avvisa chi guarda la
      // casella, la campanella chi sta già lavorando. Sono due persone diverse
      // nello stesso momento della giornata.
      id: String(row.id),
      name: String(row.name ?? row.email),
      email: String(row.email),
    }));
  } catch {
    return [];
  }
};
