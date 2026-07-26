// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI DELL'APPLICAZIONE nel database (26/7).
//
// Servono per le cose che il proprietario deve poter cambiare **senza un
// deploy**: prima fra tutte la configurazione SMTP. Le variabili d'ambiente
// restano la via di bootstrap e hanno la precedenza quando il database tace.
//
// **I segreti si salvano cifrati.** Una password SMTP in chiaro nel database
// significa che chiunque legga una copia del backup può mandare email a nome
// tuo. La chiave deriva da `AUTH_SECRET`, che esiste già ed è l'unico segreto
// di cui l'applicazione non può fare a meno: se cambia, i valori cifrati
// diventano illeggibili — ed è il comportamento giusto, meglio perdere una
// password che consegnarla.
// ─────────────────────────────────────────────────────────────────────────────
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

const ALGO = "aes-256-gcm";
const PREFIX = "enc:v1:";

const key = (): Buffer =>
  createHash("sha256")
    .update(process.env.AUTH_SECRET ?? "immaginia-dev-secret")
    .digest();

/** Cifra un valore. Torna una stringa riconoscibile dal suo prefisso. */
export const encryptSecret = (plain: string): string => {
  if (!plain) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
};

/**
 * Decifra. Se il valore non è cifrato lo torna com'è — così una riga scritta
 * a mano nel database continua a funzionare. Se è cifrato ma illeggibile
 * (chiave cambiata, dato corrotto) torna stringa vuota: mai un'eccezione, mai
 * un valore inventato.
 */
export const decryptSecret = (stored: string): string => {
  if (!stored) return "";
  if (!stored.startsWith(PREFIX)) return stored;
  try {
    const [ivB64, tagB64, dataB64] = stored.slice(PREFIX.length).split(":");
    const decipher = createDecipheriv(ALGO, key(), Buffer.from(ivB64, "base64"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
};

/**
 * Esito di una lettura. **`stato` esiste per un motivo pagato caro** (26/7):
 * la prima versione tornava una mappa vuota sia quando non c'era niente da
 * leggere sia quando la query falliva. Le due cose sembrano uguali e non lo
 * sono: il pannello diceva «impostazioni salvate» e un istante dopo «nessun
 * server configurato», perché ogni lettura falliva in silenzio e si ripiegava
 * sulle variabili d'ambiente. Un errore travestito da risposta valida è
 * peggio di un errore.
 */
export interface SettingsRead {
  values: Record<string, string>;
  stato: "ok" | "tabella-assente" | "errore";
  /** Il messaggio del database, quando c'è: serve a dire *cosa* non va. */
  dettaglio?: string;
}

/**
 * Legge un gruppo di impostazioni. Mai un'eccezione — ma dice sempre se ha
 * potuto leggere davvero.
 *
 * Si prende **tutta** la tabella e si filtra qui: contiene una manciata di
 * righe di configurazione, e una `WHERE "key" = ANY(...)` con un array
 * interpolato è esattamente ciò che si era rotto (Drizzle espande l'array in
 * `($1, $2)`, cioè un costruttore di riga, e Postgres rifiuta la query).
 * Nessun filtro, nessun modo di sbagliarlo.
 */
export const readSettings = async (keys: string[]): Promise<SettingsRead> => {
  if (!keys.length) return { values: {}, stato: "ok" };
  try {
    const result = await db.execute(
      sql`SELECT "key", "value" FROM "app_setting" LIMIT 500`,
    );
    const wanted = new Set(keys);
    const values: Record<string, string> = {};
    for (const row of rowsOf(result)) {
      const name = String(row.key);
      if (wanted.has(name)) values[name] = String(row.value ?? "");
    }
    return { values, stato: "ok" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // «relation does not exist» = migrazione non ancora eseguita: è un caso
    // previsto, con una risposta precisa da dare a chi guarda il pannello.
    const assente = /does not exist|relation .* does not exist/i.test(message);
    return {
      values: {},
      stato: assente ? "tabella-assente" : "errore",
      dettaglio: message.slice(0, 200),
    };
  }
};

/**
 * Scrive un gruppo di impostazioni. Torna false se la tabella non c'è.
 *
 * Chi chiama **non deve fidarsi del `true`** per dire all'utente «salvato e
 * attivo»: deve rileggere. Scrivere e leggere passano da due query diverse, e
 * finché non si è provata la seconda non si sa se la configurazione è viva.
 */
export const writeSettings = async (
  values: Record<string, string>,
  updatedBy: string | null,
): Promise<boolean> => {
  const entries = Object.entries(values);
  if (!entries.length) return true;
  try {
    for (const [name, value] of entries) {
      await db.execute(sql`
        INSERT INTO "app_setting" ("key", "value", "updatedBy", "updatedAt")
        VALUES (${name}, ${value}, ${updatedBy}, now())
        ON CONFLICT ("key") DO UPDATE SET
          "value" = EXCLUDED."value",
          "updatedBy" = EXCLUDED."updatedBy",
          "updatedAt" = now()
      `);
    }
    return true;
  } catch {
    return false;
  }
};
