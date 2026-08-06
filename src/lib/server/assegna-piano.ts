import { desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { pianiAssegnati } from "@/db/schema";
import { ePiano, type Piano } from "@/features/subscriptions/piani";

// ─────────────────────────────────────────────────────────────────────────────
// ASSEGNARE UN PIANO A MANO (voce 66, chiesta da Marco il 3/8, ritrovata il 6/8)
//
// ── PERCHÉ QUESTO FILE NON ESISTEVA, ED È IL PUNTO ──
// La tabella `piano_assegnato` c'era dal 3/8, la migrazione la creava e
// `abbonamento.ts` la **leggeva** per decidere il piano di una persona. Ma
// **nessuna riga del progetto ci scriveva dentro**: metà struttura, con la porta
// murata. Non si vedeva perché `BETA_OPEN_ACCESS` rende tutti Ultra — si sarebbe
// scoperto il giorno del lancio, cioè il giorno peggiore.
//
// ── È UN REGISTRO, NON UN INTERRUTTORE ──
// Assegnare **aggiunge una riga**, non ne modifica una. Lo stato corrente è
// l'ultima riga per persona (`abbonamento.ts` ordina per `createdAt DESC` e
// prende una sola riga). Il motivo è quello scritto nello schema: con una riga
// mutabile il «motivo obbligatorio» sarebbe una falsa garanzia — obbligatorio da
// scrivere e distrutto al cambio successivo. Così invece resta scritto **chi ha
// deciso, quando e perché**, e ogni decisione è reversibile senza cancellare la
// precedente.
//
// ── «gratis» È UN'ASSEGNAZIONE, NON UNA CANCELLAZIONE ──
// Togliere un regalo si fa scrivendo `gratis`, non cancellando la riga vecchia:
// altrimenti sparirebbe la traccia del regalo insieme al regalo. E chi paga con
// Stripe resta Pro comunque — `risolviPiano` prende il piano **più alto** fra le
// fonti, quindi assegnare `gratis` non toglie niente a chi ha pagato davvero.
//
// ⚠️ Sta qui e non nella rotta perché `admin.ts` è **esattamente** al suo tetto
// di 1108 righe. La regola 18 dice che il tetto non si alza: la rotta è un
// modulo suo e sottile, il lavoro vive qui.
// ─────────────────────────────────────────────────────────────────────────────

export interface Assegnazione {
  userId: string;
  piano: Piano;
  motivo: string;
  /** Chi ha deciso. L'id del superuser, o `null` se si è entrati con la chiave. */
  assegnatoDa: string | null;
  /** `null` = per sempre. Un regalo può avere una fine (tre mesi al beta tester). */
  scadeIl: Date | null;
}

export interface EsitoAssegnazione {
  ok: boolean;
  errore?: "piano-sconosciuto" | "motivo-mancante" | "scadenza-nel-passato" | "database";
}

/**
 * Controlla la richiesta **prima** di toccare il database. Pura: si prova senza
 * database e senza rete, ed è dove vivono le tre regole che contano.
 */
export const controllaAssegnazione = (
  a: { piano: string; motivo: string; scadeIl: Date | null },
  adesso: number = Date.now(),
): EsitoAssegnazione => {
  if (!ePiano(a.piano)) return { ok: false, errore: "piano-sconosciuto" };
  // ⚠️ Il motivo è **obbligatorio**, e non è pignoleria: fra sei mesi «perché
  // questa persona ha l'Ultra?» è una domanda che si fa davvero, e la risposta
  // o è scritta qui o non esiste da nessuna parte.
  if (a.motivo.trim().length < 3) return { ok: false, errore: "motivo-mancante" };
  // Una scadenza già passata assegnerebbe un piano già scaduto: è quasi sempre
  // un errore di battitura, e accettarla in silenzio farebbe credere a chi la
  // scrive di aver regalato qualcosa.
  if (a.scadeIl && a.scadeIl.getTime() <= adesso) {
    return { ok: false, errore: "scadenza-nel-passato" };
  }
  return { ok: true };
};

/** Scrive la riga. Torna `false` senza lanciare se il database non risponde. */
export const assegnaPiano = async (a: Assegnazione): Promise<EsitoAssegnazione> => {
  const controllo = controllaAssegnazione(a);
  if (!controllo.ok) return controllo;
  try {
    await db.insert(pianiAssegnati).values({
      userId: a.userId,
      piano: a.piano,
      motivo: a.motivo.trim(),
      assegnatoDa: a.assegnatoDa,
      scadeIl: a.scadeIl,
      createdAt: new Date(),
    });
    return { ok: true };
  } catch (errore) {
    console.error("[piani] assegnazione non riuscita", errore);
    return { ok: false, errore: "database" };
  }
};

export interface RigaAssegnata {
  userId: string;
  piano: Piano;
  motivo: string | null;
  scadeIl: string | null;
  createdAt: string | null;
}

/**
 * L'assegnazione **corrente** di più persone, in una query sola.
 *
 * ⚠️ Una query per riga della tabella utenti sarebbe stata la strada ovvia e la
 * più cara: il 26/7 una lettura per scheda ha esaurito la quota del database.
 * `DISTINCT ON` prende l'ultima riga per persona in un colpo — è la stessa cosa
 * che fa `abbonamento.ts` per una persona sola, applicata a un elenco.
 */
export const assegnazioniCorrenti = async (
  userIds: string[],
): Promise<RigaAssegnata[]> => {
  if (!userIds.length) return [];
  try {
    const righe = await db
      .selectDistinctOn([pianiAssegnati.userId], {
        userId: pianiAssegnati.userId,
        piano: pianiAssegnati.piano,
        motivo: pianiAssegnati.motivo,
        scadeIl: pianiAssegnati.scadeIl,
        createdAt: pianiAssegnati.createdAt,
      })
      .from(pianiAssegnati)
      .where(inArray(pianiAssegnati.userId, userIds))
      .orderBy(pianiAssegnati.userId, desc(pianiAssegnati.createdAt));
    return righe
      .filter((r) => ePiano(r.piano))
      .map((r) => ({
        userId: r.userId,
        piano: r.piano as Piano,
        motivo: r.motivo,
        scadeIl: r.scadeIl ? r.scadeIl.toISOString() : null,
        createdAt: r.createdAt ? r.createdAt.toISOString() : null,
      }));
  } catch (errore) {
    // Il pannello deve aprirsi lo stesso: senza queste righe mostra «—», che è
    // la verità («non lo so»), invece di una schermata rotta.
    console.error("[piani] lettura delle assegnazioni non riuscita", errore);
    return [];
  }
};

/** Lo storico di una persona: serve a rispondere a «perché ha questo piano?». */
export const storicoDi = async (userId: string, quante = 20) => {
  try {
    return await db
      .select()
      .from(pianiAssegnati)
      .where(eq(pianiAssegnati.userId, userId))
      .orderBy(desc(pianiAssegnati.createdAt))
      .limit(quante);
  } catch {
    return [];
  }
};

/** Quante assegnazioni ci sono in tutto. Usata dalla diagnostica del pannello. */
export const quanteAssegnazioni = async (): Promise<number> => {
  try {
    const r = await db.execute(sql`SELECT count(*)::int AS "n" FROM "piano_assegnato"`);
    const righe = (r as unknown as { rows?: { n?: number }[] }).rows ?? [];
    return Number(righe[0]?.n) || 0;
  } catch {
    return 0;
  }
};
