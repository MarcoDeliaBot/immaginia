// ─────────────────────────────────────────────────────────────────────────────
// IL CONTATORE DEI CONSUMI AI (voce 88, 8/8) — la parte che tocca il database.
//
// La regola di quanto spetta a chi sta in `features/ai/quota.ts`, pura e
// provata. Qui c'è solo ciò che non si può provare senza database: contare.
//
// ── ⚠️ PERCHÉ UN CONTATORE E NON UNA RIGA PER CHIAMATA ──
// Il registro dei premi (blocco L6, poche ore fa) fa il contrario: una riga per
// fatto, e il totale si ricalcola. Qui la scelta è opposta **di proposito**, e
// la differenza è a chi serve il dato. Un premio è **un impegno verso
// qualcuno**: quando lo si contesta bisogna poter mostrare la storia. Una
// chiamata all'AI non è un impegno verso nessuno — è un consumo — e una riga
// per chiamata vorrebbe dire centinaia di migliaia di righe al mese su un
// database a consumo, che il 26/7 abbiamo già esaurito una volta.
// Si tiene comunque il **tipo**, così «chi ha consumato cosa» resta una
// domanda con una risposta.
//
// ── L'INCREMENTO NON PASSA DAL NOSTRO CODICE ──
// `INSERT ... ON CONFLICT DO UPDATE SET n = n + 1` è **una istruzione sola**:
// fra un `SELECT` e un `UPDATE` ci starebbero due richieste in parallelo, che
// leggerebbero lo stesso numero e ne scriverebbero uno solo. È la stessa
// ragione per cui la deduplica del webhook di Stripe è una istruzione sola.
//
// ── E SE IL CONTO NON SI PUÒ FARE, NON SI BLOCCA NESSUNO ──
// Tabella assente (migrazione non ancora eseguita), database irraggiungibile,
// query lenta: la risposta è «passa». Bloccare una funzione del prodotto
// perché non siamo riusciti a **contare** sarebbe far pagare all'utente un
// problema nostro — ed è il verso opposto a quello del pagamento, dove il
// dubbio si risolve rifiutando. Qui il dubbio non costa a lui.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { giornoDi, meseDi, OPERAZIONI_CARE, type OperazioneAi } from "@/features/ai/quota";
import { CREDITI_PER_OPERAZIONE } from "@/features/ai/tetto";
import { rowsOf } from "@/lib/server/sql-rows";

// ── IL PESO IN LETTURA (lettera 421, tranche 1) ──
// Da oggi la quota si conta in CREDITI, non in chiamate: ogni riga pesa
// `crediti(operazione)` (1 credito = 0,015 €, arrotondamento per eccesso; le
// tre operazioni a costo zero pesano 0). Il peso si applica QUI, in lettura:
// la riga scritta da `segnaConsumo` resta un conteggio di chiamate per tipo —
// `segnaConsumo` NON cambia, nessuna migrazione, nessuno schema toccato.
//
// ⚠️ Cambiare i pesi (cioè il listino `COSTI_STIMATI_EURO`) ricalcola il MESE
// CORRENTE retroattivamente: voluto — il credito è una tariffa viva, non un
// registro storico.
const casePesi = (colonna: string): string =>
  `CASE ${colonna} ${OPERAZIONI_CARE.map(
    (op) => `WHEN '${op}' THEN ${CREDITI_PER_OPERAZIONE[op]}`,
  ).join(" ")} ELSE 1 END`;

// Il peso delle righe del MESE e del GIORNO (la colonna si chiama uguale nelle
// due tabelle). ELSE 1: una riga di un'operazione non nota pesa il minimo
// della legge, non zero.
const PESI_MESE = casePesi('"operazione"');
const PESI_GIORNO = casePesi('"operazione"');

/** Quanti CREDITI ha consumato questa persona nel mese corrente. */
export const consumoDelMese = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("n" * ${sql.raw(PESI_MESE)}), 0)::int AS "tot"
      FROM "consumo_ai" WHERE "userId" = ${userId} AND "mese" = ${meseDi(adesso)}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Segna un'operazione consumata.
 *
 * ⚠️ Si chiama **dopo** che l'operazione è riuscita, mai prima: contare un
 * tentativo fallito vorrebbe dire far pagare a qualcuno una quota per una cosa
 * che non ha ricevuto. Il rovescio è che due richieste in parallelo possono
 * passare entrambe il controllo e superare la quota di uno — sforare di poco è
 * l'errore giusto da fare, e `statoQuota` lo mostra bene invece di andare in
 * numeri negativi.
 */
