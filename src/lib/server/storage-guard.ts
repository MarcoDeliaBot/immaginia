// ─────────────────────────────────────────────────────────────────────────────
// L'UNICA PORTA CHE SCRIVE SU R2 (8/8, ordine esecutivo di Marco)
//
// ── PERCHE' ESISTE ──
// Sette percorsi scrivevano su R2 senza controllo e senza registrazione, e il
// contatore si apriva da solo quando il database cadeva. Da qui in avanti
// nessuno chiama `storage.put` direttamente: si passa da `scriviConTetto`.
//
// ── ⚠️ TRANSAZIONI VERE, DALL'8/8 SERA ──
// La prima stesura usava check-and-increment in una istruzione, perche' il
// driver HTTP di Neon non ha transazioni interattive. Funzionava sul singolo
// contatore, ma due contatori erano due istruzioni: se il processo moriva in
// mezzo, il globale restava alto. Marco ha chiesto le transazioni vere.
//
// Adesso c'e' `dbTx` (`db/drizzle-tx.ts`), una connessione WebSocket con pool
// che le supporta, **accanto** a `db` e non al posto suo: il resto del prodotto
// continua a parlare in HTTP.
//
// ── ⚠️ L'ORDINE DEI LOCK E' FISSO, E NON SI DISCUTE ──
//
//     storage_budget → storage_utente → storage_reservation → user_file
//
// **Ogni** transazione lo segue: prenotazione, conferma, annullamento,
// raccoglitore. Due transazioni che prendessero gli stessi lock in ordine
// diverso si aspetterebbero a vicenda per sempre. Il globale per primo non e'
// una preferenza: e' l'unica riga che tutti toccano, quindi e' il punto di
// serializzazione — e serializzare li' e' cio' che rende impossibile a due
// utenti diversi di sfondare insieme il tetto.
//
// ── PERCHE' `FOR UPDATE` BASTA, SENZA `SERIALIZABLE` ──
// Sotto `READ COMMITTED`, quando un `SELECT … FOR UPDATE` si mette in coda e
// poi ottiene il lock, Postgres **rilegge la versione appena confermata** della
// riga. La seconda transazione vede quindi la prenotazione della prima e
// decide sul totale vero. `SERIALIZABLE` eviterebbe la coda ma imporrebbe un
// ciclo di ripetizione su ogni percorso di scrittura: basta uno che lo sbaglia
// e il difetto torna, silenzioso.
//
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
import { getStorage } from "@/lib/storage";
import { rowsOf } from "@/lib/server/sql-rows";
import { capacitaTotale } from "@/features/storage/capacita";
import { abbonatiAttivi } from "@/lib/server/abbonati-attivi";
import {
  ContabilitaRotta,
  TETTI,
  bytesDaScalare,
  controllaTetti,
  deltaDaPrenotare,
  esitoDalFallimento,
  periodoDi,
  tettoClassA,
  tettoClassB,
  type Richiedente,
} from "@/features/storage/prenotazione-logica";

export class StorageBloccato extends Error {
  constructor(
    readonly motivo:
      | "globale"
      | "utente"
      | "classA"
      | "classB"
      | "bloccato"
      | "contatore"
      /**
       * ⚠️ NON E' «TETTO PIENO», ED E' LA DISTINZIONE CHE MANCAVA (10/8).
       * Vuol dire che il **contatore non risponde**: Postgres irraggiungibile,
       * connessioni finite, risveglio lento. Il tetto potrebbe essere vuoto.
       * Fino a stamattina i due casi arrivavano identici al chiamante, che
       * rispondeva a tutti «il tetto di lettura e' stato raggiunto» — cioe' un
       * guasto di Neon veniva raccontato come un problema di budget, e chi
       * fosse andato a cercarlo avrebbe guardato dalla parte sbagliata. E i
       * due vogliono anche attese diverse: un tetto pieno dura fino al giorno
       * 16, un singhiozzo del database dura secondi.
       */
      | "contatore-irraggiungibile",
    messaggio: string,
    /**
     * ⚠️ I NUMERI VERI, e il motivo per cui adesso viaggiano con l'errore.
     *
     * Il messaggio che arrivava a chi caricava era **«usi 1 kB su 1 kB»**:
     * la risposta 507 non portava `usato` ne' `totale`, il client leggeva
     * `?? 0`, e il formattatore arrotonda per eccesso a un kB. Un limite
     * raccontato con numeri finti non sembra un limite: sembra un guasto, e
     * manda la gente all'assistenza invece che a cancellare una foto.
     */
    readonly usato?: number,
    readonly quota?: number,
  ) {
    super(messaggio);
    this.name = "StorageBloccato";
  }
}

export const sha256Di = (dati: Buffer | Uint8Array): string =>
  createHash("sha256").update(dati).digest("hex");

/** Il periodo corrente. ⚠️ UTC, in attesa del periodo ufficiale Cloudflare. */
const periodo = () => periodoDi(new Date());

/**
 * Azzera i contatori delle operazioni quando cambia il periodo.
 * ⚠️ I byte NON si azzerano mai: sono uno stato, non un flusso.
 */
export const allineaPeriodoDelBudget = async () => {
  await db.execute(sql`
    UPDATE "storage_budget"
       SET "class_a_periodo" = 0, "class_b_periodo" = 0, "periodo" = ${periodo()}
     WHERE "id" = 'globale' AND "periodo" <> ${periodo()}
  `);
};

// ── PRENOTAZIONE ───────────────────────────────────────────────────────────

interface Prenotazione {
  id: string;
  chiave: string;
  userId: string;
  pesoAtteso: number;
  delta: number;
  sha256: string;
}

/**
 * Prenota globale, poi utente, poi la riga. Ogni passo e' un check-and-increment
 * atomico; se un passo successivo fallisce si compensano i precedenti.
 */
/**
 * ⚠️ Esportata SOLO per la prova di concorrenza (`scripts/prova-concorrenza.mjs`).
 * Il percorso normale passa da `scriviConTetto`: chiamare `prenota` da solo
 * lascerebbe una prenotazione che nessuno conferma.
 */
