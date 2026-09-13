import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { eChiPuoContattare } from "@/lib/contatti";

// ─────────────────────────────────────────────────────────────────────────────
// LE PREFERENZE DI UNA PERSONA, LEGATE ALL'ACCOUNT E NON AL BROWSER (9/8)
//
// ── DA DOVE VIENE ──
// Marco cercava, nell'editor, come si personalizza la barra degli strumenti.
// L'aveva chiesta lui il 18-19 luglio, esiste, funziona — e la scelta viveva in
// `localStorage`. Cioè: in quel browser, su quel computer. Cambi macchina, o
// svuoti i dati del sito, e la barra torna com'era. Una preferenza che non
// segue la persona non è una preferenza, è un'impostazione della finestra.
//
// ── ⚠️ PERCHÉ UNA TABELLA GENERICA E NON UNA COLONNA ──
// Perché «quali pulsanti nella barra» non sarà l'ultima. Una colonna su `user`
// per ogni preferenza vuol dire una migrazione per ogni preferenza, e il
// CLAUDE.md avverte per conto suo di tenere le colonne nuove fuori dalla tabella
// `user`: il login non deve mai dipendere da una colonna appena aggiunta.
// Qui la chiave primaria è la coppia (utente, chiave), quindi scrivere due volte
// la stessa preferenza aggiorna invece di duplicare.
//
// ── ⚠️ E LE CHIAVI SONO UN ELENCO CHIUSO ──
// Questa è la parte che sembra pedanteria e non lo è. Senza, la rotta diventa
// un archivio chiave-valore che chiunque abbia un account può riempire dal
// browser: nessun limite di dimensione utile, nessun limite di numero, e il
// database di produzione si riempie di roba che non abbiamo scritto noi.
// Con l'elenco chiuso, una chiave che non conosciamo viene rifiutata prima di
// toccare il database.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Le preferenze che una persona può salvare sul proprio account.
 *
 * ⚠️ Aggiungerne una qui è una decisione, non una formalità: da quel momento il
 * browser può scriverla. Il limite di lunghezza sotto vale per tutte.
 */
// ⚠️ `contatti` (voce 36, 13/8) e' la seconda, e vale la pena dire perche' sta
// qui invece che in una colonna sua: e' l'interruttore con cui una persona
// spegne le richieste di contatto, cioe' una preferenza dell'ACCOUNT — deve
// seguire chi la sceglie, non il browser da cui l'ha scelta. I valori ammessi
// (`tutti` · `seguo` · `nessuno`) li conosce `lib/contatti.ts`, e chi legge
// ripiega sul valore di partenza quando trova qualcosa che non riconosce.
export const CHIAVI_PREFERENZA = [
  "barra-editor",
  "contatti",
  "tema",
  // Lettera 375 (13/9): la vista del pannello Elementi (lista semplice |
  // vista Canva) è una decisione della persona — segue l'account, non il
  // browser, come la barra. Il valore ammesso lo valida `valorePreferenzaValido`.
  "elementi-vista",
] as const;

export type ChiavePreferenza = (typeof CHIAVI_PREFERENZA)[number];

export const eChiavePreferenza = (v: unknown): v is ChiavePreferenza =>
  typeof v === "string" && (CHIAVI_PREFERENZA as readonly string[]).includes(v);

/**
 * Quanto può essere lungo un valore.
 *
 * ⚠️ Serve davvero: il valore è testo libero (è JSON serializzato dal client), e
 * senza un tetto una preferenza da dieci megabyte è una richiesta valida. Mille
 * caratteri sono abbondanti per l'unica preferenza che esiste — quattordici
 * booleani ne occupano circa duecento — e restano abbondanti per le prossime.
 */
export const MAX_VALORE = 1_000;

/**
 * Il VALORE è controllato per chiave, non tutto allo stesso modo.
 *
 * ⚠️ Questa funzione è nata da un difetto della voce 36 (15/8). La chiave
 * `contatti` non è una preferenza di comodo: è l'interruttore con cui una
 * persona spegne le richieste di contatto, e chi la LEGGE ripiega su `tutti`
 * quando trova un valore che non riconosce. Le due cose insieme facevano un
 * buco silenzioso: bastava che arrivasse `nessunoo`, o `NESSUNO`, o `off` —
 * un client rifatto a mano, un vecchio browser, un errore di battitura in un
 * futuro pannello — perché il database dicesse «salvato», lo schermo dicesse
 * «salvato», e le richieste continuassero ad arrivare. Un opt-out che si
 * accetta senza leggerlo non è un opt-out.
 *
 * `barra-editor` resta libera di proposito: il suo valore è un oggetto JSON
 * serializzato dal client, e imporgli un elenco chiuso la spegnerebbe.
 */
export const valorePreferenzaValido = (
  chiave: ChiavePreferenza,
  valore: string,
): boolean => {
  if (valore.length > MAX_VALORE) return false;
  if (chiave === "contatti") return eChiPuoContattare(valore);
  // 375: la vista degli Elementi non è testo libero — o è una delle due viste
  // che il pannello conosce, o non entra nel database (il client la rifiuta
  // allo stesso modo con `ripulisciScelta`, che ripiega sul default).
  if (chiave === "elementi-vista") return valore === "lista" || valore === "canva";
  return true;
};

/** La preferenza salvata, o `null` se non c'è. Non lancia mai. */
export const leggiPreferenza = async (
  userId: string,
  chiave: ChiavePreferenza,
): Promise<string | null> => {
  try {
    const r = await db.execute(sql`
      SELECT "valore" FROM "preferenza_utente"
      WHERE "userId" = ${userId} AND "chiave" = ${chiave} LIMIT 1
    `);
    const riga = rowsOf(r)[0];
    return riga ? String(riga.valore) : null;
  } catch {
    // ⚠️ Silenzio di proposito: se la tabella non c'è ancora (migrazione non
    // eseguita) l'editor deve aprirsi lo stesso, con la preferenza del browser.
    // Perdere la sincronizzazione fra due computer è un fastidio; non aprire
    // l'editor è un guasto.
    return null;
  }
};

/**
 * Scrive la preferenza. Torna `false` se non è andata, senza lanciare.
 *
 * `ON CONFLICT` sulla coppia: la seconda scrittura aggiorna, non duplica.
 */
export const scriviPreferenza = async (
  userId: string,
  chiave: ChiavePreferenza,
  valore: string,
): Promise<boolean> => {
  // ⚠️ La garanzia sta DOVE STA LA QUERY, non solo nella rotta: il giorno in cui
  // questo modulo lo chiamerà qualcun altro, il controllo dev'essere già qui.
  if (!valorePreferenzaValido(chiave, valore)) return false;
  try {
    await db.execute(sql`
      INSERT INTO "preferenza_utente" ("userId", "chiave", "valore", "updatedAt")
      VALUES (${userId}, ${chiave}, ${valore}, now())
      ON CONFLICT ("userId", "chiave")
      DO UPDATE SET "valore" = ${valore}, "updatedAt" = now()
    `);
    return true;
  } catch {
    return false;
  }
};
