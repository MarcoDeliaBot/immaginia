// ─────────────────────────────────────────────────────────────────────────────
// LA RICONCILIAZIONE IN SOLA OSSERVAZIONE (9/8)
//
// ── COSA FA, E COSA NON FA ──
// Conta quello che c'e' DAVVERO nel bucket, lo confronta con il registro e con
// i riferimenti del database, e riferisce.
//
// ⚠️ **Non MODIFICA niente**: ne' su R2, ne' su `user_file`, ne' sui contatori
// dei **byte**. L'unica cosa che scrive e' il **costo di se' stessa** — le
// pagine di elenco chieste, nel contatore Class A. Fino al 10/8 questa
// intestazione diceva «non scrive niente, nemmeno sui contatori», ed era
// diventata falsa il giorno stesso in cui abbiamo corretto il difetto per cui
// quel costo si perdeva: la frase nascondeva proprio la correzione.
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
import { sql, type SQL } from "drizzle-orm";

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
  /**
   * Su R2 ma **senza riga in `user_file`**.
   *
   * ⚠️ NON vuol dire «non contati da nessuno», e la frase precedente lo diceva:
   * il totale globale e' stato dichiarato MISURANDO il bucket, quindi questi
   * byte ci sono gia' dentro. Quello che manca e' la riga nel registro
   * dettagliato — proprietario, progetto, quota. Non vanno risommati: una
   * riconciliazione deve usare il totale reale del bucket.
   */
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

  // ── LA DIAGNOSTICA (10/8 sera, chiesta da Marco) ─────────────────────────
  //
  // ⚠️ PERCHE' NON BASTAVANO I DIECI ESEMPI. Con dieci chiavi su ottantadue si
  // possono fare solo congetture, e infatti ne ho fatte: avevo scritto «57
  // storici vivi» incrociando i riferimenti del database con un elenco di R2
  // che **non avevo**. Marco l'ha fermato: senza l'intersezione vera quelle
  // sono CANDIDATE, e una chiave referenziata potrebbe perfino non esistere
  // nel bucket. Da qui in avanti il confronto lo fa la scansione, chiave per
  // chiave, mentre ha l'elenco in mano.

  /** Gli orfani raggruppati per prefisso: `thumbs/`, `assets/`, `uploads/`… */
  orfaniPerPrefisso: { prefisso: string; quanti: number; byte: number }[];
  /**
   * L'elenco dettagliato degli orfani. ⚠️ **Limitato**: vedi `MASSIMI_IN_ELENCO`.
   * I totali qui sopra sono calcolati su TUTTI, non solo su quelli elencati.
   */
  elencoOrfani: { chiave: string; peso: number; referenziata: boolean }[];
  /** `true` = l'elenco e' stato tagliato. Un taglio silenzioso si legge «e' tutto». */
  elencoTroncato: boolean;
  /**
   * Quanti orfani sono **citati** da almeno una delle quattro fonti
   * controllate: progetti, **versioni ripristinabili**, **pubblicazioni**,
   * immagini generate. Sono file storici vivi: cancellarli romperebbe disegni
   * veri — compresi quelli che tornano visibili ripristinando una versione.
   */
  orfaniReferenziati: number;
  byteOrfaniReferenziati: number;
  /**
   * Quanti **non sono stati trovati nelle fonti controllate**.
   *
   * ⚠️ NON e' «non li cita piu' nessuno»: e' un'affermazione sulle quattro
   * fonti che guardiamo, non sul mondo. Le fonti potrebbero non essere tutte, e
   * chiamarli «candidati alla pulizia» ha gia' portato una volta a proporre di
   * cancellare roba viva.
   */
  orfaniNonReferenziati: number;
  byteOrfaniNonReferenziati: number;
  /** `false` = i riferimenti non si sono potuti leggere: il confronto non vale. */
  confrontoFatto: boolean;
}

