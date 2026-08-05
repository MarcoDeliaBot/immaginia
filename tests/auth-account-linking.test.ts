import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import { chiaveErroreAuth } from "../src/features/auth/error-key";

// ─────────────────────────────────────────────────────────────────────────────
// IL COLLEGAMENTO DEGLI ACCOUNT OAUTH — MISURATO, NON SUPPOSTO (5/8).
//
// ── PERCHÉ ESISTE ──
// Il 5/8 Marco ha acceso Google e GitHub e ha subito trovato che entrando con
// Google, su un'email già registrata con password, si finiva su
// `/sign-in?error=OAuthAccountNotLinked` con scritto «Email o password non
// validi». La domanda che decideva tutto era una sola, e Marco ha chiesto
// esplicitamente di NON darla per buona: **Auth.js collega da solo l'account
// OAuth all'utente della sessione, quando il giro parte da una sessione
// autenticata?**
//
// Questo file risponde eseguendo `handleLoginOrRegister` — la funzione VERA di
// `@auth/core`, la stessa che gira in produzione al callback — con un adapter
// in memoria. Niente database, niente fixture da ripulire, nessun segreto
// OAuth: il giro con Google avviene PRIMA di questa funzione, e qui arriva già
// come profilo + account.
//
// ⚠️ **NON è un test end-to-end di OAuth, e non deve fingere di esserlo.**
// Verifica la logica di collegamento, che è la parte dove si sbaglia e dove si
// perde un account. Il giro vero con Google resta una prova manuale.
//
// ⚠️ **L'import è profondo dentro `@auth/core`, e la fragilità è voluta.** Se un
// aggiornamento cambiasse la logica di collegamento, questo file si rompe — che
// è esattamente quando vogliamo saperlo, invece di scoprirlo da un utente che
// si ritrova due account.
// ─────────────────────────────────────────────────────────────────────────────

type Riga = { provider: string; providerAccountId: string; userId: string };

const creaAdapter = (utenti: Array<Record<string, unknown>>, righe: Riga[] = []) => {
  const users = [...utenti];
  const accounts = [...righe];
  const chiamate: string[] = [];
  return {
    _users: users,
    _accounts: accounts,
    _chiamate: chiamate,
    async getUser(id: string) {
      chiamate.push("getUser");
      return users.find((u) => u.id === id) ?? null;
    },
    async getUserByEmail(email: string) {
      chiamate.push("getUserByEmail");
      return users.find((u) => u.email === email) ?? null;
    },
    async getUserByAccount({ provider, providerAccountId }: Omit<Riga, "userId">) {
      chiamate.push("getUserByAccount");
      const a = accounts.find(
        (x) => x.provider === provider && x.providerAccountId === providerAccountId,
      );
      return a ? (users.find((u) => u.id === a.userId) ?? null) : null;
    },
    async createUser(u: Record<string, unknown>) {
      chiamate.push("createUser");
      const nuovo = { ...u, id: `nuovo-${users.length + 1}` };
      users.push(nuovo);
      return nuovo;
    },
    async updateUser(u: Record<string, unknown>) {
      chiamate.push("updateUser");
      return u;
    },
    async linkAccount(a: Riga) {
      chiamate.push("linkAccount");
      // La chiave composta (provider, providerAccountId) è la primary key vera
      // dello schema Drizzle: riprodurla qui è ciò che rende significativo il
      // caso «stesso account su due utenti».
      if (accounts.some((x) => x.provider === a.provider && x.providerAccountId === a.providerAccountId)) {
        throw new Error("duplicate key value violates unique constraint");
      }
      accounts.push({ provider: a.provider, providerAccountId: a.providerAccountId, userId: a.userId });
      return a;
    },
    async createSession(s: Record<string, unknown>) {
      chiamate.push("createSession");
      return s;
    },
    async getSessionAndUser() {
      return null;
    },
    async deleteSession() {
      return null;
    },
  };
};

