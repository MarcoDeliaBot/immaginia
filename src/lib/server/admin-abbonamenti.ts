// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO DEGLI ABBONAMENTI (10/8)
//
// ── PERCHÉ NON C'ERA, E PERCHÉ SENZA NON SI PUÒ VENDERE ──
// Trentasei file in `src/app/admin/`, e **nessuno riguardava i pagamenti**.
// Nessuna superficie diceva quanti abbonati ci fossero, a chi non fosse
// arrivata la conferma d'ordine, o quale degli otto Price ID mancasse.
//
// Non è una comodità: è la condizione per accorgersi degli altri guasti. Il
// percorso del denaro è scritto apposta per **non fallire mai rumorosamente** —
// un pagamento non si perde per un premio non applicato o per una mail non
// spedita — e quella scelta, giusta per l'incasso, rende ogni difetto invisibile
// finché non è il cliente a scriverlo. Un registro che nessuno legge non è un
// registro.
//
// ── LE TRE COSE CHE GUARDA, E PERCHÉ QUESTE TRE ──
// 1. **Quanti abbonati, e in che stato.** Se il webhook smettesse di scrivere,
//    il numero resterebbe fermo: è la spia più semplice che esista.
// 2. **A chi non è arrivata la conferma d'ordine.** È un obbligo di legge
//    (art. 51 c. 7 Cod. Cons.), e la colonna `confermaInviata` esiste dal 9/8
//    senza che **nessuno la leggesse**: l'unica traccia di un invio mancato era
//    una riga di log che scade.
// 3. **Gli otto Price ID.** `prezziDuplicatiIn` e `validaAmbiente` erano scritte
//    e **senza un solo chiamante**: un identificativo incollato nella variabile
//    sbagliata addebita la fascia sbagliata, in silenzio. Qui si vedono.
//
// ⚠️ Ogni lettura ha il suo `catch` che torna un valore vuoto, come le altre di
// questo pannello: finché una migrazione non è passata la pagina deve mostrare
// zero, non una schermata rotta.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  prezziDuplicatiIn,
  risolviPrezzoIn,
} from "@/features/prezzi/listino-prezzi";
import { NOMI_VARIABILI_PREZZO } from "@/features/prezzi/listino";
import {
  NOME_VARIABILE_MODALITA,
  diagnosiModalita,
  venditeAperteAlPubblico,
} from "@/lib/server/modalita-vendite";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";
import {
  BACINO_AI_GRATUITO,
  BACINO_GRATUITO,
  capacitaAiImpegnata,
  capacitaImpegnata,
  capacitaTotale,
  costoMensileStimato,
} from "@/features/storage/capacita";
import { abbonatiAttivi, dimenticaAbbonatiAttivi } from "@/lib/server/abbonati-attivi";
import { richiesteAperte, type RichiestaRecesso } from "@/lib/server/recessi";

export interface RigaStato {
  stato: string;
  quanti: number;
}

export interface ConfermaMancante {
  id: string;
  quando: string;
  email: string | null;
  piano: string | null;
}

export interface DiagnosiPrezzo {
  /** Le combinazioni che oggi NON si possono vendere. */
  mancanti: string[];
  /** Gruppi di variabili che puntano allo stesso identificativo. */
  duplicati: string[][];
  /** Quante delle variabili attese sono valorizzate. */
  presenti: number;
  attese: number;
}

/**
 * La capacità, come la vede chi amministra.
 *
 * ⚠️ **Occupato e capacità sono due cose diverse**, e tenerle vicine è il punto:
 * R2 fattura l'occupato, il modello di capacità dice quanto **possiamo**
 * accettare. Il margine fra i due è l'unico numero che risponde alla domanda
 * «quanto manca prima che qualcuno venga bloccato».
 */
export interface StatoCapacita {
  byteOccupati: number;
  bacinoGratuito: number;
  impegnataDagliAbbonati: number;
  capacitaTotale: number;
  margine: number;
  abbonati: { pro: number; ultra: number };
  costoMensileDollari: number;
  /** Le operazioni AI: stessa forma, base gratuita più il venduto. */
  aiBase: number;
  aiImpegnata: number;
}

export interface StatoAbbonamenti {
  venditeAccese: boolean;
  /** La modalita' vera, com'e' stata letta dall'ambiente. */
  modalita: {
    effettiva: "spente" | "collaudo" | "aperte";
    grezzo: string | null;
    assente: boolean;
    ripiegata: boolean;
    variabile: string;
  };
  perStato: RigaStato[];
  totale: number;
  confermeMancanti: ConfermaMancante[];
  prezzi: DiagnosiPrezzo;
  capacita: StatoCapacita | null;
  /** ⚠️ `null` = il registro non risponde, che NON è «nessuna richiesta». */
  recessi: RichiestaRecesso[] | null;
}

/**
 * Le otto combinazioni vendibili, con il nome che si legge in un pannello.
 *
 * ⚠️ Si **derivano** dal listino, non si riscrivono: una nona fascia aggiunta
 * al codice deve comparire qui da sola, o il pannello direbbe «tutto a posto»
 * su un prodotto che ha una fascia scoperta.
 */
