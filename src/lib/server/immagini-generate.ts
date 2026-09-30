// ─────────────────────────────────────────────────────────────────────────────
// LE IMMAGINI GENERATE RESTANO TUE (voce 58, 7/8) — la parte che tocca il mondo.
//
// La regola di QUALI si tengono sta in `lib/immagini-tenute.ts`, pura e provata
// con un array. Qui c'e' solo cio' che non si puo' provare senza database e
// senza spazio: scrivere, elencare, distruggere.
//
// ── I CONFINI, PRESI DALLA VOCE E NON INVENTATI ──
// (1) Si salva **solo per chi ha il Pro**, e «Pro» qui e' `pianoPerLeQuote()`
//     di `abbonamento.ts` — il risolutore unico senza la generosita' della
//     beta; fino all'8/8 era `haPro()` di `spazio.ts`, che era una quarta
//     definizione a se' e ignorava anche i piani assegnati a mano — NON
//     `puoUsareIlPro()`,
//     che durante la beta aperta dice si' a chiunque. La differenza e' scritta
//     nel commento di `abbonamento.ts` e vale soldi: «regalare i modelli a chi
//     prova la beta e' marketing; regalare lo storage e' una bolletta».
//     Conseguenza da sapere: finche' non c'e' un abbonato vero, questa funzione
//     non salva niente a nessuno. E' voluto, ed e' la scelta di Marco del 7/8.
// (2) Chi non paga continua a generare **esattamente come oggi**: questa voce
//     nasce per non togliere niente a nessuno.
// (3) ⚠️ Una generazione riuscita non deve MAI fallire per colpa del
//     salvataggio. Se lo spazio e' pieno, se il bucket non risponde, se la
//     tabella non c'e' ancora — l'immagine si consegna lo stesso. Per questo
//     ogni cosa qui dentro e' avvolta, e la funzione non solleva mai.
// (4) E non si lascia mai un file a meta': la riga si scrive **dopo** che
//     l'oggetto e' nello spazio, e se la riga fallisce l'oggetto si ritira.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { GIORNI_RIPRISTINO, sogliaRipristino } from "@/lib/rimozione-raccolta";

import { db } from "@/db/drizzle";
import { TETTO_IMMAGINI_PRO, daPotare } from "@/lib/immagini-tenute";
import { dimenticaFile, registraFile } from "@/lib/server/spazio";
import { pianoDi, pianoDiAffidabile } from "@/lib/server/abbonamento";
import { pianoPagante } from "@/features/subscriptions/piani";
import { rowsOf } from "@/lib/server/sql-rows";
import { getStorage } from "@/lib/storage";
import { scriviConTetto } from "@/lib/server/storage-guard";
import { chiaveGenerata } from "@/features/storage/prenotazione-logica";
import { MB } from "@/features/storage/quota";
import { limitiEffettiviDi } from "@/lib/server/limiti-piani";

export type ImmagineGenerata = {
  chiave: string;
  url: string;
  prompt: string;
  width: number;
  height: number;
  createdAt: string;
};

const estensione = (contentType: string): string =>
  contentType.includes("jpeg") || contentType.includes("jpg")
    ? "jpg"
    : contentType.includes("webp")
      ? "webp"
      : "png";

/** L'indirizzo e' NOSTRO, non quello del bucket: vedi la rotta di caricamento. */
const indirizzo = (chiave: string) => `/api/files/${chiave}`;

/**
 * Cancella davvero: prima l'oggetto, poi la riga, poi il conteggio.
 *
 * L'ordine non e' casuale. Se saltasse la cancellazione dell'oggetto ma
 * sparisse la riga, il file resterebbe nel bucket **senza che nessuno sappia
 * piu' che esiste**: pagato per sempre e irraggiungibile. Meglio il contrario —
 * una riga che punta a un oggetto gia' sparito si vede subito e si ripulisce.
 */
