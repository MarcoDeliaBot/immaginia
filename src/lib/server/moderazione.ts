// ─────────────────────────────────────────────────────────────────────────────
// LE AZIONI DI MODERAZIONE VERE (31/7, voce 2 della coda).
//
// Fino a oggi la console antifrode diceva, nel suo stesso commento: «nessun
// account viene bloccato da qui — la console fa vedere e imparare, non
// punisce». Era onesto, ed era anche il difetto: una coda che segnala e non
// permette di fare niente è una lista che si guarda.
//
// ── LE DUE REGOLE CHE MARCO HA SCRITTO NEL CONFINE ──
// «Ogni azione dev'essere REVERSIBILE e lasciare scritto CHI l'ha presa.»
// Sono la stessa cosa, se si sceglie bene come tenerle: qui non esiste uno
// «stato» da aggiornare. Esiste un **registro che si aggiunge e non si tocca**,
// e lo stato corrente è **l'ultima riga**. Quindi:
//   · annullare = scrivere `riabilita`, non cancellare la storia;
//   · chi ha deciso resta scritto per sempre, perché niente viene sovrascritto;
//   · `propostoDa` e `attoreId` sono DUE campi anche quando coincidono
//     (voce 163: «chi ha proposto e chi ha deciso... anche quando il
//     proponente è una persona») — oggi applicano insieme la misura, la
//     fase 2 passerà un proponente diverso;
//   · e fra sei mesi si può ricostruire cos'è successo a un account, riga per
//     riga, invece di trovare un booleano senza padre.
//
// ── ⚠️ PERCHÉ IL CONTROLLO CEDE «APERTO» E NON «CHIUSO» ──
// `puoPubblicare` gira a OGNI pubblicazione. Se la query fallisce — tabella non
// ancora migrata, database irraggiungibile per un istante — bisogna decidere
// cosa vale il silenzio.
//
// Cedere chiuso vorrebbe dire: **tutti bloccati** finché il database non torna.
// Un difetto di moderazione che colpisce chi non ha fatto niente è peggio del
// caso che dovrebbe impedire, e prima della migrazione sarebbe il blocco totale
// del prodotto. Quindi si cede **aperto**, ed è una scelta scritta, non una
// dimenticanza: nessuna riga letta significa «nessuno ha mai deciso niente su
// questo account», che al primo avvio è vero.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

/**
 * `limita` — resta dentro, non pubblica e non commenta. È la misura per il
 * sospetto: non caccia nessuno mentre si guarda meglio.
 * `sospendi` — come sopra ma **a scadenza**: passata la data torna libero da
 * solo, senza che qualcuno debba ricordarsene.
 * `riabilita` — l'annullamento. È un'azione come le altre, quindi anche
 * riabilitare lascia scritto chi è stato.
 */
export const AZIONI_MODERAZIONE = ["limita", "sospendi", "riabilita"] as const;
export type AzioneModerazione = (typeof AZIONI_MODERAZIONE)[number];

/**
 * VOCE 163 — LE RIGHE CHE NON SONO SANCIONI. Il ricorso di chi è moderato e
 * l'esito del revisore ENTRANO nel registro append-only come righe, ma NON
 * sono misure: non devono cambiare lo stato (un ricorso che blocca da solo
 * would be il contrario del diritto di difesa) né nascondere la misura che
 * c'era prima. Le query di stato le ESCLUDONO; la storia le mostra tutte.
 */
export const AZIONI_SOLO_REGISTRO = ["ricorso", "esito-ricorso"] as const;
const filtroSoloRegistro = sql`AND "azione" NOT IN ('ricorso', 'esito-ricorso')`;

export interface StatoModerazione {
  /** Se `true` non può pubblicare né commentare, adesso. */
  bloccato: boolean;
  azione: AzioneModerazione | null;
  motivo: string | null;
  /** Fine della sospensione, se è a tempo. */
  fino: string | null;
  attoreId: string | null;
  /** VOCE 163 (219): il proponente, distinto da attoreId. */
  propostoDa?: string | null;
  daQuando: string | null;
}

const LIBERO: StatoModerazione = {
  bloccato: false,
  azione: null,
  motivo: null,
  fino: null,
  attoreId: null,
  daQuando: null,
};

export interface RigaAzione {
  azione: string;
  motivo: string | null;
  fino: string | Date | null;
  attoreId: string | null;
  /** VOCE 163 (219): chi ha PROPOSTO — distinto da chi ha deciso. Opzionale
   * perché finché la 0009 non è passata la colonna non c'è. */
  propostoDa?: string | null;
  createdAt: string | Date;
}

const iso = (v: string | Date | null): string | null =>
  v == null ? null : v instanceof Date ? v.toISOString() : String(v);

/**
 * ⚠️ L'INTERPRETAZIONE, ESPORTATA E PURA. Sta fuori dalle query apposta: è la
 * regola che decide se una persona può parlare, e una regola del genere si
 * verifica contando, non aspettando un database. Le due letture qui sotto la
 * chiamano tutte e due, così non esistono due modi di leggere la stessa riga.
 */
export const interpretaAzione = (
  riga: RigaAzione | undefined,
  adesso: Date,
): StatoModerazione => {
  if (!riga || riga.azione === "riabilita") return LIBERO;
  const fino = iso(riga.fino);
  // Una sospensione scaduta non è una sospensione: torna libero da solo,
  // altrimenti «sette giorni» diventa «per sempre, se nessuno se ne ricorda».
  const scaduta = Boolean(fino && new Date(fino).getTime() <= adesso.getTime());
  return {
    bloccato: !scaduta,
    azione: riga.azione as AzioneModerazione,
    motivo: riga.motivo,
    fino,
    attoreId: riga.attoreId,
    propostoDa: riga.propostoDa ?? null,
    daQuando: iso(riga.createdAt),
  };
};