export const prenota = async (opts: {
  chiave: string;
  userId: string;
  peso: number;
  sha256: string;
  quotaUtente: number;
  /**
   * Il piano di chi scrive. ⚠️ Viaggia insieme alla quota e non si ricava da
   * lei: due quote possono coincidere per caso, e indovinare il piano da un
   * numero e' il genere di scorciatoia che regala capacita' a chi non paga.
   * Chi non lo passa e' trattato come gratis — il verso prudente.
   */
  piano?: string;
  chi: Richiedente;
}): Promise<Prenotazione> => {
  const delta = deltaDaPrenotare(opts.peso);
  const tx = await getDbTx();

  return tx.transaction(async (t) => {
    // (1) LOCK GLOBALE, SEMPRE PER PRIMO. Qui la seconda transazione si ferma.
    const g = rowsOf(
      await t.execute(sql`
        SELECT "byte_confermati","byte_prenotati","class_a_periodo","periodo","scritture_bloccate"
          FROM "storage_budget" WHERE "id" = 'globale'
          FOR UPDATE
      `),
    )[0];
    // ⚠️ Nessuna riga = migrazione non eseguita. Si CHIUDE: un tetto che non
    // esiste non e' un tetto aperto, e' un tetto rotto.
    if (!g) throw new StorageBloccato("bloccato", "Il tetto dello storage non e' inizializzato.");

    // Il periodo si allinea DENTRO la transazione, sul lock gia' preso: se lo
    // facesse fuori, due richieste a cavallo del cambio potrebbero azzerare
    // due volte e regalare un milione di operazioni.
    let classA = Number(g.class_a_periodo ?? 0);
    if (String(g.periodo ?? "") !== periodo()) {
      await t.execute(sql`
        UPDATE "storage_budget"
           SET "class_a_periodo" = 0, "class_b_periodo" = 0, "periodo" = ${periodo()}
         WHERE "id" = 'globale'
      `);
      classA = 0;
    }

    // (2) LOCK UTENTE, dopo il globale. La riga si crea se manca.
    await t.execute(sql`
      INSERT INTO "storage_utente" ("user_id") VALUES (${opts.userId})
      ON CONFLICT ("user_id") DO NOTHING
    `);
    const u = rowsOf(
      await t.execute(sql`
        SELECT "byte_confermati","byte_prenotati" FROM "storage_utente"
         WHERE "user_id" = ${opts.userId} FOR UPDATE
      `),
    )[0];

    // (3) I CONTROLLI, sui valori appena bloccati.
    const esito = controllaTetti({
      scrittureBloccate: Boolean(g.scritture_bloccate ?? true),
      globale: {
        byteConfermati: Number(g.byte_confermati ?? 0),
        bytePrenotati: Number(g.byte_prenotati ?? 0),
      },
      utente: {
        byteConfermati: Number(u?.byte_confermati ?? 0),
        bytePrenotati: Number(u?.byte_prenotati ?? 0),
      },
      quotaUtente: opts.quotaUtente,
      // ── ⚠️ LA CAPACITA' SI CHIEDE, NON SI ASSUME (10/8) ────────────────────
      // Bacino gratuito + spazio venduto a ogni abbonato attivo, ricalcolato
      // dalle righe: cosi' rinnovi, cambi di piano, disdette e rimborsi la
      // muovono da soli, e nessuno puo' contare due volte la stessa persona.
      capacitaTotale: capacitaTotale(await abbonatiAttivi()),
      pianoRichiedente: opts.piano ?? "gratis",
      delta,
      classAUsate: classA,
      chi: opts.chi,
    });
    if (!esito.ok) {
      // ── ⚠️ LA FRASE SEGUE LA CAUSA, E PORTA I NUMERI (10/8) ───────────────
      // Prima le cause erano quattro e le frasi due, di cui una — «lo spazio
      // non e' disponibile» — parla di NOI a una persona che voleva sapere
      // che cosa deve fare lei. Adesso ogni causa ha la sua, e quella del
      // piano porta quanto usi e quanto hai.
      const usatoOra = Number(u?.byte_confermati ?? 0) + Number(u?.byte_prenotati ?? 0);
      throw new StorageBloccato(
        esito.motivo,
        esito.motivo === "utente"
          ? "Hai finito lo spazio del tuo piano."
          : esito.motivo === "bloccato"
            ? "I caricamenti sono sospesi per manutenzione: riprova piu' tardi."
            : esito.motivo === "globale"
              ? "Lo spazio condiviso del piano gratuito e' pieno in questo momento."
              : "Troppe scritture in questo momento: riprova fra qualche minuto.",
        usatoOra,
        opts.quotaUtente,
      );
    }

    // (4) PRENOTA: byte, operazione e riga, tutto dentro la stessa transazione.
    //     O ci sono tutti e tre, o non c'e' nessuno.
    await t.execute(sql`
      UPDATE "storage_budget"
         SET "byte_prenotati" = "byte_prenotati" + ${delta},
             "class_a_periodo" = "class_a_periodo" + 1
       WHERE "id" = 'globale'
    `);
    await t.execute(sql`
      UPDATE "storage_utente" SET "byte_prenotati" = "byte_prenotati" + ${delta}
       WHERE "user_id" = ${opts.userId}
    `);
    const r = rowsOf(
      await t.execute(sql`
        INSERT INTO "storage_reservation"
          ("chiave","user_id","peso_atteso","peso_precedente","delta_prenotato",
           "sha256_atteso","stato","scade_il")
        VALUES (${opts.chiave}, ${opts.userId}, ${opts.peso}, 0, ${delta},
                ${opts.sha256}, 'prenotato', now() + interval '15 minutes')
        RETURNING "id"
      `),
    )[0];
    const id = String(r?.id ?? "");
    // ⚠️ Se l'indice unico parziale ha fatto fallire l'INSERT (due richieste
    // simultanee sulla stessa chiave), l'eccezione risale e la transazione si
    // annulla INTERA: contatori compresi. Nessuna compensazione da scrivere.
    if (!id) throw new Error("prenotazione senza id");

    return {
      id, chiave: opts.chiave, userId: opts.userId,
      pesoAtteso: opts.peso, delta, sha256: opts.sha256,
    };
  });
};