const COMBINAZIONI: { piano: Piano; periodicita: Periodicita; fase: FasePro }[] = (
  ["pro", "ultra"] as const
).flatMap((piano) =>
  (["mensile", "annuale"] as const).flatMap((periodicita) =>
    (piano === "pro"
      ? (["primi500", "primoAnno", "rinnovo"] as const)
      : (["primoAnno"] as const)
    ).map((fase) => ({ piano, periodicita, fase }) as const),
  ),
);

export const diagnosiPrezzi = (env: NodeJS.ProcessEnv = process.env): DiagnosiPrezzo => {
  const mancanti = COMBINAZIONI.filter(
    (c) => !risolviPrezzoIn(env, c.piano, c.periodicita, c.fase),
  ).map((c) => `${c.piano} · ${c.periodicita} · ${c.fase}`);
  const presenti = NOMI_VARIABILI_PREZZO.filter((n: string) => (env[n] ?? "").trim()).length;
  return {
    mancanti,
    duplicati: prezziDuplicatiIn(env),
    presenti,
    attese: NOMI_VARIABILI_PREZZO.length,
  };
};

/** Quanti abbonamenti, divisi per stato. */
const perStato = async (): Promise<RigaStato[]> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE("status", 'senza stato') AS "stato", COUNT(*)::int AS "quanti"
      FROM "subscription" GROUP BY 1 ORDER BY 2 DESC
    `);
    return rowsOf(r).map((x) => ({
      stato: String(x.stato),
      quanti: Number(x.quanti ?? 0),
    }));
  } catch {
    return [];
  }
};

/**
 * Gli ordini per cui la conferma NON è partita.
 *
 * ⚠️ È l'unica lista che dica «qui c'è un obbligo di legge non adempiuto». Si
 * guardano solo gli ordini **legati a una sessione di pagamento** — cioè quelli
 * arrivati fino alla cassa — perché un consenso senza sessione è un carrello
 * abbandonato, e per quello non si deve niente a nessuno.
 */
const confermeMancanti = async (): Promise<ConfermaMancante[]> => {
  try {
    const r = await db.execute(sql`
      SELECT "id",
             to_char("createdAt", 'YYYY-MM-DD HH24:MI') AS "quando",
             "email",
             "piano"
        FROM "consenso_ordine"
       WHERE "sessionId" IS NOT NULL
         AND "confermaInviata" IS NULL
       ORDER BY "createdAt" DESC
       LIMIT 50
    `);
    return rowsOf(r).map((x) => ({
      id: String(x.id),
      quando: String(x.quando ?? ""),
      email: x.email ? String(x.email) : null,
      piano: x.piano ? String(x.piano) : null,
    }));
  } catch {
    return [];
  }
};

/** Quanti byte risultano occupati adesso, secondo il nostro contatore. */
const byteOccupati = async (): Promise<number | null> => {
  try {
    const r = await db.execute(sql`
      SELECT "byte_confermati", "byte_prenotati" FROM "storage_budget" WHERE "id" = 'globale'
    `);
    const x = rowsOf(r)[0];
    if (!x) return null;
    return Number(x.byte_confermati ?? 0) + Number(x.byte_prenotati ?? 0);
  } catch {
    return null;
  }
};

const statoCapacita = async (): Promise<StatoCapacita | null> => {
  try {
    // ⚠️ Si azzera la memoria prima di contare: il pannello e' l'unico posto
    // dove un numero vecchio di trenta secondi si nota, ed e' anche l'unico
    // dove qualcuno lo sta guardando per decidere qualcosa.
    dimenticaAbbonatiAttivi();
    const [attivi, occupati] = await Promise.all([abbonatiAttivi(), byteOccupati()]);
    const totale = capacitaTotale(attivi);
    const usati = occupati ?? 0;
    return {
      byteOccupati: usati,
      bacinoGratuito: BACINO_GRATUITO,
      impegnataDagliAbbonati: capacitaImpegnata(attivi),
      capacitaTotale: totale,
      margine: totale - usati,
      abbonati: attivi,
      costoMensileDollari: costoMensileStimato(usati),
      aiBase: BACINO_AI_GRATUITO,
      aiImpegnata: capacitaAiImpegnata(attivi),
    };
  } catch {
    return null;
  }
};

export const statoAbbonamenti = async (): Promise<StatoAbbonamenti> => {
  const [stati, mancanti, capacita, recessi] = await Promise.all([
    perStato(),
    confermeMancanti(),
    statoCapacita(),
    richiesteAperte(),
  ]);
  return {
    venditeAccese: venditeAperteAlPubblico(),
    // ⚠️ La modalita' EFFETTIVA, non quella che qualcuno crede di aver
    // impostato: e' l'unico posto in cui si vede che una variabile scritta
    // male e' stata ignorata, e che quindi la cassa e' chiusa **per
    // ripiego**. Senza, un refuso su Vercel si scoprirebbe dal fatto che
    // nessuno compra.
    modalita: { ...diagnosiModalita(), variabile: NOME_VARIABILE_MODALITA },
    perStato: stati,
    totale: stati.reduce((n, r) => n + r.quanti, 0),
    confermeMancanti: mancanti,
    prezzi: diagnosiPrezzi(),
    capacita,
    recessi,
  };
};
