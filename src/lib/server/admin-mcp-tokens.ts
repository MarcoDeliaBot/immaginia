// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DELLE CHIAVI MCP, LATO SERVER (24/8) — SOLA LETTURA.
//
// La query sta qui e non nella rotta per la stessa ragione di
// `admin-users.ts` e `storage-health.ts`: la rotta si tiene il controllo
// d'accesso, che è l'unica cosa che deve sapere, e `admin.ts` resta sotto il
// suo tetto. Nessuna scrittura da questo modulo, per costruzione: revocare la
// chiave di un altro è una decisione di Marco (voce 212), non un endpoint.
//
// ⚠️ Scritto senza un database raggiungibile dal cantiere (`DATABASE_URL`
// assente, misurato il 24/8): provato solo con l'API sostituita nei test del
// browser, mai contro dati veri.
// ─────────────────────────────────────────────────────────────────────────────
import { desc, eq } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { apiTokens, users } from "@/db/schema";
import { ensureMcpTables } from "@/db/ensure-product-tables";
import { parseApiTokenScopes } from "@/lib/api-token";

/** Le ultime 200 chiavi emesse, con il proprietario accanto: chi legge il
 *  registro deve poter dire «di chi è questa» senza aprire un'altra tabella. */
export const elencoChiaviMcp = async () => {
  await ensureMcpTables();
  const righe = await db
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      prefix: apiTokens.prefix,
      scopes: apiTokens.scopes,
      createdAt: apiTokens.createdAt,
      expiresAt: apiTokens.expiresAt,
      lastUsedAt: apiTokens.lastUsedAt,
      revokedAt: apiTokens.revokedAt,
      ownerEmail: users.email,
      ownerName: users.name,
    })
    .from(apiTokens)
    .leftJoin(users, eq(users.id, apiTokens.userId))
    .orderBy(desc(apiTokens.createdAt))
    .limit(200);
  return righe.map((riga) => ({
    ...riga,
    scopes: parseApiTokenScopes(riga.scopes),
  }));
};