// ── CONFERMA / ANNULLAMENTO ────────────────────────────────────────────────
//
// ⚠️ Stesso ordine di lock della prenotazione: globale → utente → prenotazione
// → user_file. E tutto si legge dalla RIGA, mai dal chiamante: un `delta`
// passato da fuori e sbagliato corromperebbe il totale in silenzio.

export const conferma = async (reservationId: string, etag: string | null) => {
  const tx = await getDbTx();
  await tx.transaction(async (t) => {
    await t.execute(sql`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);

    const r = rowsOf(
      await t.execute(sql`
        SELECT "chiave","user_id","peso_atteso","delta_prenotato","sha256_atteso","stato"
          FROM "storage_reservation" WHERE "id" = ${reservationId}::uuid FOR UPDATE
      `),
    )[0];
    // ⚠️ La guardia sull'ID: una conferma tardiva non deve poter toccare una
    // prenotazione SUCCESSIVA sulla stessa chiave. Se lo stato non e' piu'
    // quello atteso, qualcun altro l'ha gia' risolta: si esce senza toccare
    // nessun contatore.
    if (!r || (r.stato !== "prenotato" && r.stato !== "ambiguo")) return;

    const chiave = String(r.chiave);
    const userId = String(r.user_id);
    const peso = Number(r.peso_atteso);
    const delta = Number(r.delta_prenotato);

    await t.execute(sql`SELECT 1 FROM "storage_utente" WHERE "user_id" = ${userId} FOR UPDATE`);

    // ⚠️ LA PROPRIETA' NON CAMBIA MAI: una chiave confermata di un altro utente
    // non si sovrascrive. Si annulla la transazione e si urla.
    const esistente = rowsOf(
      await t.execute(sql`SELECT "userId" FROM "user_file" WHERE "chiave" = ${chiave} FOR UPDATE`),
    )[0];
    if (esistente && String(esistente.userId) !== userId) {
      throw new StorageBloccato(
        "contatore",
        `Conflitto di proprieta' sulla chiave ${chiave}: appartiene a un altro utente.`,
      );
    }

    await t.execute(sql`
      UPDATE "storage_reservation" SET "stato" = 'confermato' WHERE "id" = ${reservationId}::uuid
    `);
    // ⚠️ `conteggiato_nel_budget = true`: questa riga i suoi byte li mette nel
    // contatore poche righe piu' sotto. E' cio' che autorizzera' la
    // cancellazione a toglierli — e che impedisce a una riga STORICA, nata
    // `false`, di togliere byte che non ha mai messo.
    await t.execute(sql`
      INSERT INTO "user_file"
        ("chiave","userId","peso","etag","sha256","conteggiato_nel_budget")
      VALUES (${chiave}, ${userId}, ${peso}, ${etag}, ${String(r.sha256_atteso)}, true)
      ON CONFLICT ("chiave") DO UPDATE
         SET "peso" = EXCLUDED."peso", "etag" = EXCLUDED."etag",
             "sha256" = EXCLUDED."sha256", "conteggiato_nel_budget" = true
       WHERE "user_file"."userId" = EXCLUDED."userId"
    `);
    await t.execute(sql`
      UPDATE "storage_budget"
         SET "byte_prenotati" = "byte_prenotati" - ${delta},
             "byte_confermati" = "byte_confermati" + ${peso}
       WHERE "id" = 'globale'
    `);
    // ⚠️ `class_a_periodo` NON si tocca: l'operazione e' gia' partita verso R2
    // e Cloudflare puo' averla contata comunque. Byte e operazioni hanno cicli
    // di vita distinti.
    await t.execute(sql`
      UPDATE "storage_utente"
         SET "byte_prenotati" = "byte_prenotati" - ${delta},
             "byte_confermati" = "byte_confermati" + ${peso}
       WHERE "user_id" = ${userId}
    `);
  });
};

/**
 * Solo per il fallimento CERTO: la richiesta non e' mai partita.
 * ⚠️ `inviata_il IS NULL` e' la condizione che lo garantisce, ed e' nella
 * `WHERE`: se la riga e' cambiata sotto, l'UPDATE tocca zero righe ed esce.
 *
 * ⚠️ ANCHE «AMBIGUO», DAL 9/8, E NON E' UN ALLARGAMENTO DELLA LICENZA.
 * Prima la `WHERE` accettava solo `prenotato`, e c'era un percorso — se
 * l'istruzione che scrive `inviata_il` falliva, la riga finiva `ambiguo` con
 * `inviata_il` ancora vuoto — che rendeva quella prenotazione **irraggiungibile
 * per sempre**: il raccoglitore spendeva una lettura, non trovava niente, e
 * dopo otto giri la metteva in quarantena. I byte restavano impegnati e la
 * chiave bloccata.
 *
 * Cio' che autorizza l'annullamento non e' mai stata l'etichetta dello stato:
 * e' `inviata_il IS NULL`, cioe' la prova scritta nel NOSTRO database che
 * nessuna richiesta e' mai uscita. Quella condizione resta, ed e' l'unica che
 * conta.
 */
