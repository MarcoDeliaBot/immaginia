import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// L'ASSEGNAZIONE DI UN POSTO FRA I PRIMI 500 (8/8, blocco 4; cura della 222)
//
// Marco, nella correzione al mandato: «il posto va assegnato **in modo atomico**
// alla prima attivazione pagata; il contatore non diminuisce mai; un posto per
// cliente pagante a prescindere dalla periodicità; la disponibilità la decide il
// server, mai il browser».
//
// ── QUANDO SI ASSEGNA, E PERCHÉ NON AL CHECKOUT ──
// Al **webhook**, cioè quando il pagamento è avvenuto davvero. Al checkout si
// sa solo che qualcuno ha aperto una pagina di Stripe: può abbandonare il
// carrello, la carta può essere rifiutata, e l'indirizzo di ritorno lo può
// aprire chiunque scrivendolo a mano. Assegnare lì vorrebbe dire bruciare i
// posti a 5,90 con dei carrelli mai conclusi. È la stessa scelta già fatta per
// il premio referral, e c'è un cancello che la difende.
//
// ── ⚠️ UNA CONSEGUENZA CHE VA DETTA: SI PUÒ SFORARE, DI POCO ──
// Fra il checkout e il pagamento passa del tempo, e il prezzo è già stato
// fissato in quel momento. Se due persone arrivano alla cassa quando resta un
// posto solo, pagano tutte e due 5,90 — e tutte e due si vedono assegnare un
// posto, il 500° e il 501°.
//
// **È voluto.** L'alternativa sarebbe negare il prezzo a qualcuno che l'ha già
// pagato, e non si può: la carta è stata addebitata. Fra «regalare qualche posto
// in più» e «incassare a un prezzo e poi dire di no», la prima non danneggia
// nessuno. Il numero del posto resta scritto, quindi quanti sono davvero si sa
// sempre — e da 501 in poi il contatore dice zero e la vetrina passa al prezzo
// pieno da sola.
//
// ── LA CURA DELLA 222: COME SI CONTA, E PERCHÉ ──
// `ON CONFLICT DO NOTHING` su una colonna `serial` consuma il numero della
// sequenza ANCHE quando il conflitto scatta: una riconsegna del webhook per lo
// stesso utente lasciava un buco, e contare con `MAX("numero")` contava il buco
// come posto preso. Ora:
//   1. `assegnaPosto` legge il posto PRIMA dell'insert — una riconsegna non
//      consuma nemmeno il numero di sequenza. Il CONFLITTO resta la serratura
//      per la corsa vera (due pagamenti nello stesso istante): chi perde la
//      corsa rilegge il numero del vincitore.
//   2. `postiOccupati` conta le RIGHE (`COUNT(*)`): dopo il punto 1, righe e
//      numeri coincidono di nuovo, e il buco non esiste più.
// ⚠️ Il patto che tiene tutto insieme: le righe di `posto_promo` non si
// CANCELLANO mai — una disdetta non tocca questa tabella. Con `COUNT(*)`,
// cancellare l'ultima riga farebbe «rinascere» il posto; il divieto è reso
// prova statica (nessun `DELETE FROM "posto_promo"` nel codice).
// ─────────────────────────────────────────────────────────────────────────────

/** L'esito di un tentativo di assegnazione. `null` = non si sa (database giù). */
export interface PostoAssegnato {
  numero: number;
  /** `true` se il posto è stato assegnato adesso, `false` se ce l'aveva già. */
  nuovo: boolean;
}

/** L'esecuzione è iniettabile (idioma `segnaBetaStorica`): la prova PGlite gira la SQL vera. */
export type ExecPosto = (q: SQL) => Promise<unknown>;

