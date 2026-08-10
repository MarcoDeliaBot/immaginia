// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DELLE RICHIESTE DI RECESSO E RIMBORSO (10/8)
//
// ── PERCHÉ ESISTE ──
// I Termini (sez. 11) promettono il rimborso **entro 14 giorni** dalla richiesta.
// Fino a oggi quella promessa non aveva niente sotto: nessuna rotta, nessuna
// tabella, nessuno scadenzario. Una richiesta arrivava per email a
// `info@immaginia.com` e viveva in una casella di posta — cioè in un posto dove
// nessuno può dire quante ce ne sono, da quanti giorni, e quali stanno per
// scadere. Un termine di legge senza un registro è un termine che si scopre di
// aver mancato.
//
// ── ⚠️ QUI NON SI MUOVE DENARO, ED È VOLUTO ──
// Il rimborso vero si esegue sul cruscotto Stripe, a mano. Questo modulo
// registra la **richiesta** e il suo termine, e il pannello li mostra: serve ad
// accorgersi, non a pagare. Automatizzare un movimento di denaro è una cosa che
// si decide, non che si aggiunge di passaggio — ed è una decisione di Marco.
//
// ── LA SCADENZA SI CALCOLA, NON SI SCRIVE ──
// Non c'è una colonna `scadenza`: si somma alla data della richiesta. Una data
// scritta due volte è una data che prima o poi diverge, e questa è la data che
// dice se abbiamo rispettato la legge.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

/** I 14 giorni dell'art. 56 del Codice del Consumo. */
export const GIORNI_PER_RIMBORSARE = 14;
const GIORNO_MS = 24 * 60 * 60 * 1000;

export type TipoRichiesta = "recesso" | "rimborso";
export const TIPI_RICHIESTA = ["recesso", "rimborso"] as const;

export const eTipoRichiesta = (v: unknown): v is TipoRichiesta =>
  typeof v === "string" && (TIPI_RICHIESTA as readonly string[]).includes(v);

export interface RichiestaRecesso {
  id: string;
  userId: string | null;
  email: string | null;
  tipo: string;
  motivo: string | null;
  quando: string;
  chiusaIl: string | null;
  /** Giorni che mancano al termine di legge. Negativo = **siamo in ritardo**. */
  giorniRimasti: number;
}

/**
 * Quanti giorni restano per rimborsare.
 *
 * ⚠️ Si arrotonda **per difetto**: mezza giornata in meno è meglio di mezza
 * giornata di illusione, perché dall'altra parte c'è un termine di legge.
 */
export const giorniRimasti = (creata: Date, adesso: number): number =>
  Math.floor((creata.getTime() + GIORNI_PER_RIMBORSARE * GIORNO_MS - adesso) / GIORNO_MS);

/** Registra una richiesta. Non manda niente e non muove niente. */
export const registraRichiesta = async (opts: {
  userId: string | null;
  email: string | null;
  tipo: TipoRichiesta;
  motivo: string | null;
}): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "recesso_richiesta" ("userId", "email", "tipo", "motivo")
      VALUES (${opts.userId}, ${opts.email}, ${opts.tipo}, ${opts.motivo})
    `);
    return true;
  } catch (e) {
    // ⚠️ Rumoroso: una richiesta di recesso persa e' un obbligo di legge perso,
    // e a differenza di un premio non si recupera guardando il registro dopo.
    console.error("[recesso] richiesta NON registrata", opts.email, e);
    return false;
  }
};

/**
 * Le richieste ancora aperte, la più vecchia per prima: è quella che scade.
 *
 * ⚠️ Torna **`null`** se il registro non si riesce a leggere, e non un elenco
 * vuoto. La differenza non è formale: «nessuna richiesta aperta» è la frase più
 * rassicurante del pannello, e prima di questa riga era anche la risposta che
 * arrivava quando la tabella **non esisteva** — cioè quando le richieste si
 * stavano perdendo. Misurato in produzione il 10/8: il pannello diceva «Nessuna
 * richiesta aperta» con la migrazione non ancora eseguita. Una sonda che
 * risponde «tutto a posto» anche da spenta non è una sonda.
 */
export const richiesteAperte = async (
  adesso: number = Date.now(),
): Promise<RichiestaRecesso[] | null> => {
  try {
    const r = await db.execute(sql`
      SELECT "id", "userId", "email", "tipo", "motivo",
             "createdAt",
             to_char("chiusaIl", 'YYYY-MM-DD HH24:MI') AS "chiusa"
        FROM "recesso_richiesta"
       WHERE "chiusaIl" IS NULL
       ORDER BY "createdAt" ASC
       LIMIT 50
    `);
    return rowsOf(r).map((x) => {
      const creata = new Date(String(x.createdAt));
      return {
        id: String(x.id),
        userId: x.userId ? String(x.userId) : null,
        email: x.email ? String(x.email) : null,
        tipo: String(x.tipo ?? "recesso"),
        motivo: x.motivo ? String(x.motivo) : null,
        quando: creata.toISOString().slice(0, 16).replace("T", " "),
        chiusaIl: x.chiusa ? String(x.chiusa) : null,
        giorniRimasti: giorniRimasti(creata, adesso),
      };
    });
  } catch (e) {
    console.error("[recesso] registro NON leggibile", e);
    return null;
  }
};

/** Segna una richiesta come gestita. Il denaro si è mosso su Stripe, non qui. */
export const chiudiRichiesta = async (id: string): Promise<boolean> => {
  try {
    const r = await db.execute(sql`
      UPDATE "recesso_richiesta" SET "chiusaIl" = now()
       WHERE "id" = ${id} AND "chiusaIl" IS NULL
      RETURNING "id"
    `);
    return rowsOf(r).length > 0;
  } catch (e) {
    console.error("[recesso] chiusura fallita", id, e);
    return false;
  }
};