export const annulla = async (reservationId: string) => {
  const tx = await getDbTx();
  await tx.transaction(async (t) => {
    await t.execute(sql`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);
    const r = rowsOf(
      await t.execute(sql`
        SELECT "user_id","delta_prenotato" FROM "storage_reservation"
         WHERE "id" = ${reservationId}::uuid
           AND "stato" IN ('prenotato','ambiguo') AND "inviata_il" IS NULL
         FOR UPDATE
      `),
    )[0];
    if (!r) return;
    const userId = String(r.user_id);
    const delta = Number(r.delta_prenotato);
    await t.execute(sql`SELECT 1 FROM "storage_utente" WHERE "user_id" = ${userId} FOR UPDATE`);
    await t.execute(sql`
      UPDATE "storage_reservation" SET "stato" = 'annullato' WHERE "id" = ${reservationId}::uuid
    `);
    await t.execute(sql`
      UPDATE "storage_budget" SET "byte_prenotati" = "byte_prenotati" - ${delta} WHERE "id" = 'globale'
    `);
    await t.execute(sql`
      UPDATE "storage_utente" SET "byte_prenotati" = "byte_prenotati" - ${delta}
       WHERE "user_id" = ${userId}
    `);
  });
};

/** Esito dubbio: i byte RESTANO prenotati. Nessun automatismo li libera. */
const marcaAmbigua = async (reservationId: string) => {
  const tx = await getDbTx();
  await tx.execute(sql`
    UPDATE "storage_reservation" SET "stato" = 'ambiguo'
     WHERE "id" = ${reservationId}::uuid AND "stato" = 'prenotato'
  `);
};

// ── L'USCITA ───────────────────────────────────────────────────────────────
//
// ⚠️ QUESTA E' L'UNICA FUNZIONE CHE FA SCENDERE `byte_confermati`, e prima
// dell'8/8 sera non esisteva: si cancellavano gli oggetti da R2 e le righe da
// `user_file`, ma il contatore saliva soltanto. Il difetto non produce addebiti
// — va verso il chiuso — ma **spegne il prodotto in silenzio**: dopo qualche
// mese il tetto si chiude su un bucket mezzo vuoto e ogni scrittura viene
// rifiutata con motivo «globale» senza che dietro ci sia un solo byte vero.
//
// ── L'ORDINE, CHE NON E' UN DETTAGLIO ──
// Chi chiama deve aver GIA' cancellato l'oggetto da R2 **prima** di chiamare
// qui. Se si liberassero i byte e poi la cancellazione fallisse, avremmo
// dichiarato libero uno spazio che continuiamo a pagare. Al contrario — oggetto
// sparito e riga ancora viva — si spreca un po' di quota e si vede subito.
// ⚠️ Su R2 `DeleteObject` **non e' fatturato** (verificato sulla
// documentazione Cloudflare l'8/8): cancellare non consuma nessun budget.

/**
 * Toglie la riga e fa scendere i contatori, in una transazione sola.
 * Torna `true` se c'era davvero qualcosa da togliere.
 *
 * ⚠️ **Idempotente**: la riga di `user_file` E' il permesso di decrementare. Se
 * la DELETE non tocca niente — perche' qualcuno e' passato prima — non si
 * sottrae niente. Chiamarla due volte sulla stessa chiave non scala due volte.
 */
export const dimenticaConTetto = async (chiave: string): Promise<boolean> => {
  const tx = await getDbTx();
  return tx.transaction(async (t) => {
    // Stesso ordine dei lock di tutto il resto: globale → utente → user_file.
    await t.execute(sql`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);

    const f = rowsOf(
      await t.execute(sql`
        SELECT "userId","peso","conteggiato_nel_budget" FROM "user_file"
         WHERE "chiave" = ${chiave} FOR UPDATE
      `),
    )[0];
    if (!f) return false;

    const userId = String(f.userId);
    await t.execute(sql`SELECT 1 FROM "storage_utente" WHERE "user_id" = ${userId} FOR UPDATE`);

    // ⚠️ La DELETE con `RETURNING` e' il PERMESSO di sottrarre, e la
    // provenienza viaggia con lei: si legge dalla riga TOLTA, non da quella
    // vista prima, cosi' fra la lettura e la cancellazione non puo' infilarsi
    // niente. Una seconda cancellazione tocca zero righe e sottrae zero.
    const tolte = rowsOf(
      await t.execute(sql`
        DELETE FROM "user_file" WHERE "chiave" = ${chiave}
        RETURNING "peso","conteggiato_nel_budget"
      `),
    );
    if (!tolte.length) return false;

    const giu = bytesDaScalare(
      tolte.map((r) => ({
        peso: Number(r.peso ?? 0),
        conteggiato: Boolean(r.conteggiato_nel_budget),
      })),
    );
    // Una riga storica non era nel conto: sparisce senza muovere niente.
    if (giu === 0) return true;

    // ⚠️ NIENTE `GREATEST`. Se il totale andasse sotto zero la contabilita' e'
    // rotta, e deve **vedersi**: il vincolo `byte_confermati >= 0` annulla la
    // transazione e l'errore risale. Un totale smussato a zero sembrerebbe
    // corretto e nessuno andrebbe mai a cercarlo.
    try {
      await t.execute(sql`
        UPDATE "storage_budget" SET "byte_confermati" = "byte_confermati" - ${giu}
         WHERE "id" = 'globale'
      `);
      await t.execute(sql`
        UPDATE "storage_utente" SET "byte_confermati" = "byte_confermati" - ${giu}
         WHERE "user_id" = ${userId}
      `);
    } catch (e) {
      throw new ContabilitaRotta(
        `Cancellando ${chiave} il contatore andrebbe sotto zero (-${giu}): ` +
          "la contabilita' e' rotta e serve una riconciliazione.",
        { cause: e },
      );
    }
    return true;
  });
};

/**
 * Prenota, oppure RIUSA la prenotazione viva che c'e' gia' su quella chiave.
 *
 * ── ⚠️ IL DIFETTO CHE RIPARA (9/8) ──
 * Se un caricamento si rompeva dopo la prenotazione, la riga restava viva.
 * Riprovare con **la stessa foto** produceva la stessa chiave — sono derivate
 * dal contenuto — e l'indice unico `una_prenotazione_viva_per_chiave` faceva
 * fallire l'INSERT. L'eccezione non era uno `StorageBloccato`, quindi la rotta
 * rispondeva **502 «scrittura-fallita»**: un errore muto su cui l'utente non
 * puo' fare niente. E lo sbloccava solo il raccoglitore, che gira **una volta
 * al giorno**. Cioe': sbagli un caricamento, e quella foto non la carichi piu'
 * per ventiquattro ore.
 *
 * ── PERCHE' RIUSARE E' SICURO, E NON UNA SCORCIATOIA ──
 * La chiave e' **immutabile e derivata dal contenuto**: riscrivere gli stessi
 * byte sulla stessa chiave e' un'operazione senza effetti collaterali. Quindi
 * ritentare il PUT sulla prenotazione che c'e' gia' e' esattamente cio' che si
 * sarebbe voluto fare la prima volta — e **non conta i byte due volte**, perche'
 * la prenotazione e' la stessa.
 *
 * ⚠️ Vale anche per una prenotazione `ambiguo`: li' il dubbio e' «il PUT e'
 * atterrato?», e riprovarlo con gli stessi byte scioglie il dubbio invece di
 * lasciarlo. Se era atterrato, si riscrive identico.
 *
 * ⚠️ Ma NON si riusa la prenotazione di un altro, ne' una con un contenuto
 * diverso: la prima e' un furto di chiave, la seconda vuol dire che qualcosa
 * non torna e va guardato, non aggirato.
 */
