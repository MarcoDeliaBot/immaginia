// ─────────────────────────────────────────────────────────────────────────────
// LA SCORSA: L'ORDINE SI CALCOLA UNA VOLTA E NON SI MUOVE PIU'.
//
// ── IL DIFETTO CHE QUESTO MODULO CHIUDE ──
// La prima versione ricalcolava la fila a ogni pagina e si fidava di un
// «istante» scritto nel cursore per tenerla ferma. Non bastava: il ramo dei
// candidati «gia' amati» ordina per numero di mi piace, che **cambia mentre la
// persona scorre**. Fra la pagina 1 e la 2 la coda dell'insieme entra ed esce,
// e tornano doppioni e buchi — con un cursore che sembrava impedirlo.
//
// Qui l'ordine dei primi `POSTI_SALVATI` posti si calcola alla prima pagina e
// si salva. Le pagine dopo sono una fetta di quell'elenco: non c'e' niente da
// ricalcolare, quindi non c'e' niente che possa muoversi. In piu' costa meno —
// dalla seconda pagina non si tocca nemmeno la query dei segnali.
//
// ⚠️ **Il confine, dichiarato:** oltre `POSTI_SALVATI` la scorsa ricomincia. E'
// scritto qui e mostrato nel pannello, non lasciato scoprire a chi scorre.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

/** Dieci pagine da 24. Oltre, la fila riparte. */
export const POSTI_SALVATI = 240;

/** Mezz'ora: piu' di una scorsa vera, meno di una riga che resta li' per giorni. */
export const DURATA_SCORSA_MS = 30 * 60 * 1000;

export interface Scorsa {
  id: string;
  semePseudonimo: string;
  sort: string;
  limite: number;
  improntaFiltri: string;
  epoca: number;
  versione: string;
  istante: number;
  ordine: string[];
}

/** L'esecutore SQL, iniettabile: le prove lo puntano a un Postgres vero. */
export type Esecutore = (query: ReturnType<typeof sql>) => Promise<unknown>;

const esecutorePredefinito: Esecutore = (query) => db.execute(query);

/**
 * Salva una scorsa nuova. Prima di scrivere pota le scadute: cosi' la tabella
 * resta nell'ordine delle decine di righe senza bisogno di un processo a parte
 * — e senza che il consumo del database cresca in silenzio.
 */
export const salvaScorsa = async (
  scorsa: Scorsa,
  ora: number,
  esegui: Esecutore = esecutorePredefinito,
): Promise<void> => {
  await esegui(sql`
    DELETE FROM "feed_scorsa" WHERE "scadeIl" < to_timestamp(${ora} / 1000.0)
  `);
  await esegui(sql`
    INSERT INTO "feed_scorsa"
      ("id", "semePseudonimo", "sort", "limite", "improntaFiltri", "epoca",
       "versione", "istante", "ordine", "creatoIl", "scadeIl")
    VALUES (
      ${scorsa.id}, ${scorsa.semePseudonimo}, ${scorsa.sort}, ${scorsa.limite},
      ${scorsa.improntaFiltri}, ${scorsa.epoca}, ${scorsa.versione},
      to_timestamp(${scorsa.istante} / 1000.0), ${JSON.stringify(scorsa.ordine)},
      to_timestamp(${ora} / 1000.0),
      to_timestamp(${(ora + DURATA_SCORSA_MS)} / 1000.0)
    )
    ON CONFLICT ("id") DO NOTHING
  `);
};

/**
 * Rilegge una scorsa. `null` se non c'e' o e' scaduta — e la scadenza si
 * verifica **nella query**, non dopo: una riga scaduta non deve nemmeno
 * arrivare qui, o prima o poi qualcuno dimentica di guardarla.
 */
export const leggiScorsa = async (
  id: string,
  ora: number,
  esegui: Esecutore = esecutorePredefinito,
): Promise<Scorsa | null> => {
  const esito = await esegui(sql`
    SELECT "id", "semePseudonimo", "sort", "limite", "improntaFiltri", "epoca",
           "versione", (EXTRACT(EPOCH FROM "istante") * 1000)::float AS "istanteMs",
           "ordine"
    FROM "feed_scorsa"
    WHERE "id" = ${id} AND "scadeIl" > to_timestamp(${ora} / 1000.0)
    LIMIT 1
  `);
  const riga = rowsOf(esito)[0];
  if (!riga) return null;
  let ordine: string[] = [];
  try {
    const letto = JSON.parse(String(riga.ordine ?? "[]"));
    if (Array.isArray(letto)) ordine = letto.map((x) => String(x));
  } catch {
    // Una riga illeggibile vale come assente: la scorsa ricomincia.
    return null;
  }
  return {
    id: String(riga.id),
    semePseudonimo: String(riga.semePseudonimo ?? ""),
    sort: String(riga.sort ?? ""),
    limite: Number(riga.limite) || 0,
    improntaFiltri: String(riga.improntaFiltri ?? ""),
    epoca: Number(riga.epoca) || 0,
    versione: String(riga.versione ?? ""),
    istante: Number(riga.istanteMs) || 0,
    ordine,
  };
};

/**
 * La fetta di una pagina. Restituisce anche se c'e' altro: la fila finisce
 * quando l'ordine salvato finisce, non quando una pagina esce corta.
 */
export const fettaDiScorsa = (
  scorsa: Scorsa,
  pagina: number,
  perPagina: number,
): { ids: string[]; altro: boolean } => {
  const inizio = (pagina - 1) * perPagina;
  const ids = scorsa.ordine.slice(inizio, inizio + perPagina);
  return { ids, altro: scorsa.ordine.length > inizio + perPagina };
};
