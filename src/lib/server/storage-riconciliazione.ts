// ─────────────────────────────────────────────────────────────────────────────
// LA RICONCILIAZIONE IN SOLA OSSERVAZIONE (9/8)
//
// ── COSA FA, E COSA NON FA ──
// Conta quello che c'e' DAVVERO nel bucket e lo confronta con quello che dice
// il nostro registro. **Non scrive niente**: ne' su R2, ne' su `user_file`, ne'
// sui contatori. Guarda e riferisce.
//
// ⚠️ Non cancella e non «sistema» un bel niente, e non e' timidezza: il primo
// disegno che liberava byte o toglieva oggetti in automatico e' stato respinto
// tre volte, e ogni volta perche' una decisione presa su un'osservazione
// parziale distrugge roba vera. Qui la decisione resta a una persona.
//
// ── PERCHE' SERVE ──
// Il tetto nasce chiuso perche' il bucket contiene gia' oggetti che nessuno ha
// registrato: aprirlo con il contatore a zero costruirebbe il primo tetto su un
// totale falso. Fino a oggi l'unico modo di sapere quel numero era che una
// persona lo leggesse sul pannello Cloudflare e lo scrivesse a mano. Adesso lo
// si misura.
//
// ── QUANTO COSTA ──
// Un elenco restituisce fino a 1000 chiavi e vale **una operazione Class A**.
// Il bucket ha 82 oggetti (misurato sul pannello Cloudflare il 9/8): **una
// operazione**. Il tetto di pagine esiste per il giorno in cui ne avra'
// centomila, e quando morde **lo dice** — un conteggio parziale scambiato per
// completo dichiarerebbe orfani migliaia di oggetti veri.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { TETTI } from "@/features/storage/prenotazione-logica";
import { rowsOf } from "@/lib/server/sql-rows";
import { allineaPeriodoDelBudget } from "@/lib/server/storage-guard";
import { getStorage, type OggettoElencato } from "@/lib/storage";

/** Quante pagine al massimo per corsa: 1000 oggetti l'una. */
export const MASSIME_PAGINE = 50;

export interface EsitoScansione {
  ok: boolean;
  errore?: string;
  /** `false` = il tetto di pagine ha fermato la corsa: il conto e' PARZIALE. */
  completa: boolean;
  pagine: number;
  /** Quello che c'e' su R2. */
  oggetti: number;
  byte: number;
  /** Quello che dice il nostro registro. */
  registrati: number;
  byteRegistrati: number;
  /** Su R2 ma non in `user_file`: pagati e non contati da nessuno. */
  orfani: number;
  byteOrfani: number;
  /** In `user_file` ma non su R2: contati e inesistenti. */
  fantasmi: number;
  byteFantasmi: number;
  /** Qualche chiave per capire di che si tratta, non l'elenco intero. */
  esempiOrfani: string[];
  esempiFantasmi: string[];
  /** Il numero da dichiarare per aprire le scritture: i byte VERI su R2. */
  byteDaDichiarare: number;
}

const VUOTO = {
  completa: false, pagine: 0, oggetti: 0, byte: 0,
  registrati: 0, byteRegistrati: 0,
  orfani: 0, byteOrfani: 0, fantasmi: 0, byteFantasmi: 0,
  esempiOrfani: [] as string[], esempiFantasmi: [] as string[],
  byteDaDichiarare: 0,
};

/**
 * Registra le pagine di elenco DAVVERO chieste a R2.
 *
 * ⚠️ SENZA CONDIZIONE SUL TETTO, e non e' una dimenticanza (10/8).
 * Fino a stamattina la `UPDATE` portava `AND "class_a_periodo" + pagine <=
 * tetto`: vicino al tetto nessuna riga combaciava, l'aggiornamento non toccava
 * niente, e le pagine **gia' spese e gia' fatturate** sparivano dal registro.
 * Cioe' il conteggio si buttava via ESATTAMENTE quando contava — il sistema si
 * credeva piu' lontano dal tetto di quanto fosse, e il tetto smetteva di
 * proteggere nel momento in cui doveva.
 *
 * ⚠️ Scrivere un numero che supera il tetto e' la direzione SICURA: il tetto
 * morde di piu', non di meno. Il vincolo di non negativita' resta rispettato
 * perche' qui si somma soltanto.
 *
 * ⚠️ E si chiama dal `finally`: un'uscita a meta' — bucket irraggiungibile,
 * tempo scaduto, registro illeggibile — lascia comunque pagine che Cloudflare
 * ha gia' contato. Non registrarle e' un ammanco, non una prudenza.
 */
export interface ScrittureDelContatore {
  /** Azzera i contatori se il ciclo di fatturazione e' cambiato. */
  allinea: () => Promise<void>;
  /** Somma le pagine al contatore Class A. */
  somma: (pagine: number) => Promise<void>;
}