const prenotaOppureRiusa = async (opts: {
  chiave: string;
  userId: string;
  peso: number;
  sha256: string;
  quotaUtente: number;
  /** Il piano di chi scrive: vedi `prenota`. */
  piano?: string;
  chi: Richiedente;
}): Promise<Prenotazione> => {
  const viva = rowsOf(
    await db.execute(sql`
      SELECT "id","user_id","peso_atteso","delta_prenotato","sha256_atteso"
        FROM "storage_reservation"
       WHERE "chiave" = ${opts.chiave} AND "stato" IN ('prenotato','ambiguo')
       LIMIT 1
    `),
  )[0];

  if (viva) {
    if (String(viva.user_id) !== opts.userId) {
      throw new StorageBloccato("contatore", "Quella chiave appartiene a un altro utente.");
    }
    if (String(viva.sha256_atteso) !== opts.sha256) {
      throw new StorageBloccato(
        "contatore",
        "Su quella chiave c'e' una scrittura in sospeso con un contenuto diverso.",
      );
    }
    return {
      id: String(viva.id),
      chiave: opts.chiave,
      userId: opts.userId,
      pesoAtteso: Number(viva.peso_atteso),
      delta: Number(viva.delta_prenotato),
      sha256: opts.sha256,
    };
  }

  try {
    return await prenota(opts);
  } catch (e) {
    // ⚠️ LA CORSA CHE RESTA. Fra la lettura qui sopra e questa INSERT un'altra
    // richiesta puo' aver creato la prenotazione: l'indice unico la ferma, ed e'
    // giusto. Ma il messaggio dev'essere leggibile, non un 502 muto — quindi si
    // traduce, invece di lasciar risalire l'errore grezzo di Postgres.
    if (e instanceof StorageBloccato) throw e;
    const testo = e instanceof Error ? e.message.toLowerCase() : "";
    if (testo.includes("una_prenotazione_viva_per_chiave") || testo.includes("duplicate key")) {
      throw new StorageBloccato(
        "contatore",
        "Un'altra scrittura sullo stesso file e' in corso: riprova fra qualche secondo.",
      );
    }
    throw e;
  }
};

/**
 * Sotto un prefisso tiene SOLO la chiave indicata e toglie le altre.
 *
 * ── ⚠️ IL DIFETTO CHE RIPARA (9/8) ──
 * Dall'8/8 le miniature hanno una chiave derivata dal contenuto: contenuto
 * nuovo, chiave nuova. Ottimo per la cache — e pessimo per lo spazio, perche'
 * **nessuno toglieva la precedente**. L'editor salva con un ritardo di mezzo
 * secondo e rigenera la miniatura ogni volta: cento salvataggi in un'ora sono
 * cento miniature da ~30 kB, cioe' ~3 MB l'ora **per progetto**, per sempre.
 *
 * ⚠️ E non produceva nessun allarme di divergenza: R2 e il contatore restavano
 * allineati: sono byte veri, scritti da noi, contati da noi. Il primo segnale
 * sarebbe stato il tetto che rifiuta ogni caricamento con motivo «globale».
 *
 * ── PERCHE' NON COSTA NIENTE ──
 * L'elenco delle vecchie lo da' **Postgres**, non R2: zero operazioni Class A,
 * che e' la classe scarsa. E su R2 la cancellazione **non e' fatturata**
 * (verificato sulla documentazione Cloudflare). Quindi ripulire e' gratis.
 *
 * ⚠️ NON LANCIA MAI. Se la pulizia fallisce, il salvataggio dell'utente non
 * deve fallire con lei: si lascia traccia e si va avanti. Quello che resta
 * indietro lo ritrova la scansione.
 */
export const tieniSoloUltima = async (opts: {
  prefisso: string;
  chiaveDaTenere: string;
  userId: string;
}): Promise<number> => {
  try {
    const vecchie = rowsOf(
      await db.execute(sql`
        SELECT "chiave" FROM "user_file"
         WHERE "chiave" LIKE ${`${opts.prefisso}%`}
           AND "chiave" <> ${opts.chiaveDaTenere}
           AND "userId" = ${opts.userId}
         LIMIT 200
      `),
    );
    if (!vecchie.length) return 0;

    const storage = getStorage();
    let tolte = 0;
    for (const v of vecchie) {
      const chiave = String(v.chiave);
      try {
        // ⚠️ PRIMA L'OGGETTO, POI LA RIGA. Al contrario, un oggetto che non si
        // cancella resterebbe su R2 senza piu' nessuna riga che lo nomina:
        // pagato per sempre e irraggiungibile.
        await storage.delete(chiave);
        await dimenticaConTetto(chiave);
        tolte += 1;
      } catch {
        /* una che resiste non ferma le altre: la ritrova la scansione */
      }
    }
    return tolte;
  } catch (e) {
    console.error("[tieniSoloUltima] pulizia fallita:", e instanceof Error ? e.message : e);
    return 0;
  }
};

// ── LA PORTA ───────────────────────────────────────────────────────────────

export interface EsitoScrittura {
  url: string;
  chiave: string;
  saltato: boolean;
}

