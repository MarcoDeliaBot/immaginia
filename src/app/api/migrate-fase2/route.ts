// ROTTA ONE-SHOT Fase 2b: colonne star/preferiti + cestino soft-delete.
// Chiamare UNA volta con la chiave dopo il deploy, poi RIMUOVERE il file.
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

const KEY = "imm-fase2b-4e7d21c9aa";

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("key") !== KEY) {
    return NextResponse.json({ error: "no" }, { status: 401 });
  }
  const done: string[] = [];
  await db.execute(
    sql`ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "starred" boolean NOT NULL DEFAULT false`,
  );
  done.push("project.starred");
  await db.execute(
    sql`ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "deletedAt" timestamp`,
  );
  done.push("project.deletedAt");
  return NextResponse.json({ ok: true, done });
}