/**
 * Quante chiavi al massimo viaggiano nell'elenco dettagliato.
 *
 * ⚠️ Il numero l'ha fissato Marco. Serve a due cose: non far crescere senza
 * limite la risposta (e la memoria della funzione che la costruisce), e non
 * trasformare un pannello in un muro di testo. Quando morde **si dichiara**.
 */
export const MASSIMI_IN_ELENCO = 200;

const VUOTO = {
  completa: false, pagine: 0, oggetti: 0, byte: 0,
  registrati: 0, byteRegistrati: 0,
  orfani: 0, byteOrfani: 0, fantasmi: 0, byteFantasmi: 0,
  esempiOrfani: [] as string[], esempiFantasmi: [] as string[],
  byteDaDichiarare: 0,
  orfaniPerPrefisso: [] as { prefisso: string; quanti: number; byte: number }[],
  elencoOrfani: [] as { chiave: string; peso: number; referenziata: boolean }[],
  elencoTroncato: false,
  orfaniReferenziati: 0, byteOrfaniReferenziati: 0,
  orfaniNonReferenziati: 0, byteOrfaniNonReferenziati: 0,
  confrontoFatto: false,
};

/** Il prefisso di una chiave: la prima cartella, o `(radice)` se non ce n'e'. */
export const prefissoDi = (chiave: string): string => {
  const i = chiave.indexOf("/");
  return i <= 0 ? "(radice)" : `${chiave.slice(0, i)}/`;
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
  /**
   * Le chiavi R2 che il database cita DAVVERO, da **quattro** fonti:
   * - il JSON e la copertina dei **progetti**;
   * - il JSON e la copertina delle **versioni ripristinabili**
   *   (`project_version`): un file citato solo da li' torna vivo appena
   *   qualcuno ripristina una versione;
   * - il JSON e la copertina delle **pubblicazioni** (`public_design`), che
   *   sono copie autonome e continuano a mostrarsi anche se il progetto cambia;
   * - le **immagini generate**.
   *
   * ⚠️ Serve a distinguere «storico vivo» da «non trovato», e senza di lei la
   * distinzione e' una congettura. Se non si riesce a leggerla, il confronto
   * **non si finge**: `confrontoFatto` resta `false` e il pannello lo dice.
   */
  leggiRiferimenti?: () => Promise<Set<string>>;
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
/**
 * Le chiavi R2 che il database cita davvero.
 *
 * ⚠️ L'ESTRAZIONE LA FA POSTGRES, NON NOI, ed e' una scelta di soldi. Il JSON
 * di un progetto pesa; portarsene a casa centosedici per cercarci dentro una
 * sottostringa vorrebbe dire **pagare Neon per contare Cloudflare** — cioe'
 * spendere sul servizio con la carta attaccata per sorvegliarne uno gratuito.
 * `regexp_matches` gira sul server e torna solo le chiavi.
 *
 * ⚠️ DUE FORME, NON UNA. Le miniature vecchie sono scritte come indirizzo
 * nostro (`/api/img/thumb/<file>`), quelle nuove come chiave (`thumbs/…`).
 * Cercare solo la seconda direbbe «nessuno la cita» di una copertina viva.
 */
const CHIAVE_R2 = String.raw`(?:assets|thumbs|uploads|fit-box|generate)/[A-Za-z0-9_./-]+\.[A-Za-z0-9]+`;
const INDIRIZZO_MINIATURA = String.raw`/api/img/thumb/([A-Za-z0-9_.-]+\.[A-Za-z0-9]+)`;

/**
 * ⚠️ QUATTRO FONTI, NON DUE (10/8 sera, terza correzione di Marco).
 *
 * La prima stesura guardava solo `project` e `immagine_generata`, e sarebbe
 * bastato a dichiarare «non citato» un file che invece serve ancora:
 * - **`project_version`** conserva il JSON e la copertina delle versioni
 *   ripristinabili: un file citato solo da li' torna vivo appena qualcuno
 *   ripristina una versione;
 * - **`public_design`** e' una copia autonoma pubblicata, con JSON e copertina
 *   suoi: continua a mostrarsi anche se il progetto cambia.
 *
 * Un censimento incompleto non e' un censimento prudente: e' un censimento che
 * sbaglia nella direzione della cancellazione.
 */
const FONTI_CON_TESTO = ["project", "project_version", "public_design"] as const;

/** «relation does not exist»: l'unico errore che si ha il diritto di ignorare. */
export const TABELLA_ASSENTE = "42P01";

/**
 * ⚠️ SOLO `42P01`, e il `catch` largo di prima era pericoloso.
 *
 * Ignorava **qualsiasi** errore: un guasto di Neon, una query sbagliata, un
 * timeout — e il confronto risultava comunque riuscito. Conseguenza concreta:
 * le immagini generate sarebbero diventate **falsi candidati alla pulizia**,
 * cioe' l'errore si sarebbe trasformato in una proposta di cancellare roba
 * viva. Adesso l'unica cosa che si perdona e' «quella tabella non esiste».
 */
export const eTabellaAssente = (e: unknown): boolean => {
  const codiceDi = (x: unknown): string | undefined =>
    typeof x === "object" && x !== null && "code" in x
      ? String((x as { code?: unknown }).code)
      : undefined;
  if (codiceDi(e) === TABELLA_ASSENTE) return true;
  // ⚠️ E IL LIVELLO CHE CONTA E' `cause`, MISURATO SUL RAMO NEON (10/8 sera).
  // Il driver incarta l'errore di Postgres dentro un altro: interrogando una
  // tabella inesistente si legge `code = undefined` e `cause.code = 42P01`.
  // Guardando solo il primo livello questa tolleranza non sarebbe mai
  // scattata, e una tabella mancante avrebbe ucciso tutto il confronto — cioe'
  // il contrario di quello che c'e' scritto qui sopra. Controllo positivo
  // nella stessa corsa: una COLONNA inesistente da' `cause.code = 42703`, e
  // questa funzione risponde `false`.
  const causa = typeof e === "object" && e !== null ? (e as { cause?: unknown }).cause : undefined;
  return codiceDi(causa) === TABELLA_ASSENTE;
};

/**
 * Il censimento dei riferimenti, con l'esecutore in ingresso: e' cosi' che le
 * prove possono farlo girare senza un database, e insieme farlo girare **con**
 * quello vero da uno script.
 */
export const leggiRiferimentiCon = async (
  esegui: (q: SQL) => Promise<Record<string, unknown>[]>,
): Promise<Set<string>> => {
  const chiavi = new Set<string>();
  const testo = sql`COALESCE("json", '') || ' ' || COALESCE("thumbnailUrl", '')`;

  for (const tabella of FONTI_CON_TESTO) {
    const da = sql.raw(`"${tabella}"`);
    try {
      for (const r of await esegui(sql`
        SELECT DISTINCT m[1] AS "chiave"
          FROM ${da}, LATERAL regexp_matches(${testo}, ${CHIAVE_R2}, 'g') AS m
      `)) {
        // ⚠️ Si salta il vuoto invece di comporre una chiave con dentro
        // «undefined»: una chiave inventata nell'insieme dei riferimenti
        // farebbe risultare CITATO un oggetto che nessuno cita.
        if (r.chiave) chiavi.add(String(r.chiave));
      }
      for (const r of await esegui(sql`
        SELECT DISTINCT m[1] AS "file"
          FROM ${da}, LATERAL regexp_matches(${testo}, ${INDIRIZZO_MINIATURA}, 'g') AS m
      `)) {
        if (r.file) chiavi.add(`thumbs/${String(r.file)}`);
      }
    } catch (e) {
      // ⚠️ `project` NON e' facoltativa: se manca lei, il confronto non ha
      // senso e va dichiarato non fatto, non salvato con un elenco parziale.
      if (tabella === "project" || !eTabellaAssente(e)) throw e;
    }
  }

  try {
    for (const r of await esegui(sql`SELECT "chiave" FROM "immagine_generata"`)) {
      if (r.chiave) chiavi.add(String(r.chiave));
    }
  } catch (e) {
    if (!eTabellaAssente(e)) throw e;
  }

  return chiavi;
};

export const leggiRiferimentiDelDatabase = (): Promise<Set<string>> =>
  leggiRiferimentiCon(async (q) => rowsOf(await db.execute(q)));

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
    leggiRiferimenti: leggiRiferimentiDelDatabase,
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

  // ── I RIFERIMENTI VERI DEL DATABASE ──────────────────────────────────────
  // ⚠️ Si leggono ADESSO, mentre l'elenco del bucket e' in mano: e' l'unico
  // momento in cui si puo' fare l'intersezione vera invece di congetturarla.
  // Se falliscono, il confronto **non si finge**: si dichiara non fatto.
  let riferimenti: Set<string> | null = null;
  if (dip.leggiRiferimenti) {
    try {
      riferimenti = await dip.leggiRiferimenti();
    } catch {
      riferimenti = null;
    }
  }

  // ── Il confronto.
  let byte = 0;
  let orfani = 0;
  let byteOrfani = 0;
  const esempiOrfani: string[] = [];
  const perPrefisso = new Map<string, { quanti: number; byte: number }>();
  const elencoOrfani: { chiave: string; peso: number; referenziata: boolean }[] = [];
  let elencoTroncato = false;
  let orfaniReferenziati = 0;
  let byteOrfaniReferenziati = 0;
  let orfaniNonReferenziati = 0;
  let byteOrfaniNonReferenziati = 0;
  for (const [chiave, peso] of suR2) {
    byte += peso;
    if (!pesoDiChiave.has(chiave)) {
      orfani += 1;
      byteOrfani += peso;
      if (esempiOrfani.length < 10) esempiOrfani.push(chiave);

      const pre = prefissoDi(chiave);
      const g = perPrefisso.get(pre) ?? { quanti: 0, byte: 0 };
      g.quanti += 1;
      g.byte += peso;
      perPrefisso.set(pre, g);

      const referenziata = riferimenti !== null && riferimenti.has(chiave);
      if (riferimenti !== null) {
        if (referenziata) {
          orfaniReferenziati += 1;
          byteOrfaniReferenziati += peso;
        } else {
          orfaniNonReferenziati += 1;
          byteOrfaniNonReferenziati += peso;
        }
      }
      // ⚠️ I TOTALI QUI SOPRA SI CONTANO SU TUTTI, L'ELENCO SI TAGLIA.
      // Tagliare anche i totali darebbe un pannello che dice «200 orfani»
      // quando sono mille: un limite silenzioso si legge come un conteggio.
      if (elencoOrfani.length < MASSIMI_IN_ELENCO) elencoOrfani.push({ chiave, peso, referenziata });
      else elencoTroncato = true;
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
    // ⚠️ L'ordine e' per peso, non alfabetico: chi guarda vuole sapere dove
    // stanno i megabyte, non quale prefisso viene prima nell'alfabeto.
    orfaniPerPrefisso: [...perPrefisso]
      .map(([prefisso, g]) => ({ prefisso, quanti: g.quanti, byte: g.byte }))
      .sort((a, b) => b.byte - a.byte),
    elencoOrfani,
    elencoTroncato,
    orfaniReferenziati,
    byteOrfaniReferenziati,
    orfaniNonReferenziati,
    byteOrfaniNonReferenziati,
    confrontoFatto: riferimenti !== null,
  };
};

/** Il tetto globale, per far vedere quanto resterebbe. */
export const BYTE_TETTO = TETTI.BYTE_GLOBALE;
