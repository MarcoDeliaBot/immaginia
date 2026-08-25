// ─────────────────────────────────────────────────────────────────────────────
// LA CHIAVE PERSONALE NON REGALA PIÙ I POTERI DI AMMINISTRATORE (23/8).
//
// ── CHE COSA È SUCCESSO ──
// `POST /api/mcp/tokens` scriveva `scopes: JSON.stringify(API_TOKEN_SCOPES)`:
// tutti e nove gli ambiti, a chiunque avesse fatto il login. Cinque di quei
// nove — `tickets:read`, `tickets:draft`, `users:read`, `users:propose`,
// `moderation:propose` — aprono rotte che NON filtrano per proprietario:
// `GET /users` legge duecento account, `GET /tickets/:id` legge il testo
// integrale delle conversazioni di assistenza di chiunque. La catena completa
// era: mi iscrivo → mi creo una chiave → leggo l'anagrafica e i ticket di
// tutti. In `mcp.ts` non c'era nessun controllo di ruolo: l'ambito era l'unica
// guardia, e l'ambito veniva regalato.
//
// ── PERCHÉ QUESTO FILE ESISTE, VISTO CHE C'È GIÀ `ambiti-famiglie.test.ts` ──
// Quello prova gli ELENCHI: che le due famiglie coprano tutto, che
// `ambitiPerRuolo` restituisca la cosa giusta. Sono funzioni pure, e resterebbe
// verde anche se la rotta continuasse a ignorarle — cioè proprio nel caso che
// è successo davvero. Qui si guardano le ROTTE VERE: si chiama l'app Hono di
// `mcp.ts` con un token in mano e si legge il codice di stato che esce.
//
// ⚠️ CONTROPROVA ESEGUITA, ED È LA RAGIONE PER CUI IL FILE VALE QUALCOSA: sul
// codice del 22/8 (`git stash`) le prove «una chiave di un utente normale porta
// solo i quattro personali» e «403 sulle quattro rotte amministrative» sono
// state viste ROSSE — la prima perché la rotta salvava nove ambiti, la seconda
// perché le rotte rispondevano 200 e restituivano i dati. I numeri stanno nel
// rapporto del 23/8.
//
// ── IL BANCO DI PROVA ──
// Database e sessione sono finti, ma il codice sotto esame è quello di
// produzione: `authenticateApiToken` con la sua lettura del ruolo, `bearerError`
// e le rotte come sono montate. Il token che si presenta porta **tutti e nove**
// gli ambiti congelati nella sua riga — è il caso peggiore, ed è anche quello
// vero: le chiavi emesse prima del 23/8 li portano davvero.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);
const MCP = pathToFileURL(f("src/app/api/[[...route]]/mcp.ts")).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
  reset: () => void;
};

