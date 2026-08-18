// ─────────────────────────────────────────────────────────────────────────────
// LE ROTTE DEL CONTATTO, CHIAMATE DAVVERO (voce 36).
//
// ── PERCHÉ QUESTO FILE ESISTE ACCANTO A `contatti.test.ts` ──
// Quello prova le REGOLE: `creaRichiestaContatto` con dipendenze finte, e conta
// le scritture che non devono avvenire. Non dice però una parola su una domanda
// che, se ha la risposta sbagliata, rende inutile tutto il resto: **quelle
// regole stanno dietro a un indirizzo che esiste, e ci sta davanti un muro?**
//
// Una prova che scrive `"/api/contatti"` dentro una stringa e controlla che il
// modulo esporti qualcosa non risponde: la stringa se la è inventata lei. Qui
// si importa il **route handler vero** — lo stesso `POST`/`GET` che Next
// esegue in produzione, con il montaggio Hono di `route.ts` compreso — e gli si
// passa una `Request`. Se domani qualcuno togliesse `.route("/contatti", …)`,
// queste prove diventerebbero rosse; una prova sul modulo isolato resterebbe
// verde. È lo stesso schema di `tests/oauth-endpoint.test.ts`.
//
// ── ⚠️ IL CONTROLLO POSITIVO, E PERCHÉ SENZA NON VALE NIENTE ──
// Su questa macchina il database non c'è (`.env.local` non punta a Neon).
// Quindi «401» potrebbe voler dire due cose opposte: «il muro ha fermato la
// richiesta» oppure «qualcosa si è rotto prima e per caso somiglia a un muro».
// La prima prova qui sotto misura come risponde una rotta PUBBLICA che il
// database lo tocca davvero: **503**. Da lì in poi «401» significa una cosa
// sola — la richiesta è stata fermata **prima** di arrivare al negozio dati.
// È la differenza fra provare il muro e provare il guasto.
//
// ⚠️ E `AUTH_SECRET` si dichiara PRIMA del primo import: senza, `authjs`
// fallisce con `MissingSecret` e risponde 401 lo stesso — cioè il verde
// arriverebbe per il motivo sbagliato, che è peggio di un rosso.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-contatti-0123456789abcdef";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ L'AMBIENTE DEL DATABASE SI DICHIARA QUI, NON SI EREDITA.
//
// Queste prove leggono il 503 come «la richiesta è arrivata fino al negozio
// dati». Finché `DATABASE_URL` la metteva la macchina, quel 503 era un fatto
// dell'ambiente, non della rotta: misurato il 15/8, con `DATABASE_URL=""`
// (variabile PRESENTE ma VUOTA, il caso che `src/db/drizzle.ts` documenta e
// per cui si ferma apposta) **tutte e 11 le prove diventano rosse**. Stesso
// file, stesso codice di prodotto, esito opposto.
//
// E il rischio opposto è peggiore del rosso: su una macchina che ha una
// `DATABASE_URL` vera in ambiente, queste prove ci andrebbero a parlare.
//
// Si fissa quindi il ripiego locale già documentato in `src/db/drizzle.ts`.
// Non è una finta e non è un servizio: `@neondatabase/serverless` ricava
// l'host della sua API come `api.` + il dominio della connessione, e da
// `127.0.0.1` ottiene `https://api.0.0.1/sql`, che non è nemmeno una URL
// valida. Misurato: la query muore con «Failed to parse URL» **prima** di
// aprire un socket — zero connessioni TCP su un ascoltatore che le contava.
// Quindi il 503 qui sotto è deterministico e non può raggiungere un database
// vero, nemmeno per sbaglio.
// ─────────────────────────────────────────────────────────────────────────────
const RIPIEGO_LOCALE = "postgresql://build:build@127.0.0.1:5432/immaginia";
process.env.DATABASE_URL = RIPIEGO_LOCALE;

/** Il route handler vero, con un segreto valido già in ambiente. */
const handler = (() => {
  let caricato: Promise<typeof import("@/app/api/[[...route]]/route")> | null = null;
  return () => {
    if (!caricato) {
      process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
      caricato = import("@/app/api/[[...route]]/route");
    }
    return caricato;
  };
})();

