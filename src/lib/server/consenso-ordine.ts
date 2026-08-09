import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { VERSIONE_TERMINI } from "@/features/legal/versione";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONSENSO A UN ORDINE, SCRITTO PRIMA DI APRIRE STRIPE (8/8)
//
// ── LE DUE SPUNTE, E PERCHÉ SONO DUE ──
// Sono due fatti giuridici diversi, e tenerli insieme li annullerebbe entrambi.
//
// **1. L'obbligo di pagare.** L'art. 51 comma 2 del Codice del Consumo pretende
// che, direttamente prima del pulsante, il cliente veda quattro cose —
// caratteristiche, prezzo totale IVA inclusa per periodo, durata e come si
// disdice, eventuale durata minima — e riconosca **espressamente** che l'ordine
// comporta l'obbligo di pagare. La sanzione è la più dura del sistema: se manca,
// **il consumatore non è vincolato dal contratto**.
//
// **2. L'attivazione immediata.** L'art. 51 comma 8 pretende una richiesta
// esplicita e separata per far partire il servizio dentro i 14 giorni di
// recesso, e dal 2023 quella richiesta deve contenere **due** cose: la richiesta
// stessa e il riconoscimento che a prestazione completata il recesso si perde.
// Se manca, l'art. 57 comma 3 dice che chi recede **non paga nulla** per quello
// che ha usato.
//
// ⚠️ Nessuna delle due può stare sulla pagina di Stripe. Lì il testo che si può
// aggiungere è decorativo: non registra un consenso e non torna indietro. Perciò
// esiste una nostra schermata, e perciò il consenso si scrive **prima** di
// creare la sessione — il consenso si dà all'ordine, non al pagamento.
//
// ── COSA SI CONSERVA ──
// Non un `true`, ma **cosa aveva davanti**: il piano, la periodicità, la fascia,
// il prezzo in centesimi congelato in quell'istante, e la versione dei Termini.
// Fra un anno la domanda sarà «quanto costava allora e quale contratto aveva
// accettato», e il listino nel frattempo è cambiato.
// ─────────────────────────────────────────────────────────────────────────────

export interface ConsensoDaScrivere {
  userId: string;
  piano: Piano;
  periodicita: Periodicita;
  fase: FasePro;
  prezzoCentesimi: number;
  /** La spunta dell'art. 51 c.2. Senza, non si apre nessuna cassa. */
  obbligoDiPagare: boolean;
  /** La spunta dell'art. 51 c.8. Facoltativa: cambia solo cosa si rimborsa. */
  attivazioneImmediata: boolean;
}

/**
 * Scrive il consenso e torna il suo identificativo.
 *
 * ⚠️ **Non ingoia gli errori.** Tutto il resto di questo webhook e di questo
 * checkout è pieno di `try/catch` che lasciano passare — ed è giusto lì, perché
 * il baratto è «perdere un premio» contro «perdere un pagamento». Qui il baratto
 * è opposto: aprire una cassa senza aver registrato il consenso vuol dire
 * incassare da un contratto a cui il consumatore **non è vincolato**. Se la
 * scrittura fallisce, il checkout deve fallire con lei.
 */
export const scriviConsenso = async (c: ConsensoDaScrivere): Promise<string> => {
  const id = `cns_${crypto.randomUUID()}`;
  await db.execute(sql`
    INSERT INTO "consenso_ordine"
      ("id", "userId", "piano", "periodicita", "fase", "prezzoCentesimi",
       "terminiVersione", "obbligoDiPagare", "attivazioneImmediata")
    VALUES
      (${id}, ${c.userId}, ${c.piano}, ${c.periodicita}, ${c.fase},
       ${c.prezzoCentesimi}, ${VERSIONE_TERMINI}, ${c.obbligoDiPagare},
       ${c.attivazioneImmediata})
  `);
  return id;
};

/**
 * Lega il consenso alla sessione Stripe che ne è nata.
 *
 * Si chiama dopo aver creato la sessione, e **non** blocca niente se fallisce:
 * il consenso è già scritto, che è la parte che conta. Questo aggancio serve a
 * ritrovarlo dal webhook e a metterlo nella conferma d'ordine.
 */
export const legaConsensoAllaSessione = async (
  id: string,
  sessionId: string,
): Promise<void> => {
  try {
    await db.execute(
      sql`UPDATE "consenso_ordine" SET "sessionId" = ${sessionId} WHERE "id" = ${id}`,
    );
  } catch {}
};

export interface ConsensoLetto {
  id: string;
  attivazioneImmediata: boolean;
  prezzoCentesimi: number;
  terminiVersione: string;
}

/**
 * Il consenso legato a questa sessione di pagamento.
 *
 * Serve alla conferma d'ordine e, se un giorno qualcuno recede, a sapere se
 * l'attivazione immediata era stata chiesta davvero — cioè se possiamo
 * trattenere la parte proporzionale o dobbiamo rimborsare tutto.
 */
export const consensoDellaSessione = async (
  sessionId: string,
): Promise<ConsensoLetto | null> => {
  try {
    const r = await db.execute(sql`
      SELECT "id", "attivazioneImmediata", "prezzoCentesimi", "terminiVersione"
      FROM "consenso_ordine" WHERE "sessionId" = ${sessionId} LIMIT 1
    `);
    const riga = rowsOf(r)[0];
    if (!riga) return null;
    return {
      id: String(riga.id),
      attivazioneImmediata: riga.attivazioneImmediata === true,
      prezzoCentesimi: Number(riga.prezzoCentesimi),
      terminiVersione: String(riga.terminiVersione),
    };
  } catch {
    return null;
  }
};