/** Il testo di una query drizzle, parametri compresi (come in `contatti-quota`). */
const testoSql = (q: unknown): string => {
  const parti: string[] = [];
  const visita = (v: unknown, prof = 0): void => {
    if (v == null || prof > 8) return;
    if (typeof v === "string") return void parti.push(v);
    if (typeof v === "number") return void parti.push(String(v));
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

const TOKEN = `img_pat_${"a".repeat(43)}`;
const TUTTI_E_NOVE = [
  "projects:read",
  "projects:write",
  "commands:write",
  "assets:write",
  "tickets:read",
  "tickets:draft",
  "users:read",
  "users:propose",
  "moderation:propose",
];

interface Stato {
  /** Il ruolo che il finto database attribuisce a chi possiede il token. */
  ruolo: string | null;
  /** Gli ambiti congelati nella riga del token che si presenta. */
  ambitiDelToken: string[];
  /** Chi è entrato dalla sessione web, o `null` per l'anonimo. */
  sessione: string | null;
  /** Le righe scritte da un eventuale INSERT: si legge cosa è stato salvato. */
  inserite: Record<string, unknown>[];
}

// ⚠️ LO STATO È UNO SOLO E I FINTI LO LEGGONO OGNI VOLTA, e non è pigrizia.
// Il primo tentativo montava un finto database NUOVO per ogni caso: non
// funziona, e il modo in cui non funziona è istruttivo. `ruolo-utente.ts`
// cattura il suo `db` al momento dell'import e resta in cache per tutta la
// corsa, quindi dal secondo caso in poi leggeva il database del PRIMO — e ogni
// amministratore si vedeva rispondere 403 con la riparazione giusta sotto.
// Un banco di prova che mente in questa direzione è quello che fa perdere le
// ore: dice rosso su codice sano.
const stato: Stato = {
  ruolo: null,
  ambitiDelToken: [],
  sessione: null,
  inserite: [],
};

const catena = () => {
  const locale: { limitata: boolean; valori?: Record<string, unknown> } = {
    limitata: false,
  };
  const risultato = (): unknown[] => {
    // `risolviPat` cerca la riga del token con `.limit(1)`; il conteggio dei
    // token attivi in `POST /tokens` non usa `limit`. È l'unico modo di
    // distinguerli senza leggere il WHERE, e serve che il conteggio torni
    // vuoto — altrimenti si sbatte contro il tetto di cinque chiavi.
    if (locale.limitata) {
      return [
        {
          id: "tok-1",
          userId: "utente-1",
          scopes: JSON.stringify(stato.ambitiDelToken),
          expiresAt: new Date(Date.now() + 86_400_000),
        },
      ];
    }
    if (locale.valori) {
      stato.inserite.push(locale.valori);
      return [{ id: "tok-nuovo" }];
    }
    return [];
  };
  const o: Record<string, unknown> = {};
  for (const nome of ["from", "where", "orderBy", "set", "onConflictDoNothing"]) {
    o[nome] = () => o;
  }
  o.limit = () => {
    locale.limitata = true;
    return o;
  };
  o.values = (v: Record<string, unknown>) => {
    locale.valori = v;
    return o;
  };
  o.returning = () => o;
  o.then = (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) =>
    Promise.resolve(risultato()).then(ok, ko);
  o.catch = (ko: (e: unknown) => unknown) => Promise.resolve(risultato()).catch(ko);
  o.finally = (fn: () => void) => Promise.resolve(risultato()).finally(fn);
  return o;
};

const db = {
  select: () => catena(),
  insert: () => catena(),
  update: () => catena(),
  delete: () => catena(),
  execute: async (q: unknown) => {
    const testo = testoSql(q);
    // La lettura del ruolo di chi possiede il token: è la guardia nuova.
    if (/SELECT "role" FROM "user"/i.test(testo)) {
      return { rows: stato.ruolo === null ? [] : [{ role: stato.ruolo }] };
    }
    if (/FROM "ticket_message"/i.test(testo)) {
      return { rows: [{ id: "m1", fromAdmin: false, text: "segreto", bozza: false }] };
    }
    if (/FROM "ticket"/i.test(testo)) {
      return { rows: [{ id: "t1", subject: "una conversazione privata" }] };
    }
    if (/FROM "user"/i.test(testo)) {
      return { rows: [{ id: "u9", name: "Qualcuno", handle: "qualcuno", role: "user" }] };
    }
    return { rows: [] };
  },
};

M.module(f("src/db/drizzle.ts"), { namedExports: { db } });
M.module(f("src/db/ensure-product-tables.ts"), {
  namedExports: {
    ensureMcpTables: async () => {},
    ensureSupportTables: async () => {},
    ensureOauthTables: async () => {},
  },
});
M.module(f("src/lib/activity.ts"), { namedExports: { logActivity: () => {} } });
M.module(f("src/lib/server/proposte.ts"), {
  namedExports: { creaProposta: async () => ({ id: "p1", stato: "in-attesa" }) },
});
// La sessione web: `verifyAuth()` è un middleware, e qui ne mettiamo uno che
// dichiara chi è entrato. ⚠️ Si mocka lo SPECIFICATORE del pacchetto, non il
// file dentro `dist/`: quel percorso esiste in tre versioni (`.js`, `.cjs`,
// `.mjs`) e mockarne una sola lascia passare il modulo vero, che poi muore
// cercando `secret` nella configurazione di NextAuth — successo al primo giro.
// ⚠️ Si mocka il file che viene DAVVERO caricato, non lo specificatore: `tsx`
// compila queste prove in CommonJS, quindi `@hono/auth-js` si risolve su
// `dist/index.cjs`, e un mock registrato sul nome del pacchetto lascia passare
// il modulo vero — che poi muore cercando `secret` nella configurazione di
// NextAuth (500 al posto della rotta). `require.resolve` dice quale file è.
const AUTH_JS = require.resolve("@hono/auth-js");
M.module(AUTH_JS, {
  namedExports: {
    verifyAuth: () => async (c: any, next: () => Promise<void>) => {
      if (!stato.sessione) return c.json({ error: "Unauthorized" }, 401);
      c.set("authUser", { token: { id: stato.sessione } });
      await next();
    },
    getAuthUser: async () =>
      stato.sessione ? { token: { id: stato.sessione } } : null,
    initAuthConfig: () => async (_c: unknown, next: () => Promise<void>) => next(),
  },
});

type App = { request: (...a: unknown[]) => Promise<Response> };
let app: App | null = null;

/**
 * L'app di produzione, caricata alla prima richiesta. ⚠️ Non a livello di
 * modulo: `tsx` compila queste prove in CommonJS e un `await` di primo livello
 * non si trasforma («Top-level await is currently not supported with the "cjs"
 * output format»). Una volta sola comunque, perché i finti leggono `stato`.
 */
const caricaApp = async (): Promise<App> => {
  if (!app) app = ((await import(MCP)) as { default: App }).default;
  return app;
};

/** Prepara il banco per un caso e restituisce l'app di produzione. */
const conRuolo = async (opzioni: {
  ruolo: string | null;
  ambitiDelToken?: string[];
  sessione?: string | null;
}) => {
  stato.ruolo = opzioni.ruolo;
  stato.ambitiDelToken = opzioni.ambitiDelToken ?? TUTTI_E_NOVE;
  stato.sessione = opzioni.sessione === undefined ? "utente-1" : opzioni.sessione;
  stato.inserite = [];
  return caricaApp();
};

const conChiave = { headers: { Authorization: `Bearer ${TOKEN}` } };

/** Le quattro rotte che leggono o toccano le cose DEGLI ALTRI. */
const ROTTE_AMMINISTRATIVE: Array<[string, RequestInit]> = [
  ["/users", { method: "GET" }],
  ["/tickets", { method: "GET" }],
  ["/tickets/t1", { method: "GET" }],
  [
    "/moderazione/proposte",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        utente: "u9",
        azione: "limita",
        motivo: "una prova, non una moderazione vera",
      }),
    },
  ],
];

