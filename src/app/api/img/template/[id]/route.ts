// ─────────────────────────────────────────────────────────────────────────────
// Anteprima di un TEMPLATE come immagine vera e CACHEABILE all'edge.
//
// Perché una route DEDICATA e non quella nella catch-all /api/[[...route]]:
// quella catch-all è marcata `export const dynamic = "force-dynamic"` (serve a
// /explore, /feed… per dati sempre freschi), che spinge Next verso il no-store
// e ostacola la cache CDN ("Vercel edge cache trap"). Qui, FUORI dalla catch-all
// e SENZA force-dynamic, gli header di cache vengono onorati: Vercel legge la
// miniatura da Neon UNA volta e poi la serve dall'edge per giorni → l'egress
// Neon delle anteprime (landing + /modelli dai crawler + pannello editor) crolla.
//
// `CDN-Cache-Control` mira alla cache di Vercel a parte (onorata a prescindere),
// `Cache-Control` vale per il browser. Le miniature dei template hanno id
// stabile e cambiano rarissimamente → cache lunga con revalidate in background.
// ─────────────────────────────────────────────────────────────────────────────
import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { cachedPublicRead, TTL_IMMAGINE } from "@/lib/server/cached-read";

// Gli header CDN qui sotto reggono gia' il grosso e la selezione porta via una
// colonna sola: questa rotta era la meno grave delle cinque. La cache a monte
// serve per i mancati colpi — deploy, regioni nuove, scadenza — dove altrimenti
// si torna a leggere una miniatura dal database.
const leggiMiniatura = cachedPublicRead(
  "template-thumb",
  async (id: string) => {
    const rows = await db
      .select({ thumbnailUrl: projects.thumbnailUrl })
      .from(projects)
      .where(and(eq(projects.id, id), eq(projects.isTemplate, true), isNull(projects.deletedAt)))
      .limit(1);
    return rows[0]?.thumbnailUrl ?? null;
  },
  { revalidate: TTL_IMMAGINE },
);

const CACHE =
  "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 100) return new Response("bad-id", { status: 400 });
  try {
    const thumb = (await leggiMiniatura(id))?.trim();
    if (!thumb) return new Response("not-found", { status: 404 });
    // già un URL http o un path pubblico → redirect (niente byte da Neon)
    if (/^https?:\/\//i.test(thumb)) return Response.redirect(thumb, 302);
    if (thumb.startsWith("/")) {
      return Response.redirect(new URL(thumb, req.url).toString(), 302);
    }
    const m = thumb.match(
      /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/,
    );
    if (!m || m[2].length > 4_000_000) {
      return new Response("invalid-thumbnail", { status: 422 });
    }
    const bytes = Buffer.from(m[2], "base64");
    return new Response(bytes, {
      headers: {
        "Content-Type": m[1],
        "Cache-Control": CACHE,
        "CDN-Cache-Control": CACHE,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    // Neon irraggiungibile: errore pulito, il client mostra il segnaposto.
    return new Response("unavailable", { status: 503 });
  }
}
