// ROTTA ONE-SHOT (pattern collaudato): aggiunge le colonne della Dashboard V2
// e la tabella cartelle. Va chiamata UNA volta dopo il deploy con la chiave,
// poi questo file viene RIMOSSO al commit successivo.
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

const KEY = "imm-dash-v2-8f3ab19c7d";

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("key") !== KEY) {
    return NextResponse.json({ error: "no" }, { status: 401 });
  }
  const done: string[] = [];
  await db.execute(
    sql`ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "archived" boolean NOT NULL DEFAULT false`,
  );
  done.push("project.archived");
  await db.execute(
    sql`ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "folderId" text`,
  );
  done.push("project.folderId");
  await db.execute(
    sql`CREATE TABLE IF NOT EXISTS "folder" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "name" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )`,
  );
  done.push("folder");
  return NextResponse.json({ ok: true, done });
}