// ── 1) LA CHIAVE CHE NASCE ───────────────────────────────────────────────────

// ⚠️ VOCE 215 (24/8): il contratto cambia. Fino a ieri un utente normale
// poteva crearsi la chiave con i soli ambiti personali; ora l'endpoint e'
// chiuso ai non-amministratori e la chiave si gestisce dal pannello Admin.
// La prova del 23/8 (ambiti personali soltanto) resta viva nella variante
// admin piu' sotto, dove si verifica che un admin NON regali meno del dovuto.
test("⚠️ VOCE 215: un utente normale non entra piu' nella gestione chiavi", async () => {
  const app = await conRuolo({ ruolo: "user" });
  const crea = await app.request("/tokens", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "chiave di prova" }),
  });
  assert.equal(crea.status, 403, "la porta di servizio deve rispondere 403");
  assert.equal(stato.inserite.length, 0, "nessuna riga scritta");

  // La GET resta aperta: e' l'elenco delle PROPRIE chiavi (senza segreti), e
  // il ponte comandi dell'editor ci chiede se c'e' qualcosa da ascoltare.
  const elenca = await app.request("/tokens");
  assert.equal(elenca.status, 200);
  const revoca = await app.request("/tokens/abc", { method: "DELETE" });
  assert.equal(revoca.status, 403);
});

