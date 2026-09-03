// ─────────────────────────────────────────────────────────────────────────────
// L'INGRESSO DELL'OSPITE FUORI DA HONO (voce 248, tranche 2).
//
// La rotta di caricamento è un handler di Next (`src/app/api/upload/route.ts`),
// non una rotta Hono: non può usare `ospiteDalLink` di `collaboration.ts`, che
// vive dentro `creaApp` con le sue dipendenze iniettate. Qui c'è la stessa
// sequenza con il database di produzione — gettone vivo (revoca, scadenza,
// demo), poi la DECISIONE PURA `decidiIngressoOspite`, che è una sola per tutte
// le porte. Due porte con due regole sarebbero la storia di `haPro()`.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureCollaborationTables } from "@/db/ensure-product-tables";
import { projectShareLinks } from "@/db/schema";
import { decidiIngressoOspite, type EsitoIngresso } from "@/features/collaborazione/ospite";
import { pianoPagante, type Piano } from "@/features/subscriptions/piani";
import { eProgettoDemo } from "@/lib/demo";
import { PianoNonDisponibileError, pianoDiAffidabile } from "@/lib/server/abbonamento";
import { condivisioneModificabileOra } from "@/lib/server/finestra-condivisione";

export type LinkOspite = { id: string; projectId: string; userId: string; role: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Il link vivo per quel gettone, con le stesse tre condizioni di `activeLink`. */
export const linkVivo = async (token: string): Promise<LinkOspite | null> => {
  await ensureCollaborationTables();
  const righe = await db
    .select({
      id: projectShareLinks.id,
      projectId: projectShareLinks.projectId,
      userId: projectShareLinks.userId,
      role: projectShareLinks.role,
    })
    .from(projectShareLinks)
    .where(
      and(
        eq(projectShareLinks.tokenHash, hashToken(token)),
        isNull(projectShareLinks.revokedAt),
        gt(projectShareLinks.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const link = righe[0] ?? null;
  if (link && eProgettoDemo(link.projectId)) return null;
  return link;
};

/** Il piano pagante del proprietario; `null` = non leggibile (NON è gratis). */
const pianoDelProprietario = async (userId: string): Promise<Piano | null> => {
  try {
    return pianoPagante(await pianoDiAffidabile(userId));
  } catch (errore) {
    if (errore instanceof PianoNonDisponibileError) return null;
    throw errore;
  }
};

/**
 * L'ingresso completo: gettone → ruolo → interruttore → piano. Torna il link
 * quando la porta è aperta, altrimenti stato e nome del rifiuto.
 */
export const ingressoOspite = async (
  token: string,
): Promise<(EsitoIngresso & { ok: false }) | { ok: true; link: LinkOspite }> => {
  const link = await linkVivo(token).catch(() => null);
  const accesa = link ? await condivisioneModificabileOra() : false;
  const piano = link && accesa ? await pianoDelProprietario(link.userId) : null;
  const esito = decidiIngressoOspite({ link, accesa, piano });
  if (!esito.ok) return esito;
  return { ok: true, link: link as LinkOspite };
};
