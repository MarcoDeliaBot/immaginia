// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1 — /u/<handle>: WRAPPER server. Il profilo interattivo vive nel
// client (profile-client). Qui la METADATA per le ANTEPRIME dei link condivisi:
// chi incolla il link a un profilo vede nome, @handle, bio e avatar. Query lato
// server RESILIENTE: DB muto → metadata di default, la pagina non si rompe.
// ─────────────────────────────────────────────────────────────────────────────
import type { Metadata } from "next";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ProfileClient } from "./profile-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handle = rawHandle.toLowerCase();
  try {
    const r: any = await db.execute(sql`
      SELECT "name", "image", "handle", "bio"
      FROM "user" WHERE lower("handle") = ${handle} LIMIT 1
    `);
    const row = ((r?.rows ?? r ?? []) as any[])[0];
    if (!row) {
      return { title: `@${rawHandle} · Immaginia` };
    }
    const name = row.name ?? `@${row.handle ?? rawHandle}`;
    const title = `${name} (@${row.handle ?? rawHandle}) · Immaginia`;
    const description = row.bio
      ? String(row.bio)
      : `${name}'s designs on Immaginia. Follow to see their new creations.`;
    // og:image = URL http servito dalla route (no data URL per i crawler);
    // relativo → assoluto via metadataBase del layout radice.
    const images = row.image
      ? [{ url: `/u/${handle}/og-image` }]
      : undefined;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "profile",
        images,
      },
      twitter: {
        card: images ? "summary" : "summary",
        title,
        description,
        images: images?.map((i) => i.url),
      },
    };
  } catch {
    return { title: `@${rawHandle} · Immaginia` };
  }
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return <ProfileClient params={await params} />;
}
