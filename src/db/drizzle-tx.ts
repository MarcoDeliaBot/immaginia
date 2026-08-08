// ─────────────────────────────────────────────────────────────────────────────
// LA CONNESSIONE CHE SA FARE LE TRANSAZIONI (8/8, ordine di Marco)
//
// ── PERCHE' NON BASTA `db` ──
// `src/db/drizzle.ts` usa `drizzle-orm/neon-http`: ogni query e' una chiamata
// HTTP a se' stante, e **non esiste** un `BEGIN … COMMIT` che tenga insieme piu'
// andate e ritorni. Va benissimo per leggere e per le scritture indipendenti —
// e' il motivo per cui tutto il resto del prodotto lo usa — ma non regge
// l'unica cosa che il tetto dello storage pretende: prendere un lock di riga e
// tenerlo mentre si controllano e si aggiornano quattro tabelle.
//
// ── PERCHE' UNA CONNESSIONE A PARTE, E NON UN CAMBIO GLOBALE ──
// Sostituire `db` significherebbe far passare **ogni query del prodotto** da un
// WebSocket con un pool. Non e' una modifica di storage: e' una modifica al
// modo in cui l'applicazione parla col database, e andrebbe misurata su tutto.
// Qui serve a una manciata di funzioni, quindi vive accanto invece che al posto
// di: chi legge lo spazio continua a usare `db`, chi PRENOTA usa `dbTx`.
//
// ── ⚠️ IL POOL E' PIGRO, E DEVE ESSERLO ──
// Aprirlo all'import farebbe partire una connessione durante il `next build`,
// dove `DATABASE_URL` e' un segnaposto: la build fallirebbe per una cosa che
// nessuno sta usando. Nasce alla prima transazione vera.
// ─────────────────────────────────────────────────────────────────────────────
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";

import { risolviConnessione } from "@/db/drizzle";

let pool: Pool | null = null;
let dbTransazionale: NeonDatabase<Record<string, never>> | null = null;

/**
 * ⚠️ Su Node 22+ `globalThis.WebSocket` esiste; sotto, serve `ws`. Si prova il
 * nativo e si ripiega, invece di importare `ws` sempre: importarlo a vuoto
 * aggiungerebbe peso a un percorso che nella maggior parte dei casi non serve.
 */
const preparaWebSocket = async () => {
  if (neonConfig.webSocketConstructor) return;
  if (typeof globalThis.WebSocket === "function") {
    neonConfig.webSocketConstructor = globalThis.WebSocket as never;
    return;
  }
  // ⚠️ `ws` non ha i tipi in questo progetto e non vale aggiungerli per un
  //    ripiego che su Node 22+ non si esegue mai: si importa dinamicamente.
  const nome = "ws";
  const modulo = (await import(/* webpackIgnore: true */ nome)) as { default: unknown };
  neonConfig.webSocketConstructor = modulo.default as never;
};

/** La connessione transazionale. La usa SOLO chi deve prendere un lock. */
export const getDbTx = async (): Promise<NeonDatabase<Record<string, never>>> => {
  if (dbTransazionale) return dbTransazionale;
  await preparaWebSocket();
  pool = new Pool({ connectionString: risolviConnessione(process.env.DATABASE_URL) });
  dbTransazionale = drizzle(pool);
  return dbTransazionale;
};

/** Serve alle prove e allo spegnimento ordinato: un pool aperto tiene viva la funzione. */
export const chiudiDbTx = async (): Promise<void> => {
  const p = pool;
  pool = null;
  dbTransazionale = null;
  if (p) await p.end().catch(() => {});
};
