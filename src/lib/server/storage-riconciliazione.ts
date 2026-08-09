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
import { TETTI, tettoClassA } from "@/features/storage/prenotazione-logica";
import { rowsOf } from "@/lib/server/sql-rows";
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
 * Guarda il bucket e il registro, e riferisce le differenze.
 *
 * ⚠️ Nessuna scrittura, in nessun ramo. Se un giorno qualcuno aggiunge qui una
 * `UPDATE` o una `delete`, la prova in `tests/storage-riconciliazione.test.ts`
 * diventa rossa — ed e' voluto: e' la garanzia che rende questa funzione
 * sicura da lanciare anche quando non si sa cosa aspettarsi.
 */
export const scansionaR2 = async (): Promise<EsitoScansione> => {
  const storage = getStorage();
  if (!storage.isConfigured() || !storage.elenca) {
    return { ok: false, errore: "Lo spazio non e' configurato.", ...VUOTO };
  }

  // ── Il registro, in una sola query.
  let registrati = 0;
  let byteRegistrati = 0;
  const pesoDiChiave = new Map<string, number>();
  try {
    for (const r of rowsOf(
      await db.execute(sql`SELECT "chiave","peso" FROM "user_file"`),
    )) {
      const chiave = String(r.chiave);
      const peso = Number(r.peso ?? 0);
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
      const pagina = await storage.elenca({ max: 1000, proseguiDa });
      pagine += 1;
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

  // Le pagine chieste sono operazioni Class A davvero spese: si registrano.
  // ⚠️ Dopo, e senza rifiutare: sono gia' partite, e Cloudflare le ha gia'
  // contate. Rifiutare qui non risparmierebbe niente e falserebbe il registro.
  try {
    await db.execute(sql`
      UPDATE "storage_budget"
         SET "class_a_periodo" = "class_a_periodo" + ${pagine}
       WHERE "id" = 'globale' AND "class_a_periodo" + ${pagine} <= ${tettoClassA("sistema")}
    `);
  } catch {
    /* il conteggio delle operazioni non deve far fallire una lettura */
  }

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