export class SpazioNonHaCancellato extends Error {
  constructor(readonly perche: "non-configurato" | "rifiutato", causa?: unknown) {
    super(
      perche === "non-configurato"
        ? "Lo spazio non e' configurato: l'immagine e' ancora nel bucket e non e' stata cancellata."
        : "Lo spazio non ha cancellato l'immagine: riprova fra poco.",
      causa instanceof Error ? { cause: causa } : undefined,
    );
    this.name = "SpazioNonHaCancellato";
  }
}

const distruggi = async (chiave: string): Promise<void> => {
  const storage = getStorage();
  // ⚠️ E «NON CONFIGURATO» NON VUOL DIRE «CANCELLATO» (10/8).
  // Il magazzino finto che si usa quando manca la configurazione ha un
  // `delete()` che non fa niente **e riesce**: il `catch` qui sotto non
  // scattava, la riga spariva e i contatori scendevano mentre l'oggetto era
  // ancora su R2, pagato e senza piu' nessuna traccia. Basta che UNA delle
  // cinque variabili `STORAGE_*` si svuoti su Vercel — successo il 28/7 — e
  // questa rotta comincia a produrre orfani a ogni cancellazione.
  //
  // ⚠️ E SI LANCIA, non si esce in silenzio (10/8, secondo giro). Uscire
  // lasciava il chiamante convinto di aver cancellato: la rotta rispondeva
  // `{ok: true}` e l'interfaccia toglieva l'immagine dall'elenco, mentre il
  // file era ancora li' e la riga pure. «Non ho fatto niente» e «fatto» non
  // possono avere la stessa faccia.
  if (!storage.isConfigured()) throw new SpazioNonHaCancellato("non-configurato");
  try {
    await storage.delete(chiave);
  } catch (causa) {
    // Se l'oggetto non si cancella, la riga RESTA: cosi' il prossimo giro
    // riprova. Perdere la riga qui vorrebbe dire perdere l'unica traccia.
    throw new SpazioNonHaCancellato("rifiutato", causa);
  }
  try {
    await db.execute(sql`DELETE FROM "immagine_generata" WHERE "chiave" = ${chiave}`);
  } catch {}
  await dimenticaFile(chiave);
};

/**
 * Salva un'immagine appena generata, se questa persona ha diritto a tenerla.
 *
 * Torna l'indirizzo con cui rileggerla, oppure `null` — che NON e' un errore:
 * vuol dire «questa persona non ha il Pro», che e' il caso normale oggi.
 */
/**
 * VOCE 131 — l'esito della conservazione, DISTINTO: «non previsto» (piano
 * gratis, nessuna conservazione prevista), «spazio» (previsto anche lui:
 * il tetto e' finito) e «errore» vero. Fino al 17/8 qualunque esito
 * tornava `null`, e la persona non sapeva che il Pro non stava mantenendo
 * la promessa «le ritrovi qui anche domani».
 */
export type EsitoTenuta =
  | { stato: "conservata"; url: string; chiave: string }
  | { stato: "non-previsto" }
  | { stato: "spazio" }
  | { stato: "errore"; motivo: string };

/**
 * VOCE 131 — la riprova e' idempotente PER CONTENUTO: con
 * `deterministica` la chiave deriva dai byte, quindi riprovare dieci volte
 * non crea dieci copie (lo storage «salta» gli oggetti gia' confermati e
 * la riga va in conflitto e si riusa). La generazione normale continua a
 * usare un UUID: ogni immagine generata resta una immagine.
 */
export const ridDeterministico = (dati: Buffer | Uint8Array): string =>
  // il checksum INTERO: la regola del progetto (e il suo gate) vieta di
  // troncare un checksum per costruire una chiave di storage
  createHash("sha256").update(Buffer.from(dati)).digest("hex");

