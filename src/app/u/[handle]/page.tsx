// ─────────────────────────────────────────────────────────────────────────────
// SOCIAL S1 — /u/<handle>: WRAPPER server. Il profilo interattivo vive nel
// client (profile-client). Qui la METADATA per le ANTEPRIME dei link condivisi:
// chi incolla il link a un profilo vede nome, @handle, bio e avatar. Query lato
// server RESILIENTE: DB muto → metadata di default, la pagina non si rompe.
// ─────────────────────────────────────────────────────────────────────────────
import type { Metadata } from "next";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { cachedPublicRead } from "@/lib/server/cached-read";

// Un profilo pubblico lo guardano in molti e cambia di rado: la lettura per
// ogni singola visita era una delle cinque voci indicate dalla misura del
// traffico. Cinque minuti di ritardo su una bio appena cambiata, in cambio di
// una lettura sola per tutti i visitatori.
const leggiProfilo = cachedPublicRead("profilo-meta", async (handle: string) => {
  const r: any = await db.execute(sql`
    SELECT "name", "image", "handle", "bio"
    FROM "user" WHERE lower("handle") = ${handle} LIMIT 1
  `);
  return ((r?.rows ?? r ?? []) as any[])[0] ?? null;
});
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
    const row = await leggiProfilo(handle);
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
      alternates: { canonical: `/u/${handle}` },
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
