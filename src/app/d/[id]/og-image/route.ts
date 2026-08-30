// SOCIAL S1 (rifinitura OG) — serve la THUMBNAIL di un design pubblico come
// IMMAGINE vera (http), non come data URL: i crawler social (WhatsApp/FB/X)
// scaricano l'immagine da un URL, NON accettano i data: URL. Qui decodifichiamo
// il data URL salvato nel DB e lo restituiamo coi byte + content-type giusti.
// Se la thumbnail è già un URL http → redirect. Resiliente: DB muto → 404.
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { TAG_OG_DESIGN } from "@/lib/server/anteprima-design-cache";
import { cachedPublicRead, TTL_IMMAGINE } from "@/lib/server/cached-read";
import { nienteDemo } from "@/lib/server/demo-sql";

// Gli header CDN qui sotto fanno gia' il grosso: servita dall'edge, la
// miniatura non tocca il database. Ma a ogni MANCATO colpo di cache — regione
// nuova, deploy, scadenza — si rileggeva dal DB una colonna che contiene
// l'immagine intera in base64. E' la lettura piu' pesante fra le pubbliche,
// quindi vale la pena presidiarla anche a monte.
// Il nome è anche il TAG della cache, e vive in anteprima-design-cache.ts:
// il ritiro dalla pubblicazione lo butta (voce 272, M3).
const leggiMiniatura = cachedPublicRead(
  TAG_OG_DESIGN,
  async (id: string) => {
    const r: any = await db.execute(sql`
      SELECT "thumbnailUrl" FROM "public_design"
      WHERE "id" = ${id} AND ${nienteDemo()} LIMIT 1
    `);
    return (((r?.rows ?? r ?? []) as any[])[0]?.thumbnailUrl ?? null) as string | null;
  },
  { revalidate: TTL_IMMAGINE },
);

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const url = (await leggiMiniatura(id)) ?? undefined;
    if (!url) return new Response("no image", { status: 404 });

    const m = url.match(/^data:([^;]+);base64,(.+)$/);
    if (m) {
      const buffer = Buffer.from(m[2], "base64");
      // s-maxage + CDN-Cache-Control (23/7): prima c'era solo `max-age`, che
      // vale per il BROWSER ma non fa cachare Vercel all'edge → ogni richiesta
      // rileggeva i byte da Neon. Ora la miniatura del design (servita anche
      // alle liste social via lightThumbs) è servita dall'edge per giorni.
      const CACHE =
        "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800";
      return new Response(buffer, {
        headers: {
          "Content-Type": m[1],
          "Cache-Control": CACHE,
          "CDN-Cache-Control": CACHE,
        },
      });
    }
    if (/^https?:\/\//.test(url)) {
      return Response.redirect(url, 302);
    }
    return new Response("no image", { status: 404 });
  } catch {
    return new Response("error", { status: 500 });
  }
}
