import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// LO STESSO EVENTO DI STRIPE NON SI ELABORA DUE VOLTE (8/8, blocco 4)
//
// ── COSA SUCCEDEVA PRIMA ──
// Niente: il webhook non aveva nessuna protezione. Stripe **ritenta** — se
// rispondiamo male, o lentamente, o se la consegna si perde — e puo' consegnare
// anche in parallelo alla prima volta. Un `checkout.session.completed`
// riconsegnato faceva un secondo `INSERT` nella tabella `subscription`: una
// seconda riga per lo stesso abbonamento. E quella tabella e' quella **contata**
// per sapere quanti dei 500 posti promozionali restano, quindi una riga doppia
// ruba un posto a 5,90 a qualcuno che avrebbe pagato.
//
// ── ⚠️ L'ORDINE DELLE OPERAZIONI E' LA PARTE DELICATA ──
// La tentazione e' segnare l'evento come «fatto» appena arriva. Sarebbe la cosa
// peggiore: se poi il lavoro fallisce, oggi rispondiamo con un errore e Stripe
// ritenta — e il ritentativo ripara. Con la marcatura a monte e mai liberata, il
// ritentativo verrebbe **scartato** dalla deduplica e il pagamento non sarebbe
// registrato mai piu'. Si passerebbe da «una riga doppia» a «un abbonamento
// pagato che non esiste nel database», che e' incomparabilmente peggio.
//
// Quindi: si **prenota**, si lavora, e se il lavoro fallisce si **libera** la
// prenotazione prima di restituire l'errore. È la stessa forma di
// `mcp-idempotenza.ts`.
//
// ── ⚠️ E IN CASO DI GUASTO DEL DATABASE SI RIFIUTA, NON SI PROSEGUE ──
// `mcp-idempotenza.ts` in caso di guasto sceglie deliberatamente di proseguire:
// li' un doppione raro e' meglio di un servizio bloccato. Qui il calcolo e'
// opposto e va detto, perche' copiare quella scelta sembrerebbe naturale: se il
// database non risponde, il lavoro dei cinque rami del webhook fallirebbe
// comunque. Proseguire vorrebbe dire eseguirlo con la protezione spenta proprio
// nel momento peggiore. Rifiutare fa ritentare Stripe, che e' esattamente quello
// che serve.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A quale abbonamento si riferisce questo evento.
 *
 * Serve alla guardia sull'ordine di consegna: senza sapere il soggetto non si
 * può dire «per questo abbonamento è già arrivata una cancellazione più
 * recente».
 *
 * ⚠️ I cinque eventi che gestiamo lo portano in **tre posti diversi**, e nessuno
 * dei tre è ovvio: la sessione di pagamento ce l'ha in `subscription`, la
 * fattura pure, e gli eventi dell'abbonamento **sono** l'abbonamento, quindi sta
 * nel loro `id`. Sbagliare posto non darebbe un errore: darebbe `null`, cioè la
 * guardia spenta in silenzio.
 *
 * Prende una forma minima invece del tipo di Stripe apposta, così si può
 * provare senza costruire un evento vero.
 */
export const soggettoDi = (e: {
  type: string;
  data: { object: unknown };
}): string | null => {
  const o = (e.data?.object ?? {}) as Record<string, unknown>;
  if (e.type === "checkout.session.completed" || e.type.startsWith("invoice.")) {
    return typeof o.subscription === "string" ? o.subscription : null;
  }
  if (e.type.startsWith("customer.subscription.")) {
    return typeof o.id === "string" ? o.id : null;
  }
  return null;
};

/** Il minimo che serve sapere di un evento per registrarlo. */
export interface EventoStripe {
  id: string;
  type: string;
  /** Secondi dall'epoca, come li manda Stripe. */
  created: number;
  /** L'abbonamento a cui si riferisce, quando c'è. */
  soggetto?: string | null;
}

export type EsitoPrenotazione = "mio" | "gia-visto" | "database-giu";

/**
 * Prova a prendere in carico questo evento.
 *
 * `mio` = nessuno l'ha ancora elaborato, procedi.
 * `gia-visto` = è una riconsegna, rispondi 200 e non fare niente.
 * `database-giu` = non si sa, e non si tira a indovinare: rispondi 503.
 *
 * ⚠️ Una istruzione sola. Fra un `SELECT` e un `INSERT` ci sta un'altra
 * consegna dello stesso evento: entrambe leggerebbero «non c'è» e
 * proseguirebbero. La serializzazione deve venire dalla chiave primaria del
 * database, non dal nostro codice.
 */
export const prenotaEvento = async (e: EventoStripe): Promise<EsitoPrenotazione> => {
  try {
    const r = await db.execute(sql`
      INSERT INTO "stripe_evento" ("id", "tipo", "soggetto", "creatoIl")
      VALUES (${e.id}, ${e.type}, ${e.soggetto ?? null}, to_timestamp(${e.created}))
      ON CONFLICT ("id") DO NOTHING
      RETURNING "id"
    `);
    return rowsOf(r).length > 0 ? "mio" : "gia-visto";
  } catch {
    return "database-giu";
  }
};

/**
 * Restituisce l'evento al mittente: si potrà rielaborare al prossimo tentativo.
 *
 * Si chiama **solo** quando il lavoro è fallito. Se anche questa fallisce non
 * c'è niente da fare — e non si deve fare niente: peggiorare la risposta a
 * Stripe non aiuterebbe nessuno.
 */
export const liberaEvento = async (id: string): Promise<void> => {
  try {
    await db.execute(sql`DELETE FROM "stripe_evento" WHERE "id" = ${id}`);
  } catch {}
};

/**
 * Per questo abbonamento è già arrivata una **cancellazione più recente**?
 *
 * ⚠️ È un problema diverso dalla deduplica, e la deduplica non lo risolve.
 * `customer.subscription.deleted` porta la fine del periodo un giorno nel
 * passato, che è il modo con cui si toglie l'accesso. Se un
 * `invoice.payment_succeeded` per lo stesso abbonamento viene consegnato DOPO —
 * evento diverso, quindi la deduplica lo lascia passare, e fa bene — riscrive
 * quella data nel futuro e **resuscita l'accesso di un abbonamento cancellato**.
 * Nessun errore, nessun log: solo qualcuno che continua a usare il Pro dopo
 * aver disdetto.
 *
 * Stripe non garantisce l'ordine di consegna, e i ritentativi si sovrappongono
 * alle consegne originali: non è un caso di scuola.
 *
 * In caso di guasto del database torna `false` — cioè «procedi». Qui è il verso
 * giusto: chi chiama sta già decidendo cosa fare di un errore del database per
 * conto suo, e questa funzione non deve trasformare un dubbio in una revoca.
 */
export const cancellazionePiuRecente = async (
  soggetto: string | null | undefined,
  creato: number,
): Promise<boolean> => {
  if (!soggetto) return false;
  try {
    const r = await db.execute(sql`
      SELECT 1 FROM "stripe_evento"
      WHERE "soggetto" = ${soggetto}
        AND "tipo" = 'customer.subscription.deleted'
        AND "creatoIl" >= to_timestamp(${creato})
      LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};