/** Come `salvaImmagineGenerata`, ma dice COM'E' FINITA, non solo dove sta. */
export const salvaImmagineGenerataConEsito = async (
  userId: string,
  dati: Buffer | Uint8Array,
  contentType: string,
  prompt: string,
  width: number,
  height: number,
  opzioni?: { deterministica?: boolean },
): Promise<EsitoTenuta> => {
  try {
    // ⚠️ VOCE 216a (27/8): qui il registro dei piani NON puo' usare la via
    // del ripiego («nel dubbio gratis»): un guasto del database trasformava
    // un utente PAGANTE in «non previsto» — la conservazione saltata senza
    // dire niente e senza via di retry. Con "throw" il guasto cade nel catch
    // esterno e torna come { stato: "errore" }: visibile in Admin,
    // loggato, riprovabile.
    const piano = pianoPagante(await pianoDiAffidabile(userId));

    // ⚠️ Dal tetto (8/8): prima controllava il PIANO ma non lo SPAZIO, quindi
    // un utente pagante poteva generare oltre la propria quota.
    const rid = opzioni?.deterministica
      ? ridDeterministico(dati)
      : crypto.randomUUID();
    const chiave = chiaveGenerata(userId, rid, estensione(contentType));
    try {
      await scriviConTetto({
        chiave,
        userId,
        dati: Buffer.from(dati),
        contentType,
        quotaUtente: (await limitiEffettiviDi(piano)).spazioMB * MB,
      });
    } catch {
      // il tetto dello spazio e' un esito PREVISTO, non un guasto: si dice
      // com'e', non si finge un errore generico
      return { stato: "spazio" };
    }

    try {
      const r = await db.execute(sql`
        INSERT INTO "immagine_generata"
          ("chiave", "userId", "prompt", "width", "height")
        VALUES (${chiave}, ${userId}, ${prompt.slice(0, 500)}, ${width}, ${height})
        ON CONFLICT ("chiave") DO NOTHING
        RETURNING "chiave"
      `);
      if (rowsOf(r).length === 0) {
        // gia' conservata da una riprova precedente: idempotente per davvero
        return { stato: "conservata", url: indirizzo(chiave), chiave };
      }
    } catch (errore) {
      // La riga non c'e': l'oggetto non deve restare orfano nel bucket.
      console.error("[immagini] riga non scritta, ritiro l'oggetto", errore);
      try {
        await getStorage().delete(chiave);
        // ⚠️ E ANCHE LA RIGA DI `user_file`, CHE PRIMA RESTAVA (8/8).
        await dimenticaFile(chiave);
      } catch {}
      return { stato: "errore", motivo: String(errore).slice(0, 200) };
    }

    await potaImmagini(userId);
    return { stato: "conservata", url: indirizzo(chiave), chiave };
  } catch (errore) {
    // Non si propaga MAI: l'immagine e' gia' stata generata e va consegnata.
    // Ma adesso lo si DICE (voce 131), non lo si ingoia in silenzio.
    console.error("[immagini] salvataggio fallito", errore);
    return { stato: "errore", motivo: String(errore).slice(0, 200) };
  }
};

/**
 * Il nome storico: torna l'indirizzo oppure `null` — che NON e' un errore:
 * vuol dire «questa persona non ha il Pro» o «non e' riuscita», e i due
 * casi si distinguono col la funzione ConEsito.
 */
export const salvaImmagineGenerata = async (
  userId: string,
  dati: Buffer | Uint8Array,
  contentType: string,
  prompt: string,
  width: number,
  height: number,
): Promise<string | null> => {
  const esito = await salvaImmagineGenerataConEsito(
    userId,
    dati,
    contentType,
    prompt,
    width,
    height,
  );
  return esito.stato === "conservata" ? esito.url : null;
};

/** Applica il tetto. Separata perche' la regola e' provata a parte. */
export const potaImmagini = async (
  userId: string,
  tetto: number = TETTO_IMMAGINI_PRO,
  esegui: EseguiRaccolta = eseguiProduzione,
): Promise<number> => {
  try {
    const r = await esegui(sql`
      -- VOCE 135 (lettera 227, D2): le rimosse sono l'archivio — non contano
      -- nel tetto e NON si distruggono qui.
      SELECT "chiave", "createdAt" FROM "immagine_generata"
       WHERE "userId" = ${userId} AND "rimossaIl" IS NULL
    `);
    const tutte = rowsOf(r).map((x) => ({
      chiave: String(x.chiave),
      createdAt: String(x.createdAt),
    }));
    const daTogliere = daPotare(tutte, tetto);
    for (const chiave of daTogliere) await distruggi(chiave);
    return daTogliere.length;
  } catch {
    return 0;
  }
};

