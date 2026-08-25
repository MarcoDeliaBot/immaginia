// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA DEL LINK CORTO (voce 221): /s/<codice> → destinazione nostra.
//
// · niente autenticazione: il link e' del destinatario, mica del mittente;
// · il clic si conta SUBITO, prima di rispondere: un redirect che conta
//   dopo essersene andato perde i clic di chi chiude la scheda in fretta —
//   e i primi mesi di dati sono quelli che dicono se condividere funziona;
// · la destinazione si ricontrolla contro PERCORSO_CORTO anche se arriva dal
//   database: la difesa vive dove si usa, non dove si e' scritta una volta.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureShortLinkTables } from "@/db/ensure-product-tables";
import { CODICE_CORTO, PERCORSO_CORTO } from "@/lib/server/short-link";
import { rowsOf } from "@/lib/server/sql-rows";

export const dynamic = "force-dynamic";

export async function GET(
  richiesta: Request,
  { params }: { params: Promise<{ code: string }> },
): Promise<NextResponse> {
  const { code } = await params;
  if (!CODICE_CORTO.test(code)) {
    return NextResponse.json({ error: "not-found" }, { status: 404 });
  }
  await ensureShortLinkTables();
  const r = await db.execute(sql`
    SELECT "target" FROM "short_link" WHERE "code" = ${code} LIMIT 1
  `);
  const riga = rowsOf(r)[0] as { target?: string } | undefined;
  const destinazione = riga?.target;
  if (!destinazione || !PERCORSO_CORTO.test(destinazione)) {
    return NextResponse.json({ error: "not-found" }, { status: 404 });
  }
  await db
    .execute(sql`UPDATE "short_link" SET "clicks" = "clicks" + 1 WHERE "code" = ${code}`)
    .catch(() => undefined);
  return NextResponse.redirect(new URL(destinazione, richiesta.url), {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
}
