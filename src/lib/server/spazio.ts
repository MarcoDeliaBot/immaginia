// ─────────────────────────────────────────────────────────────────────────────
// LO SPAZIO OCCUPATO, LATO DATABASE (v33, 31/7).
//
// Il totale si RICALCOLA dalle righe a ogni lettura. Un contatore che si
// incrementa prima o poi diverge, e quando diverge non c'è modo di sapere di
// quanto — la stessa ragione per cui i mesi dei premi non si accumulano.
//
// ── FINCHÉ LA MIGRAZIONE NON È PASSATA, SI LASCIA CARICARE ──
// Se la tabella non esiste la lettura torna zero, e zero vuol dire «c'è
// spazio». È la scelta giusta: bloccare i caricamenti di tutti perché una
// tabella non c'è ancora sarebbe un danno molto più grande di qualche
// megabyte non contato.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { dimenticaConTetto } from "@/lib/server/storage-guard";

/**
 * ⚠️ LO STESSO NUMERO SU CUI DECIDE IL TETTO (9/8), e prima non lo era.
 *
 * Questa funzione sommava **solo i file confermati**, mentre `controllaTetti`
 * decide su `byteConfermati + bytePrenotati`. Risultato: si poteva leggere
 * «**0 MB usati su 500**» nel riquadro dell'account e vedersi rifiutare il
 * caricamento con «hai finito lo spazio del tuo piano» — **senza niente da
 * cancellare per fare posto**, perche' cio' che occupava non era un file ma una
 * prenotazione.
 *
 * ⚠️ Due numeri diversi per la stessa domanda sono peggio di un numero
 * sbagliato: quello sbagliato lo si corregge, questi due si danno ragione a
 * vicenda e chi guarda non capisce chi crede.
 *
 * I confermati si contano da `user_file`, che e' il registro completo; gli
 * impegnati da `storage_utente`, che e' il contatore del tetto. Le due fonti
 * restano quelle che sono — cambia che adesso si SOMMANO, come fa il tetto.
 */
export const spazioUsato = async (userId: string): Promise<number> => {
  const d = await dettaglioSpazio(userId);
  return d.usato;
};

export interface DettaglioSpazio {
  /** Confermati + impegnati: il numero su cui decide il tetto. */
  usato: number;
  /** Solo i file che esistono davvero. */
  confermati: number;
  /** Byte impegnati da scritture in corso: occupano, ma non si cancellano. */
  impegnati: number;
}

export const dettaglioSpazio = async (userId: string): Promise<DettaglioSpazio> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("peso"), 0)::bigint AS "tot"
      FROM "user_file" WHERE "userId" = ${userId}
    `);
    const confermati = Number(rowsOf(r)[0]?.tot ?? 0);
    // ⚠️ La riga puo' non esistere: e' normale per chi non ha mai scritto da
    // quando c'e' il tetto. Zero impegnati e' la risposta giusta, non un buco.
    const p = await db.execute(sql`
      SELECT "byte_prenotati" FROM "storage_utente" WHERE "user_id" = ${userId}
    `);
    const impegnati = Number(rowsOf(p)[0]?.byte_prenotati ?? 0);
    return { usato: confermati + impegnati, confermati, impegnati };
  } catch (e) {
    // ⚠️ MAI PIU' `return 0` (8/8). Tornare zero quando il contatore non
    // risponde significa dire «spazio libero: infinito» proprio nel momento in
    // cui non sappiamo niente — e ogni byte scritto in quella finestra e' un
    // addebito vero su Cloudflare. Un contatore muto non e' un permesso.
    throw new Error(
      "Impossibile leggere lo spazio usato: il conteggio non e' disponibile.",
      { cause: e },
    );
  }
};

/** Registra un file appena caricato. La chiave è quella dello storage. */
export const registraFile = async (
  userId: string,
  chiave: string,
  peso: number,
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "user_file" ("chiave", "userId", "peso")
      VALUES (${chiave}, ${userId}, ${Math.max(0, Math.floor(peso))})
      ON CONFLICT ("chiave") DO UPDATE SET "peso" = EXCLUDED."peso"
    `);
  } catch (e) {
    // ⚠️ MAI PIU' INGOIATO (8/8). Se l'oggetto e' su R2 e la riga non si
    // scrive, quel file esiste, si paga, e non conta per nessuno: invisibile
    // per sempre. Chi chiama deve sapere che la registrazione e' fallita, per
    // poter cancellare l'oggetto o metterlo in coda di riconciliazione.
    throw new Error("Registrazione del file fallita: l'oggetto non e' contato.", { cause: e });
  }
};

/**
 * Toglie un file dal conteggio, perche' e' stato cancellato davvero (7/8).
 *
 * ⚠️ NON ESISTEVA, e la mancanza non era innocua: fino a oggi nessuno
 * cancellava righe da `user_file`, quindi il totale poteva solo crescere. La
 * potatura delle immagini generate (voce 58) e' la prima cosa che distrugge
 * file per davvero — e senza questa funzione lo spazio di una persona si
 * riempirebbe di immagini **che non esistono piu'**, con il conteggio che
 * rifiuta un caricamento nuovo per fare posto a niente.
 *
 * Si chiama DOPO che l'oggetto e' sparito dallo spazio, mai prima: contare
 * come libero un file ancora presente e' l'errore opposto, e paga la bolletta
 * senza che nessuno lo veda.
 */
export const dimenticaFile = async (chiave: string): Promise<void> => {
  try {
    // ⚠️ Dall'8/8 sera NON basta togliere la riga: bisogna anche far scendere
    // `byte_confermati`, o il tetto si chiude da solo su un bucket mezzo vuoto.
    // `dimenticaConTetto` fa le due cose nella stessa transazione, cosi' non
    // puo' esistere lo stato «riga tolta, contatore no».
    await dimenticaConTetto(chiave);
  } catch {
    // ⚠️ QUESTO resta silenzioso, ed e' l'unico che puo' restarlo: fallire qui
    // vuol dire che il file continua a CONTARE. L'errore va verso il chiuso —
    // spazio occupato invece che regalato — e non deve interrompere una
    // pulizia che sta cancellando altri file. La riconciliazione lo correggera'.
  }
};

// ── `haPro()` E' STATA TOLTA L'8/8 (blocco 3 del lancio) ────────────────────
// Leggeva l'abbonamento Stripe per rispondere a «quanto spazio spetta a questa
// persona». Era la QUARTA definizione di «chi ha diritto a cosa», accanto a
// `puoUsareIlPro`, `pianoDi` e `usePaywall` — e sbagliava in due casi:
// ignorava un piano **assegnato da Marco** dal pannello (una decisione umana,
// scritta nel registro) e ignorava l'**allowlist del proprietario**, cioe' dava
// 500 MB a Marco sul suo prodotto.
//
// Al suo posto c'e' `pianoPerLeQuote()` in `lib/server/abbonamento.ts`, che
// parte dall'unico risolutore e ne toglie **solo la beta**: l'unica generosita'
// che nessuno ha deciso caso per caso, e l'unica che arriverebbe in fattura.
