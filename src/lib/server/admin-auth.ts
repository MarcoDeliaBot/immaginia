import { getAuthUser } from "@hono/auth-js";
import type { Context } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

export type AdminVariables = {
  authUser: unknown;
};

export type AdminContext = Context<{
  Variables: AdminVariables;
}>;

type AuthEnvelope = { token?: { id?: string } };

export const adminAuthUserId = (auth: unknown): string | undefined =>
  (auth as AuthEnvelope | null)?.token?.id;

export const hasAdminSetupKey = (c: AdminContext): boolean => {
  const expected = process.env.ADMIN_SETUP_KEY?.trim();
  const provided = c.req.header("x-admin-key")?.trim();
  return Boolean(expected && provided && provided === expected);
};

export const getAdminAuth = async (c: AdminContext) => {
  const cached = c.get("authUser");
  if (cached !== undefined) return cached;
  try {
    return await getAuthUser(c);
  } catch {
    return null;
  }
};

export const getAdminRole = async (
  c: AdminContext,
): Promise<string | null> => {
  try {
    const id = adminAuthUserId(await getAdminAuth(c));
    if (!id) return null;
    const result = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const rows = result.rows as { role?: string }[];
    return rows[0]?.role ?? null;
  } catch {
    return null;
  }
};

/**
 * La decisione della voce 157, detta in una funzione PURA per poterla
 * provare senza database: chi entra nel pannello?
 *  • il superuser, sempre;
 *  • la chiave d'avvio, SOLO finché nel sistema non esiste ancora alcun
 *    superuser (il primo avvio a database vuoto deve funzionare); dopo, la
 *    chiave non è più una via d'ingresso, resta la sessione superuser;
 *  • il ruolo admin NON entra più: «solo il super user deve avere accesso
 *    al pannello di controllo /Admin» (Marco, 16/8). Il ruolo admin resta
 *    scritto nel database, ma il pannello non gli apre piu' niente.
 * `superuserEsistente` è `null` quando il database non risponde: in quel
 * caso la chiave non apre, perche' aprire «perche' non so» e' aprire.
 */
export const puoEntrareNelPannello = (
  ruolo: string | null,
  chiavePresente: boolean,
  superuserEsistente: boolean | null,
): boolean => {
  if (ruolo === "superuser") return true;
  if (!chiavePresente) return false;
  return superuserEsistente === false;
};

/**
 * `true` = esiste gia' un superuser, `false` = non esiste, `null` = il
 * database non risponde. Il trono vuoto e' l'unica condizione in cui la
 * chiave d'avvio apre ancora.
 */
export const esisteSuperuser = async (): Promise<boolean | null> => {
  try {
    const result = await db.execute(
      sql`SELECT count(*)::int AS n FROM "user" WHERE "role" = 'superuser'`,
    );
    const rows = result.rows as { n?: number | string }[];
    return Number(rows[0]?.n ?? 0) > 0;
  } catch {
    return null;
  }
};

/**
 * Dal 17/8 (voce 157) leggere il pannello e' del superuser: le 37 rotte che
 * prima aprivano anche all'admin ora rispondono 401. La funzione mantiene
 * il nome storico perche' le sue call-site sono la mappa delle rotte di
 * lettura del pannello, ma la semantica e' quella del superuser.
 */
export const allowAdminRead = async (c: AdminContext): Promise<boolean> => {
  if (await hasBootstrapSetupKey(c)) return true;
  return (await getAdminRole(c)) === "superuser";
};

export const allowAdminSuper = async (c: AdminContext): Promise<boolean> =>
  allowAdminRead(c);

const hasBootstrapSetupKey = async (c: AdminContext): Promise<boolean> =>
  puoEntrareNelPannello(null, hasAdminSetupKey(c), await esisteSuperuser());
