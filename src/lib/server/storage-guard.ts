// ─────────────────────────────────────────────────────────────────────────────
// L'UNICA PORTA CHE SCRIVE SU R2 (8/8, ordine esecutivo di Marco)
//
// ── PERCHE' ESISTE ──
// Sette percorsi scrivevano su R2 senza controllo e senza registrazione, e il
// contatore si apriva da solo quando il database cadeva. Da qui in avanti
// nessuno chiama `storage.put` direttamente: si passa da `scriviConTetto`.
//
// ── ⚠️ IL VINCOLO CHE HA DECISO L'ARCHITETTURA ──
// Il progetto usa il driver **HTTP** di Neon (`drizzle-orm/neon-http`), che
// **non ha transazioni interattive**: non si puo' fare
// `BEGIN … SELECT FOR UPDATE … COMMIT` su piu' andate e ritorni. Il disegno
// approvato le presupponeva.
//
// La sostituzione, e perche' e' corretta lo stesso:
//
//   **check-and-increment in UNA sola istruzione.**
//
//     UPDATE storage_budget SET byte_prenotati = byte_prenotati + :delta
//      WHERE id='globale' AND byte_confermati + byte_prenotati + :delta <= :tetto
//
//   Una `UPDATE` prende il lock di riga e — sotto `READ COMMITTED` — **rivaluta
//   la condizione dopo averlo ottenuto**. Due richieste simultanee: la seconda
//   aspetta, poi ricontrolla sul valore NUOVO. Se non ci sta piu', tocca zero
//   righe. E' la stessa garanzia del `FOR UPDATE`, ottenuta senza transazione.
//
// ── ⚠️ COSA NON E' GARANTITO, E VA DETTO ──
// I contatori sono due righe in due tabelle, quindi due istruzioni. Se il
// processo muore fra la prima e la seconda, il contatore globale resta
// incrementato di troppo. **E' voluto che l'errore vada in quella direzione**:
// un contatore alto chiude le scritture, uno basso le apre. La riconciliazione
// lo corregge; nel frattempo si sbaglia verso il chiuso.
// Il rimedio definitivo e' passare a `drizzle-orm/neon-serverless` con `Pool`,
// che le transazioni le ha. E' un compito successivo, non questo commit.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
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
const prenota = async (opts: {
  chiave: string;
  userId: string;
  peso: number;
  sha256: string;
  quotaUtente: number;
  chi: Richiedente;
}): Promise<Prenotazione> => {
  await allineaPeriodo();
  const delta = deltaDaPrenotare(opts.peso);

  // (1) GLOBALE — sempre per primo. Byte e Class A insieme, una sola istruzione.
  const g = await db.execute(sql`
    UPDATE "storage_budget"
       SET "byte_prenotati"  = "byte_prenotati" + ${delta},
           "class_a_periodo" = "class_a_periodo" + 1
     WHERE "id" = 'globale'
       AND "scritture_bloccate" = false
       AND "byte_confermati" + "byte_prenotati" + ${delta} <= ${TETTI.BYTE_GLOBALE}
       AND "class_a_periodo" + 1 <= ${tettoClassA(opts.chi)}
    RETURNING "id"
  `);
  if (rowsOf(g).length === 0) {
    // Si chiede PERCHE' ha rifiutato, per poterlo dire a chi scrive.
    const stato = rowsOf(
      await db.execute(sql`
        SELECT "scritture_bloccate", "byte_confermati", "byte_prenotati", "class_a_periodo"
          FROM "storage_budget" WHERE "id" = 'globale'
      `),
    )[0];
    const esito = controllaTetti({
      scrittureBloccate: Boolean(stato?.scritture_bloccate ?? true),
      globale: {
        byteConfermati: Number(stato?.byte_confermati ?? 0),
        bytePrenotati: Number(stato?.byte_prenotati ?? 0),
      },
      utente: { byteConfermati: 0, bytePrenotati: 0 },
      quotaUtente: Number.MAX_SAFE_INTEGER,
      delta,
      classAUsate: Number(stato?.class_a_periodo ?? 0),
      chi: opts.chi,
    });
    throw new StorageBloccato(
      esito.ok ? "bloccato" : esito.motivo,
      "Lo spazio non e' disponibile in questo momento.",
    );
  }

  // (2) UTENTE — la riga si crea se manca, poi lo stesso schema.
  await db.execute(sql`
    INSERT INTO "storage_utente" ("user_id") VALUES (${opts.userId})
    ON CONFLICT ("user_id") DO NOTHING
  `);
  const u = await db.execute(sql`
    UPDATE "storage_utente"
       SET "byte_prenotati" = "byte_prenotati" + ${delta}
     WHERE "user_id" = ${opts.userId}
       AND "byte_confermati" + "byte_prenotati" + ${delta} <= ${opts.quotaUtente}
    RETURNING "user_id"
  `);
  if (rowsOf(u).length === 0) {
    await compensaGlobale(delta);
    throw new StorageBloccato("utente", "Hai finito lo spazio del tuo piano.");
  }

  // (3) LA RIGA. L'indice unico parziale fa fallire la seconda di due
  //     richieste simultanee sulla stessa chiave: e' voluto.
  try {
    const r = await db.execute(sql`
      INSERT INTO "storage_reservation"
        ("chiave","user_id","peso_atteso","peso_precedente","delta_prenotato",
         "sha256_atteso","stato","scade_il")
      VALUES (${opts.chiave}, ${opts.userId}, ${opts.peso}, 0, ${delta},
              ${opts.sha256}, 'prenotato', now() + interval '15 minutes')
      RETURNING "id"
    `);
    const id = String(rowsOf(r)[0]?.id ?? "");
    if (!id) throw new Error("prenotazione senza id");
    return { id, chiave: opts.chiave, userId: opts.userId, pesoAtteso: opts.peso, delta, sha256: opts.sha256 };
  } catch (e) {
    await compensaUtente(opts.userId, delta);
    await compensaGlobale(delta);
    throw e;
  }
};

