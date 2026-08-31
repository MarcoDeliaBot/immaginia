// ─────────────────────────────────────────────────────────────────────────────
// IL PROFILO PUBBLICO, FUORI DALLA ROTTA (30/7).
//
// ── PERCHÉ È STATO ESTRATTO ──
// Aggiungendo gli attestati al profilo, `social.ts` ha superato il suo tetto di
// righe: 1129 su 1118. La risposta prevista dal budget è **estrarre, non alzare
// il tetto** — e qui è anche la scelta giusta di suo, perché quello che segue
// non è «una rotta»: è la raccolta dei dati di una persona, e la rotta doveva
// solo dire chi la sta chiedendo.
//
// ── LE DUE LETTURE CHE NON SI POSSONO UNIRE ──
// L'utente e i suoi design sono due query e restano due: unirle con una `JOIN`
// darebbe la riga dell'utente ripetuta sessanta volte, cioè sessanta copie di
// bio, sito e collegamenti per una pagina che ne mostra una.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { attestatiPubblici } from "@/lib/server/public-certificates";
import { nienteDemo } from "@/lib/server/demo-sql";
import { politicaContatto, type PoliticaContatto } from "@/lib/server/contatti-store";

export interface ProfiloGrezzo {
  utente: Record<string, unknown>;
  design: Record<string, unknown>[];
  links: string[];
  attestati: Awaited<ReturnType<typeof attestatiPubblici>>;
  // Voce 36: «questa persona si puo' contattare, e io posso farlo adesso?».
  // Sta qui e non nella rotta perche' e' parte di quello che serve per
  // DISEGNARE un profilo, esattamente come gli attestati e i conteggi.
  contatto: { contatti: PoliticaContatto };
}

/**
 * Tutto quello che serve per disegnare un profilo pubblico, o `null` se
 * l'@handle non esiste.
 *
 * Gli attestati arrivano da una lettura **in cache**: calcolarli vuol dire una
 * manciata di `count(*)`, e su una pagina pubblica moltiplicati per ogni
 * visitatore e per ogni crawler sono esattamente la forma con cui il 26/7 è
 * finita la quota di Neon.
 */
export const profiloPerHandle = async (
  handle: string,
  meId: string | null = null,
): Promise<ProfiloGrezzo | null> => {
  const ur = await db.execute(sql`
    SELECT "id", "name", "image", "handle", "bio",
           "country", "website", "links", "publicEmail"
    FROM "user" WHERE lower("handle") = ${handle} LIMIT 1
  `);
  const utente = rowsOf(ur)[0] as Record<string, unknown> | undefined;
  if (!utente) return null;

  const dr = await db.execute(sql`
    SELECT "id", "projectId", "title", "thumbnailUrl",
           "width", "height", "likeCount"
    FROM "public_design"
    WHERE "userId" = ${utente.id} AND ${nienteDemo()}
    ORDER BY "publishedAt" DESC LIMIT 60
  `);

  // I collegamenti sono JSON in una colonna di testo: se qualcuno li ha
  // scritti storti, il profilo si apre comunque senza collegamenti. Perdere la
  // pagina intera per una parentesi sbagliata sarebbe sproporzionato.
  let links: string[] = [];
  try {
    links = utente.links ? JSON.parse(String(utente.links)) : [];
  } catch {}

  const [attestati, contatti] = await Promise.all([
    attestatiPubblici(
      String(utente.id),
      typeof utente.handle === "string" ? utente.handle : "",
    ),
    politicaContatto(String(utente.id), meId),
  ]);

  return {
    utente,
    design: rowsOf(dr) as Record<string, unknown>[],
    links,
    attestati,
    contatto: { contatti },
  };
};

/**
 * L'@handle di un utente, o `null` se non ce l'ha ancora (o la colonna non
 * risponde). Nata dentro la rotta di pubblicazione come try/catch generico:
 * qui perché «chi è questa persona» è il mestiere di questo modulo, non di
 * una rotta — e la rotta resta sottile.
 */
export const handleDiUtente = async (userId: string): Promise<string | null> => {
  try {
    const hr = await db.execute(
      sql`SELECT "handle" FROM "user" WHERE "id" = ${userId} LIMIT 1`,
    );
    const handle = (rowsOf(hr)[0] as Record<string, unknown> | undefined)?.handle;
    return typeof handle === "string" && handle ? handle : null;
  } catch {
    return null;
  }
};