/**
 * Una sessione VERA, firmata con lo stesso segreto che legge il muro.
 *
 * ⚠️ Serve per una ragione precisa, e non è la comodità. Metà delle prove qui
 * sotto riguardano che cosa succede DOPO l'accesso — se un valore inventato
 * viene rifiutato, se la richiesta arriva al database — e senza un cookie
 * valido tutte quelle prove ricevono 401. Una che si aspetta 400 diventerebbe
 * rossa per il motivo sbagliato; una che si aspetta «diverso da 400»
 * diventerebbe **verde** per il motivo sbagliato, ed è la peggiore delle due:
 * un 401 soddisfa «non è 400» senza aver misurato niente.
 *
 * Il nome del cookie è quello di produzione (`__Secure-`), perché l'indirizzo
 * di prova è `https`. Il `salt` deve coincidere con il nome: è parte della
 * chiave con cui il token viene cifrato.
 */
const NOME_COOKIE = "__Secure-authjs.session-token";

const sessione = async (userId: string): Promise<string> => {
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
  const { encode } = await import("@auth/core/jwt");
  const token = await encode({
    token: { id: userId, sub: userId },
    secret: process.env.AUTH_SECRET as string,
    salt: NOME_COOKIE,
    maxAge: 3_600,
  });
  return `${NOME_COOKIE}=${token}`;
};

interface Chiamata {
  metodo?: "GET" | "POST" | "PUT" | "DELETE";
  corpo?: unknown;
  intestazioni?: Record<string, string>;
}

const chiama = async (percorso: string, opzioni: Chiamata = {}) => {
  const { POST, GET, PUT, DELETE } = await handler();
  const metodo = opzioni.metodo ?? "GET";
  const richiesta = new Request(BASE + percorso, {
    method: metodo,
    headers: {
      ...(opzioni.corpo === undefined ? {} : { "Content-Type": "application/json" }),
      ...(opzioni.intestazioni ?? {}),
    },
    ...(opzioni.corpo === undefined ? {} : { body: JSON.stringify(opzioni.corpo) }),
  });
  const esegui = { GET, POST, PUT, DELETE }[metodo];
  assert.equal(
    typeof esegui,
    "function",
    `route.ts non esporta ${metodo}: Next risponderebbe 405 a ogni chiamata`,
  );
  return esegui(richiesta);
};

const RICHIESTA_VALIDA = {
  handle: "ada",
  motivo: "lavoro",
  messaggio: "Buongiorno, mi servirebbe una locandina per un concerto di maggio.",
};

// ── 0 · IL CONTROLLO POSITIVO ───────────────────────────────────────────────
test("controllo positivo: una rotta che ARRIVA al database risponde 503, non 401", async () => {
  // `/api/social/profile/:handle` è pubblica e legge il profilo. Senza database
  // esce 503. È la prova che questa sonda sa distinguere «fermata dal muro» da
  // «arrivata fino in fondo»: senza questa riga, tutti i 401 qui sotto
  // potrebbero essere un guasto travestito da protezione.
  const r = await chiama("/api/social/profile/ada");
  assert.equal(
    r.status,
    503,
    "la sonda non vede più la differenza fra una rotta raggiunta e una fermata",
  );
});

// ── 0 bis · I METODI CHE NEXT ESPONE DAVVERO ────────────────────────────────
//
// ⚠️ QUESTA PROVA HA TROVATO UN DIFETTO VERO, ed è il motivo per cui esiste.
// Un route handler di Next risponde SOLO ai metodi che il file esporta: se
// `PUT` non è fra gli export, ogni `PUT` riceve 405 dal framework — la rotta
// Hono dietro non viene nemmeno interrogata. `/api/preferenze/:chiave` è
// registrata in `.put(...)`, ed è la porta da cui passa l'interruttore con cui
// una persona spegne le richieste di contatto. Senza l'export, quell'opt-out
// non si salva mai: sullo schermo compare l'errore, e nel database non cambia
// niente.
test("route.ts esporta tutti i metodi che le rotte montate usano davvero", async () => {
  const rotta = await handler();
  for (const metodo of ["GET", "POST", "PATCH", "PUT", "DELETE"] as const) {
    assert.equal(
      typeof (rotta as Record<string, unknown>)[metodo],
      "function",
      `route.ts non esporta ${metodo}: Next risponde 405 senza consultare Hono`,
    );
  }
});

