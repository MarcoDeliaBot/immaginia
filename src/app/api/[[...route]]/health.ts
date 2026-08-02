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

const app = new Hono()
  .get("/", async (c) => {
    c.header("Cache-Control", "no-store");
    const database = await checkDatabase();
    // ── AMBIENTE E IMPRONTA (2/8, sito di prova gemello) ──
    // La domanda che serve a chi accende un gemello e' una sola: «questa copia
    // parla al database vero?». Si risponde confrontando due impronte con due
    // `curl`, invece di aprire due pannelli e fidarsi. L'impronta e' otto
    // caratteri di SHA-256 del solo host: dice «uguale» o «diverso» e non
    // serve a nient'altro.
    const quadro = quadroEsecuzione();
    return c.json({
      service: "immaginia",
      status: database.status === "ok" ? "ok" : "degraded",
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
