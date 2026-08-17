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

import { db } from "@/db/drizzle";
import {
  motivoDaErrore,
  type EsitoConservazione,
} from "@/lib/conservazione-generata";
import { TETTO_IMMAGINI_PRO, daPotare } from "@/lib/immagini-tenute";
import { dimenticaFile, registraFile } from "@/lib/server/spazio";
import {
  pianoPerLeQuote,
  pianoPerLeQuoteConStato,
  type StatoPiano,
} from "@/lib/server/abbonamento";
import { rowsOf } from "@/lib/server/sql-rows";
import { getStorage } from "@/lib/storage";
import { scriviConTetto } from "@/lib/server/storage-guard";
import { chiaveGenerata } from "@/features/storage/prenotazione-logica";
import { spazioDelPiano } from "@/features/storage/quota";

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
 * ⚠️ IN QUESTO FILE CI SONO **DUE** FUNZIONI CHE CONSERVANO, E NON È UN REFUSO
 * (riconciliazione del 17/8). La voce 131 è stata scritta due volte, in
 * parallelo, da due sessioni che non si vedevano:
 *
 *   - `salvaImmagineGenerataConEsito` — la versione integrata su `main` il
 *     17/8. Decide da sé la chiave (UUID, oppure il checksum dei byte quando
 *     `deterministica`), e distingue «non previsto / spazio / errore».
 *   - `salvaImmagineGenerata` — la versione di questo ramo. Riceve la chiave
 *     di idempotenza **da fuori**, e distingue anche il piano **ignoto** (il
 *     database muto), che nell'altra ricade in «gratis» cioè nel silenzio.
 *
 * Le due non si chiamano fra loro e hanno chiamanti disgiunti, quindi
 * convivono senza rompersi. **Ma una delle due va scelta**: tenerne due è un
 * debito, non un disegno. La scelta è di Marco, ed è scritta in `CONTINUA.md`.
 */

/**
 * VOCE 131 — l'esito della conservazione, DISTINTO: «non previsto» (piano
 * gratis, nessuna conservazione prevista), «spazio» (previsto anche lui:
 * il tetto e' finito) e «errore» vero. Fino al 17/8 qualunque esito
 * tornava `null`, e la persona non sapeva che il Pro non stava mantenendo
 * la promessa «le ritrovi qui anche domani».
 */
export type EsitoTenuta =
  | { stato: "conservata"; url: string }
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
    const piano = await pianoPerLeQuote(userId);
    if (piano === "gratis") return { stato: "non-previsto" };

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
        quotaUtente: spazioDelPiano(piano),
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
        return { stato: "conservata", url: indirizzo(chiave) };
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
    return { stato: "conservata", url: indirizzo(chiave) };
  } catch (errore) {
    // Non si propaga MAI: l'immagine e' gia' stata generata e va consegnata.
    // Ma adesso lo si DICE (voce 131), non lo si ingoia in silenzio.
    console.error("[immagini] salvataggio fallito", errore);
    return { stato: "errore", motivo: String(errore).slice(0, 200) };
  }
};

/**
 * Salva un'immagine appena generata, se questa persona ha diritto a tenerla.
 *
 * ── ⚠️ TRE ESITI, NON DUE (voce 131, 13/8) ──
 * Fino al 13/8 tornava `string | null`, e quel `null` diceva insieme «il piano
 * non la prevede», «non c'e' nessuna sessione» e «ci ho provato e non ci sono
 * riuscito». Chi chiamava non poteva distinguerli, quindi taceva anche nel
 * terzo caso — che e' l'unico in cui qualcuno voleva sapere qualcosa, e
 * l'unico in cui ha senso offrire una riprova.
 *
 * ── LA CHIAVE ARRIVA DA FUORI, E NON E' UN DETTAGLIO ──
 * Prima era un `randomUUID()` fatto qui dentro. Adesso e' la **chiave di
 * idempotenza** decisa da chi consegna: e' cio' che rende la riprova la
 * ripetizione dello stesso salvataggio invece di uno nuovo. Due tentativi non
 * producono due file, non prenotano due volte i byte (`scriviConTetto` trova la
 * riga confermata e salta il `PUT`) e non aggiungono una seconda riga
 * (`ON CONFLICT DO NOTHING`).
 *
 * ⚠️ **MA NON BASTA LA CHIAVE**, e per due giorni qui c'era scritto di si'. Il
 * nome dell'oggetto e' `<chiave>.<estensione>`, e l'estensione la decide
 * `estensione(contentType)`: con un `contentType` diverso la stessa chiave
 * produce un nome diverso, cioe' un secondo oggetto. Chi chiama normalizza il
 * tipo sui byte (`tipoImmagineReale`) prima di arrivare qui — e' li' che
 * l'idempotenza si regge davvero.
 *
 * ⚠️ **La politica di conservazione non cambia**: si salva solo per chi ha il
 * Pro secondo `pianoPerLeQuote`, dentro la quota del suo piano, con la potatura
 * al tetto. Cambia soltanto che cosa si RACCONTA di com'e' andata.
 *
 * ⚠️ **E IL LIMITE CHE QUI C'ERA SCRITTO, ADESSO CHIUSO** (15/8). Fino a oggi
 * questa riga diceva: quando il database non risponde, `pianoPerLeQuote`
 * risponde «gratis» per scelta sua, quindi si esce con «non prevista» e nessun
 * avviso — anche per un abbonato. Era vero, ed era il buco piu' grosso rimasto
 * nella voce: proprio nel guasto che questa funzione esiste per raccontare, a
 * chi paga si rispondeva col silenzio riservato a chi non ha comprato niente.
 *
 * Adesso il piano si chiede con `pianoPerLeQuoteConStato`, che ha un terzo
 * esito — «non lo so» — e quel terzo esito esce come guasto vero, con la sua
 * ricevuta e la sua riprova. La prudenza di `pianoDi` resta intatta dov'era
 * giusta: per lo SPAZIO il ripiego continua a rispondere «gratis», e nessuna
 * quota si apre per un database muto.
 *
 * ⚠️ E l'avviso non nomina nessun piano: e' la stessa frase per tutti. Il
 * timore vecchio — «un cartello di guasto davanti a chi non ha mai comprato la
 * conservazione» — non si avvera, perche' chi ha un piano leggibile e gratuito
 * continua a passare per «non prevista», in silenzio. Il cartello lo vede solo
 * chi si trova davanti un registro che non risponde, che e' una cosa vera per
 * chiunque la incontri.
 */
