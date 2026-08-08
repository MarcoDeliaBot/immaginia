import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// L'ASSEGNAZIONE DI UN POSTO FRA I PRIMI 500 (8/8, blocco 4)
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
// L'unico modo di azzerare lo sforamento sarebbe una prenotazione con scadenza
// al checkout **più** l'assegnazione qui: due meccanismi invece di uno, per un
// problema che si misura in unità. Se un giorno servirà, il posto dove metterlo
// è questo file.
// ─────────────────────────────────────────────────────────────────────────────

/** L'esito di un tentativo di assegnazione. `null` = non si sa (database giù). */
export interface PostoAssegnato {
  numero: number;
  /** `true` se il posto è stato assegnato adesso, `false` se ce l'aveva già. */
  nuovo: boolean;
}

/**
 * Assegna a questa persona il suo posto, se non ce l'ha già.
 *
 * ⚠️ **Una istruzione sola, e il numero lo dà Postgres.** Calcolarlo noi con un
 * `MAX(numero) + 1` sarebbe una corsa: due pagamenti nello stesso istante
 * leggerebbero lo stesso massimo e scriverebbero lo stesso numero. Con una
 * sequenza la serializzazione è del database, che è l'unico posto dove può
 * stare.
 *
 * `ON CONFLICT ("userId") DO NOTHING` la rende **ripetibile**: il webhook può
 * essere consegnato più volte, e chiamarla due volte per la stessa persona non
 * deve consumare due posti. Quando il conflitto scatta la `RETURNING` non torna
 * niente, quindi il numero già assegnato si rilegge subito dopo.
 */
export const assegnaPosto = async (
  userId: string,
  subscriptionId: string | null,
): Promise<PostoAssegnato | null> => {
  try {
    const r = await db.execute(sql`
      INSERT INTO "posto_promo" ("userId", "subscriptionId")
      VALUES (${userId}, ${subscriptionId})
      ON CONFLICT ("userId") DO NOTHING
      RETURNING "numero"
    `);
    const riga = rowsOf(r)[0];
    if (riga) return { numero: Number(riga.numero), nuovo: true };

    // Ce l'aveva già: si rilegge il suo numero invece di inventarlo.
    const g = await db.execute(sql`
      SELECT "numero" FROM "posto_promo" WHERE "userId" = ${userId} LIMIT 1
    `);
    const gia = rowsOf(g)[0];
    return gia ? { numero: Number(gia.numero), nuovo: false } : null;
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
 * ⚠️ Si usa il **massimo** del numero, non il conteggio delle righe. Sono
 * uguali finché nessuno cancella niente — e nessuno deve cancellare niente —
 * ma se un giorno succedesse, il conteggio farebbe **risalire** il contatore e
 * permetterebbe a qualcuno di rientrare a 5,90 dopo essere uscito. Il massimo
 * di una sequenza non torna indietro nemmeno allora.
 */
export const postiOccupati = async (): Promise<number> => {
  const r = await db.execute(
    sql`SELECT COALESCE(MAX("numero"), 0)::int AS "tot" FROM "posto_promo"`,
  );
  return Number(rowsOf(r)[0]?.tot ?? 0);
};