const SEGRETO = "test-locale-non-per-produzione";
const SALT = "authjs.session-token";
const ACCOUNT = {
  provider: "google",
  type: "oauth",
  providerAccountId: "google-1234567890",
  access_token: "finto",
};
const PROFILO = { email: "fixture@immaginia.test", name: "Fixture", image: null };

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ COME SI ARRIVA AL MODULO, E PERCHÉ È UN COMPROMESSO DICHIARATO
//
// La mappa `exports` di `@auth/core` non espone né `./lib/**` né
// `./package.json`: un import per nome fallisce con ERR_PACKAGE_PATH_NOT_EXPORTED.
// Si passa quindi da un percorso di file, che **aggira `exports` di proposito**.
//
// Questo rende il file un **test di CARATTERIZZAZIONE legato alla versione**:
// non descrive un contratto pubblico, descrive come si comporta *questa* copia
// di Auth.js. Due conseguenze, e sono gestite qui sotto invece che sperate:
//
//  1. **La posizione del pacchetto non è garantita.** Oggi npm lo issa alla
//     radice; con un'altra installazione (o un altro gestore) starebbe dentro
//     `next-auth/node_modules`. Si provano entrambe, e se non si trova si
//     FALLISCE con un messaggio che lo dice — **mai un salto silenzioso**: un
//     test che si auto-esclude smette di sorvegliare senza che nessuno lo sappia.
//  2. **La versione può cambiare sotto i piedi.** `next-auth` fissa `@auth/core`
//     a una versione esatta, ma un aggiornamento la sposta. La guardia più sotto
//     diventa rossa: è il momento in cui questa caratterizzazione va rifatta,
//     non ignorata.
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ ESATTA, NON `0.41.x`. La prima stesura accettava qualunque patch della
// stessa minor, e il ragionamento era sbagliato: questo file non verifica
// un'API pubblica — legge un file INTERNO (`lib/actions/callback/handle-login.js`),
// che nessun impegno di versione protegge. Una patch può riscriverlo senza che
// il numero minor cambi, e la caratterizzazione resterebbe verde descrivendo un
// comportamento che non c'è più. Un pin esatto costa un aggiornamento a mano a
// ogni bump: è precisamente il momento in cui va rimisurato.
const VERSIONE_CARATTERIZZATA = "0.41.3";

const radiceAuthCore = (): URL => {
  const candidate = [
    new URL("../node_modules/@auth/core/", import.meta.url),
    new URL("../node_modules/next-auth/node_modules/@auth/core/", import.meta.url),
  ];
  for (const c of candidate) {
    if (existsSync(new URL("package.json", c))) return c;
  }
  throw new Error(
    "@auth/core non trovato in nessuna delle posizioni note. Questo test è una " +
      "caratterizzazione che accede ai file interni del pacchetto: se la struttura " +
      "di node_modules è cambiata, va aggiornata la risoluzione qui sopra.",
  );
};

const versioneAuthCore = (): string =>
  JSON.parse(readFileSync(new URL("package.json", radiceAuthCore()), "utf8")).version;

const caricaAuth = async () => {
  const radice = radiceAuthCore();
  const login: any = await import(
    new URL("lib/actions/callback/handle-login.js", radice).href
  );
  const jwt: any = await import(new URL("jwt.js", radice).href);
  return { handleLogin: login.handleLoginOrRegister, encode: jwt.encode, decode: jwt.decode };
};

test("GUARDIA: la versione di @auth/core è quella su cui è scritta questa caratterizzazione", () => {
  const v = versioneAuthCore();
  assert.equal(
    v,
    VERSIONE_CARATTERIZZATA,
    `@auth/core è ${v}, questa caratterizzazione è scritta su ${VERSIONE_CARATTERIZZATA} esatta. ` +
      "Non è un difetto del prodotto: legge un file INTERNO del pacchetto, che nessun " +
      "impegno di versione protegge — anche una patch può riscriverlo. Il comportamento " +
      "di collegamento degli account va RIMISURATO su questa versione prima di fidarsi " +
      "dei test qui sotto.",
  );
});

const opzioni = (adapter: unknown, encode: unknown, decode: unknown): any => ({
  adapter,
  jwt: { secret: SEGRETO, encode, decode },
  events: {},
  session: { strategy: "jwt", maxAge: 2592000, generateSessionToken: () => "non-usato" },
  cookies: { sessionToken: { name: SALT } },
  provider: { account: () => ({}), allowDangerousEmailAccountLinking: false },
  logger: { debug() {}, warn() {}, error() {} },
});

test("con una sessione attiva, Auth.js collega l'account OAuth allo STESSO utente", async () => {
  const { handleLogin, encode, decode } = await caricaAuth();
  const adapter = creaAdapter([
    { id: "fixture-1", email: "fixture@immaginia.test", password: "hash" },
  ]);
  assert.equal(adapter._accounts.length, 0, "righe accounts PRIMA");

  const token = await encode({
    token: { sub: "fixture-1", id: "fixture-1" },
    secret: SEGRETO,
    salt: SALT,
    maxAge: 2592000,
  });
  const esito = await handleLogin(token, PROFILO, ACCOUNT, opzioni(adapter, encode, decode));

  assert.equal(adapter._accounts.length, 1, "righe accounts DOPO");
  assert.equal(adapter._accounts[0].userId, "fixture-1", "collegato all'utente della sessione");
  assert.equal(adapter._users.length, 1, "NESSUN secondo utente creato");
  assert.equal(esito.isNewUser, false);
  assert.ok(adapter._chiamate.includes("linkAccount"), "linkAccount è stato chiamato");
});