/** Lo stato adesso: è l'ultima riga, interpretata. */
export const statoModerazione = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<StatoModerazione> => {
  try {
    const righe = rowsOf<RigaAzione>(
      await db.execute(sql`
        SELECT "azione", "motivo", "fino", "attoreId", "propostoDa", "createdAt"
        FROM "moderation_action"
        WHERE "userId" = ${userId}
        ${filtroSoloRegistro}
        ORDER BY "createdAt" DESC
        LIMIT 1
      `),
    );
    return interpretaAzione(righe[0], adesso);
  } catch {
    return LIBERO;
  }
};

/**
 * ⚠️ Il controllo che sta sulla strada di chi pubblica. Cede **aperto**: il
 * motivo per esteso è in cima al file, ed è una decisione, non un caso.
 */
export const puoPubblicare = async (userId: string): Promise<boolean> =>
  !(await statoModerazione(userId)).bloccato;

export interface EsitoModerazione {
  ok: boolean;
  stato: StatoModerazione;
}

/**
 * Scrive la decisione. Non aggiorna niente: **aggiunge**. `giorni` vale solo
 * per `sospendi` — una limitazione senza scadenza si toglie a mano, ed è
 * voluto: è la misura che qualcuno deve rivedere.
 */
export const applicaModerazione = async ({
  userId,
  // VOCE 163: accetta anche le azioni SOLO-REGISTRO (ricorso, esito-ricorso):
  // sono righe di storia, non misure — non cambiano la lettura dello stato
  azione,
  motivo,
  giorni,
  attoreId,
  // VOCE 163 (lettera 219, residuo C): chi ha PROPOSTO. Mancando, coincide
  // con chi decide (D1): due campi anche quando portano lo stesso id.
  propostoDa,
  adesso = new Date(),
}: {
  userId: string;
  azione: AzioneModerazione | (typeof AZIONI_SOLO_REGISTRO)[number];
  motivo?: string | null;
  giorni?: number | null;
  attoreId: string | null;
  propostoDa?: string | null;
  adesso?: Date;
}): Promise<EsitoModerazione> => {
  const fino =
    azione === "sospendi" && giorni && giorni > 0
      ? new Date(adesso.getTime() + giorni * 24 * 60 * 60 * 1000)
      : null;
  try {
    await db.execute(sql`
      INSERT INTO "moderation_action"
        ("id", "userId", "azione", "motivo", "fino", "attoreId", "propostoDa", "createdAt")
      VALUES (${crypto.randomUUID()}, ${userId}, ${azione},
              ${motivo?.slice(0, 500) ?? null}, ${fino}, ${attoreId},
              ${propostoDa ?? attoreId}, ${adesso})
    `);
  } catch {
    return { ok: false, stato: LIBERO };
  }
  return { ok: true, stato: await statoModerazione(userId, adesso) };
};

export interface VoceStorico {
  azione: AzioneModerazione;
  motivo: string | null;
  fino: string | null;
  attoreId: string | null;
  /** VOCE 163 (219): il proponente, distinto da attoreId. */
  propostoDa?: string | null;
  quando: string | null;
}

/**
 * La storia di un account, dalla più recente. Serve a rispondere alla domanda
 * che un booleano non sa: **chi** e **perché**.
 */
export const storicoModerazione = async (
  userId: string,
  quante = 20,
): Promise<VoceStorico[]> => {
  try {
    const righe = rowsOf<RigaAzione>(
      await db.execute(sql`
        SELECT "azione", "motivo", "fino", "attoreId", "propostoDa", "createdAt"
        FROM "moderation_action"
        WHERE "userId" = ${userId}
        ORDER BY "createdAt" DESC
        LIMIT ${Math.min(Math.max(1, quante), 100)}
      `),
    );
    return righe.map((r) => ({
      azione: r.azione as AzioneModerazione,
      motivo: r.motivo,
      fino: iso(r.fino),
      attoreId: r.attoreId,
      propostoDa: r.propostoDa ?? null,
      quando: iso(r.createdAt),
    }));
  } catch {
    return [];
  }
};

/** Lo stato di più account in una query sola: lo usa la coda antifrode. */
export const statiModerazione = async (
  userIds: string[],
  adesso: Date = new Date(),
): Promise<Record<string, StatoModerazione>> => {
  const mappa: Record<string, StatoModerazione> = {};
  if (!userIds.length) return mappa;
  try {
    // `DISTINCT ON` prende la riga più recente per ogni account senza fare N
    // query: la coda ne ha decine, e una query per riga si vedrebbe.
    //
    // ⚠️ La lista si costruisce con `sql.join` e NON con `= ANY(${array})`:
    // Drizzle espande un array interpolato in `ANY(($1, $2))`, che per Postgres
    // è un costruttore di riga e non un array — la query fallisce sempre. Qui
    // sarebbe il caso peggiore: il `catch` restituirebbe una mappa vuota, cioè
    // «nessuno è moderato», e la console mostrerebbe liberi degli account
    // sospesi. C'è un budget bloccante che vieta quella forma, ed è per questo.
    const righe = rowsOf<RigaAzione & { userId: string }>(
      await db.execute(sql`
        SELECT DISTINCT ON ("userId")
               "userId", "azione", "motivo", "fino", "attoreId", "createdAt"
        FROM "moderation_action"
        WHERE "userId" IN (${sql.join(userIds.map((x) => sql`${x}`), sql`, `)})
        ${filtroSoloRegistro}
        ORDER BY "userId", "createdAt" DESC
      `),
    );
    for (const r of righe) mappa[r.userId] = interpretaAzione(r, adesso);
  } catch {
    return mappa;
  }
  return mappa;
};
