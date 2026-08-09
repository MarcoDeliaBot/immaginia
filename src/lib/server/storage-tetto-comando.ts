// ─────────────────────────────────────────────────────────────────────────────
// APRIRE E CHIUDERE IL TETTO DELLO STORAGE (8/8 sera)
//
// ── PERCHE' ESISTE, E L'ERRORE CHE RIPARA ──
// Il tetto e' stato spinto in produzione con `scritture_bloccate = true` — ed
// era giusto: un contatore a zero con le scritture aperte direbbe «vuoto» di un
// bucket che vuoto non e'. Ma **non era stato scritto nessun modo di aprirlo**.
// Nessuna rotta, nessun pulsante, nessuno script: l'unica via era una riga di
// SQL a mano sul database di produzione. Una porta che si chiude e non si
// riapre non e' prudenza, e' un guasto.
//
// ── ⚠️ APRIRE PRETENDE UN NUMERO, E NON E' BUROCRAZIA ──
// Per aprire bisogna dichiarare **quanti byte ci sono gia' su R2**. Non c'e' un
// modo di aprire «e vediamo»: aprire con il contatore a zero su un bucket che
// contiene gia' roba costruisce il primo tetto su un totale falso, e quel tetto
// direbbe «hai ancora otto giga» quando magari ne restano due. Chiedere il
// numero trasforma l'apertura in un'AFFERMAZIONE su cosa c'e' davvero — che si
// legge dal pannello Cloudflare, l'unica fonte autorevole.
//
// ⚠️ E il numero da leggere e' quello dell'ACCOUNT, non del singolo bucket: i
// 10 GB gratuiti di R2 si contano per account, e in questo account i bucket
// sono piu' di uno.
//
// ── CHIUDERE, INVECE, NON CHIEDE NIENTE ──
// Chiudere e' la direzione sicura: si puo' sempre, subito, senza argomenti. Se
// per aprire servono tre dati e per chiudere zero, nel momento in cui qualcosa
// va storto il gesto giusto e' anche il piu' facile.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { TETTI } from "@/features/storage/prenotazione-logica";
import { rowsOf } from "@/lib/server/sql-rows";

export interface StatoTetto {
  ok: boolean;
  errore?: string;
  /** `false` = si puo' scrivere su R2. */
  scrittureBloccate: boolean;
  byteConfermati: number;
  bytePrenotati: number;
  /** Quanto resta prima del tetto globale, secondo il NOSTRO contatore. */
  byteLiberi: number;
  byteTetto: number;
  classAPeriodo: number;
  classBPeriodo: number;
  periodo: string;
  /** Quando qualcuno ha dichiarato l'occupazione vera. `null` = mai. */
  riconciliatoIl: string | null;
  /** Prenotazioni ancora vive: byte impegnati che non sono ancora confermati. */
  prenotazioniVive: number;
  /** Righe che aspettano una persona (tentativi esauriti o allarme). */
  inQuarantena: number;
}

const VUOTO = {
  scrittureBloccate: true,
  byteConfermati: 0,
  bytePrenotati: 0,
  byteLiberi: 0,
  byteTetto: TETTI.BYTE_GLOBALE,
  classAPeriodo: 0,
  classBPeriodo: 0,
  periodo: "",
  riconciliatoIl: null,
  prenotazioniVive: 0,
  inQuarantena: 0,
};

/**
 * Lo stato del tetto, in sola lettura.
 *
 * ⚠️ Se la tabella non c'e' si risponde `ok: false` con il motivo, NON uno stato
 * finto a zero: «non lo so» e «tutto a posto» non devono somigliarsi in un
 * pannello, o si guarda il riquadro e si conclude la cosa sbagliata.
 */