/** Le immagini di questa persona, dalla piu' recente. Elenco vuoto se non ne ha. */
export const elencaImmaginiGenerate = async (
  userId: string,
  esegui: EseguiRaccolta = eseguiProduzione,
): Promise<ImmagineGenerata[]> => {
  try {
    const r = await esegui(sql`
      SELECT "chiave", "prompt", "width", "height", "createdAt"
      FROM "immagine_generata"
      WHERE "userId" = ${userId} AND "rimossaIl" IS NULL
      ORDER BY "createdAt" DESC
      LIMIT ${TETTO_IMMAGINI_PRO}
    `);
    return rowsOf(r).map((x) => ({
      chiave: String(x.chiave),
      url: indirizzo(String(x.chiave)),
      prompt: String(x.prompt ?? ""),
      width: Number(x.width ?? 0),
      height: Number(x.height ?? 0),
      createdAt: String(x.createdAt),
    }));
  } catch {
    // Tabella non ancora migrata: elenco vuoto, non un errore in faccia a
    // qualcuno che voleva solo generare un'immagine.
    return [];
  }
};

/**
 * Cancellazione su richiesta di chi l'ha generata.
 *
 * ⚠️ TRE ESITI, NON DUE (10/8). Prima erano `true` e `false`, e `false` voleva
 * dire sia «non e' tua» sia «e' andato storto qualcosa» — e il `catch` in fondo
 * inghiottiva **anche** il caso peggiore: lo spazio che non aveva cancellato
 * niente. Sommato al `delete()` del magazzino finto, che non fa niente e
 * riesce, il risultato era una rotta che rispondeva **`{ok: true}`** mentre il
 * file era ancora nel bucket e la riga pure. Il chiamante deve poter
 * distinguere «non e' tua» (404) da «non ce l'ho fatta» (503): sono due
 * risposte diverse per chi legge, e due azioni diverse per chi riprova.
 */
export type EsitoCancellazione = "fatto" | "non-e-tua" | "spazio-non-ha-cancellato";

// ── VOCE 135 (lettera 227): LA PORTA SQL INIETTABILE ──
// Idioma `EseguiSql` di rate-limit-store-pg: la stessa SQL della rimozione e
// del ripristino gira su PGlite in prova, senza finte. Il wrapper di
// produzione è `db.execute`.
export type EseguiRaccolta = (istruzione: SQL) => Promise<{ rows: Array<Record<string, unknown>> }>;
export const eseguiProduzione: EseguiRaccolta = (istruzione) =>
  db.execute(istruzione) as unknown as Promise<{ rows: Array<Record<string, unknown>> }>;

export const cancellaImmagineGenerata = async (
  userId: string,
  chiave: string,
): Promise<EsitoCancellazione> => {
  const r = await db.execute(sql`
    SELECT "chiave" FROM "immagine_generata"
    WHERE "chiave" = ${chiave} AND "userId" = ${userId} LIMIT 1
  `);
  if (!rowsOf(r)[0]) return "non-e-tua";
  try {
    await distruggi(chiave);
  } catch (errore) {
    if (errore instanceof SpazioNonHaCancellato) return "spazio-non-ha-cancellato";
    throw errore;
  }
  return "fatto";
};

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 135 (lettera 227): RIMUOVERE SENZA DISTRUGGERE, E IL RIPRISTINO BREVE.
//
// Marco, 13/8: il cliente toglie l'immagine dalla SUA raccolta; Immaginia la
// conserva in un archivio separato. Qui «rimuovere» significa: la riga resta
// (con `rimossaIl` e il peso che contava), l'oggetto resta nel bucket, la
// quota scende. Nessuno `storage.delete` nel percorso del cliente — la
// distruzione vera resta a `distruggi`, che da qui in poi la usa solo la
// potatura (e domani lo spurgo dell'archivio).
//
// ⚠️ ENTRAMBE prendono la porta `esegui` (idioma `EseguiSql`): la prova
// PGlite passa il suo banco e la STESSA SQL viene eseguita su Postgres vero
// in-processo. La quota (user_file) viaggia dalla porta QUOTA iniettata: in
// produzione sono `dimenticaFile`/`registraFile` (che tengono il tetto dello
// spazio); in prova delle controparti sulla stessa PGlite.
// ─────────────────────────────────────────────────────────────────────────────

