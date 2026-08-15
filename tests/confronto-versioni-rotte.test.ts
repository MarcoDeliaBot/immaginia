import assert from "node:assert/strict";
import test from "node:test";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { Hono } from "hono";
import { drizzle as drizzleProxy } from "drizzle-orm/pg-proxy";

import { creaApp } from "@/app/api/[[...route]]/collaboration";

// ─────────────────────────────────────────────────────────────────────────────
// LE TRE ROTTE DELLA VOCE 41, CHIAMATE DAVVERO (audit di Marco, 15/8)
//
// ── PERCHE' ESISTE QUESTO FILE ──
// `tests/confronto-versioni.test.ts` prova il MOTORE: 42 prove sul confronto
// fra due disegni, e non tocca una riga di server. `e2e/smoke-confronto-versioni.mjs`
// prova la PAGINA, e intercetta `**/api/collaboration/**` rispondendo lui — e'
// la grafica misurata contro un finto scritto dalla prova stessa. Fra i due non
// restava niente che chiamasse le rotte vere: proprieta' del progetto, versione
// di un ALTRO progetto, 404 e forma esatta della risposta non erano provate da
// nessuno.
//
// ── CHE COSA E' VERO QUI DENTRO ──
// Vere: le rotte (importate da `collaboration.ts`), Hono, `verifyAuth`, gli
// `zValidator`, i tetti, e le query — che drizzle compila per davvero.
// Finti: la configurazione di Auth.js (un segreto locale, come fa gia'
// `tests/scollega-429.test.ts`) e il **trasporto** verso il database.
//
// ── ⚠️ PERCHE' UN `pg-proxy` E NON UN OGGETTO FINTO SCRITTO A MANO ──
// Un doppio scritto a mano riceve un albero SQL opaco e risponde cio' che gli
// hai insegnato: proverebbe se stesso. `drizzle-orm/pg-proxy` e' un driver
// drizzle VERO — la query viene compilata dallo stesso dialetto della
// produzione — e consegna al mio callback **l'SQL parametrizzato e i suoi
// parametri**. Le risposte qui sotto si decidono leggendo quei parametri: se la
// rotta smettesse di filtrare per `projectId`, il banco non riceverebbe piu'
// quel parametro e la prova diventerebbe rossa. E' la differenza fra provare la
// rotta e provare il proprio finto.
//
// ⚠️ Resta un limite, e va detto: il trasporto non e' Postgres. Il filtro
// `and(eq(id), eq(projectId))` e' verificato sull'SQL compilato e sui suoi
// parametri, non sull'esecuzione di Postgres. Per quello serve un banco vero.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-voce-41-non-per-produzione";
const COOKIE = "authjs.session-token";

const IO = "utente-41";
const ESTRANEO = "estraneo-41";
const MIO_PROGETTO = "prog-mio-41";
const ALTRO_PROGETTO = "prog-altro-41";
const MIA_VERSIONE = "ver-mia-41";
const VERSIONE_ALTRUI = "ver-altrui-41";

// ⚠️ DUE COSTANTI, NON UNA — E LA PRIMA STESURA AVEVA SBAGLIATO.
// Per un `timestamp` senza fuso drizzle rimappa con `value + "+0000"`: se il
// driver consegna gia' una stringa ISO col `Z`, ne esce una data NON VALIDA, e
// `JSON.stringify` la scrive `null`. Il verde sarebbe arrivato lo stesso su
// tutto il resto, e la data sarebbe uscita vuota in produzione senza che
// nessuna prova lo dicesse. Il banco deve consegnare cio' che consegna
// Postgres: niente `T`, niente `Z`.
const QUANDO_DAL_DB = "2026-08-14 09:00:00";
/** E cio' che l'API ne fa uscire, una volta serializzata in JSON. */
const QUANDO_IN_JSON = "2026-08-14T09:00:00.000Z";

// ── IL BANCO ─────────────────────────────────────────────────────────────────

type Chiamata = { sql: string; params: readonly unknown[] };