export const statoTetto = async (): Promise<StatoTetto> => {
  try {
    const g = rowsOf(
      await db.execute(sql`
        SELECT "byte_confermati","byte_prenotati","class_a_periodo","class_b_periodo",
               "periodo","scritture_bloccate","riconciliato_il"
          FROM "storage_budget" WHERE "id" = 'globale'
      `),
    )[0];
    if (!g) {
      return {
        ok: false,
        errore:
          "La riga del tetto non esiste: esegui la migrazione del database qui sopra.",
        ...VUOTO,
      };
    }

    const vive = rowsOf(
      await db.execute(sql`
        SELECT count(*)::int AS n FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
      `),
    )[0];
    const quarantena = rowsOf(
      await db.execute(sql`
        SELECT count(*)::int AS n FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
           AND ("controlli" >= 8 OR "nota" LIKE 'ALLARME%')
      `),
    )[0];

    const confermati = Number(g.byte_confermati ?? 0);
    const prenotati = Number(g.byte_prenotati ?? 0);
    return {
      ok: true,
      scrittureBloccate: Boolean(g.scritture_bloccate ?? true),
      byteConfermati: confermati,
      bytePrenotati: prenotati,
      byteLiberi: Math.max(0, TETTI.BYTE_GLOBALE - confermati - prenotati),
      byteTetto: TETTI.BYTE_GLOBALE,
      classAPeriodo: Number(g.class_a_periodo ?? 0),
      classBPeriodo: Number(g.class_b_periodo ?? 0),
      periodo: String(g.periodo ?? ""),
      riconciliatoIl: g.riconciliato_il ? String(g.riconciliato_il) : null,
      prenotazioniVive: Number(vive?.n ?? 0),
      inQuarantena: Number(quarantena?.n ?? 0),
    };
  } catch (e) {
    return {
      ok: false,
      errore: e instanceof Error ? e.message.slice(0, 200) : "errore sconosciuto",
      ...VUOTO,
    };
  }
};

/** Il massimo che si accetta come «byte gia' su R2»: oltre, e' un dito storto. */
const LIMITE_DICHIARAZIONE = 10 * 1024 * 1024 * 1024;

export interface EsitoComando {
  ok: boolean;
  errore?: string;
  stato?: StatoTetto;
}

/**
 * Chiude le scritture. Sempre permesso, senza argomenti.
 */
export const chiudiLeScritture = async (): Promise<EsitoComando> => {
  try {
    await db.execute(sql`
      UPDATE "storage_budget" SET "scritture_bloccate" = true WHERE "id" = 'globale'
    `);
    return { ok: true, stato: await statoTetto() };
  } catch (e) {
    return { ok: false, errore: e instanceof Error ? e.message.slice(0, 200) : "errore" };
  }
};

/**
 * Apre le scritture dichiarando quanti byte ci sono GIA' su R2.
 *
 * ⚠️ `byteGiaOccupati` non ha un valore predefinito di proposito: chi apre deve
 * scriverlo. Zero e' un valore legittimo — significa «il bucket e' vuoto» — ma
 * dev'essere una cosa che qualcuno ha guardato e affermato, non l'esito di un
 * campo lasciato in bianco.
 */