/** ⚠️ Si restituiscono i BYTE, mai la Class A: quella e' gia' partita. */
const compensaGlobale = (delta: number) =>
  db.execute(sql`
    UPDATE "storage_budget" SET "byte_prenotati" = "byte_prenotati" - ${delta}
     WHERE "id" = 'globale' AND "byte_prenotati" >= ${delta}
  `);

const compensaUtente = (userId: string, delta: number) =>
  db.execute(sql`
    UPDATE "storage_utente" SET "byte_prenotati" = "byte_prenotati" - ${delta}
     WHERE "user_id" = ${userId} AND "byte_prenotati" >= ${delta}
  `);

// ── CONFERMA / ANNULLAMENTO ────────────────────────────────────────────────

/**
 * ⚠️ Legge TUTTO dalla riga di prenotazione. Nessun valore del chiamante entra
 * nei contatori: un `delta` sbagliato passato da fuori corromperebbe il totale
 * in silenzio.
 */
const conferma = async (reservationId: string, etag: string | null) => {
  const r = rowsOf(
    await db.execute(sql`
      SELECT "chiave","user_id","peso_atteso","delta_prenotato","sha256_atteso","stato"
        FROM "storage_reservation" WHERE "id" = ${reservationId}::uuid
    `),
  )[0];
  if (!r || (r.stato !== "prenotato" && r.stato !== "ambiguo")) return;

  const chiave = String(r.chiave);
  const userId = String(r.user_id);
  const peso = Number(r.peso_atteso);
  const delta = Number(r.delta_prenotato);

  // ⚠️ LA PROPRIETA' NON CAMBIA MAI. Una chiave gia' confermata di un altro
  // utente non si sovrascrive: si rifiuta e si urla.
  const esistente = rowsOf(
    await db.execute(sql`SELECT "userId" FROM "user_file" WHERE "chiave" = ${chiave}`),
  )[0];
  if (esistente && String(esistente.userId) !== userId) {
    await db.execute(sql`
      UPDATE "storage_reservation" SET "stato" = 'ambiguo' WHERE "id" = ${reservationId}::uuid
    `);
    throw new StorageBloccato(
      "contatore",
      `Conflitto di proprieta' sulla chiave ${chiave}: appartiene a un altro utente.`,
    );
  }

  await db.execute(sql`
    UPDATE "storage_reservation" SET "stato" = 'confermato'
     WHERE "id" = ${reservationId}::uuid AND "stato" IN ('prenotato','ambiguo')
  `);
  await db.execute(sql`
    INSERT INTO "user_file" ("chiave","userId","peso","etag","sha256")
    VALUES (${chiave}, ${userId}, ${peso}, ${etag}, ${String(r.sha256_atteso)})
    ON CONFLICT ("chiave") DO UPDATE
       SET "peso" = EXCLUDED."peso", "etag" = EXCLUDED."etag", "sha256" = EXCLUDED."sha256"
     WHERE "user_file"."userId" = EXCLUDED."userId"
  `);
  await db.execute(sql`
    UPDATE "storage_budget"
       SET "byte_prenotati" = "byte_prenotati" - ${delta},
           "byte_confermati" = "byte_confermati" + ${peso}
     WHERE "id" = 'globale' AND "byte_prenotati" >= ${delta}
  `);
  await db.execute(sql`
    UPDATE "storage_utente"
       SET "byte_prenotati" = "byte_prenotati" - ${delta},
           "byte_confermati" = "byte_confermati" + ${peso}
     WHERE "user_id" = ${userId} AND "byte_prenotati" >= ${delta}
  `);
};

/** Solo per il fallimento CERTO: la richiesta non e' mai partita. */
const annulla = async (reservationId: string) => {
  const r = rowsOf(
    await db.execute(sql`
      UPDATE "storage_reservation" SET "stato" = 'annullato'
       WHERE "id" = ${reservationId}::uuid AND "stato" = 'prenotato' AND "inviata_il" IS NULL
      RETURNING "user_id","delta_prenotato"
    `),
  )[0];
  if (!r) return; // gia' risolta da qualcun altro: non si tocca niente
  await compensaUtente(String(r.user_id), Number(r.delta_prenotato));
  await compensaGlobale(Number(r.delta_prenotato));
};

/** Esito dubbio: i byte RESTANO prenotati. Nessun automatismo li libera. */
const marcaAmbigua = (reservationId: string) =>
  db.execute(sql`
    UPDATE "storage_reservation" SET "stato" = 'ambiguo'
     WHERE "id" = ${reservationId}::uuid AND "stato" = 'prenotato'
  `);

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
    });
    await conferma(p.id, (stored as { etag?: string } | undefined)?.etag ?? null);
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