// ── 1 · IL MURO: nessuna rotta del contatto risponde a chi non è entrato ────
test("ogni rotta di /api/contatti chiede l'accesso, e si ferma prima del database", async () => {
  const rotte: Array<[string, Chiamata]> = [
    ["/api/contatti", { metodo: "GET" }],
    ["/api/contatti", { metodo: "POST", corpo: RICHIESTA_VALIDA }],
    ["/api/contatti/conteggio", { metodo: "GET" }],
    ["/api/contatti/lette", { metodo: "POST", corpo: {} }],
    ["/api/contatti/r1/accetta", { metodo: "POST", corpo: {} }],
    ["/api/contatti/r1/rifiuta", { metodo: "POST", corpo: {} }],
    ["/api/contatti/r1/ritira", { metodo: "POST", corpo: {} }],
    ["/api/contatti/r1/segnala", { metodo: "POST", corpo: { reason: "spam" } }],
  ];
  for (const [percorso, opzioni] of rotte) {
    const r = await chiama(percorso, opzioni);
    const dove = `${opzioni.metodo} ${percorso}`;
    assert.equal(r.status, 401, `${dove} non ha chiesto l'accesso`);
    // ⚠️ Le due asserzioni che rendono la prima non aggirabile.
    // 404 direbbe che la rotta non è montata (e un «non c'è» somiglia a un
    // «non puoi»); 503 direbbe che la richiesta è arrivata fino al database
    // nonostante il muro.
    assert.notEqual(r.status, 404, `${dove}: la rotta non è montata in route.ts`);
    assert.notEqual(r.status, 503, `${dove}: la richiesta è arrivata al database`);
  }
});

test("una sessione contraffatta non apre nessuna delle due porte", async () => {
  // I due nomi con cui il cookie di sessione può arrivare: quello in chiaro e
  // quello `__Secure-` di produzione. Un token inventato deve morire su
  // entrambi — se `authjs` accettasse una stringa qualunque, il muro sarebbe
  // una decorazione.
  for (const cookie of [
    "authjs.session-token=contraffatto",
    "__Secure-authjs.session-token=contraffatto",
    "authjs.session-token=eyJhbGciOiJub25lIn0.eyJpZCI6ImFkbWluIn0.",
  ]) {
    const r = await chiama("/api/contatti", {
      metodo: "POST",
      corpo: RICHIESTA_VALIDA,
      intestazioni: { cookie },
    });
    assert.equal(r.status, 401, `«${cookie.slice(0, 40)}…» è stata accettata`);
  }
});

test("controllo positivo del muro: una sessione firmata bene ENTRA", async () => {
  // Senza questa riga le prove qui sopra sarebbero soddisfatte anche da un muro
  // rotto che dice sempre no — e tutte le prove sotto, che hanno bisogno di
  // essere dentro, sarebbero verdi senza misurare niente.
  const r = await chiama("/api/contatti/conteggio", {
    intestazioni: { cookie: await sessione("ada") },
  });
  assert.equal(r.status, 200, "una sessione valida non è stata riconosciuta");
});

