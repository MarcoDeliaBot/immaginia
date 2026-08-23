import { Hono } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { classifyDbError, DB_FAILURE_HINT } from "@/lib/server/db-error";
import { quadroEsecuzione } from "@/lib/ambiente-esecuzione";

/**
 * ── PERCHE' QUESTA FUNZIONE NON FA PIU' `catch {}` (27/7) ──
 * Il 27 luglio la Dashboard ha smesso di caricare, e questo controllo diceva
 * solo `degraded`. L'errore vero, buttato via da un `catch` vuoto, diceva per
 * esteso: «HTTP 402 — Your project has exceeded the data transfer quota».
 * Per leggerlo sono serviti i log di produzione, quando bastava non scartarlo.
 *
 * Adesso esce anche il MOTIVO, come parola di un elenco chiuso: il messaggio
 * grezzo non si espone su una rotta pubblica perche' puo' contenere query e
 * pezzi di stringa di connessione.
 */
const checkDatabase = async () => {
  const start = performance.now();
  try {
    await db.execute(sql`SELECT 1 AS ok`);
    return { status: "ok" as const, latencyMs: Math.round(performance.now() - start) };
  } catch (errore) {
    const reason = classifyDbError(errore);
    return {
      status: "degraded" as const,
      latencyMs: Math.round(performance.now() - start),
      reason,
      hint: DB_FAILURE_HINT[reason],
    };
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LA DOMANDA «SEI VIVO?» NON DEVE SVEGLIARE IL DATABASE (23/8)
//
// ── LA MISURA ──
// Il 23 agosto, alle 22, su Neon c'erano 13 connessioni ferme, ognuna da un
// indirizzo diverso, e il tempo di fermo piu' lungo era di 4 minuti e 59,9
// secondi. Il conto e' spietato: l'autosospensione di Neon scatta dopo 300
// secondi di zero attivita', e NESSUNA connessione arrivava a 300. Ne nasceva
// sempre una nuova un attimo prima. Il compute non si sospendeva dal 21 agosto
// alle 19:28 — 46 ore filate a 0,5 CU per usarne 0,023 — e la bolletta era al
// 177% della soglia.
//
// ── PERCHE' LA COLPA ERA QUI ──
// Questa rotta faceva `SELECT 1` a OGNI richiesta, e qualcosa la chiama ogni
// 20 secondi. Con `@neondatabase/serverless` ogni query e' una richiesta HTTP
// al proxy di Neon, che tiene aperta una connessione verso il compute: quindi
// una `SELECT 1` ogni 20 secondi e' una sveglia ogni 20 secondi. Servivano
// 15 query all'ora per NON far dormire il database; ne partivano 180.
//
// ── LA DIFFERENZA FRA «SEI VIVO?» E «PUOI SERVIRE?» ──
// Sono due domande diverse, e questo file le confondeva.
//   · `GET /api/health`      → **sei vivo?** Risponde il processo, e per
//                              rispondere non serve nessun database. E' la
//                              domanda che si fa ogni venti secondi.
//   · `GET /api/health?db=1` → **e il database risponde?** Costa una query e
//                              una sveglia: si chiede quando serve davvero.
//   · `GET /api/health/ready` → **puoi servire una richiesta vera?** Qui la
//                              query e' il senso stesso della rotta: una
//                              prontezza che non guarda il database direbbe
//                              sempre di si', e sarebbe peggio di niente.
//
// ── ⚠️ IL CONTROLLO NON E' STATO TOLTO, E' STATO RESO ESPLICITO ──
// Toglierlo avrebbe rotto due cose che vivono: il salvagente della
// pubblicazione (`scripts/local-linux/verifica-deploy.mjs`, che legge
// `revision`) e il confronto delle impronte fra sito di prova e produzione
// (`checks.database.impronta`). Nessuna delle due ha bisogno di una query —
// `revision` viene da una variabile d'ambiente e l'impronta e' uno SHA-256
// dell'host — quindi entrambe continuano a funzionare sulla chiamata normale.
// Chi vuole lo stato vero del database ha `?db=1` e `/ready`.
//
// ── ⚠️ E LO STATO NON MENTE ──
// La tentazione era far dire `ok` al database anche senza guardarlo. Sarebbe
// un verde inventato, cioe' esattamente il difetto che questo progetto ha gia'
// pagato altrove: qui, senza query, `checks.database.status` vale
// `non-verificato`, che non e' ne' `ok` ne' `degraded` e non si confonde con
// nessuno dei due. Lo stato in cima resta `ok` perche' e' lo stato del
// SERVIZIO, ed e' vero: il processo ha risposto.
// ─────────────────────────────────────────────────────────────────────────────

/** Come si dichiara il database quando NON lo si e' interrogato. */
const NON_VERIFICATO = {
  status: "non-verificato" as const,
  /** Detto qui, cosi' chi legge la risposta non deve cercare la documentazione. */
  comeVerificare: "/api/health?db=1",
};

/**
 * `?db=1` chiede la query. Pura, ed e' il punto: e' la riga che decide se il
 * database viene svegliato, quindi si prova contando invece di sperare.
 *
 * Solo un SI' esplicito accende la query. Un parametro assente, vuoto o scritto
 * in un modo che non si riconosce vale NO: la scelta prudente e' quella che
 * lascia dormire il database, perche' l'altra costa soldi in silenzio.
 */
export const chiedeIlDatabase = (valore: string | undefined): boolean =>
  ["1", "true", "si", "sì", "yes"].includes((valore ?? "").trim().toLowerCase());

const app = new Hono()
  .get("/", async (c) => {
    c.header("Cache-Control", "no-store");
    // ── AMBIENTE E IMPRONTA (2/8, sito di prova gemello) ──
    // La domanda che serve a chi accende un gemello e' una sola: «questa copia
    // parla al database vero?». Si risponde confrontando due impronte con due
    // `curl`, invece di aprire due pannelli e fidarsi. L'impronta e' otto
    // caratteri di SHA-256 del solo host: dice «uguale» o «diverso» e non
    // serve a nient'altro. ⚠️ Si calcola dalla variabile d'ambiente, NON dal
    // database: per questo sopravvive alla chiamata che non interroga niente.
    const quadro = quadroEsecuzione();
    const database = chiedeIlDatabase(c.req.query("db"))
      ? await checkDatabase()
      : NON_VERIFICATO;
    return c.json({
      service: "immaginia",
      status: database.status === "degraded" ? "degraded" : "ok",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      revision: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? null,
      ambiente: quadro.ambiente,
      checks: { database: { ...database, impronta: quadro.improntaDatabase } },
    });
  })
  .get("/ready", async (c) => {
    c.header("Cache-Control", "no-store");
    const database = await checkDatabase();
    return c.json(
      { ready: database.status === "ok", checks: { database } },
      database.status === "ok" ? 200 : 503,
    );
  });

export default app;