const SCRITTURE_VERE: ScrittureDelContatore = {
  allinea: allineaPeriodoDelBudget,
  somma: async (pagine) => {
    await db.execute(sql`
      UPDATE "storage_budget"
         SET "class_a_periodo" = "class_a_periodo" + ${pagine}
       WHERE "id" = 'globale'
    `);
  },
};

export const registraPagineSpese = async (
  pagine: number,
  scritture: ScrittureDelContatore = SCRITTURE_VERE,
) => {
  if (pagine <= 0) return;
  try {
    // ⚠️ E SI ALLINEA IL PERIODO PRIMA DI SOMMARE (10/8, terzo giro).
    // Senza, la prima operazione fatta dopo il giorno 16 finiva sommata al
    // contatore del ciclo VECCHIO — che il primo allineamento successivo
    // avrebbe azzerato pochi istanti dopo. Cioe' le pagine venivano scritte in
    // un conto che stava per essere buttato: spese davvero, contate mai.
    // La scansione era l'unico posto che toccava `class_a_periodo` senza
    // passare dall'allineamento.
    await scritture.allinea();
    await scritture.somma(pagine);
  } catch {
    /* il conteggio delle operazioni non deve far fallire una lettura */
  }
};

/**
 * Le dipendenze della scansione, cosi' che si possa **eseguirla** in una prova
 * invece di leggerne il sorgente.
 *
 * ⚠️ Non e' astrazione per il gusto di astrarre: le due cose che questo file ha
 * sbagliato — contare una pagina che ha dato errore, e scrivere il conto nel
 * periodo vecchio — non si vedono guardando il codice, si vedono **eseguendolo**
 * e osservando *quando* e *con quale numero* vengono chiamate.
 */
export interface DipendenzeScansione {
  elenca: (opts: { max: number; proseguiDa: string | null }) => Promise<{
    oggetti: OggettoElencato[];
    proseguiDa: string | null;
  }>;
  leggiRegistro: () => Promise<{ chiave: string; peso: number }[]>;
  registraPagine: (pagine: number) => Promise<void>;
}

/**
 * Guarda il bucket e il registro, e riferisce le differenze.
 *
 * ⚠️ Nessuna scrittura, in nessun ramo — tranne il conteggio delle operazioni
 * gia' spese, che e' l'opposto di una modifica: e' l'ammissione di un costo.
 * Se un giorno qualcuno aggiunge qui una `delete`, una `INSERT` o un tocco ai
 * byte, la prova in `tests/storage-riconciliazione.test.ts` diventa rossa — ed
 * e' voluto: e' la garanzia che rende questa funzione sicura da lanciare anche
 * quando non si sa cosa aspettarsi.
 */
export const scansionaR2 = async (): Promise<EsitoScansione> => {
  const storage = getStorage();
  if (!storage.isConfigured() || !storage.elenca) {
    return { ok: false, errore: "Lo spazio non e' configurato.", ...VUOTO };
  }
  const elenca = storage.elenca.bind(storage);
  return scansionaCon({
    elenca: (o) => elenca(o),
    leggiRegistro: async () =>
      rowsOf(await db.execute(sql`SELECT "chiave","peso" FROM "user_file"`)).map((r) => ({
        chiave: String(r.chiave),
        peso: Number(r.peso ?? 0),
      })),
    registraPagine: registraPagineSpese,
  });
};

/** La scansione con le dipendenze in ingresso: e' questa che si esegue nelle prove. */
export const scansionaCon = async (dip: DipendenzeScansione): Promise<EsitoScansione> => {
  // ⚠️ Dichiarata QUI, fuori dal `try`, perche' il `finally` la deve vedere
  // qualunque sia l'uscita.
  let pagine = 0;
  try {
    return await guardaEConfronta(dip, (n) => {
      pagine = n;
    });
  } finally {
    // ⚠️ Il conteggio delle operazioni non deve MAI far fallire una lettura: e'
    // importante, ma non piu' della risposta. Se il contatore non risponde, la
    // scansione deve comunque riferire quello che ha visto — e il `finally` che
    // rilancia trasformerebbe un esito buono in un errore.
    await dip.registraPagine(pagine).catch(() => {
      /* gia' registrato altrove: qui si sceglie di non perdere la risposta */
    });
  }
};

/**
 * Il corpo della scansione. Separato da `scansionaR2` per una ragione sola: il
 * conteggio delle pagine spese deve stare in un `finally` che avvolge **tutte**
 * le uscite, comprese quelle d'errore, e con i `return` sparsi qui dentro
 * l'unico modo di non dimenticarne uno e' che siano tutti dentro la stessa
 * funzione avvolta.
 *
 * `annota` riporta fuori quante pagine sono state chieste finora: viene
 * chiamata **dopo ogni elenco**, non alla fine, altrimenti un'uscita a meta'
 * riporterebbe zero.
 */
