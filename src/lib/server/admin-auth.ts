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
 * ⚠️ QUESTA E' LA FONTE UNICA dei ruoli del pannello. Chi vuole sapere se un
 * ruolo apre qualcosa importa queste funzioni: non si riscrive
 * `ruolo === "admin"` a casa propria, perche' una copia invecchia da sola e
 * nessuno se ne accorge finche' non e' tardi.
 *
 * Chi APRE il pannello /Admin: admin e superuser, ENTRAMBI.
 * La storia serve, perche' il commento che stava qui diceva il falso: il 16/8
 * Marco aveva chiesto «solo il super user», la voce 157 aveva chiuso la porta
 * all'admin, e il 17/8 si e' corretto — parole sue, «157 entrambi». La regola
 * valida e' questa: l'admin rientra, e torna a usare le rotte del pannello
 * come faceva prima della 157.
 */
export const ruoloApreIlPannello = (ruolo: string | null): boolean =>
  ruolo === "admin" || ruolo === "superuser";

/**
 * Chi CAMBIA i ruoli — e tira le altre leve che promuovono, pubblicano o
 * migrano: il solo superuser. L'admin legge e opera, ma NON sale.
 * ⚠️ In particolare non si promuove da solo: `/api/admin/claim-superuser`
 * passa di qui e non da `ruoloApreIlPannello`. Fino al 17/8 gli bastava il
 * ruolo admin, cioe' chiunque fosse admin poteva darsi il grado di capo: e'
 * una scala verso l'alto, ed e' l'unica cosa della 157 che NON torna indietro.
 */
export const ruoloCambiaIRuoli = (ruolo: string | null): boolean =>
  ruolo === "superuser";

/**
 * La chiave d'avvio (`ADMIN_SETUP_KEY`) apre SOLO finche' nel sistema non
 * esiste ancora alcun superuser: e' il primo avvio a database vuoto, l'unico
 * modo di creare il primo capo. Da li' in poi la chiave non e' piu' una via
 * d'ingresso, resta la sessione.
 * `superuserEsistente` e' `null` quando il database non risponde: in quel
 * caso la chiave non apre, perche' aprire «perche' non so» e' aprire.
 */
const chiaveDAvvioApre = (
  chiavePresente: boolean,
  superuserEsistente: boolean | null,
): boolean => chiavePresente && superuserEsistente === false;

/**
 * La tavola di verita' dell'INGRESSO nel pannello, in una funzione PURA per
 * poterla provare senza database: admin e superuser entrano; la chiave apre
 * solo a trono vuoto; chi non ha ruolo, e l'anonimo, restano fuori.
 */
export const puoEntrareNelPannello = (
  ruolo: string | null,
  chiavePresente: boolean,
  superuserEsistente: boolean | null,
): boolean =>
  ruoloApreIlPannello(ruolo) ||
  chiaveDAvvioApre(chiavePresente, superuserEsistente);

/**
 * La tavola di verita' della PROMOZIONE, gemella della precedente ma con una
 * differenza sola: il ruolo admin non basta. Serve il superuser, oppure la
 * chiave d'avvio a trono vuoto — che resta perche' senza di essa il primo
 * superuser non nascerebbe mai.
 */
export const puoCambiareIRuoli = (
  ruolo: string | null,
  chiavePresente: boolean,
  superuserEsistente: boolean | null,
): boolean =>
  ruoloCambiaIRuoli(ruolo) ||
  chiaveDAvvioApre(chiavePresente, superuserEsistente);

/** SQLSTATE di PostgreSQL per «la colonna non esiste» (undefined_column). */
const SQLSTATE_COLONNA_ASSENTE = "42703";

/**
 * Il messaggio ESATTO di PostgreSQL quando manca proprio `role`. Serve solo
 * come rete quando il driver non propaga lo SQLSTATE.
 * ⚠️ Si confronta per UGUAGLIANZA, non con un «contiene»: un `includes` di
 * «does not exist» prenderebbe anche la tabella mancante, un'altra colonna e
 * qualunque frase che finisca cosi', e aprirebbe la chiave d'avvio su guasti
 * che non c'entrano niente. Fail-closed vuol dire che il caso speciale e' UNO.
 */
const MESSAGGIO_COLONNA_ROLE_ASSENTE = 'column "role" does not exist';

/**
 * La colonna `role` non esiste ANCORA? E' il primo avvio, prima della migrate
 * v3 (`admin-migrations.ts`) che la crea: la colonna sta apposta fuori dallo
 * schema drizzle, perche' il login non deve dipendere da una colonna nuova.
 * Guarda anche dentro `cause`, perche' drizzle/neon incapsulano l'errore del
 * driver e lo SQLSTATE finisce un livello piu' sotto.
 */
const eColonnaRoleAssente = (e: unknown): boolean => {
  for (let x = e, salti = 0; x != null && salti < 5; salti++) {
    const err = x as { code?: unknown; message?: unknown; cause?: unknown };
    if (err.code === SQLSTATE_COLONNA_ASSENTE) {
      // 42703 su QUESTA query puo' riguardare solo `role`: e' l'unica colonna
      // che nomina. Se il messaggio c'e' e parla d'altro, non ci si fida.
      const m = typeof err.message === "string" ? err.message : "";
      if (m === "" || m === MESSAGGIO_COLONNA_ROLE_ASSENTE) return true;
      return false;
    }
    if (err.message === MESSAGGIO_COLONNA_ROLE_ASSENTE) return true;
    x = err.cause;
  }
  return false;
};