export const apriLeScritture = async (
  byteGiaOccupati: number,
): Promise<EsitoComando> => {
  if (!Number.isFinite(byteGiaOccupati) || byteGiaOccupati < 0) {
    return { ok: false, errore: "Il numero di byte gia' occupati non e' valido." };
  }
  if (byteGiaOccupati > LIMITE_DICHIARAZIONE) {
    return {
      ok: false,
      errore:
        "Piu' di 10 GB dichiarati: e' oltre l'intera franchigia gratuita di R2. " +
        "Controlla il numero prima di aprire.",
    };
  }

  const occupati = Math.floor(byteGiaOccupati);
  if (occupati >= TETTI.BYTE_GLOBALE) {
    return {
      ok: false,
      errore:
        `Dichiarati ${occupati} byte, ma il tetto e' ${TETTI.BYTE_GLOBALE}: ` +
        "aprire adesso rifiuterebbe ogni scrittura al primo tentativo. " +
        "Serve prima liberare spazio.",
    };
  }

  // ⚠️ NON SI APRE CON PRENOTAZIONI VIVE (9/8), e il motivo e' un doppio
  // conteggio che poi non si toglie piu'.
  //
  // La misura del bucket comprende gli oggetti che ci sono ADESSO — compresi
  // quelli di una prenotazione il cui caricamento e' gia' atterrato. Ma quella
  // prenotazione occupa anche `byte_prenotati`, che questo comando non tocca:
  // gli stessi byte finirebbero contati **due volte**.
  //
  // ⚠️ E non resterebbe un errore passeggero: quando il raccoglitore conferma
  // quella riga, `conferma` sposta i byte da prenotati a confermati — e il
  // doppione **si sedimenta dentro `byte_confermati`**, dove solo un'altra
  // dichiarazione puo' toglierlo. Un errore che si consolida e' peggio di uno
  // che si vede.
  //
  // La via d'uscita esiste gia' ed e' scritta nel messaggio: liberare le
  // prenotazioni mai partite, o aspettare che il raccoglitore risolva le altre.
  try {
    const vive = rowsOf(
      await db.execute(sql`
        SELECT count(*)::int AS n, COALESCE(SUM("delta_prenotato"), 0)::bigint AS byte
          FROM "storage_reservation" WHERE "stato" IN ('prenotato','ambiguo')
      `),
    )[0];
    const quante = Number(vive?.n ?? 0);
    if (quante > 0) {
      return {
        ok: false,
        errore:
          `Ci sono ${quante} prenotazioni ancora vive (${Number(vive?.byte ?? 0)} byte impegnati). ` +
          "Aprire adesso conterebbe due volte gli stessi byte, e il doppione si " +
          "sedimenterebbe. Libera prima le prenotazioni mai partite, oppure aspetta " +
          "che il raccoglitore risolva le altre.",
      };
    }
  } catch (e) {
    // ⚠️ Se non si riesce nemmeno a CONTARLE, non si apre: aprire senza sapere
    // e' esattamente cio' che questo comando esiste per impedire.
    return {
      ok: false,
      errore: `Non riesco a contare le prenotazioni vive: ${e instanceof Error ? e.message.slice(0, 120) : "errore"}`,
    };
  }

  try {
    // ⚠️ Il contatore si riscrive con il valore DICHIARATO, e si marca
    // `riconciliato_il`: da quel momento il totale non e' piu' una supposizione
    // ma un'affermazione datata, e si vede nel pannello quando e' stata fatta.
    const r = await db.execute(sql`
      UPDATE "storage_budget"
         SET "scritture_bloccate" = false,
             "byte_confermati" = ${occupati},
             "riconciliato_il" = now()
       WHERE "id" = 'globale'
      RETURNING "id"
    `);
    if (rowsOf(r).length === 0) {
      return {
        ok: false,
        errore: "La riga del tetto non esiste: esegui prima la migrazione del database.",
      };
    }
    return { ok: true, stato: await statoTetto() };
  } catch (e) {
    return { ok: false, errore: e instanceof Error ? e.message.slice(0, 200) : "errore" };
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// I DUE COMANDI CHE FANNO SCENDERE I CONTATORI (9/8)
//
// ⚠️ PERCHE' MANCAVANO, E PERCHE' LA MANCANZA ERA GRAVE.
// Fino a stasera c'erano solo `apriLeScritture` e `chiudiLeScritture`: nessun
// modo di far scendere i byte impegnati ne' i contatori delle operazioni. Se
// quei numeri si gonfiavano — per un guasto, per una corsa sbagliata, per il
// blocco delle letture che prenotava cento operazioni a istanza — l'unica
// uscita era **una riga di SQL a mano sul database di produzione**. Il pannello
// mostrava il numero e non offriva niente accanto.
//
// ── LA FORMA E' QUELLA DI `apriLeScritture` ──
// Tutti e due PRETENDONO UN'AFFERMAZIONE, non un clic: uno chiede da quante
// ore, l'altro chiede i numeri letti sul pannello Cloudflare. Un pulsante che
// «sistema» senza chiedere niente e' un pulsante che si preme senza guardare.
// ─────────────────────────────────────────────────────────────────────────────

export interface EsitoLiberazione {
  ok: boolean;
  errore?: string;
  /** Quante prenotazioni sono state annullate. */
  liberate: number;
  /** Quante erano candidate ma non si sono lasciate annullare. */
  resistenti: number;
  stato?: StatoTetto;
}

/** Non si liberano prenotazioni appena nate: potrebbero essere ancora in volo. */
const ORE_MINIME = 1;
const ORE_MASSIME = 24 * 30;

/**
 * Annulla le prenotazioni **mai partite** piu' vecchie di N ore.
 *
 * ⚠️ Il permesso non e' l'eta': e' `inviata_il IS NULL`, cioe' la prova scritta
 * nel nostro database che nessuna richiesta e' mai uscita verso R2. L'eta'
 * serve solo a non toccare quelle ancora in volo. E la condizione la ricontrolla
 * `annulla()` **sotto lock**, riga per riga: se una e' cambiata nel frattempo,
 * quella riga non si muove e le altre proseguono.
 */
export const liberaMaiPartite = async (ore: number): Promise<EsitoLiberazione> => {
  if (!Number.isFinite(ore) || ore < ORE_MINIME || ore > ORE_MASSIME) {
    return {
      ok: false,
      errore: `Le ore devono stare fra ${ORE_MINIME} e ${ORE_MASSIME}: sotto un'ora una scrittura puo' essere ancora in volo.`,
      liberate: 0,
      resistenti: 0,
    };
  }

  try {
    const candidate = rowsOf(
      await db.execute(sql`
        SELECT "id" FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
           AND "inviata_il" IS NULL
           AND "created_at" < now() - (${Math.floor(ore)} * interval '1 hour')
         LIMIT 500
      `),
    );

    const { annulla } = await import("@/lib/server/storage-guard");
    let liberate = 0;
    for (const r of candidate) {
      try {
        await annulla(String(r.id));
        liberate += 1;
      } catch {
        // ⚠️ Una che resiste non ferma le altre: il conto lo si dice, cosi'
        // «ne ho liberate tre su dieci» non si legge come «fatto».
      }
    }
    // ⚠️ Il numero di righe rimaste si RILEGGE, non si deduce: `annulla` esce
    // in silenzio se la riga e' cambiata sotto, quindi contare i successi non
    // basta a sapere quante ne restano.
    const rimaste = rowsOf(
      await db.execute(sql`
        SELECT count(*)::int AS n FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
           AND "inviata_il" IS NULL
           AND "created_at" < now() - (${Math.floor(ore)} * interval '1 hour')
      `),
    )[0];

    return {
      ok: true,
      liberate,
      resistenti: Number(rimaste?.n ?? 0),
      stato: await statoTetto(),
    };
  } catch (e) {
    return {
      ok: false,
      errore: e instanceof Error ? e.message.slice(0, 200) : "errore",
      liberate: 0,
      resistenti: 0,
    };
  }
};

/** Le soglie ufficiali di R2, per mese. Oltre queste un numero e' un errore. */
const CLASS_A_UFFICIALE = 1_000_000;
const CLASS_B_UFFICIALE = 10_000_000;

/**
 * Riscrive i contatori delle operazioni con i numeri letti su Cloudflare.
 *
 * ⚠️ E' un'AFFERMAZIONE, come aprire le scritture: Cloudflare e' la fonte
 * autorevole e il nostro contatore e' una previsione. Quando le due divergono —
 * e divergono, perche' il nostro blocca le letture a lotti e non vede tutto —
 * vince quella vera.
 *
 * ⚠️ Si rifiuta oltre le soglie ufficiali: un numero piu' grande della
 * franchigia intera non e' un consumo, e' un dito storto. E si rifiuta un
 * numero negativo per lo stesso motivo.
 */
export const ridichiaraOperazioni = async (opts: {
  classA: number;
  classB: number;
}): Promise<EsitoComando> => {
  const { classA, classB } = opts;
  if (!Number.isFinite(classA) || !Number.isFinite(classB) || classA < 0 || classB < 0) {
    return { ok: false, errore: "I due numeri devono essere interi non negativi." };
  }
  if (classA > CLASS_A_UFFICIALE || classB > CLASS_B_UFFICIALE) {
    return {
      ok: false,
      errore:
        `Oltre le soglie gratuite di R2 (${CLASS_A_UFFICIALE.toLocaleString("it")} scritture, ` +
        `${CLASS_B_UFFICIALE.toLocaleString("it")} letture): controlla i numeri prima di scriverli.`,
    };
  }

  try {
    const r = await db.execute(sql`
      UPDATE "storage_budget"
         SET "class_a_periodo" = ${Math.floor(classA)},
             "class_b_periodo" = ${Math.floor(classB)}
       WHERE "id" = 'globale'
      RETURNING "id"
    `);
    if (rowsOf(r).length === 0) {
      return { ok: false, errore: "La riga del tetto non esiste: esegui prima la migrazione." };
    }
    return { ok: true, stato: await statoTetto() };
  } catch (e) {
    return { ok: false, errore: e instanceof Error ? e.message.slice(0, 200) : "errore" };
  }
};