/**
 * L'unico modo di scrivere su R2.
 *
 * `chiave` deve essere **immutabile**: derivata dal contenuto (sha256) o dalla
 * prenotazione. Non si sovrascrive mai un oggetto confermato.
 */
export const scriviConTetto = async (opts: {
  chiave: string;
  userId: string;
  dati: Buffer;
  contentType: string;
  quotaUtente: number;
  /** Il piano di chi scrive: vedi `prenota`. */
  piano?: string;
  chi?: Richiedente;
}): Promise<EsitoScrittura> => {
  const sha = sha256Di(opts.dati);
  const chi = opts.chi ?? "utente";

  // ⚠️ LO STORAGE ASSENTE SI SCOPRE **PRIMA** DI PRENOTARE (8/8, secondo giro).
  // Prima non era cosi', e il difetto era serio: `inviata` diventa `true` una
  // riga prima della chiamata a `put()`, quindi ANCHE un guasto dimostrabilmente
  // precedente all'invio — storage non configurato, credenziali assenti —
  // finiva a `esitoDalFallimento({inviata: true})`, che risponde «ambiguo» senza
  // guardare l'errore. Risultato: `annulla()` non veniva raggiunta MAI dal
  // prodotto, e ogni guasto lasciava byte prenotati che nessuno avrebbe piu'
  // liberato. Rifiutare qui, prima che esista una prenotazione, chiude il caso
  // alla radice invece di rincorrerlo con un riconoscitore di messaggi.
  if (!getStorage().isConfigured()) {
    throw new StorageBloccato("contatore", "Lo spazio non e' configurato: nessuna scrittura.");
  }

  // ── Il contenuto c'e' gia' ed e' nostro? Nessun PUT, nessuna operazione.
  //    La riga confermata E' la prova: non serve un HEAD su R2.
  const gia = rowsOf(
    await db.execute(sql`
      SELECT "userId","peso" FROM "user_file" WHERE "chiave" = ${opts.chiave}
    `),
  )[0];
  if (gia) {
    if (String(gia.userId) !== opts.userId) {
      throw new StorageBloccato("contatore", "Quella chiave appartiene a un altro utente.");
    }
    return { url: getStorage().publicUrl(opts.chiave), chiave: opts.chiave, saltato: true };
  }

  const p = await prenotaOppureRiusa({
    chiave: opts.chiave,
    userId: opts.userId,
    peso: opts.dati.byteLength,
    sha256: sha,
    quotaUtente: opts.quotaUtente,
    piano: opts.piano,
    chi,
  });

  // ⚠️ `inviata_il` PRIMA della chiamata: e' cio' che distingue «non e' mai
  //    partita» da «non so cosa sia successo».
  let inviata = false;
  try {
    await db.execute(sql`
      UPDATE "storage_reservation" SET "inviata_il" = now() WHERE "id" = ${p.id}::uuid
    `);
    inviata = true;
    const stored = await getStorage().put(opts.chiave, opts.dati, {
      contentType: opts.contentType,
      cacheControl: "public, max-age=31536000, immutable",
      // ⚠️ LO SHA256 VA SCRITTO SULL'OGGETTO, non solo nella riga.
      // Senza, il raccoglitore che trova un oggetto non ha modo di sapere se e'
      // QUELLO prenotato: `verdettoRaccoglitore` risponderebbe «non decidibile»
      // a ogni prenotazione ambigua, per sempre. L'ETag non basta — su R2 e'
      // l'MD5, e per un caricamento in piu' parti non e' nemmeno quello.
      metadata: { sha256: sha },
    });
    await conferma(p.id, stored.etag ?? null);
    return { url: stored.url, chiave: opts.chiave, saltato: false };
  } catch (e) {
    const esito = esitoDalFallimento({ inviata, errore: e });
    if (esito === "annullato") await annulla(p.id);
    else await marcaAmbigua(p.id);
    throw e;
  }
};

// ── LA PORTICINA DELLE SONDE ───────────────────────────────────────────────

/**
 * L'unico modo di scrivere una sonda diagnostica (8/8).
 *
 * Le due sonde — `storage-health` e `selftest` — scrivono una cinquantina di
 * byte, li rileggono e li cancellano subito: servono a rispondere «R2
 * funziona?». Non hanno un utente e non hanno una quota, quindi non possono
 * passare da `scriviConTetto`. Ma **non possono nemmeno scrivere di nascosto**:
 *
 * - se le scritture sono bloccate si rifiuta, e lo dice con parole sue. E'
 *   importante piu' di quanto sembri: una sonda che scrivesse mentre il tetto
 *   dichiara le scritture chiuse falsificherebbe la riconciliazione, e una che
 *   fallisse senza spiegare direbbe «storage guasto» quando lo storage e' solo
 *   chiuso apposta. Sono due bugie diverse e questa riga le evita entrambe.
 * - l'operazione Class A si conta, sul tetto di **sistema**.
 *
 * ⚠️ I byte NON si contano, ed e' una scelta: l'oggetto vive pochi secondi e
 * viene cancellato. Contarlo e poi doverlo scontare aggiungerebbe due scritture
 * sul contatore per cinquanta byte che spariscono da soli. Detto qui perche'
 * sia una scelta e non una dimenticanza.
 */
export const scriviSonda = async (
  chiave: string,
  testo: string,
  contentType = "text/plain",
): Promise<void> => {
  const r = await db.execute(sql`
    UPDATE "storage_budget"
       SET "class_a_periodo" = "class_a_periodo" + 1
     WHERE "id" = 'globale'
       AND "scritture_bloccate" = false
       AND "class_a_periodo" + 1 <= ${tettoClassA("sistema")}
    RETURNING "scritture_bloccate"
  `);
  if (rowsOf(r).length === 0) {
    throw new StorageBloccato(
      "bloccato",
      "Le scritture sono chiuse (o il budget e' esaurito): la sonda non ha scritto.",
    );
  }
  await getStorage().put(chiave, testo, { contentType, cacheControl: "no-store" });
};