/**
 * `true` = esiste gia' un superuser, `false` = non esiste, `null` = non si sa.
 * Il trono vuoto e' l'unica condizione in cui la chiave d'avvio apre ancora.
 *
 * ⚠️ Il conteggio arriva INIETTATO per una ragione di sostanza, non di stile:
 * la regola che conta e' come si legge un GUASTO, e un guasto si prova solo
 * potendolo produrre. Senza questa cucitura restava provabile solo il caso
 * felice, ed e' esattamente li' che il difetto si nascondeva.
 *
 * ⚠️⚠️ E il difetto era vero: `catch { return null }` chiudeva la chiave
 * d'avvio al PRIMO avvio, quando la colonna `role` non esiste ancora — e con
 * la chiave chiusa la migrate che crea la colonna era irraggiungibile. Stallo
 * perfetto. Prima della migrate v3 nessuna riga PUO' essere superuser: il
 * trono vuoto e' un fatto, non un'ipotesi, quindi `false` e non `null`.
 * Ogni altro errore resta `null`, perche' aprire «perche' non so» e' aprire.
 */
export const esisteSuperuserDa = async (
  conta: () => Promise<number>,
): Promise<boolean | null> => {
  try {
    return (await conta()) > 0;
  } catch (e) {
    return eColonnaRoleAssente(e) ? false : null;
  }
};

export const esisteSuperuser = (): Promise<boolean | null> =>
  esisteSuperuserDa(async () => {
    const result = await db.execute(
      sql`SELECT count(*)::int AS n FROM "user" WHERE "role" = 'superuser'`,
    );
    const rows = result.rows as { n?: number | string }[];
    return Number(rows[0]?.n ?? 0);
  });

/**
 * La guardia delle rotte di LETTURA del pannello: le sue call-site sono la
 * mappa di cio' che il pannello mostra. Dal 17/8 apre di nuovo ad admin e
 * superuser insieme, che e' come stava prima della voce 157.
 */
export const allowAdminRead = async (c: AdminContext): Promise<boolean> => {
  const chiave = hasAdminSetupKey(c);
  return puoEntrareNelPannello(await getAdminRole(c), chiave, await superuserGiaEsistente(chiave));
};

/**
 * La guardia delle rotte che PROMUOVONO o toccano le leve di sistema
 * (ruoli, rivendicazione del superuser, manutenzione, pubblicazione): qui
 * l'admin non passa. Non e' lo stesso controllo di `allowAdminRead`, e non
 * deve tornare a esserlo.
 */
export const allowAdminSuper = async (c: AdminContext): Promise<boolean> => {
  const chiave = hasAdminSetupKey(c);
  return puoCambiareIRuoli(await getAdminRole(c), chiave, await superuserGiaEsistente(chiave));
};

// ── VOCE 163 — LA SCALA SI ALLUNGA: CHI MODERA NON TOCCA I SOLDI ────────────
// `moderatore` e `revisore` sono ruoli di CONTENUTO: il primo applica le
// misure (limita/sospendi) con la motivazione scritta obbligatoria, il
// secondo decide i RICORSI — idealmente una persona diversa da chi ha
// moderato. La colonna `role` è una stringa libera: qui bastano due
// predicati, nessuna migrazione. La separazione dai soldi è PER
// COSTRUZIONE: nessuno dei due comparisce in `ruoloApreIlPannello`, quindi
// non entrano nel pannello — e le rotte finanziarie (`/admin/abbonamenti`
// e compagnia) passano tutte da `allowAdminRead`, che guarda quella tavola.
// Un moderatore non eredita un euro di permessi dell'admin.
export const RUOLI_MODERAZIONE = ["moderatore", "revisore"] as const;
export type RuoloModerazione = (typeof RUOLI_MODERAZIONE)[number];

// VOCE 163 (lettera 219): i ruoli che il SUPERUSER può mettere via API e
// pannello. Fonte unica anche qui: il validatore di /admin/set-role e il
// <select> del pannello leggono QUESTO, non due elenchi scritti a mano —
// l'alternativa è la scala che si allunga in un posto e nell'altro no.
// «superuser» NON c'è e non ci sarà: entra solo dal seed della migrate
// (vedi il patto in testa a admin.ts), e nessuna tendina lo assegna.
export const RUOLI_ASSEGNABILI = ["user", "admin", ...RUOLI_MODERAZIONE] as const;
export type RuoloAssegnabile = (typeof RUOLI_ASSEGNABILI)[number];

export const ruoloModeraContenuti = (ruolo: string | null): boolean =>
  ruolo === "moderatore" || ruolo === "revisore";

/** Solo il revisore decide i ricorsi: il riesame è di un'altra persona. */
export const ruoloDecideIRicorsi = (ruolo: string | null): boolean =>
  ruolo === "revisore";

/**
 * Il conteggio dei superuser costa una query, e serve SOLO a decidere se la
 * chiave d'avvio vale ancora. Senza chiave nell'intestazione la domanda non
 * si pone: si risponde «il trono e' occupato» senza interrogare il database,
 * e la tavola di verita' chiude lo stesso — solo un giro di database in meno
 * su ognuna delle rotte del pannello.
 */
const superuserGiaEsistente = async (
  chiavePresente: boolean,
): Promise<boolean | null> => (chiavePresente ? esisteSuperuser() : true);
