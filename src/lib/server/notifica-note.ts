// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICHE SULLE NOTE DEI PROGETTI CONDIVISI (voce 170).
//
// Una nota è il taccuino personale del progetto, ma in un progetto condiviso
// «il cliente vuole vederlo quadrato» riguarda tutti quelli che ci lavorano:
// chi ha una nota nuova deve trovarla nella campanella, non scoprirlo
// leggendo la bacheca una settimana dopo.
//
// La strada è quella di squadra (26/7): i destinatari sono il proprietario e
// i membri del progetto, e `notify` — che è la stessa porta di inviti e
// passaggi di colonna — rifiuta da sola l'avviso a se stessi. Progetto
// solitario = nessun altro destinatario = nessuna notifica, e non è un
// caso limite: è la maggioranza dei progetti.
//
// Tutto l'SQL passa da un esecutore iniettato (stessa seam di `notify`): le
// prove non toccano un database, e un database che tace non rompe il
// salvataggio della nota — l'avviso è un di più, mai una precondizione.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { notify, type EsecutoreAvviso } from "@/lib/server/social-graph";
import { rowsOf } from "@/lib/server/sql-rows";

/** Quanto della nota sta nel messaggio: un assaggio, mai il contenuto intero. */
export const ESTRATTO_NOTE_MAX = 80;

/**
 * I primi 80 caratteri della nota, su un rigo e senza spazi di coda.
 * Un a-capo dentro il messaggio della campanella spezzerebbe l'elenco.
 */
export const estrattoNota = (testo: string, max: number = ESTRATTO_NOTE_MAX): string => {
  const unRigo = testo.replace(/\s+/g, " ").trim();
  if (unRigo.length <= max) return unRigo;
  return `${unRigo.slice(0, max - 1).trimEnd()}…`;
};

/**
 * Chi va avvisato di una nota: il proprietario del progetto e i membri,
 * tranne chi l'ha scritta. La UNION è già senza doppioni — il proprietario
 * che è anche membro è una persona sola, non due avvisi.
 */
export const destinatariNota = async (
  projectId: string,
  actorId: string,
  esegui: EsecutoreAvviso = (query) => db.execute(query),
): Promise<string[]> => {
  try {
    const righe = rowsOf(
      await esegui(sql`
        SELECT "userId" AS "id" FROM "project" WHERE "id" = ${projectId}
        UNION
        SELECT "userId" AS "id" FROM "project_member" WHERE "projectId" = ${projectId}
      `),
    );
    // Il Set è una seconda rete sotto la UNION del SQL: il dedup non deve
    // dipendere da come l'esecutore risponde (la prova lo dimostra).
    return [...new Set(righe.map((r) => String(r.id)))].filter(
      (id) => id && id !== actorId,
    );
  } catch {
    return [];
  }
};

export interface AvvisoNota {
  projectId: string;
  actorId: string;
  testo: string;
  /** Il titolo del progetto lo legge chi chiama: qui arriva già pronto. */
  titolo: string;
  destinatari: readonly string[];
}

/**
 * Un avviso per ognuno dei destinatari. Il messaggio della campanella lo
 * compone il client col dizionario; `meta` porta solo i dati per scriverlo:
 * il titolo del progetto e l'assaggio della nota, mai il testo intero.
 */
export const notificaNotaDiProgetto = async (
  opts: AvvisoNota,
  esegui: EsecutoreAvviso = (query) => db.execute(query),
): Promise<number> => {
  const estratto = estrattoNota(opts.testo);
  if (!estratto) return 0;
  let inviate = 0;
  for (const userId of opts.destinatari) {
    const esito = await notify(
      {
        userId,
        type: "project_note",
        actorId: opts.actorId,
        targetId: opts.projectId,
        meta: JSON.stringify({ t: opts.titolo, n: estratto }),
      },
      esegui,
    );
    if (esito === "inviata") inviate += 1;
  }
  return inviate;
};