/**
 * Prenota una operazione **Class A** che non e' una scrittura: un ELENCO.
 *
 * ⚠️ ESISTE PERCHE' QUATTRO CHIAMATE NON TOCCAVANO NESSUN CONTATORE (9/8).
 * Due elenchi della manutenzione — che su R2 sono **Class A**, la classe
 * scarsa: un milione al mese contro dieci — e le due letture delle sonde. La
 * scrittura delle sonde passava gia' da `scriviSonda`, la rilettura no: meta'
 * di un'operazione contata e meta' no.
 *
 * ⚠️ Non e' una svista da poco: un pannello ricaricato venti volte sono venti
 * elenchi, e la rotta ha `Cache-Control: no-store` — quindi ogni ricarica ne
 * spende un altro. Il tetto dichiarava di sorvegliare la Class A e ne vedeva
 * solo le scritture.
 *
 * ⚠️ Se il tetto e' pieno **rifiuta**, come per le letture: un contatore muto
 * non e' un permesso.
 */
export const prenotaElenco = async (chi: Richiedente = "sistema"): Promise<void> => {
  await allineaPeriodoDelBudget();
  const r = await db.execute(sql`
    UPDATE "storage_budget"
       SET "class_a_periodo" = "class_a_periodo" + 1
     WHERE "id" = 'globale' AND "class_a_periodo" + 1 <= ${tettoClassA(chi)}
    RETURNING "id"
  `);
  if (rowsOf(r).length === 0) {
    throw new StorageBloccato("classA", "Gli elenchi sono temporaneamente sospesi.");
  }
};

// ── CLASS B: le letture ────────────────────────────────────────────────────

/**
 * ⚠️ LE LETTURE SI PRENOTANO A BLOCCHI, E NON E' UN'OTTIMIZZAZIONE PREMATURA.
 *
 * La prima stesura faceva **due andate e ritorni su Postgres per ogni lettura**
 * (`allineaPeriodo` piu' l'UPDATE del contatore), tutte sulla stessa unica riga
 * `storage_budget`. Due conseguenze, e nessuna delle due accettabile su un
 * percorso caldo come le miniature:
 *
 * 1. **Tutte le letture si mettono in fila su una riga sola.** Il lock di quella
 *    riga diventa il collo di bottiglia dell'intero prodotto.
 * 2. **Si paga Neon per contare Cloudflare.** Neon fattura il tempo di calcolo,
 *    ed e' il servizio con la carta attaccata: spendere li' per sorvegliare un
 *    budget gratuito e' esattamente il contrario dell'obiettivo.
 *
 * Quindi si prende un BLOCCO di operazioni in un colpo solo e lo si consuma in
 * memoria: una scrittura su Postgres ogni blocco, non a ogni lettura.
 *
 * ⚠️ Il blocco si prenota **prima** di spenderlo. Se l'istanza muore con delle
 * operazioni non usate, le abbiamo contate senza averle fatte: sbagliamo verso
 * il **chiuso**, che e' la direzione giusta. Il contrario — contarle dopo —
 * perderebbe il conto delle letture gia' fatte, e quelle sono soldi veri.
 */
// ⚠️ IL BLOCCO CRESCE, E NON PARTE DA CENTO (9/8, misurato in produzione).
// La prima stesura prendeva 100 letture in un colpo. Su una macchina sola
// sarebbe stato giusto; su Vercel le istanze sono TANTE e BREVI, e ognuna si
// prendeva cento letture anche se ne serviva cinque — poi moriva portandosi via
// il resto. Misurato sul pannello mezz'ora dopo l'apertura: **700 letture
// contate** con il registro ancora vuoto, cioe' sette istanze da cento, mentre
// le letture vere erano una manciata.
//
// Il verso dell'errore e' comodo per i soldi e **pessimo per il prodotto**: il
// contatore arriva a sette milioni senza che nessuno abbia letto niente, e da
// quel momento OGNI immagine del sito risponde 503 fino al 16 del mese.
//
// Quindi il blocco parte piccolo e cresce solo se questa istanza dimostra di
// servire davvero: chi ne fa cinque spreca al massimo cinque, chi ne fa
// diecimila arriva presto a cento e ammortizza la scrittura su Postgres.
const LOTTI = [5, 20, 100] as const;
let scalinoLotto = 0;
let lettureDisponibili = 0;
let periodoDelLotto = "";
/** Quando il tetto e' pieno, non si martella il database a ogni richiesta. */
let inutileRiprovarePrimaDi = 0;
/**
 * ⚠️ E SI RICORDA ANCHE PERCHE' SI E' IN PAUSA (10/8, secondo giro).
 *
 * Il ritorno anticipato della pausa lanciava sempre `classB`, cioe' «il tetto
 * e' pieno» — anche quando la pausa l'aveva armata il ramo del **database
 * muto**. Risultato: distinguere i due motivi funzionava solo per la PRIMA
 * richiesta, e tutte quelle dopo tornavano a raccontare la bugia. Con Neon in
 * manutenzione per mezzo minuto e una pagina da ventiquattro miniature, quasi
 * tutte avrebbero detto «tetto raggiunto». Il motivo si porta dietro la pausa.
 */
let motivoDellaPausa: "classB" | "contatore-irraggiungibile" = "classB";
const PAUSA_QUANDO_PIENO = 60_000;
/**
 * ⚠️ Quando invece il database non RISPONDE, la pausa e' corta.
 * Un tetto pieno dura fino al rinnovo del mese; un singhiozzo di Neon dura
 * secondi, e tenere chiuso un minuto per un guasto di due secondi trasforma un
 * inciampo in un blackout. Serve pero' una pausa, perche' senza, ogni immagine
 * della pagina riproverebbe subito e finirebbe di affogare un database che sta
 * gia' annaspando.
 */
const PAUSA_QUANDO_MUTO = 2_000;

