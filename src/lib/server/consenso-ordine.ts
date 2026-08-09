import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { VERSIONE_TERMINI } from "@/features/legal/versione";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";
import { eLingua, type Lang } from "@/lib/i18n/lingue";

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
  /**
   * In che lingua gli abbiamo presentato l'ordine.
   *
   * ⚠️ Non è un dato di comodo: è parte del consenso. La conferma d'ordine è un
   * documento contrattuale e deve uscire nella lingua in cui il cliente ha
   * letto le due caselle e le ha spuntate, non nella nostra.
   */
  lingua: Lang;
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
       "terminiVersione", "obbligoDiPagare", "attivazioneImmediata", "lingua")
    VALUES
      (${id}, ${c.userId}, ${c.piano}, ${c.periodicita}, ${c.fase},
       ${c.prezzoCentesimi}, ${VERSIONE_TERMINI}, ${c.obbligoDiPagare},
       ${c.attivazioneImmediata}, ${c.lingua})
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
  /** Quando ha premuto il pulsante. È la data da cui decorrono i 14 giorni. */
  createdAt: Date;
  /** Quando è partita la conferma d'ordine. `null` se non è mai partita. */
  confermaInviata: Date | null;
  /** La lingua in cui l'ordine è stato presentato, e in cui va confermato. */
  lingua: Lang;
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
      SELECT "id", "attivazioneImmediata", "prezzoCentesimi", "terminiVersione",
             "createdAt", "confermaInviata", "lingua"
      FROM "consenso_ordine" WHERE "sessionId" = ${sessionId} LIMIT 1
    `);
    const riga = rowsOf(r)[0];
    if (!riga) return null;
    return {
      id: String(riga.id),
      attivazioneImmediata: riga.attivazioneImmediata === true,
      prezzoCentesimi: Number(riga.prezzoCentesimi),
      terminiVersione: String(riga.terminiVersione),
      createdAt: new Date(String(riga.createdAt)),
      confermaInviata: riga.confermaInviata
        ? new Date(String(riga.confermaInviata))
        : null,
      // ⚠️ Validata, non fidata: la colonna è `text`, e una riga scritta prima
      // del 9/8 potrebbe non averla. Il ripiego è l'inglese, come nel
      // caricatore dei testi, e per lo stesso motivo.
      lingua: eLingua(riga.lingua) ? riga.lingua : "en",
    };
  } catch {
    return null;
  }
};

/**
 * Segna che la conferma d'ordine è partita.
 *
 * ── ⚠️ PERCHÉ SERVE UN SEGNO, E NON BASTA MANDARLA ──
 * Due motivi, e nessuno dei due è la pignoleria.
 *
 * **Uno: senza, si manda due volte.** La deduplica degli eventi di Stripe
 * protegge dalla riconsegna dello stesso evento, non da un fallimento a metà: se
 * il webhook cade DOPO l'invio ma prima di rispondere, la prenotazione viene
 * liberata, Stripe ritenta e il ramo rigira da capo — email compresa.
 *
 * **Due: senza, non sappiamo a chi NON è arrivata.** Oggi in tutto il progetto
 * non esiste nessun registro degli invii: se una conferma non parte, l'unica
 * traccia è una riga nei log di Vercel, che scade. E questa è l'email la cui
 * assenza costa: fa decadere quello che possiamo trattenere in caso di recesso.
 * Con questa colonna, «gli ordini senza conferma» è una domanda che si può fare
 * al database — e a cui si può rimediare.
 *
 * Non lancia: il segno vale meno dell'email, e l'email è già partita.
 */
export const segnaConfermaInviata = async (id: string): Promise<void> => {
  try {
    await db.execute(
      sql`UPDATE "consenso_ordine" SET "confermaInviata" = now() WHERE "id" = ${id}`,
    );
  } catch {}
};
