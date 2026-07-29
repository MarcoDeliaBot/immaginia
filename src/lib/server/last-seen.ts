// ─────────────────────────────────────────────────────────────────────────────
// ULTIMO ACCESSO (29/7 — richiesta di Marco).
//
// ── LA DOMANDA A CUI RISPONDE ──
// Il pannello mostrava «Iscritto il», e basta. Con cinque utenti sembra
// sufficiente; con cinquecento non dice piu' niente, perche' la domanda vera
// non e' «quanti si sono iscritti» ma «quanti tornano». Sono due colonne che si
// somigliano e rispondono a cose opposte.
//
// ── PERCHE' NON SI SCRIVE A OGNI RICHIESTA ──
// Il posto naturale sarebbe «a ogni pagina aperta». Sarebbe anche il modo piu'
// veloce per rifare il **26 luglio**, il giorno in cui la quota di Neon e'
// finita perche' delle pagine leggevano il database a ogni visita. Una UPDATE
// per richiesta, moltiplicata per ogni scheda aperta e ogni ricaricamento, e'
// esattamente quella forma li'.
//
// Quindi si scrive al massimo **una volta ogni sei ore per persona**, e la
// memoria della finestra sta in un `Map` in processo — come fa gia'
// `lib/rate-limit.ts`. Su serverless i processi sono piu' d'uno, quindi il
// peggio che puo' capitare e' qualche scrittura in piu' al giorno: un numero
// che resta trascurabile, mentre «a ogni richiesta» non lo e'.
//
// Sei ore, non ventiquattro: con una finestra da un giorno una persona che
// entra ogni mattina risulterebbe vista «ieri» per tutta la giornata di oggi.
//
// ── E SE LA MIGRAZIONE NON E' STATA ANCORA ESEGUITA ──
// La colonna nasce con la v25 e vive FUORI dallo schema drizzle: finche' il
// pulsante «Esegui la migrazione» non e' stato premuto, questa UPDATE fallisce.
// Deve fallire in silenzio — un accesso che si rompe perche' non riusciamo ad
// annotare l'orario sarebbe un danno enorme per un dato che e' solo statistica.
// La finestra NON si azzera in caso di errore: senza quella riga, un database
// senza colonna verrebbe interrogato a ogni richiesta per sempre.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

/** Sei ore. Esportata perche' la prova non deve indovinarla. */
export const FINESTRA_ULTIMO_ACCESSO_MS = 6 * 60 * 60_000;

/** Ultimo istante in cui ABBIAMO SCRITTO, per utente. Non e' il dato: e' la diga. */
const scrittoAlle = new Map<string, number>();

/**
 * Decide se annotare adesso l'accesso di `userId`.
 *
 * Separata dalla scrittura perche' e' la parte che ha una regola, e una regola
 * si prova con una tabella di casi invece che con un database.
 */
export const vaAnnotato = (
  userId: string,
  adesso: number,
  ultimaScrittura: number | undefined,
): boolean => {
  if (!userId) return false;
  if (ultimaScrittura === undefined) return true;
  return adesso - ultimaScrittura >= FINESTRA_ULTIMO_ACCESSO_MS;
};

/**
 * Annota l'accesso, al massimo una volta ogni sei ore per persona.
 *
 * Torna `true` solo se ha scritto davvero: serve alle prove, e a non dover
 * dedurre dal silenzio se sia successo qualcosa.
 */
export const registraAccesso = async (
  userId: string | undefined | null,
  adesso: number = Date.now(),
): Promise<boolean> => {
  if (!userId) return false;
  if (!vaAnnotato(userId, adesso, scrittoAlle.get(userId))) return false;
  // Si segna PRIMA di scrivere: due richieste in parallelo dello stesso utente
  // farebbero altrimenti due UPDATE identiche.
  scrittoAlle.set(userId, adesso);
  try {
    await db.execute(
      sql`UPDATE "user" SET "lastSeenAt" = now() WHERE "id" = ${userId}`,
    );
    return true;
  } catch {
    // Colonna non ancora migrata, o database momentaneamente giu'. La finestra
    // resta segnata di proposito: vedi la testa del file.
    return false;
  }
};

/** Solo per le prove: riporta la diga allo stato iniziale. */
export const azzeraMemoriaAccessi = (): void => {
  scrittoAlle.clear();
};
