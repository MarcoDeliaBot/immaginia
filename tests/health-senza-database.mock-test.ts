// ─────────────────────────────────────────────────────────────────────────────
// «SEI VIVO?» NON DEVE COSTARE UNA QUERY (23/8).
//
// ── CHE COSA MISURA QUESTA PROVA ──
// Una cosa sola, e si conta: **quante volte `/api/health` interroga il
// database**. Non la forma della risposta, non un `PASS` di cortesia — il
// numero di `db.execute` partiti dal processo.
//
//   · `GET /api/health`      → devono essere **ZERO**.
//   · `GET /api/health?db=1` → deve essere **UNA**.
//   · `GET /api/health/ready` → deve essere **UNA** (la prontezza senza query
//                               direbbe sempre di si', e sarebbe peggio di niente).
//
// ── ⚠️ IL CONTROLLO POSITIVO, CHE E' LA META' CHE CONTA ──
// «Zero query» e' un'affermazione che una prova rotta produce gratis: se il
// contatore non fosse agganciato, o se l'app non venisse nemmeno caricata, il
// numero sarebbe zero lo stesso e questa prova sarebbe verde per il motivo
// sbagliato — la famiglia di difetti che questo progetto ha gia' pagato col
// proxy immagini (27/7). Per questo il caso `?db=1` non e' un extra: e' la
// dimostrazione che il contatore sa arrivare a uno. Zero ha un significato solo
// accanto a un uno misurato nella stessa corsa.
//
// ── CONTROPROVA ESEGUITA SUL CODICE VECCHIO ──
// Rimesso `health.ts` alla versione di `e66b997b` (`git stash`) e rilanciata
// questa prova: il caso «la chiamata normale non tocca il database» e' stato
// visto **ROSSO**, con `1 !== 0`. I numeri stanno nel rapporto del 23/8.
//
// ── PERCHE' UN FINTO DATABASE E NON QUELLO VERO ──
// Su questo clone `DATABASE_URL` non punta a Neon (nota in `CLAUDE.md`, 7/8), e
// interrogare la produzione per misurare quanto la si interroga sarebbe
// comico oltre che costoso: il traffico che si vuole contare e' proprio quello.
// Il codice sotto esame resta quello di produzione — l'app Hono vera, montata
// come la monta Next.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);
const HEALTH = pathToFileURL(f("src/app/api/[[...route]]/health.ts")).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
  reset: () => void;
};

/** Ogni query che parte finisce qui. E' l'unica misura di questo file. */
const query: string[] = [];

const testoSql = (q: unknown): string => {
  const parti: string[] = [];
  const visita = (v: unknown, prof = 0): void => {
    if (v == null || prof > 8) return;
    if (typeof v === "string") return void parti.push(v);
    if (Array.isArray(v)) return void v.forEach((x) => visita(x, prof + 1));
    if (typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (Array.isArray(o.queryChunks)) o.queryChunks.forEach((x) => visita(x, prof + 1));
      else if (o.value !== undefined) visita(o.value, prof + 1);
    }
  };
  visita(q);
  return parti.join(" ").replace(/\s+/g, " ").trim();
};

const db = {
  execute: async (q: unknown) => {
    query.push(testoSql(q));
    return { rows: [{ ok: 1 }] };
  },
};

M.module(f("src/db/drizzle.ts"), { namedExports: { db } });

// ⚠️ L'impronta e lo `stato` dipendono da queste due, quindi vanno messe PRIMA
// dell'import dell'app: `quadroEsecuzione()` le legge a ogni richiesta, ma una
// connessione assente darebbe `impronta: null` e la prova sull'impronta
// direbbe «c'e'» guardando un buco.
process.env.DATABASE_URL ??= "postgresql://finto:finto@db.esempio.test/immaginia";

type App = { request: (...a: unknown[]) => Promise<Response> };
let app: App | null = null;

/**
 * ⚠️ Non a livello di modulo: `tsx` compila queste prove in CommonJS e un
 * `await` di primo livello non si trasforma. Una volta sola, e il contatore si
 * azzera a ogni caso.
 */