test("⚠️ VOCE 215, fail-closed: database illeggibile, niente chiavi", async () => {
  const app = await conRuolo({ ruolo: null });
  const risposta = await app.request("/tokens", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "chiave al buio" }),
  });
  assert.equal(risposta.status, 403, "ruolo illeggibile = non autorizzato, sempre");
  assert.equal(stato.inserite.length, 0);
});

test("una chiave creata da un amministratore li porta tutti e nove", async () => {
  const app = await conRuolo({ ruolo: "admin" });
  const risposta = await app.request("/tokens", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "chiave del pannello" }),
  });
  assert.equal(risposta.status, 200);
  const salvati = JSON.parse(String(stato.inserite[0]?.scopes)) as string[];
  assert.deepEqual([...salvati].sort(), [...TUTTI_E_NOVE].sort());
});

test("⚠️ VOCE 215: il superuser passa, e gli ambiti restano tutti e nove", async () => {
  const app = await conRuolo({ ruolo: "superuser" });
  const risposta = await app.request("/tokens", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "chiave del superuser" }),
  });
  assert.equal(risposta.status, 200);
  const salvati = JSON.parse(String(stato.inserite[0]?.scopes)) as string[];
  assert.deepEqual([...salvati].sort(), [...TUTTI_E_NOVE].sort());
});

// ── 2) LA CHIAVE CHE ESISTE GIÀ ──────────────────────────────────────────────
//
// ⚠️ È IL CASO CHE CONTA DI PIÙ, e non si ripara concedendo meglio: gli ambiti
// si CONGELANO nella riga del token alla creazione, quindi tutte le chiavi
// emesse prima del 23/8 continuano a portarsi dietro i cinque amministrativi.
// Se la guardia stesse solo nella concessione, quelle chiavi funzionerebbero
// ancora. Sta invece sulla porta d'ingresso, e qui si verifica.

for (const [rotta, opzioni] of ROTTE_AMMINISTRATIVE) {
  test(`403 su ${rotta} per una chiave di un utente normale, anche con l'ambito congelato`, async () => {
    const app = await conRuolo({ ruolo: "user" });
    const risposta = await app.request(rotta, {
      ...opzioni,
      headers: { ...(opzioni.headers as object), ...conChiave.headers },
    });
    assert.equal(
      risposta.status,
      403,
      `${rotta} ha risposto ${risposta.status}: i dati di altre persone sono usciti`,
    );
    const corpo = (await risposta.json()) as { error: string };
    assert.equal(corpo.error, "insufficient_role");
    // Il 403 dice PERCHÉ: un client che legge `insufficient_scope` andrebbe a
    // richiedere un ambito che ha già, e girerebbe in tondo.
    assert.match(
      risposta.headers.get("www-authenticate") ?? "",
      /insufficient_role/,
      "la sfida deve dire che manca il ruolo, non l'ambito",
    );
  });
}

for (const [rotta, opzioni] of ROTTE_AMMINISTRATIVE) {
  test(`una chiave di amministratore continua a funzionare su ${rotta}`, async () => {
    const app = await conRuolo({ ruolo: "admin" });
    const risposta = await app.request(rotta, {
      ...opzioni,
      headers: { ...(opzioni.headers as object), ...conChiave.headers },
    });
    assert.notEqual(
      risposta.status,
      403,
      `${rotta} ha chiuso fuori un amministratore: la riparazione ha rotto il pannello`,
    );
    assert.equal(risposta.status, 200, `${rotta} ha risposto ${risposta.status}`);
  });
}

