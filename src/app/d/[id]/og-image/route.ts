// SOCIAL S1 (rifinitura OG) — serve la THUMBNAIL di un design pubblico come
// IMMAGINE vera (http), non come data URL: i crawler social (WhatsApp/FB/X)
// scaricano l'immagine da un URL, NON accettano i data: URL. Qui decodifichiamo
// il data URL salvato nel DB e lo restituiamo coi byte + content-type giusti.
// Se la thumbnail è già un URL http → redirect. Resiliente: DB muto → 404.
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const r: any = await db.execute(sql`
      SELECT "thumbnailUrl" FROM "public_design" WHERE "id" = ${id} LIMIT 1
    `);
    const row = ((r?.rows ?? r ?? []) as any[])[0];
    const url: string | undefined = row?.thumbnailUrl ?? undefined;
    if (!url) return new Response("no image", { status: 404 });

    const m = url.match(/^data:([^;]+);base64,(.+)$/);
    if (m) {
      const buffer = Buffer.from(m[2], "base64");
      return new Response(buffer, {
        headers: {
          "Content-Type": m[1],
          "Cache-Control": "public, max-age=86400, immutable",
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