const caricaApp = async (): Promise<App> => {
  if (!app) app = ((await import(HEALTH)) as { default: App }).default;
  query.length = 0;
  return app;
};

test("la chiamata normale a /api/health non tocca il database", async () => {
  const app = await caricaApp();
  const risposta = await app.request("/");
  const corpo = (await risposta.json()) as Record<string, any>;

  assert.equal(risposta.status, 200);
  assert.deepEqual(
    query,
    [],
    `nessuna query doveva partire, ne sono partite ${query.length}: ${query.join(" | ")}`,
  );
  // E lo dice, invece di fingere un `ok` che non ha misurato.
  assert.equal(corpo.checks.database.status, "non-verificato");
  assert.equal(corpo.checks.database.comeVerificare, "/api/health?db=1");
  // Il SERVIZIO pero' e' vivo, e questa e' la risposta a chi ha chiesto.
  assert.equal(corpo.status, "ok");
});

test("CONTROLLO POSITIVO — con ?db=1 la query parte davvero", async () => {
  const app = await caricaApp();
  const risposta = await app.request("/?db=1");
  const corpo = (await risposta.json()) as Record<string, any>;

  assert.equal(risposta.status, 200);
  assert.equal(query.length, 1, `una query e una sola: ne sono partite ${query.length}`);
  assert.match(query[0], /SELECT 1/i);
  assert.equal(corpo.checks.database.status, "ok");
  assert.equal(typeof corpo.checks.database.latencyMs, "number");
});

test("/api/health/ready interroga sempre: e' il senso della prontezza", async () => {
  const app = await caricaApp();
  const risposta = await app.request("/ready");
  const corpo = (await risposta.json()) as Record<string, any>;

  assert.equal(risposta.status, 200);
  assert.equal(corpo.ready, true);
  assert.equal(query.length, 1, `la prontezza deve misurare: query partite ${query.length}`);
});

test("cio' che il salvagente della pubblicazione legge non e' cambiato", async () => {
  // `scripts/local-linux/verifica-deploy.mjs` chiama `/api/health` SENZA
  // parametri e legge `revision`. Se questa prova diventa rossa, la
  // pubblicazione non sa piu' dire se il sito serve il commit giusto — che e'
  // il cancello aggiunto il 23/8 dopo la spinta persa fra GitHub e Vercel.
  process.env.VERCEL_GIT_COMMIT_SHA = "486a676ae64f1122334455";
  const app = await caricaApp();
  const corpo = (await (await app.request("/")).json()) as Record<string, any>;

  assert.equal(corpo.revision, "486a676ae64f", "revision resta lo SHA corto a 12");
  assert.equal(query.length, 0, "e per dirlo non serve nessuna query");
  delete process.env.VERCEL_GIT_COMMIT_SHA;
});

test("l'impronta del database sopravvive alla chiamata che non interroga", async () => {
  // E' cio' che `e2e/smoke-cartello-prova.mjs` confronta fra sito di prova e
  // produzione. Nasce da uno SHA-256 dell'host, non da una query: per questo
  // continua a esserci anche adesso.
  const app = await caricaApp();
  const corpo = (await (await app.request("/")).json()) as Record<string, any>;

  assert.ok("impronta" in corpo.checks.database, "l'impronta e' ancora nella risposta");
  assert.match(String(corpo.checks.database.impronta), /^[0-9a-f]{8}$/);
  assert.equal(query.length, 0);
});

test("solo un si' esplicito accende la query", async () => {
  const app = await caricaApp();
  // Le forme che accendono.
  for (const valore of ["1", "true", "si", "yes", "TRUE", " 1 "]) {
    query.length = 0;
    await app.request(`/?db=${encodeURIComponent(valore)}`);
    assert.equal(query.length, 1, `«${valore}» doveva accendere la query`);
  }
  // E le forme che NON accendono: il caso prudente e' quello che non spende.
  for (const valore of ["", "0", "false", "no", "boh", "2"]) {
    query.length = 0;
    await app.request(`/?db=${encodeURIComponent(valore)}`);
    assert.equal(query.length, 0, `«${valore}» NON doveva accendere la query`);
  }
});