/** Le righe che il finto database possiede. Nient'altro esiste. */
const PROGETTI = [
  { id: MIO_PROGETTO, userId: IO, name: "Il mio progetto", json: "{\"objects\":[]}", width: 400, height: 300, thumbnailUrl: "https://esempio.invalid/t.png" },
  { id: ALTRO_PROGETTO, userId: ESTRANEO, name: "Progetto altrui", json: "{\"objects\":[]}", width: 400, height: 300, thumbnailUrl: null },
];
const VERSIONI = [
  { id: MIA_VERSIONE, projectId: MIO_PROGETTO, name: "Prima della copertina", json: "{\"v\":2,\"pages\":[]}", width: 400, height: 300, thumbnailUrl: null, createdAt: QUANDO_DAL_DB },
  { id: VERSIONE_ALTRUI, projectId: ALTRO_PROGETTO, name: "Versione di un altro", json: "{\"v\":2,\"pages\":[]}", width: 400, height: 300, thumbnailUrl: null, createdAt: QUANDO_DAL_DB },
];

/**
 * ⚠️ `pg-proxy` consegna righe POSIZIONALI, non oggetti: e' il database che
 * decide l'ordine leggendo la propria `select`. La prima stesura restituiva
 * oggetti e drizzle li mappava a `{}` — le prove sulla proprieta' passavano
 * lo stesso, perche' `{}` e' vero, e solo quelle sulla forma esatta della
 * risposta se ne sono accorte. Un banco infedele produce verdi falsi: qui le
 * colonne si LEGGONO dall'SQL che drizzle ha compilato davvero.
 */
