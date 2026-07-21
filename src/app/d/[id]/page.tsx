// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S3 — /d/<id>: WRAPPER server. Il grosso (interazione, like, commenti)
// vive nel client (design-detail-client). Qui aggiungiamo la METADATA per le
// ANTEPRIME dei link condivisi (OpenGraph/Twitter): quando qualcuno incolla il
// link su WhatsApp/Telegram/Facebook/X vede titolo, autore e IMMAGINE del design.
// La query gira lato server ed è RESILIENTE: se il DB non risponde (o in sandbox)
// torna una metadata di default, la pagina non si rompe mai.
// ─────────────────────────────────────────────────────────────────────────────
import type { Metadata } from "next";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { DesignDetailClient } from "./design-detail-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const r: any = await db.execute(sql`
      SELECT pd."title", pd."thumbnailUrl",
             u."name" AS "authorName", u."handle" AS "authorHandle"
      FROM "public_design" pd
      LEFT JOIN "user" u ON u."id" = pd."userId"
      WHERE pd."id" = ${id} LIMIT 1
    `);
    const row = ((r?.rows ?? r ?? []) as any[])[0];
    if (!row) {
      return { title: "Design · Immaginia" };
    }
    const author = row.authorName ?? (row.authorHandle ? `@${row.authorHandle}` : null);
    const title = `${row.title}${author ? ` · ${author}` : ""} · Immaginia`;
    const description = author
      ? `${row.title}, by ${author}. Open it on Immaginia and use it as a free template.`
      : `${row.title} on Immaginia. Use it as a free template.`;
    // og:image = URL http servito dalla route (i crawler NON accettano data URL);
    // relativo → risolto in assoluto dal metadataBase del layout radice.
    const images = row.thumbnailUrl
      ? [{ url: `/d/${id}/og-image`, width: 1200, height: 900 }]
      : undefined;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        images,
      },
      twitter: {
        card: images ? "summary_large_image" : "summary",
        title,
        description,
        images: images?.map((i) => i.url),
      },
    };
  } catch {
    return { title: "Design · Immaginia" };
  }
}

export default async function DesignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <DesignDetailClient params={await params} />;
}