// ── 2 · NIENTE PORTE IN PIÙ ─────────────────────────────────────────────────
test("sotto /api/contatti non esiste nessun indirizzo oltre a quelli previsti", async () => {
  // ⚠️ Ognuno di questi è un nome plausibile che qualcuno potrebbe provare a
  // mano. Devono rispondere «non esiste» (404) — non 401, che direbbe «esiste,
  // ma non sei entrato», e non 200.
  const inventate: Array<[string, Chiamata]> = [
    ["/api/contatti/tutte", { metodo: "GET" }],
    ["/api/contatti/elenco", { metodo: "GET" }],
    ["/api/contatti/r1", { metodo: "GET" }],
    ["/api/contatti/r1", { metodo: "DELETE" }],
    ["/api/contatti/r1/elimina", { metodo: "POST", corpo: {} }],
    ["/api/contatti/r1/leggi", { metodo: "POST", corpo: {} }],
    ["/api/contatti/admin", { metodo: "GET" }],
    ["/api/contatti/utente/ada", { metodo: "GET" }],
    // Le tre azioni vere esistono solo in POST: chiederle in GET non deve
    // funzionare, o basterebbe un collegamento in una email per farle scattare.
    ["/api/contatti/r1/accetta", { metodo: "GET" }],
    ["/api/contatti/lette", { metodo: "GET" }],
  ];
  for (const [percorso, opzioni] of inventate) {
    const r = await chiama(percorso, opzioni);
    assert.equal(
      r.status,
      404,
      `${opzioni.metodo} ${percorso} ha risposto ${r.status}: esiste un indirizzo che non doveva esserci`,
    );
  }
});

// ── 2 bis · CSRF: una mutazione non si accetta da un altro sito ─────────────
//
// ⚠️ Il cookie di sessione è `SameSite=Lax`, e già questo impedisce a un modulo
// ospitato altrove di portarselo dietro in un POST. Ma «già questo» è una
// garanzia che vive in una libreria e in un browser, cioè in due posti che
// questa consegna non controlla. Qui c'è la seconda: se l'`Origin` arriva e non
// è la nostra, la richiesta muore PRIMA dell'accesso e prima del database.
// L'`Origin` assente non è un caso da bloccare — i client che non sono browser
// non la mandano — ma un browser, su una POST, la manda sempre.
test("una POST che arriva da un altro sito viene rifiutata prima di tutto", async () => {
  const cookie = await sessione("ada");
  for (const origine of [
    "https://sito-cattivo.example",
    "http://www.immaginia.com.sito-cattivo.example",
    "null",
  ]) {
    const r = await chiama("/api/contatti", {
      metodo: "POST",
      corpo: RICHIESTA_VALIDA,
      intestazioni: { cookie, origin: origine },
    });
    assert.equal(
      r.status,
      403,
      `«${origine}» ha superato il controllo dell'origine (${r.status})`,
    );
  }
});

test("controllo positivo dell'origine: la nostra passa, e arriva fino al database", async () => {
  // ⚠️ Senza questa riga il controllo qui sopra sarebbe soddisfatto anche da un
  // muro che rifiuta TUTTO. Un 5xx è il segno che la richiesta è passata: ha
  // superato origine, accesso e validazione, ed è morta dove muore tutto su
  // questa macchina — sul database che non c'è. Ogni rifiuto delle guardie
  // sarebbe stato un 4xx.
  //
  // Si pretende «5xx» e non «503» per una ragione misurata, non per prudenza:
  // qui manca la stringa di connessione, e `classifyDbError` non riconosce
  // quel messaggio fra i guasti dicibili — quindi esce 500. In produzione la
  // stringa c'è e un database che non risponde esce 503. La cosa da provare è
  // la stessa nei due casi: la richiesta è ARRIVATA.
  const r = await chiama("/api/contatti", {
    metodo: "POST",
    corpo: RICHIESTA_VALIDA,
    intestazioni: { cookie: await sessione("ada"), origin: BASE },
  });
  assert.notEqual(r.status, 403, "la nostra origine è stata scambiata per estranea");
  // ⚠️ E soprattutto NON 404. Era la risposta di prima quando il database non
  // rispondeva: «questa persona non esiste», detto a chi aveva scritto una @
  // giusta. È il difetto che `userIdByHandleStretto` ha chiuso.
  assert.notEqual(r.status, 404, "un database muto risponde ancora «non esiste»");
  assert.ok(
    r.status >= 500,
    `atteso un guasto del database (5xx), ricevuto ${r.status}: la richiesta non è arrivata in fondo`,
  );
});

