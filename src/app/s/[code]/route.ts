// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA DEL LINK CORTO (voce 221): /s/<codice> → destinazione nostra.
//
// · niente autenticazione: il link e' del destinatario, mica del mittente;
// · la LETTURA della destinazione passa da cachedPublicRead con tag: ogni
//   clic non e' una lettura del database (la regola del traffico, la stessa
//   dei profili pubblici), e la creazione di un codice invalida il tag — un
//   link appena creato non resta mai fermo su un 404 messo in cache;
// · il clic si conta SUBITO, prima di rispondere: un redirect che conta
//   dopo essersene andato perde i clic di chi chiude la scheda in fretta —
//   e i primi mesi di dati sono quelli che dicono se condividere funziona;
// · la destinazione si ricontrolla contro PERCORSO_CORTO anche se arriva dal
//   database: la difesa vive dove si usa, non dove si e' scritta una volta.
// ─────────────────────────────────────────────────────────────────────────────
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureShortLinkTables } from "@/db/ensure-product-tables";
import { cachedPublicRead } from "@/lib/server/cached-read";
import { CODICE_CORTO, PERCORSO_CORTO } from "@/lib/server/short-link";
import { rowsOf } from "@/lib/server/sql-rows";

export const dynamic = "force-dynamic";

const destinazioneDi = cachedPublicRead(
  "short-link-destinazione",
  async (code: string): Promise<string | null> => {
    await ensureShortLinkTables();
    const r = await db.execute(sql`
      SELECT "target" FROM "short_link" WHERE "code" = ${code} LIMIT 1
    `);
    const riga = rowsOf(r)[0] as { target?: string } | undefined;
    return riga?.target ?? null;
  },
  { revalidate: 3600, tags: ["short-link"] },
);

export async function GET(
  richiesta: Request,
  { params }: { params: Promise<{ code: string }> },
): Promise<NextResponse> {
  const { code } = await params;
  if (!CODICE_CORTO.test(code)) {
    return NextResponse.json({ error: "not-found" }, { status: 404 });
  }
  const destinazione = await destinazioneDi(code);
  if (!destinazione || !PERCORSO_CORTO.test(destinazione)) {
    return NextResponse.json({ error: "not-found" }, { status: 404 });
  }
  await db
    .execute(sql`UPDATE "short_link" SET "clicks" = "clicks" + 1 WHERE "code" = ${code}`)
    .catch(() => undefined);

  // ── VOCE 249: LA VISITA UNICA ────────────────────────────────────────────
  // Un cookie tecnico anonimo (UUID senza identità): la prima visita del
  // giorno apre una riga, le successive dello stesso visitatore no. Le
  // uniche sono un COUNT di righe, non una stima. Tutto in un catch: un
  // guasto qui non deve mai fermare il reindirizzamento.
  try {
    const cookieVisitatore = richiesta.headers.get("cookie") ?? "";
    let visitatore = /imm-visitatore=([A-Za-z0-9-]+)/.exec(cookieVisitatore)?.[1] ?? "";
    const risposta = NextResponse.redirect(new URL(destinazione, richiesta.url), {
      status: 302,
      headers: { "Cache-Control": "no-store" },
    });
    if (!visitatore) {
      visitatore = randomUUID();
      risposta.cookies.set("imm-visitatore", visitatore, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    }
    await db
      .execute(sql`
        INSERT INTO "link_visita" ("id", "code", "visitatore")
        VALUES (${randomUUID()}, ${code}, ${visitatore})
        ON CONFLICT DO NOTHING
      `)
      .catch(() => undefined);
    return risposta;
  } catch {
    // il reindirizzamento non si ferma mai per la misurazione
    return NextResponse.redirect(new URL(destinazione, richiesta.url), {
      status: 302,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