export const segnaConsumo = async (
  userId: string,
  operazione: OperazioneAi,
  adesso: Date = new Date(),
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "consumo_ai" ("userId", "mese", "operazione", "n")
      VALUES (${userId}, ${meseDi(adesso)}, ${operazione}, 1)
      ON CONFLICT ("userId", "mese", "operazione")
      DO UPDATE SET "n" = "consumo_ai"."n" + 1, "aggiornatoIl" = now()
    `);
    // VOCE 162: il doppio upsert. Il mese conta il costo, il giorno ferma
    // l'abuso: due tabelle, due finestre, un solo gesto.
    const giorno = giornoDi(adesso);
    await db.execute(sql`
      INSERT INTO "consumo_ai_giorno" ("userId", "giorno", "operazione", "n")
      VALUES (${userId}, ${giorno}, ${operazione}, 1)
      ON CONFLICT ("userId", "giorno", "operazione")
      DO UPDATE SET "n" = "consumo_ai_giorno"."n" + 1, "aggiornatoIl" = now()
    `);
  } catch {
    /* contare non deve poter rompere una generazione riuscita */
  }
};

/** I CREDITI AI di OGGI (UTC): stesso peso del mese, finestra più corta. */
export const consumoDelGiorno = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<number> => {
  try {
    const giorno = giornoDi(adesso);
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("n" * ${sql.raw(PESI_GIORNO)}), 0)::int AS "tot"
      FROM "consumo_ai_giorno" WHERE "userId" = ${userId} AND "giorno" = ${giorno}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Quante chiamate di UNA operazione ha fatto oggi (conteggio piatto, senza
 * peso). Serve al FRENO DELLE OPERAZIONI A ZERO CREDITI (lettera 421): le
 * gratuite valgono 0 crediti ma si fermano a 500 al giorno — e per contare
 * 500 chiamate serve il numero grezzo, non il peso.
 */
export const consumoDelGiornoPer = async (
  userId: string,
  operazione: OperazioneAi,
  adesso: Date = new Date(),
): Promise<number> => {
  try {
    const giorno = giornoDi(adesso);
    const r = await db.execute(sql`
      SELECT COALESCE("n", 0)::int AS "tot"
      FROM "consumo_ai_giorno"
      WHERE "userId" = ${userId} AND "giorno" = ${giorno} AND "operazione" = ${operazione}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Il consumo di tutti, per il pannello: chi ha consumato di più questo mese.
 *
 * Serve alla domanda che si fa chi paga la bolletta — «da dove viene la
 * spesa?» — e a quella che viene subito dopo, «è una persona sola?».
 */
export const consumiDelMese = async (
  adesso: Date = new Date(),
  quanti = 20,
): Promise<{ userId: string; totale: number }[]> => {
  try {
    const r = await db.execute(sql`
      SELECT "userId", SUM("n")::int AS "totale"
      FROM "consumo_ai" WHERE "mese" = ${meseDi(adesso)}
      GROUP BY "userId" ORDER BY "totale" DESC LIMIT ${quanti}
    `);
    return rowsOf(r).map((x) => ({
      userId: String(x.userId),
      totale: Number(x.totale ?? 0),
    }));
  } catch {
    return [];
  }
};

/** Quante operazioni care ha consumato **tutto il prodotto** questo mese. */
export const consumoGlobaleDelMese = async (adesso: Date = new Date()): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("n"), 0)::int AS "tot"
      FROM "consumo_ai" WHERE "mese" = ${meseDi(adesso)}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/** Il consumo del mese diviso per tipo di operazione: «da dove viene la spesa». */
export const consumoPerOperazione = async (
  adesso: Date = new Date(),
): Promise<{ operazione: string; totale: number }[]> => {
  try {
    const r = await db.execute(sql`
      SELECT "operazione", SUM("n")::int AS "totale"
      FROM "consumo_ai" WHERE "mese" = ${meseDi(adesso)}
      GROUP BY "operazione" ORDER BY "totale" DESC
    `);
    return rowsOf(r).map((x) => ({
      operazione: String(x.operazione),
      totale: Number(x.totale ?? 0),
    }));
  } catch {
    return [];
  }
};