export type EsitoRimozione = "fatto" | "non-e-tua";

export interface PortaQuotaRaccolta {
  dimentica?: (chiave: string) => Promise<void>;
  registra?: (userId: string, chiave: string, peso: number) => Promise<void>;
}

/** Rimuove l'immagine dalla raccolta di questa persona, senza distruggerla. */
export const rimuoviDallaRaccolta = async (
  esegui: EseguiRaccolta,
  userId: string,
  chiave: string,
  quota: PortaQuotaRaccolta,
): Promise<EsitoRimozione> => {
  // ⚠️ l'UPDATE con `rimossaIl IS NULL` è il permesso e la guardia insieme:
  // una seconda rimozione tocca zero righe — e nessuna seconda scrittura di
  // quota («già rimossa» è «fatto», non un errore).
  const aggiornata = await esegui(sql`
    UPDATE "immagine_generata"
       SET "rimossaIl" = now(), "pesoByte" = (
         SELECT "peso" FROM "user_file" WHERE "chiave" = ${chiave} LIMIT 1
       )
     WHERE "chiave" = ${chiave} AND "userId" = ${userId} AND "rimossaIl" IS NULL
    RETURNING "chiave"
  `);
  if (!aggiornata.rows?.length) {
    // zero righe: o non è sua, o era già rimossa. Si distinguono, perché la
    // rotta deve rispondere 200 nel secondo caso.
    const gia = await esegui(sql`
      SELECT "chiave" FROM "immagine_generata"
       WHERE "chiave" = ${chiave} AND "userId" = ${userId} LIMIT 1
    `);
    return gia.rows?.length ? "fatto" : "non-e-tua";
  }
  // Marco 13/8: la quota sparisce — la riga user_file esce, il tetto dello
  // spazio scende (dimenticaFile → dimenticaConTetto: riga e byte insieme).
  await quota.dimentica?.(chiave);
  return "fatto";
};

export type EsitoRipristino = "fatto" | "non-e-tua" | "scaduto";

/** Riporta nella raccolta un'immagine rimossa da meno di GIORNI_RIPRISTINO. */
export const ripristinaNellaRaccolta = async (
  esegui: EseguiRaccolta,
  userId: string,
  chiave: string,
  quota: PortaQuotaRaccolta,
  adesso: Date = new Date(),
): Promise<EsitoRipristino> => {
  const soglia = sogliaRipristino(adesso);
  // ⚠️ il peso lo ridà `pesoByte`, scritto alla rimozione: l'immagine era sua
  // ieri — non serve rileggere user_file (che non ce l'ha più), e il tetto
  // dello spazio non entra: si restituisce quello che si era tolto.
  const aggiornata = await esegui(sql`
    UPDATE "immagine_generata"
       SET "rimossaIl" = NULL
     WHERE "chiave" = ${chiave} AND "userId" = ${userId}
       AND "rimossaIl" IS NOT NULL AND "rimossaIl" > ${soglia}
    RETURNING "pesoByte"
  `);
  const riga = aggiornata.rows?.[0];
  if (riga) {
    await quota.registra?.(userId, chiave, Number(riga.pesoByte ?? 0));
    return "fatto";
  }
  // zero righe: non-e-tua, mai rimossa (già in raccolta → fatto), o scaduta.
  const tutte = await esegui(sql`
    SELECT "rimossaIl" FROM "immagine_generata"
     WHERE "chiave" = ${chiave} AND "userId" = ${userId} LIMIT 1
  `);
  const rigaViva = tutte.rows?.[0];
  if (!rigaViva) return "non-e-tua";
  if (rigaViva.rimossaIl === null) return "fatto";
  return "scaduto";
};

/** Il numero di giorni, per la risposta 410 dell'interfaccia. */
export const GIORNI_DI_RIPRISTINO = GIORNI_RIPRISTINO;