const guardaEConfronta = async (
  dip: DipendenzeScansione,
  annota: (pagine: number) => void,
): Promise<EsitoScansione> => {
  // ── Il registro, in una sola query.
  let registrati = 0;
  let byteRegistrati = 0;
  const pesoDiChiave = new Map<string, number>();
  try {
    for (const r of await dip.leggiRegistro()) {
      const chiave = r.chiave;
      const peso = r.peso;
      pesoDiChiave.set(chiave, peso);
      registrati += 1;
      byteRegistrati += peso;
    }
  } catch (e) {
    // ⚠️ Senza il registro il confronto non si puo' fare, e un confronto con
    // un registro vuoto direbbe «sono TUTTI orfani»: la bugia piu' allarmante
    // possibile. Meglio non rispondere.
    return {
      ok: false,
      errore: `Non riesco a leggere il registro: ${e instanceof Error ? e.message.slice(0, 120) : "errore"}`,
      ...VUOTO,
    };
  }

  // ── Il bucket, pagina per pagina.
  const suR2 = new Map<string, number>();
  let proseguiDa: string | null = null;
  let pagine = 0;
  let completa = true;
  try {
    do {
      // ⚠️ SI CONTA PRIMA DI CHIEDERE, NON DOPO (10/8, terzo giro).
      // Contare dopo vuol dire non contare la richiesta che ha dato ERRORE — e
      // una richiesta che parte e fallisce a meta' Cloudflare l'ha comunque
      // vista: un timeout, un 500, una connessione caduta durante la risposta
      // sono operazioni **fatturate**. Il caso peggiore contandole prima e'
      // contarne una che non e' mai uscita (un errore di validazione, prima
      // della rete): si sovrastima di uno, e il tetto morde un filo prima.
      // Nell'altro verso si perdono operazioni vere, che e' la direzione in cui
      // arrivano gli addebiti.
      pagine += 1;
      annota(pagine);
      const pagina = await dip.elenca({ max: 1000, proseguiDa });
      for (const o of pagina.oggetti as OggettoElencato[]) suR2.set(o.chiave, o.peso);
      proseguiDa = pagina.proseguiDa;
      if (pagine >= MASSIME_PAGINE && proseguiDa) {
        // ⚠️ SI DICHIARA. Un conteggio parziale scambiato per completo
        // dichiarerebbe orfani migliaia di oggetti veri.
        completa = false;
        break;
      }
    } while (proseguiDa);
  } catch (e) {
    return {
      ok: false,
      errore: `Non riesco a leggere il bucket: ${e instanceof Error ? e.message.slice(0, 120) : "errore"}`,
      ...VUOTO,
      registrati,
      byteRegistrati,
    };
  }

  // ── Il confronto.
  let byte = 0;
  let orfani = 0;
  let byteOrfani = 0;
  const esempiOrfani: string[] = [];
  for (const [chiave, peso] of suR2) {
    byte += peso;
    if (!pesoDiChiave.has(chiave)) {
      orfani += 1;
      byteOrfani += peso;
      if (esempiOrfani.length < 10) esempiOrfani.push(chiave);
    }
  }

  let fantasmi = 0;
  let byteFantasmi = 0;
  const esempiFantasmi: string[] = [];
  // ⚠️ I fantasmi si cercano SOLO se la scansione e' completa: con un elenco
  // troncato ogni chiave non ancora vista sembrerebbe sparita, e il pannello
  // annuncerebbe una catastrofe che non esiste.
  if (completa) {
    for (const [chiave, peso] of pesoDiChiave) {
      if (!suR2.has(chiave)) {
        fantasmi += 1;
        byteFantasmi += peso;
        if (esempiFantasmi.length < 10) esempiFantasmi.push(chiave);
      }
    }
  }

  // ⚠️ Le pagine spese le registra il `finally` di `scansionaR2`, non questa
  // funzione: qui dentro ci sono tre uscite diverse e una sola di loro passava
  // di qui. Vedi `registraPagineSpese`.

  return {
    ok: true,
    completa,
    pagine,
    oggetti: suR2.size,
    byte,
    registrati,
    byteRegistrati,
    orfani,
    byteOrfani,
    fantasmi,
    byteFantasmi,
    esempiOrfani,
    esempiFantasmi,
    // ⚠️ Il numero da dichiarare e' quello MISURATO SU R2, non quello del
    // registro: e' lo spazio che Cloudflare fattura, orfani compresi.
    byteDaDichiarare: byte,
  };
};

/** Il tetto globale, per far vedere quanto resterebbe. */
export const BYTE_TETTO = TETTI.BYTE_GLOBALE;
