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
import {
  TETTI,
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
    readonly motivo: "globale" | "utente" | "classA" | "classB" | "bloccato" | "contatore",
    messaggio: string,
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
const allineaPeriodo = async () => {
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
      delta,
      classAUsate: classA,
      chi: opts.chi,
    });
    if (!esito.ok) {
      throw new StorageBloccato(
        esito.motivo,
        esito.motivo === "utente"
          ? "Hai finito lo spazio del tuo piano."
          : "Lo spazio non e' disponibile in questo momento.",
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
    await t.execute(sql`
      INSERT INTO "user_file" ("chiave","userId","peso","etag","sha256")
      VALUES (${chiave}, ${userId}, ${peso}, ${etag}, ${String(r.sha256_atteso)})
      ON CONFLICT ("chiave") DO UPDATE
         SET "peso" = EXCLUDED."peso", "etag" = EXCLUDED."etag", "sha256" = EXCLUDED."sha256"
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
 */
export const annulla = async (reservationId: string) => {
  const tx = await getDbTx();
  await tx.transaction(async (t) => {
    await t.execute(sql`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);
    const r = rowsOf(
      await t.execute(sql`
        SELECT "user_id","delta_prenotato" FROM "storage_reservation"
         WHERE "id" = ${reservationId}::uuid AND "stato" = 'prenotato' AND "inviata_il" IS NULL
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

  const p = await prenota({
    chiave: opts.chiave,
    userId: opts.userId,
    peso: opts.dati.byteLength,
    sha256: sha,
    quotaUtente: opts.quotaUtente,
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

// ── CLASS B: le letture ────────────────────────────────────────────────────

/**
 * Prenota una lettura. ⚠️ Se il contatore non risponde si **rifiuta**: un
 * contatore muto non e' un permesso.
 */
export const prenotaLettura = async (chi: Richiedente = "utente"): Promise<void> => {
  await allineaPeriodo();
  const r = await db.execute(sql`
    UPDATE "storage_budget"
       SET "class_b_periodo" = "class_b_periodo" + 1
     WHERE "id" = 'globale' AND "class_b_periodo" + 1 <= ${tettoClassB(chi)}
    RETURNING "id"
  `);
  if (rowsOf(r).length === 0) {
    throw new StorageBloccato("classB", "Le letture sono temporaneamente sospese.");
  }
};