// ── 3 · L'INTERRUTTORE DELL'OPT-OUT È SERVER-SIDE, E VALIDATO ───────────────
//
// ⚠️ Sta in questo file, e non fra le prove delle preferenze, perché non è una
// preferenza qualsiasi: è **il modo in cui una persona spegne i contatti**. Se
// la rotta accetta un valore che poi nessuno riconosce, chi ha scelto
// «nessuno» e ha visto «salvato» sullo schermo continua a ricevere richieste —
// perché in lettura il valore ignoto ripiega su `tutti`.
test("la preferenza dei contatti rifiuta un valore inventato PRIMA di scriverlo", async () => {
  const cookie = await sessione("ada");
  for (const valore of ["nessunoo", "NESSUNO", "", "tutti ", "off", "true", "[]"]) {
    const r = await chiama("/api/preferenze/contatti", {
      metodo: "PUT",
      corpo: { valore },
      intestazioni: { cookie },
    });
    // ⚠️ 400 e non 503: 503 vorrebbe dire «ho provato a scriverlo e il database
    // non ha risposto», cioè che il valore era considerato buono.
    assert.equal(
      r.status,
      400,
      `«${valore}» ha risposto ${r.status}: il valore non è stato controllato`,
    );
  }
});

test("i tre valori veri della preferenza arrivano fino al database", async () => {
  // Il controllo positivo dell'asserzione qui sopra: una guardia che dice
  // sempre no è rotta esattamente come una che dice sempre sì, e non si vede.
  // ⚠️ Si pretende **503**, non «diverso da 400»: senza database, 503 è l'unica
  // risposta che dimostra che il valore è stato accettato e la scrittura
  // tentata. «Diverso da 400» sarebbe soddisfatto anche da un 401, cioè da una
  // prova che non è mai entrata.
  const cookie = await sessione("ada");
  for (const valore of ["tutti", "seguo", "nessuno"]) {
    const r = await chiama("/api/preferenze/contatti", {
      metodo: "PUT",
      corpo: { valore },
      intestazioni: { cookie },
    });
    assert.equal(
      r.status,
      503,
      `«${valore}» è un valore vero e ha risposto ${r.status}`,
    );
  }
});

test("la chiave della barra dell'editor resta libera: il suo valore è JSON, non un elenco", async () => {
  // ⚠️ Il controllo sul valore è PER CHIAVE. Applicarlo a tutte spegnerebbe la
  // preferenza della barra, il cui valore è un oggetto serializzato.
  const r = await chiama("/api/preferenze/barra-editor", {
    metodo: "PUT",
    corpo: { valore: JSON.stringify({ qr: true, frames: false }) },
    intestazioni: { cookie: await sessione("ada") },
  });
  assert.notEqual(r.status, 400, "il valore della barra dell'editor è stato rifiutato");
  assert.equal(r.status, 503, `atteso 503 dal database assente, ricevuto ${r.status}`);
});

test("l'ambiente del database è dichiarato dalla prova, e non è raggiungibile", () => {
  // Se qualcuno togliesse il perno qui sopra, le prove tornerebbero a dipendere
  // dalla macchina: verdi qui, rosse altrove, e potenzialmente puntate su un
  // database vero. Questa asserzione è ciò che rende il 503 una misura.
  assert.equal(
    process.env.DATABASE_URL,
    RIPIEGO_LOCALE,
    "la prova non sta più fissando DATABASE_URL: il 503 tornerebbe a essere un fatto dell'ambiente",
  );
  const host = new URL(RIPIEGO_LOCALE).hostname;
  assert.equal(host, "127.0.0.1", "il ripiego deve restare locale");
  // `api.` + il dominio di `127.0.0.1` = `api.0.0.1`: non è una URL, quindi
  // nessuna connessione parte. È questo che rende impossibile toccare un
  // database vero, non una promessa nel commento.
  assert.throws(
    () => new URL(`https://api.${host.split(".").slice(1).join(".")}/sql`),
    "l'host dell'API derivato dal ripiego è diventato valido: potrebbe partire una connessione",
  );
});
