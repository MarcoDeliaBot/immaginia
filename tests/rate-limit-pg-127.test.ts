import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { createPostgresRateLimitStore, type EseguiSql } from "../src/lib/rate-limit-store-pg";
import { consumeRateLimitCondiviso } from "../src/lib/rate-limit-condiviso";

// ─────────────────────────────────────────────────────────────────────────────
// IL FRENO CONDIVISO, TRANCHE 0 (voce 10, incarico 127)
//
// ⚠️ LE PROVE DI CONCORRENZA VERA (due store, venti `Promise.all`) NON SONO
// ESEGUITE: il banco PostgreSQL locale (`pg125`) oggi non parte — immagini
// podman assenti, il rito non scarica — ed è l'arresto 1 della lettera,
// dichiarato in ricevuta. Restano in fondo al file, pronte, con lo stampo di
// `e2e/test-tre-corse-pg.ts`. Quello che qui si prova SENZA database:
//  · il contratto ASINCRONO e la decisione presa dalle righe tornate;
//  · l'ISTRUZIONE SOLA (`INSERT … ON CONFLICT … RETURNING`, niente select-then-
//    update — la corsa che le tre corse hanno curato);
//  · il RIPIEGO: database che lancia → decisione dalla memoria + riga di log;
//  · la SCELTA: variabile assente = memoria = comportamento di oggi, e lo
//    store Postgres non viene nemmeno creato (spia).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));

/** Il testo di una query drizzle, parametri compresi (stesso scavatore di contatti-quota.mock-test.ts). */
const testoSql = (q: unknown): string => {
  const parti: string[] = [];
  const visita = (v: unknown, profonda = 0): void => {
    if (v == null || profonda > 8) return;
    if (typeof v === "string") return void parti.push(v);
    if (typeof v === "number" || typeof v === "boolean" || v instanceof Date)
      return void parti.push(String((v as Date).toISOString?.() ?? v));
    if (Array.isArray(v)) return void v.forEach((x) => visita(x, profonda + 1));
    if (typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (Array.isArray(o.queryChunks)) o.queryChunks.forEach((x) => visita(x, profonda + 1));
      else if (o.value !== undefined) visita(o.value, profonda + 1);
    }
  };
  visita(q);
  return parti.join(" ").replace(/\s+/g, " ").trim();
};

/** Un esecutore finto: registra le istruzioni e risponde con un contatore. */
const eseguiFinto = (conteggioDaTornare: number, storico: string[]): EseguiSql => async (istruzione) => {
  storico.push(testoSql(istruzione));
  return { rows: [{ conteggio: conteggioDaTornare, finestra_inizio: new Date().toISOString() }] };
};

describe("lo store Postgres (tranche 0)", () => {
  test("consume è UNA istruzione: INSERT con ON CONFLICT e RETURNING, niente select-then-update", async () => {
    const storico: string[] = [];
    const store = createPostgresRateLimitStore(eseguiFinto(1, storico), { governato: async () => false });
    await store.consume("chiave", 5, 60_000);
    const istruzioni = storico.filter((t) => !t.includes("CREATE TABLE"));
    assert.equal(istruzioni.length, 1, `consume non è una sola istruzione: ${istruzioni.length}`);
    assert.match(istruzioni[0], /ON CONFLICT/, "manca l'upsert: senza, due richieste leggerebbero lo stesso numero");
    assert.match(istruzioni[0], /RETURNING/, "manca il RETURNING: il conteggio verrebbe letto in un secondo tempo");
    assert.ok(!istruzioni[0].includes("SELECT"), "c'è un SELECT separato: è la corsa delle tre corse");
  });

  test("la decisione arriva dalle righe: permesso sotto tetto, negato sopra", async () => {
    const permesso = await createPostgresRateLimitStore(eseguiFinto(3, []), { governato: async () => false }).consume("k", 5, 60_000);
    assert.deepEqual(permesso, { allowed: true, remaining: 2, retryAfter: permesso.retryAfter });
    const negato = await createPostgresRateLimitStore(eseguiFinto(6, []), { governato: async () => false }).consume("k", 5, 60_000);
    assert.equal(negato.allowed, false);
    assert.equal(negato.remaining, 0);
    assert.ok(negato.retryAfter >= 1);
  });

  test("la tabella si dichiara una volta sola per processo, alla prima chiamata", async () => {
    const storico: string[] = [];
    const store = createPostgresRateLimitStore(eseguiFinto(1, storico), { governato: async () => false });
    await store.consume("a", 5, 60_000);
    await store.consume("b", 5, 60_000);
    assert.equal(storico.filter((t) => t.includes("CREATE TABLE")).length, 1);
  });
});

describe("il freno condiviso: la scelta e il ripiego", () => {
  test("variabile assente = memoria = oggi: lo store Postgres non viene nemmeno creato", async () => {
    delete process.env.RATE_LIMIT_STORE;
    let bancoToccato = false;
    const prima = await consumeRateLimitCondiviso("prova:assente", 1, 60_000, async () => {
      bancoToccato = true;
      throw new Error("il banco non va toccato in memoria");
    });
    assert.equal(prima.allowed, true);
    const seconda = await consumeRateLimitCondiviso("prova:assente", 1, 60_000, async () => {
      bancoToccato = true;
      throw new Error("il banco non va toccato in memoria");
    });
    assert.equal(seconda.allowed, false, "il freno in memoria deve bloccare alla soglia, com'è oggi");
    assert.equal(bancoToccato, false, "la spia: in modalità memoria il database non si apre");
  });

  test("il database che lancia → decisione dalla memoria, con una riga di log", async () => {
    process.env.RATE_LIMIT_STORE = "postgres";
    try {
      const errori: string[] = [];
      const consoleError = console.error;
      console.error = (m: unknown) => { errori.push(String(m)); };
      try {
            const prima = await consumeRateLimitCondiviso("prova:giù", 1, 60_000, async () => {
          throw new Error("connection refused");
        });
        assert.equal(prima.allowed, true, "il database giù non deve negare nessuno");
        assert.ok(
          errori.some((m) => m.includes("torna in memoria")),
          `manca la riga di log del ripiego: ${errori.join(" | ")}`,
        );
      } finally {
        console.error = consoleError;
      }
    } finally {
      delete process.env.RATE_LIMIT_STORE;
    }
  });
});

describe("le controprove di concorrenza su PostgreSQL vero — ARRESTO 1: NON ESEGUITE", { skip: "banco pg125 non avviabile da questa macchina (immagini podman assenti): dichiarato in ricevuta" }, () => {
  test("due store nello stesso processo su una chiave: 5 chiamate + 1 → la sesta è negata da qualunque store", async () => {
    // Stampo di e2e/test-tre-corse-pg.ts: banco pg125 acceso, uno schema pulito,
    // due createPostgresRateLimitStore sullo stesso db («due istanze»), chiave
    // comune, limite 5: le prime cinque passano a qualunque store siano arrivate,
    // la sesta è negata. È il punto della voce 10: il conteggio non sta
    // nell'istanza.
    assert.fail("eseguire col banco acceso — vedi il skip e la ricevuta");
  });

  test("venti Promise.all con limite 10: esattamente dieci permesse", async () => {
    // La controprova dell'istruzione sola: con SELECT-then-UPDATE le venti
    // leggerebbero lo stesso conteggio e passerebbero in venti. Sostituisci
    // l'upsert nel store, rilancia questa prova: deve arrossire — e resta rossa
    // finché l'upsert non torna.
    assert.fail("eseguire col banco acceso — la rottura richiede il banco");
  });
});