// ⚠️ Nessun flag `s`: il target di questo progetto non lo ammette (TS1501), e
// non serve — l'SQL che drizzle compila sta tutto su una riga.
const colonne = (sql: string): string[] => {
  const conReturning = /\breturning\s+(.+)$/i.exec(sql);
  const elenco = conReturning
    ? conReturning[1]
    : /\bselect\s+(.+?)\s+from\s/i.exec(sql)?.[1] ?? "";
  return elenco
    .split(",")
    .map((pezzo) => [...pezzo.matchAll(/"([^"]+)"/g)].at(-1)?.[1])
    .filter((nome): nome is string => typeof nome === "string");
};

/** La riga nell'ordine che la query ha chiesto: come farebbe Postgres. */
const posizionale = (sql: string, riga: Record<string, unknown>): unknown[] =>
  colonne(sql).map((nome) => riga[nome] ?? null);

/**
 * Un driver drizzle vero il cui trasporto sono io. Le risposte si decidono
 * SOLO dai parametri che la rotta ha davvero mandato: e' questo che rende la
 * prova una misura della rotta e non del banco.
 */
const banco = () => {
  const chiamate: Chiamata[] = [];
  const db = drizzleProxy(async (sql: string, params: unknown[]) => {
    chiamate.push({ sql, params: [...params] });

    const inserimento = /insert into "project_version" \(([^)]*)\) values/i.exec(sql);
    if (inserimento) {
      // Le colonne scritte, appaiate ai parametri nell'ordine in cui la
      // `values()` le ha emesse: la riga nasce da cio' che la rotta ha mandato.
      const scritte = [...inserimento[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      const nata: Record<string, unknown> = {};
      scritte.forEach((nome, i) => { nata[nome] = params[i]; });
      return { rows: [posizionale(sql, nata)] };
    }

    if (/update "project_version"/i.test(sql)) {
      const [nome, id, projectId] = params as [string, string, string];
      const riga = VERSIONI.find((v) => v.id === id && v.projectId === projectId);
      return { rows: riga ? [posizionale(sql, { ...riga, name: nome })] : [] };
    }

    if (/from "project_version"/i.test(sql)) {
      const [id, projectId] = params as [string, string];
      const riga = VERSIONI.find((v) => v.id === id && v.projectId === projectId);
      return { rows: riga ? [posizionale(sql, riga)] : [] };
    }

    if (/from "project"/i.test(sql)) {
      const [id, userId] = params as [string, string];
      const riga = PROGETTI.find((p) => p.id === id && p.userId === userId);
      return { rows: riga ? [posizionale(sql, riga)] : [] };
    }

    return { rows: [] };
  });

  const app = new Hono()
    .use(
      "*",
      initAuthConfig(() => ({
        secret: SEGRETO,
        providers: [],
        session: { strategy: "jwt" as const },
      })),
    )
    .route("/collaboration", creaApp({ db, ensureTables: async () => {} }));

  return { app, chiamate };
};

const cookieDiSessione = async (chi: string) => {
  const token = await encode({
    token: { sub: chi, id: chi },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

const via = {
  crea: (p: string) => `/collaboration/projects/${p}/versions`,
  rinomina: (p: string, v: string) => `/collaboration/projects/${p}/versions/${v}`,
  contenuto: (p: string, v: string) => `/collaboration/projects/${p}/versions/${v}/content`,
};

const chiama = (
  app: Hono,
  percorso: string,
  metodo: string,
  { cookie = "", ip = "203.0.113.41", corpo }: { cookie?: string; ip?: string; corpo?: unknown } = {},
) =>
  app.request(percorso, {
    method: metodo,
    headers: {
      cookie,
      "x-forwarded-for": ip,
      host: "localhost",
      ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });

const scritture = (chiamate: readonly Chiamata[]) =>
  chiamate.filter((c) => /^\s*(insert|update|delete)/i.test(c.sql));

// ── CONTROLLI POSITIVI ───────────────────────────────────────────────────────

test("CONTROLLO POSITIVO: le tre rotte sono montate e pretendono una sessione", async () => {
  // Se una di queste fosse 404, l'applicazione di prova non starebbe montando
  // le rotte vere e tutto il resto del file non misurerebbe niente.
  const { app, chiamate } = banco();
  for (const [percorso, metodo, corpo] of [
    [via.crea(MIO_PROGETTO), "POST", { name: "x" }],
    [via.rinomina(MIO_PROGETTO, MIA_VERSIONE), "PATCH", { name: "x" }],
    [via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", undefined],
  ] as const) {
    const r = await chiama(app, percorso, metodo, { corpo });
    assert.equal(r.status, 401, `${metodo} ${percorso} senza cookie: 401, non 404`);
  }
  assert.equal(chiamate.length, 0, "⚠️ senza sessione il database non viene MAI interrogato");
});

test("CONTROLLO POSITIVO: il banco risponde, quindi un rosso piu' sotto e' della rotta", async () => {
  const { app, chiamate } = banco();
  const r = await chiama(app, via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  assert.equal(r.status, 200, "il caso felice funziona");
  assert.ok(chiamate.length >= 2, "e sono passate almeno due query: proprieta' e versione");
});

// ── PROPRIETA' DEL PROGETTO ──────────────────────────────────────────────────

test("il progetto di un altro non si legge, non si versiona e non si rinomina", async () => {
  for (const [percorso, metodo, corpo] of [
    [via.crea(ALTRO_PROGETTO), "POST", { name: "provo a entrare" }],
    [via.rinomina(ALTRO_PROGETTO, VERSIONE_ALTRUI), "PATCH", { name: "provo a entrare" }],
    [via.contenuto(ALTRO_PROGETTO, VERSIONE_ALTRUI), "GET", undefined],
  ] as const) {
    const { app, chiamate } = banco();
    const r = await chiama(app, percorso, metodo, { cookie: await cookieDiSessione(IO), corpo });
    assert.equal(r.status, 404, `${metodo} su un progetto altrui: 404`);
    assert.deepEqual(await r.json(), { error: "not-found" }, "e non dice che il progetto esiste");
    // ⚠️ Il rifiuto deve arrivare PRIMA della versione: se la rotta leggesse
    // comunque la riga, il contenuto di un estraneo sarebbe gia' stato tirato
    // fuori dal database anche senza spedirlo.
    assert.equal(
      chiamate.filter((c) => /project_version/i.test(c.sql)).length,
      0,
      "la versione non viene nemmeno cercata",
    );
    assert.deepEqual(scritture(chiamate), [], "e non si scrive niente");
  }
});

test("⚠️ la proprieta' si chiede col MIO id, non con quello scritto nella richiesta", async () => {
  const { app, chiamate } = banco();
  await chiama(app, via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  const proprieta = chiamate.find((c) => /from "project"/i.test(c.sql));
  assert.ok(proprieta, "la query sulla proprieta' esiste");
  assert.ok(proprieta.params.includes(IO), "porta l'id della sessione");
  assert.ok(proprieta.params.includes(MIO_PROGETTO), "e quello del progetto");
});

// ── LA VERSIONE APPARTIENE AL PROGETTO ───────────────────────────────────────

test("⚠️ una versione di un ALTRO progetto non si legge, anche se i due id esistono", async () => {
  // E' il caso che un filtro solo su `id` lascerebbe passare: il progetto e'
  // mio, la versione esiste — ma e' di un altro progetto.
  const { app, chiamate } = banco();
  const r = await chiama(app, via.contenuto(MIO_PROGETTO, VERSIONE_ALTRUI), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  assert.equal(r.status, 404);
  assert.deepEqual(await r.json(), { error: "not-found" });
  const lettura = chiamate.find((c) => /from "project_version"/i.test(c.sql));
  assert.ok(lettura, "la versione e' stata cercata");
  assert.deepEqual(
    [...lettura.params].slice(0, 2),
    [VERSIONE_ALTRUI, MIO_PROGETTO],
    "⚠️ la ricerca porta ENTRAMBI: id della versione e id del progetto",
  );
});

test("⚠️ e non si rinomina la versione di un altro progetto", async () => {
  const { app, chiamate } = banco();
  const r = await chiama(app, via.rinomina(MIO_PROGETTO, VERSIONE_ALTRUI), "PATCH", {
    cookie: await cookieDiSessione(IO),
    corpo: { name: "me la prendo" },
  });
  assert.equal(r.status, 404);
  const scrittura = chiamate.find((c) => /update "project_version"/i.test(c.sql));
  assert.ok(scrittura, "la `update` e' partita");
  assert.deepEqual(
    [...scrittura.params].slice(0, 3),
    ["me la prendo", VERSIONE_ALTRUI, MIO_PROGETTO],
    "⚠️ e il suo `where` porta id della versione E id del progetto: non ha toccato nessuna riga",
  );
});

test("una versione che non esiste e' 404, e un progetto che non esiste pure", async () => {
  const { app } = banco();
  const cookie = await cookieDiSessione(IO);
  const versione = await chiama(app, via.contenuto(MIO_PROGETTO, "ver-che-non-ce"), "GET", { cookie });
  assert.equal(versione.status, 404);
  const progetto = await chiama(app, via.contenuto("prog-che-non-ce", MIA_VERSIONE), "GET", { cookie });
  assert.equal(progetto.status, 404);
});

// ── LA FORMA ESATTA DELLA RISPOSTA ───────────────────────────────────────────

test("il contenuto torna con i sei campi esatti: niente `userId`, niente `thumbnailUrl`", async () => {
  // ⚠️ `select()` nudo porterebbe via anche `userId` e `thumbnailUrl`. Al
  // confronto non servono, e nessuno si accorgerebbe di averli spediti.
  const { app } = banco();
  const r = await chiama(app, via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), {
    data: {
      id: MIA_VERSIONE,
      name: "Prima della copertina",
      json: "{\"v\":2,\"pages\":[]}",
      width: 400,
      height: 300,
      createdAt: QUANDO_IN_JSON,
    },
  });
});

test("una versione salvata a mano nasce 201, col nome ricevuto e SENZA il disegno", async () => {
  // Il disegno non torna indietro: il client l'ha appena mandato lui, e
  // rispedirlo raddoppierebbe il traffico della scrittura piu' pesante.
  const { app } = banco();
  const r = await chiama(app, via.crea(MIO_PROGETTO), "POST", {
    cookie: await cookieDiSessione(IO),
    corpo: { name: "Prima di rifare la copertina" },
  });
  assert.equal(r.status, 201);
  const { data } = await r.json() as { data: Record<string, unknown> };
  // ⚠️ L'insieme ESATTO dei campi: se `json` comparisse qui, la scrittura piu'
  // pesante del modulo rispedirebbe indietro il disegno appena ricevuto.
  assert.deepEqual(
    Object.keys(data).sort(),
    ["createdAt", "height", "id", "name", "thumbnailUrl", "width"],
    "ne' `json` ne' `userId` tornano indietro",
  );
  assert.equal(data.name, "Prima di rifare la copertina", "il nome e' quello mandato");
  assert.equal(typeof data.id, "string");
  assert.ok(String(data.id).length > 0, "l'id c'e'");
  assert.equal(data.width, 400);
  assert.equal(data.height, 300);
});

test("la rinomina torna 200 col nome nuovo, e NON tocca il disegno", async () => {
  const { app, chiamate } = banco();
  const r = await chiama(app, via.rinomina(MIO_PROGETTO, MIA_VERSIONE), "PATCH", {
    cookie: await cookieDiSessione(IO),
    corpo: { name: "Copertina approvata" },
  });
  assert.equal(r.status, 200);
  const corpo = await r.json() as { data: { name: string; id: string } };
  assert.equal(corpo.data.name, "Copertina approvata");
  assert.equal(corpo.data.id, MIA_VERSIONE);
  const scrittura = chiamate.find((c) => /update "project_version"/i.test(c.sql));
  assert.ok(scrittura);
  assert.doesNotMatch(scrittura.sql, /"json"\s*=/, "⚠️ la `set` non tocca `json`: rinominare non e' riscrivere");
});

// ── GUARDARE NON SCRIVE ──────────────────────────────────────────────────────

test("⚠️ leggere il contenuto non scrive NIENTE: e' la promessa della voce", async () => {
  const { app, chiamate } = banco();
  await chiama(app, via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  assert.deepEqual(
    scritture(chiamate).map((c) => c.sql),
    [],
    "nessuna insert, nessuna update, nessuna delete",
  );
});

// ── L'ARTEFATTO SQL ──────────────────────────────────────────────────────────

test("⚠️ le query sono PARAMETRIZZATE: gli id viaggiano nei parametri, non nel testo", async () => {
  // Un id concatenato nel testo dell'SQL sarebbe un'iniezione in attesa. Qui si
  // guarda l'SQL che drizzle ha compilato davvero, non il sorgente.
  const { app, chiamate } = banco();
  await chiama(app, via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  for (const c of chiamate) {
    assert.doesNotMatch(c.sql, new RegExp(MIO_PROGETTO), `nessun id nel testo: ${c.sql}`);
    assert.doesNotMatch(c.sql, new RegExp(MIA_VERSIONE), `nessun id nel testo: ${c.sql}`);
    assert.match(c.sql, /\$\d/, "e i segnaposto ci sono");
  }
});

test("⚠️ la lettura della versione e' circoscritta a `id` E `projectId`, nell'SQL compilato", async () => {
  const { app, chiamate } = banco();
  await chiama(app, via.contenuto(MIO_PROGETTO, MIA_VERSIONE), "GET", {
    cookie: await cookieDiSessione(IO),
  });
  const lettura = chiamate.find((c) => /from "project_version"/i.test(c.sql));
  assert.ok(lettura, "la lettura esiste");
  assert.match(lettura.sql, /"project_version"\."id"\s*=\s*\$\d/, "circoscritta per id");
  assert.match(lettura.sql, /"project_version"\."projectId"\s*=\s*\$\d/, "e per progetto");
  assert.match(lettura.sql, /\band\b/i, "e le due condizioni stanno insieme");
  assert.deepEqual([...lettura.params].slice(0, 2), [MIA_VERSIONE, MIO_PROGETTO]);
});