test("dopo il logout, il provider collegato porta allo stesso utente", async () => {
  const { handleLogin, encode, decode } = await caricaAuth();
  const adapter = creaAdapter(
    [{ id: "fixture-1", email: "fixture@immaginia.test", password: "hash" }],
    [{ provider: "google", providerAccountId: "google-1234567890", userId: "fixture-1" }],
  );
  const esito = await handleLogin(undefined, PROFILO, ACCOUNT, opzioni(adapter, encode, decode));
  assert.equal(esito.user.id, "fixture-1");
  assert.equal(adapter._users.length, 1, "nessun utente duplicato");
});

test("SENZA sessione, un'email già registrata NON viene collegata: OAuthAccountNotLinked", async () => {
  const { handleLogin, encode, decode } = await caricaAuth();
  const adapter = creaAdapter([
    { id: "fixture-1", email: "fixture@immaginia.test", password: "hash" },
  ]);
  await assert.rejects(
    () => handleLogin(undefined, PROFILO, ACCOUNT, opzioni(adapter, encode, decode)),
    (e: Error) => e.name === "OAuthAccountNotLinked",
  );
  assert.equal(adapter._accounts.length, 0, "niente è stato collegato");
  assert.equal(adapter._users.length, 1, "nessun utente duplicato");
});

test("un account già di un ALTRO utente non viene riassegnato", async () => {
  const { handleLogin, encode, decode } = await caricaAuth();
  const adapter = creaAdapter(
    [
      { id: "utente-A", email: "a@immaginia.test", password: "x" },
      { id: "utente-B", email: "b@immaginia.test", password: "y" },
    ],
    [{ provider: "google", providerAccountId: "google-1234567890", userId: "utente-B" }],
  );
  const token = await encode({
    token: { sub: "utente-A", id: "utente-A" },
    secret: SEGRETO,
    salt: SALT,
    maxAge: 2592000,
  });
  await assert.rejects(
    () => handleLogin(token, { email: "a@immaginia.test" }, ACCOUNT, opzioni(adapter, encode, decode)),
    (e: Error) => e.name === "OAuthAccountNotLinked",
  );
  assert.equal(adapter._accounts[0].userId, "utente-B", "la riga esistente resta di B");
  assert.equal(adapter._accounts.length, 1);
});

test("un cookie di sessione non verificabile non collega niente", async () => {
  const { handleLogin, encode, decode } = await caricaAuth();
  const adapter = creaAdapter([
    { id: "fixture-1", email: "fixture@immaginia.test", password: "hash" },
  ]);
  const farlocco = await encode({
    token: { sub: "fixture-1" },
    secret: "UN-ALTRO-SEGRETO",
    salt: SALT,
    maxAge: 2592000,
  });
  await assert.rejects(
    () => handleLogin(farlocco, PROFILO, ACCOUNT, opzioni(adapter, encode, decode)),
    (e: Error) => e.name === "OAuthAccountNotLinked",
  );
  assert.equal(adapter._accounts.length, 0);
});

// ─────────────────────────────────────────────────────────────────────────────
// LA MAPPA DEI MESSAGGI. Il difetto era che TUTTI gli errori diventavano
// «Email o password non validi»: chi tornava da Google riprovava una password
// che era giusta.
// ─────────────────────────────────────────────────────────────────────────────
test("ogni errore ha il suo messaggio, e OAuth non si traveste da password sbagliata", () => {
  assert.equal(chiaveErroreAuth("CredentialsSignin"), "auth.error.invalid");
  assert.equal(chiaveErroreAuth("OAuthAccountNotLinked"), "auth.error.oauthNotLinked");
  for (const codice of ["OAuthSignin", "OAuthCallback", "OAuthCreateAccount", "AccessDenied"]) {
    assert.equal(chiaveErroreAuth(codice), "auth.error.oauth", codice);
  }
  // ⚠️ Un codice sconosciuto NON deve cadere su «password non valida»: sarebbe
  // il difetto di partenza, rientrato dal default.
  assert.equal(chiaveErroreAuth("QualcosaDiNuovo"), "auth.error.generic");
  assert.equal(chiaveErroreAuth(null), "auth.error.generic");
  assert.notEqual(chiaveErroreAuth("OAuthAccountNotLinked"), "auth.error.invalid");
});