/**
 * Assegna a questa persona il suo posto, se non ce l'ha già.
 *
 * ⚠️ **Una istruzione sola, e il numero lo dà Postgres.** Calcolarlo noi con un
 * `MAX(numero) + 1` sarebbe una corsa: due pagamenti nello stesso istante
 * leggerebbero lo stesso massimo e scriverebbero lo stesso numero. Con una
 * sequenza la serializzazione è del database, che è l'unico posto dove può
 * stare.
 *
 * ⚠️ Il posto si LEGGE prima dell'insert: una riconsegna del webhook — che
 * può arrivare più volte per lo stesso pagamento — non deve consumare nemmeno
 * il numero di sequenza (con `serial`, un insert in conflitto lo consuma
 * comunque, e il buco poi si vede nel contatore). L'`ON CONFLICT` resta la
 * serratura per la corsa vera: se due processi passano entrambi la lettura,
 * uno vince l'insert e l'altro rilegge il numero del vincitore.
 */
export const assegnaPosto = async (
  userId: string,
  subscriptionId: string | null,
  exec: ExecPosto = (q) => db.execute(q),
): Promise<PostoAssegnato | null> => {
  try {
    // 1. Ce l'ha già? Si rilegge il suo numero, senza toccare la sequenza.
    const giaLetta = await exec(sql`
      SELECT "numero" FROM "posto_promo" WHERE "userId" = ${userId} LIMIT 1
    `);
    const gia = rowsOf<{ numero: number | string }>(giaLetta)[0];
    if (gia) return { numero: Number(gia.numero), nuovo: false };

    // 2. La corsa vera si decide qui: una istruzione sola, conflitto = perduto.
    const r = await exec(sql`
      INSERT INTO "posto_promo" ("userId", "subscriptionId")
      VALUES (${userId}, ${subscriptionId})
      ON CONFLICT ("userId") DO NOTHING
      RETURNING "numero"
    `);
    const riga = rowsOf<{ numero: number | string }>(r)[0];
    if (riga) return { numero: Number(riga.numero), nuovo: true };

    // 3. Un altro processo l'ha inserita nel frattempo: si rilegge il numero.
    const rilassa = await exec(sql`
      SELECT "numero" FROM "posto_promo" WHERE "userId" = ${userId} LIMIT 1
    `);
    const persa = rowsOf<{ numero: number | string }>(rilassa)[0];
    return persa ? { numero: Number(persa.numero), nuovo: false } : null;
  } catch {
    // ⚠️ Nel dubbio NON si inventa un posto. Chi chiama sta elaborando un
    // pagamento andato a buon fine: l'abbonamento va registrato comunque, e un
    // posto mancante si recupera. Un posto inventato no.
    return null;
  }
};

/**
 * Quanti posti sono occupati.
 *
 * ⚠️ Conta le righe di **questa** tabella, non gli abbonamenti. Fino all'8/8 si
 * contava `SELECT COUNT(*) FROM "subscription"`, e con un prezzo solo era
 * esatto. Con otto prezzi non lo è più: chi compra l'**Ultra** brucerebbe un
 * posto della promozione del **Pro**, e così chi entra a prezzo pieno. La
 * promessa è «i primi 500 clienti Pro a 5,90», non «i primi 500 clienti».
 *
 * ── PERCHÉ `COUNT(*)` E NON PIÙ `MAX("numero")` (cura della 222) ──
 * Il vecchio commento diceva «il massimo di una sequenza non torna indietro»:
 * falso. `MAX("numero")` è una lettura sulle RIGHE, non sulla sequenza — e con
 * le riconsegne che consumavano il `nextval`, il massimo contava i BUCHI come
 * posti presi: tre righe? No: due righe, un buco, e il contatore diceva tre.
 * Dopo la cura di `assegnaPosto` (lettura prima dell'insert) i buchi non
 * nascono più, e le righe SONO i posti. Il patto che regge il conteggio è
 * sopra: nessuna riga si cancella mai, e il divieto è reso prova statica
 * nella 222.
 */
export const postiOccupati = async (exec: ExecPosto = (q) => db.execute(q)): Promise<number> => {
  const r = await exec(sql`SELECT COUNT(*)::int AS "tot" FROM "posto_promo"`);
  return Number(rowsOf<{ tot: number | string }>(r)[0]?.tot ?? 0);
};