test("e vale anche per il superuser, che è l'altro ruolo che apre il pannello", async () => {
  // ⚠️ È LA PROVA CHE LA CHIAVE DI MARCO NON PERDE NIENTE (23/8).
  // In produzione esiste «Codex Immaginia automation» (scade il 30 ott 2026),
  // che è sua e serve a un'automazione vera. Marco è superuser, e la sua chiave
  // porta i nove ambiti congelati dalla creazione: qui si riproduce esattamente
  // quel caso — nove ambiti nella riga, ruolo superuser — su TUTTE e quattro le
  // rotte amministrative. Se la riparazione le togliesse qualcosa, questa prova
  // sarebbe rossa prima che se ne accorga l'automazione.
  const app = await conRuolo({ ruolo: "superuser", ambitiDelToken: TUTTI_E_NOVE });
  for (const [rotta, opzioni] of ROTTE_AMMINISTRATIVE) {
    const risposta = await app.request(rotta, {
      ...opzioni,
      headers: { ...(opzioni.headers as object), ...conChiave.headers },
    });
    assert.equal(risposta.status, 200, `${rotta} ha risposto ${risposta.status} a un superuser`);
  }
  // E anche le personali, che sono quelle che l'automazione usa ogni giorno.
  for (const rotta of ["/projects"]) {
    const risposta = await app.request(rotta, conChiave);
    assert.notEqual(risposta.status, 403, rotta);
  }
});

// ── 3) QUELLO CHE LA RIPARAZIONE NON DEVE ROMPERE ────────────────────────────

test("⚠️ le rotte personali restano aperte a chiunque abbia la chiave: nessun ruolo richiesto", async () => {
  // È la metà che si dimentica. Una guardia troppo larga avrebbe chiuso fuori
  // dai PROPRI progetti chi non è amministratore — cioè quasi tutti — e il
  // sintomo sarebbe arrivato dai clienti, non dalle prove.
  const app = await conRuolo({ ruolo: "user" });
  const risposta = await app.request("/projects", conChiave);
  assert.notEqual(risposta.status, 403, "un utente normale non può leggere i SUOI progetti");
});

test("un ambito che la chiave non ha resta `insufficient_scope`, non diventa un problema di ruolo", async () => {
  // Le due risposte non si confondono: chi ha davvero l'ambito mancante deve
  // poter capire che gli serve una chiave nuova.
  const app = await conRuolo({
    ruolo: "admin",
    ambitiDelToken: ["projects:read"],
  });
  const risposta = await app.request("/users", conChiave);
  assert.equal(risposta.status, 403);
  assert.equal(((await risposta.json()) as { error: string }).error, "insufficient_scope");
});

test("senza chiave si resta a 401: la guardia del ruolo non scavalca quella del token", async () => {
  const app = await conRuolo({ ruolo: "admin" });
  const risposta = await app.request("/users");
  assert.equal(risposta.status, 401);
});

// ── 4) IL 403 DEVE USCIRE, NON DIVENTARE UN 500 ──────────────────────────────

test("⚠️ ogni sfida `WWW-Authenticate` sta dentro Latin1: una freccia varrebbe un 500", async () => {
  // Trovato dalla prova qui sopra, il 23/8, ed era vivo in produzione: la
  // descrizione del 403 diceva «Account → accesso MCP», e `Headers.set`
  // converte in ByteString — un carattere oltre 255 lancia un TypeError, cioè
  // la rotta che voleva rispondere 403 rispondeva 500. Dal browser non si vede:
  // ci si arriva solo con un token in mano e l'ambito sbagliato.
  const app = await conRuolo({ ruolo: "admin", ambitiDelToken: ["projects:read"] });
  const rifiuti: string[] = [];
  for (const [rotta, opzioni] of ROTTE_AMMINISTRATIVE) {
    const risposta = await app.request(rotta, {
      ...opzioni,
      headers: { ...(opzioni.headers as object), ...conChiave.headers },
    });
    assert.equal(risposta.status, 403, `${rotta} ha risposto ${risposta.status}`);
    rifiuti.push(risposta.headers.get("www-authenticate") ?? "");
  }
  // Anche la sfida senza token, che passa da un ramo diverso.
  rifiuti.push((await app.request("/users")).headers.get("www-authenticate") ?? "");

  for (const sfida of rifiuti) {
    assert.ok(sfida.length > 0, "una sfida vuota non aiuta nessun client");
    const fuori = [...sfida].filter((c) => c.codePointAt(0)! > 255);
    assert.deepEqual(
      fuori,
      [],
      `caratteri fuori Latin1 nell'header: ${fuori.join(" ")} — questo header fa lanciare Headers.set, e il 403 diventa 500`,
    );
  }
});
