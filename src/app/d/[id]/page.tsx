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
import { TAG_META_DESIGN } from "@/lib/server/anteprima-design-cache";
import { cachedPublicRead } from "@/lib/server/cached-read";
import { DesignDetailClient } from "./design-detail-client";
import { nienteDemo } from "@/lib/server/demo-sql";

// Questa lettura girava a OGNI visita e a ogni anteprima di link: la misura del
// traffico (`scripts/db-egress-audit.mjs`) l'ha indicata come prima voce da
// presidiare. Adesso una sola lettura serve tutti i visitatori per cinque
// minuti — il prezzo e' che un titolo appena cambiato compare con quel ritardo.
// Il nome è anche il TAG della cache, e vive in anteprima-design-cache.ts:
// il ritiro dalla pubblicazione lo butta (voce 272, M3).
const leggiDesign = cachedPublicRead(TAG_META_DESIGN, async (id: string) => {
  const r: any = await db.execute(sql`
    SELECT pd."title", pd."thumbnailUrl",
           u."name" AS "authorName", u."handle" AS "authorHandle"
    FROM "public_design" pd
    LEFT JOIN "user" u ON u."id" = pd."userId"
    WHERE pd."id" = ${id} AND ${nienteDemo("pd")} LIMIT 1
  `);
  return ((r?.rows ?? r ?? []) as any[])[0] ?? null;
});

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const row = await leggiDesign(id);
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
      // ⚠️ IL CANONICAL PROPRIO, E NON È UN DETTAGLIO (7/8, misurato in
      // produzione). Senza questa riga la pagina eredita
      // `alternates: { canonical: "/" }` dal layout radice — cioè **dichiara a
      // Google di essere una copia della home**, che è uno degli errori che
      // Google elenca per nome, e il cui esito è: non viene indicizzata affatto.
      // Erano le UNICHE due rotte del sito senza canonical proprio, e sono
      // esattamente le due del livello social: il design pubblicato e il
      // profilo. Cioè i due anelli del ciclo che Marco ha deciso il 20/7 —
      // «CREA → PUBBLICA → CONDIVIDI → **un altro utente scopre** → USA COME
      // MODELLO» — erano spenti da una riga scritta altrove.
      // Il gate SEO non poteva vederlo: legge la sitemap, e queste due rotte
      // nella sitemap non ci sono (voce aperta).
      alternates: { canonical: `/d/${id}` },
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
