import { eq, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";

export interface AdminProjectCatalogRow {
  id: string;
  userId: string;
  name: string;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
  ownerName: string | null;
  ownerEmail: string;
}

export const getAdminProjectPreview = async (id: string) => {
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      json: projects.json,
      width: projects.width,
      height: projects.height,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);
  return rows[0] ?? null;
};

export const getAdminProjectThumbnail = async (id: string) => {
  const rows = await db
    .select({ thumbnailUrl: projects.thumbnailUrl })
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);
  return rows[0]?.thumbnailUrl?.trim() || null;
};

export const getAdminProjectCatalog = async (): Promise<AdminProjectCatalogRow[]> => {
  try {
    const result = await db.execute(sql`
      SELECT p."id", p."userId", p."name", p."width", p."height",
             to_char(p."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
             to_char(p."updatedAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt",
             u."name" AS "ownerName",
             COALESCE(u."email", p."userId") AS "ownerEmail"
      FROM "project" p
      LEFT JOIN "user" u ON u."id" = p."userId"
      ORDER BY COALESCE(lower(u."name"), lower(u."email"), p."userId"),
               p."updatedAt" DESC, p."name" ASC
    `);
    return result.rows as unknown as AdminProjectCatalogRow[];
  } catch {
    return [];
  }
};

export const attachProjectsToUsers = <T extends { id: string }>(
  users: T[],
  projects: AdminProjectCatalogRow[],
): Array<T & { projectList: AdminProjectCatalogRow[] }> => {
  const byUser = new Map<string, AdminProjectCatalogRow[]>();
  for (const project of projects) {
    const userProjects = byUser.get(project.userId) ?? [];
    userProjects.push(project);
    byUser.set(project.userId, userProjects);
  }
  return users.map((user) => ({
    ...user,
    projectList: byUser.get(user.id) ?? [],
  }));
};
