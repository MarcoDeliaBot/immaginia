// SOCIAL S1 (rifinitura OG) — serve l'AVATAR di un profilo pubblico come
// immagine vera (http) per le anteprime dei link. Data URL → byte decodificati;
// URL http (es. avatar Google) → redirect. Resiliente: DB muto o assente → 404.
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { cachedPublicRead, TTL_IMMAGINE } from "@/lib/server/cached-read";

// Stessa ragione della miniatura dei design: la colonna contiene l'immagine
// intera, e a ogni mancato colpo di cache si rileggeva dal database.
const leggiAvatar = cachedPublicRead(
  "profilo-og",
  async (handle: string) => {
    const r: any = await db.execute(sql`
      SELECT "image" FROM "user" WHERE lower("handle") = ${handle} LIMIT 1
    `);
    return (((r?.rows ?? r ?? []) as any[])[0]?.image ?? null) as string | null;
  },
  { revalidate: TTL_IMMAGINE },
);

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  try {
    const { handle: rawHandle } = await params;
    const handle = rawHandle.toLowerCase();
    const url = (await leggiAvatar(handle)) ?? undefined;
    if (!url) return new Response("no image", { status: 404 });

    const m = url.match(/^data:([^;]+);base64,(.+)$/);
    if (m) {
      const buffer = Buffer.from(m[2], "base64");
      // s-maxage + CDN-Cache-Control (23/7): edge-cache reale su Vercel, non
      // solo cache browser. Questa route serve anche da AVATAR cacheabile per
      // le liste social (vedi lightAvatars in social.ts).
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