/**
 * ⚠️ LA SCORTA CHE TIENE IN PIEDI LE IMMAGINI QUANDO NEON NON RISPONDE (10/8).
 *
 * Il difetto: ogni lettura da R2 pretende una **scrittura riuscita** su
 * Postgres. Quindi con Neon lento, in manutenzione o a corto di connessioni,
 * ogni immagine non ancora in cache smetteva di essere servita — non per un
 * problema di R2, ma perche' il CONTATORE non riusciva a scrivere. Un contatore
 * che puo' spegnere il prodotto e' peggio del problema che risolve.
 *
 * ⚠️ E la scorta NON costa niente, che e' la ragione per cui e' ammissibile.
 * Le operazioni del blocco vengono **contate su Postgres prima di essere
 * spese**: tenerne da parte una fetta non aggiunge un solo addebito, sposta
 * soltanto il momento in cui si spendono. Cioe' la promessa «zero addebiti
 * dimostrabile nel caso peggiore» resta intatta — ogni lettura d'emergenza e'
 * gia' passata dal tetto.
 *
 * ⚠️ Quello che NON si fa, ed e' voluto: aprire il rubinetto. Se la scorta
 * finisce e il database continua a non rispondere, si rifiuta. Servire senza
 * poter contare vorrebbe dire spendere operazioni che nessuno sorveglia, ed e'
 * esattamente cio' che questo lavoro esiste per impedire.
 */
let scortaEmergenza = 0;
const SCORTA_MASSIMA = 20;
/** Che fetta di ogni blocco si mette da parte. Un quinto, almeno una. */
const fettaDiScorta = (quante: number) => Math.max(1, Math.floor(quante / 5));

/** Solo per le prove: azzera il blocco tenuto in memoria. */
export const scordaIlLotto = () => {
  lettureDisponibili = 0;
  periodoDelLotto = "";
  inutileRiprovarePrimaDi = 0;
  motivoDellaPausa = "classB";
  scalinoLotto = 0;
  scortaEmergenza = 0;
};

/** Solo per le prove e per il pannello: quanto e' rimasto da parte. */
export const scortaDiEmergenza = () => scortaEmergenza;

/**
 * Prenota una lettura. ⚠️ Se il contatore non risponde si **rifiuta**: un
 * contatore muto non e' un permesso. L'unica eccezione e' la scorta gia'
 * prepagata qui sopra, che e' stata contata prima di essere spesa.
 */
export const prenotaLettura = async (chi: Richiedente = "utente"): Promise<void> => {
  // ⚠️ Il blocco vale dentro un periodo di fatturazione. Al cambio del mese il
  // contatore si azzera nel database, e un blocco vecchio darebbe il diritto di
  // spendere operazioni che appartengono a un conto che non esiste piu'.
  const ora = periodo();
  if (periodoDelLotto !== ora) {
    lettureDisponibili = 0;
    scalinoLotto = 0;
    // ⚠️ Anche la scorta appartiene a un periodo: e' stata contata dentro quel
    // ciclo di fatturazione, e spenderla nel successivo vorrebbe dire spendere
    // operazioni prese da un conto che non esiste piu'.
    scortaEmergenza = 0;
    periodoDelLotto = ora;
  }

  if (lettureDisponibili > 0) {
    lettureDisponibili -= 1;
    return;
  }

  if (Date.now() < inutileRiprovarePrimaDi) {
    // ⚠️ Si rilancia il motivo VERO, non sempre «tetto pieno»: vedi sopra.
    throw new StorageBloccato(
      motivoDellaPausa,
      motivoDellaPausa === "classB"
        ? "Le letture sono temporaneamente sospese."
        : "Il contatore delle letture non risponde: riprova fra pochi secondi.",
    );
  }

  // ── Il blocco nuovo. Piccolo al primo giro, piu' grande se questa istanza ha
  //    gia' consumato quelli prima.
  const quante = LOTTI[Math.min(scalinoLotto, LOTTI.length - 1)];
  let righe: unknown[];
  try {
    await allineaPeriodoDelBudget();
    righe = rowsOf(
      await db.execute(sql`
        UPDATE "storage_budget"
           SET "class_b_periodo" = "class_b_periodo" + ${quante}
         WHERE "id" = 'globale'
           AND "class_b_periodo" + ${quante} <= ${tettoClassB(chi)}
        RETURNING "id"
      `),
    );
  } catch (errore) {
    // ⚠️ QUI IL DATABASE NON HA RISPOSTO — non ha detto di no (10/8).
    // Prima questa eccezione usciva grezza e i chiamanti la raccoglievano in un
    // `catch` cieco che annunciava «il tetto di lettura e' stato raggiunto»:
    // un guasto di Neon travestito da problema di budget.
    if (scortaEmergenza > 0) {
      scortaEmergenza -= 1;
      return; // gia' contata su Postgres quando il blocco e' stato preso
    }
    inutileRiprovarePrimaDi = Date.now() + PAUSA_QUANDO_MUTO;
    motivoDellaPausa = "contatore-irraggiungibile";
    throw new StorageBloccato(
      "contatore-irraggiungibile",
      `Il contatore delle letture non risponde: ${
        errore instanceof Error ? errore.message.slice(0, 120) : "errore"
      }`,
    );
  }

  if (righe.length === 0) {
    // ⚠️ Nessuna riga vuol dire due cose insieme — tetto pieno **oppure** riga
    // del budget assente — e in tutte e due si rifiuta. Un contatore che non
    // c'e' non e' un contatore a zero.
    inutileRiprovarePrimaDi = Date.now() + PAUSA_QUANDO_PIENO;
    motivoDellaPausa = "classB";
    throw new StorageBloccato("classB", "Le letture sono temporaneamente sospese.");
  }

  // Una la si spende adesso, una fetta va nella scorta, il resto e' disponibile.
  // ⚠️ Se la scorta e' gia' piena, l'eccedenza NON si butta: torna fra le
  // disponibili. Erano operazioni contate, e sprecarle sarebbe come pagarle due
  // volte — e' lo stesso errore delle cento letture per istanza del 9/8.
  const scorta = fettaDiScorta(quante);
  const perLaScorta = Math.min(scorta, SCORTA_MASSIMA - scortaEmergenza);
  scortaEmergenza += perLaScorta;
  lettureDisponibili = quante - 1 - perLaScorta;
  scalinoLotto += 1;
};