export const salvaImmagineGenerata = async (
  userId: string,
  chiaveConservazione: string,
  dati: Buffer | Uint8Array,
  contentType: string,
  prompt: string,
  width: number,
  height: number,
  /** Iniettabile per le prove: e' l'unica cosa che tocca il mondo prima del rifiuto. */
  leggiPiano: (userId: string) => Promise<StatoPiano> = pianoPerLeQuoteConStato,
): Promise<EsitoConservazione> => {
  try {
    // Una lettura sola: la stessa risposta serve al permesso e alla quota, e
    // chiederla due volte era un viaggio in piu' su Neon per lo stesso dato.
    const piano = await leggiPiano(userId);

    // ⚠️ L'IGNOTO PRIMA DI TUTTO, e non e' un ordine qualunque: se si guardasse
    // prima «e' gratis?» si ricadrebbe esattamente nel difetto di ieri, perche'
    // il ripiego di un database muto ha proprio la forma di un piano gratuito.
    // Qui non c'e' nessun piano da guardare: non lo sappiamo, e lo si dice.
    if (piano.stato === "ignoto") {
      return { stato: "fallita", motivo: "stato-non-verificabile" };
    }
    if (piano.piano === "gratis") return { stato: "non-prevista" };

    // ⚠️ Dal tetto (8/8): prima controllava il PIANO ma non lo SPAZIO, quindi
    // un utente pagante poteva generare oltre la propria quota.
    const chiave = chiaveGenerata(userId, chiaveConservazione, estensione(contentType));
    await scriviConTetto({
      chiave: chiave,
      userId,
      dati: Buffer.from(dati),
      contentType,
      quotaUtente: spazioDelPiano(piano.piano),
    });

    try {
      // ⚠️ `ON CONFLICT DO NOTHING` E' CIO' CHE RENDE LA RIPROVA INNOCUA.
      // La chiave e' la chiave primaria della tabella: una seconda riprova —
      // o due clic partiti insieme — trovano la riga gia' scritta e non ne
      // aggiungono un'altra. Senza, la stessa immagine comparirebbe due volte
      // nell'elenco e mangerebbe due posti del tetto.
      await db.execute(sql`
        INSERT INTO "immagine_generata"
          ("chiave", "userId", "prompt", "width", "height")
        VALUES (${chiave}, ${userId}, ${prompt.slice(0, 500)}, ${width}, ${height})
        ON CONFLICT ("chiave") DO NOTHING
      `);
    } catch (errore) {
      // La riga non c'e': l'oggetto non deve restare orfano nel bucket.
      console.error("[immagini] riga non scritta, ritiro l'oggetto", errore);
      try {
        await getStorage().delete(chiave);
        // ⚠️ E ANCHE LA RIGA DI `user_file`, CHE PRIMA RESTAVA (8/8).
        // `scriviConTetto` l'ha gia' scritta poco sopra: ritirare solo
        // l'oggetto lasciava una riga che punta al nulla e che mangiava la
        // quota di quella persona **per sempre**, senza nessun file dietro.
        // Si chiama dopo la cancellazione, mai prima.
        await dimenticaFile(chiave);
      } catch {}
      // ⚠️ Ritirare l'oggetto e' anche cio' che rende la riprova pulita: il
      // prossimo tentativo riparte da zero sulla stessa chiave, invece di
      // trovarsi davanti un file confermato senza riga che lo nomini.
      return { stato: "fallita", motivo: "registro" };
    }

    await potaImmagini(userId);
    return { stato: "conservata", indirizzo: indirizzo(chiave) };
  } catch (errore) {
    // Non si propaga MAI: l'immagine e' gia' stata generata e va consegnata.
    console.error("[immagini] salvataggio fallito", errore);
    return { stato: "fallita", motivo: motivoDaErrore(errore) };
  }
};

/** Applica il tetto. Separata perche' la regola e' provata a parte. */
export const potaImmagini = async (
  userId: string,
  tetto: number = TETTO_IMMAGINI_PRO,
): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT "chiave", "createdAt" FROM "immagine_generata" WHERE "userId" = ${userId}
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
): Promise<ImmagineGenerata[]> => {
  try {
    const r = await db.execute(sql`
      SELECT "chiave", "prompt", "width", "height", "createdAt"
      FROM "immagine_generata"
      WHERE "userId" = ${userId}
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
