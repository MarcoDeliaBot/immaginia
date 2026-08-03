import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { projects, users } from "@/db/schema";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// I TEMPLATE DEL PANNELLO, FUORI DALLA ROTTA (2/8, ottava estrazione)
//
// ── PERCHÉ, E DETTO SENZA GIRARCI INTORNO ──
// L'interruttore «Solo Pro» ha aggiunto 30 righe a `admin.ts` e l'ha portato a
// **1153 righe contro un tetto di 1126**. Il budget ha fatto il suo lavoro; io
// no — ho riportato `npm run check` come verde due volte, perché il comando
// finiva con `; echo "exit=$?"` e quell'`echo` riesce SEMPRE. La notifica
// diceva «exit 0» parlando dell'`echo`, non del controllo, e nel log c'era
// scritto «Budget superati». È la stessa famiglia della verifica che passa per
// il motivo sbagliato, in una forma nuova: non ho letto il numero, ho creduto
// all'involucro che lo conteneva.
//
// La regola di questo repository è che un tetto si paga estraendo, mai
// alzandolo. Quindi le tre rotte `manage-templates` lasciano qui il lavoro sui
// DATI e si tengono quello che è loro: **il controllo d'accesso**.
//
// ── DOVE PASSA IL CONFINE ──
// `allow` e `allowSuper` restano nella rotta e NON entrano qui. Non è
// pignoleria: un modulo che sapesse anche decidere chi può fare cosa sarebbe un
// secondo posto dove sbagliarsi sui permessi, ed è lo stesso motivo per cui la
// regola del Pro vive in un posto solo (`lib/server/abbonamento.ts`).
// Qui dentro si assume che il permesso sia già stato dato.
// ─────────────────────────────────────────────────────────────────────────────

/** L'elenco per il pannello: metadati + proprietario, mai il disegno. */
export const elencoTemplateAdmin = async () => {
  const r = await db.execute(sql`
    SELECT p."id", p."name", p."thumbnailUrl" AS "thumbnailUrl",
           p."width", p."height", p."isPro" AS "isPro", p."userId" AS "userId",
           u."email" AS "ownerEmail", u."name" AS "ownerName",
           to_char(p."updatedAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt"
    FROM "project" p
    LEFT JOIN "user" u ON u."id" = p."userId"
    WHERE p."isTemplate" = true AND p."deletedAt" IS NULL
    ORDER BY p."updatedAt" DESC
    LIMIT 300
  `);
  return rowsOf(r);
};

export type EsitoModifica =
  | { ok: true; data: { id: string; name: string | null; userId: string; isPro: boolean | null } }
  | { ok: false; errore: "target-user-not-found" | "not-found" };

/**
 * Rinomina, riassegna e/o riserva agli abbonati.
 *
 * ⚠️ `isPro` si scrive con `!== undefined` e non con un `if (isPro)`: con la
 * seconda forma **spegnere** il Pro sarebbe impossibile, perché `false` è falsy
 * e il campo non entrerebbe mai nella modifica. Un interruttore che accende e
 * non spegne è peggio di nessun interruttore.
 */
export const modificaTemplate = async (
  projectId: string,
  campi: { name?: string; userId?: string; isPro?: boolean },
): Promise<EsitoModifica> => {
  if (campi.userId) {
    const [u] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, campi.userId))
      .limit(1);
    if (!u) return { ok: false, errore: "target-user-not-found" };
  }
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (campi.name) patch.name = campi.name;
  if (campi.userId) patch.userId = campi.userId;
  if (campi.isPro !== undefined) patch.isPro = campi.isPro;

  const data = await db
    .update(projects)
    .set(patch)
    .where(and(eq(projects.id, projectId), eq(projects.isTemplate, true)))
    .returning({
      id: projects.id,
      name: projects.name,
      userId: projects.userId,
      isPro: projects.isPro,
    });
  return data[0] ? { ok: true, data: data[0] } : { ok: false, errore: "not-found" };
};

/**
 * Toglie dai template (`unpublish`) o lo fa sparire ovunque (`purge`).
 *
 * `purge` è un soft-delete: `deletedAt` più `isTemplate: false`. Il progetto
 * resta nel database perché è di qualcuno — cancellarlo davvero vorrebbe dire
 * buttare il lavoro di una persona per una decisione di catalogo.
 */
export const togliTemplate = async (projectId: string, mode: "purge" | "unpublish") => {
  const patch: Record<string, unknown> =
    mode === "purge"
      ? { deletedAt: new Date(), isTemplate: false, updatedAt: new Date() }
      : { isTemplate: false, updatedAt: new Date() };
  const data = await db
    .update(projects)
    .set(patch)
    .where(eq(projects.id, projectId))
    .returning({ id: projects.id, name: projects.name });
  return data[0] ?? null;
};
