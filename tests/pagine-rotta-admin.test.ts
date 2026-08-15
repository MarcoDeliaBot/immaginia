// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA DEL PANNELLO PAGINE, CHIAMATA DAVVERO (voce 44).
//
// ── PERCHÉ ESISTE, VISTO CHE C'È GIÀ `page-content-core.test.ts` ──
// Quelle prove esercitano lo STORE con un esecutore iniettato: dicono che la
// regola è giusta. Questa dice che il CABLAGGIO è giusto — che la rotta chiama
// quella regola, che ci arriva solo chi deve, e che le risposte sono quelle.
// Sono due domande diverse, e una riga scritta bene può rispondere giusto alla
// prima e sbagliato alla seconda.
//
// ── DUE MODI DI MONTARE, E SERVONO TUTTI E DUE ──
//  · `app` monta `adminApp` VERO: prova che i due gestori sono registrati
//    davvero su `/admin/pages/:page` e che ci si arriva dall'esterno.
//  · `appConStore(store)` monta `creaRottePagine(store)` — **la stessa
//    funzione** che monta `admin.ts`, con uno store che risponde a comando.
//    Serve perché i due esiti che contano di più, pubblicato (200) e revisione
//    superata (409), nascono DENTRO la transazione: senza un PostgreSQL vero
//    non si raggiungono altrimenti. Non è una copia del gestore.
//
// ── CHE COSA È VERO QUI DENTRO E CHE COSA È FINTO ──
// VERO: i gestori Hono, il controllo dei permessi (`allowAdminRead` /
// `allowAdminSuper`, compresa la lettura del ruolo), la ripulitura del
// contenuto, il registro attività, e — sul montaggio vero — `page-content-store`,
// `page-content-core` e la generazione dell'SQL di drizzle.
//
// FINTO, in tre punti, tutti configurazioni già previste — nessun modulo
// sostituito, nessun gancio mutabile nel codice di produzione:
//  · `neonConfig.fetchFunction`: la chiamata HTTP che `neon-http` farebbe. Il
//    finto riceve l'SQL VERO generato da drizzle e risponde righe.
//  · `neonConfig.webSocketConstructor`: la connessione con transazione, che qui
//    non può esistere. Rifiuta subito — cioè modella «il database
//    transazionale non è raggiungibile», che è il caso 503.
//  · lo store passato a `creaRottePagine` nelle prove sugli esiti.
//
// ── ⚠️ CHE COSA QUESTO FILE NON PROVA ──
// Niente sulla CONCORRENZA. Che `salva` sappia riconoscere una revisione
// superata è materia di `page-content-core.test.ts`, e resta una prova su
// MODELLO. Qui si prova la RESA: che un esito dello store diventi lo stato HTTP
// giusto, col corpo giusto. Il lock d'avviso e l'isolamento di PostgreSQL non
// sono esercitati da nessuna riga di questo file.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { neonConfig } from "@neondatabase/serverless";
import { Hono } from "hono";

import adminApp from "@/app/api/[[...route]]/admin";
import {
  creaRottePagine,
  type StorePagineRotta,
} from "@/app/api/[[...route]]/admin-pagine";
// I rifiuti si confrontano con le costanti vere, non con una copia del loro
// testo scritta qui: una copia diverge in silenzio.
import { NIENTE_DA_SALVARE } from "@/lib/page-content";
import {
  NON_SALVATO,
  REVISIONE_SUPERATA,
  type EsitoSalvataggio,
  type LetturaPannello,
} from "@/lib/server/page-content-core";

const SEGRETO = "prova-locale-voce-44-non-per-produzione";
const COOKIE = "authjs.session-token";

const CONTENUTO_R2 = JSON.stringify({
  blocks: [],
  sections: { hero: { heading: "nuovo", body: "" } },
});

// ── IL DATABASE FINTO, ALL'ALTEZZA DEL TRASPORTO ────────────────────────────

type Chiamata = { sql: string; parametri: unknown[] };

/**
 * Ogni istruzione arrivata al «database», nell'ordine in cui è arrivata.
 *
 * ⚠️ NON SI AZZERA FRA UN TEST E L'ALTRO, e non deve: Node esegue le suite di
 * questo file in parallelo. Un contatore azzerato da un test veniva riempito da
 * un altro — la prova sulla pubblicazione contava due registrazioni d'attività
 * invece di una. Ogni conteggio qui sotto si filtra per PAGINA, e ogni prova
 * usa una pagina sua: così l'ordine di esecuzione non cambia niente.
 */
const registro: Chiamata[] = [];

/**
 * Il ruolo si ricava dall'ID DI SESSIONE, non da una variabile che le prove si
 * passano: due suite in parallelo non se lo possono cambiare a vicenda.
 */
const RUOLI: Record<string, string | null> = {
  "super-prova-44": "superuser",
  "admin-prova-44": "admin",
  "senza-ruolo-44": null,
};

/** La riga in testa, per pagina. Ogni prova popola la sua e non tocca le altre. */
const teste = new Map<string, { id: string; content: string }>();

/**
 * Una risposta nel formato che il trasporto HTTP di Neon parla davvero.
 *
 * ⚠️ MISURATO, NON DEDOTTO: sul filo le righe viaggiano come ARRAY di valori, e
 * il client le ricompone in oggetti usando `fields[].name`. La prima stesura
 * mandava già oggetti, il client li rimappava per posizione e ne usciva un
 * `role` indefinito — cioè un 401 che sembrava un difetto di permessi e invece
 * era la prova a parlare la lingua sbagliata.
 */
const risposta = (righe: Record<string, unknown>[]) => {
  const colonne = Object.keys(righe[0] ?? {});
  return new Response(
    JSON.stringify({
      command: "SELECT",
      rowCount: righe.length,
      rowAsArray: true,
      fields: colonne.map((name, i) => ({
        name,
        dataTypeID: 25,
        tableID: 0,
        columnID: i + 1,
        dataTypeSize: -1,
        dataTypeModifier: -1,
        format: "text",
      })),
      rows: righe.map((riga) => colonne.map((nome) => riga[nome])),
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
};

neonConfig.fetchFunction = async (_url: unknown, opzioni: { body?: string }) => {
  const corpo = JSON.parse(String(opzioni?.body ?? "{}")) as {
    query?: string;
    params?: unknown[];
  };
  const sql = String(corpo.query ?? "");
  const parametri = corpo.params ?? [];
  registro.push({ sql, parametri });

  if (/FROM "user"/.test(sql)) {
    const r = RUOLI[String(parametri[0] ?? "")] ?? null;
    return risposta(r === null ? [] : [{ role: r }]);
  }
  if (/SELECT "id", "content"/.test(sql)) {
    const t = teste.get(String(parametri[0] ?? ""));
    return risposta(t ? [{ id: t.id, content: t.content }] : []);
  }
  if (/to_char\("createdAt"/.test(sql)) return risposta([]);
  if (/insert into "activity_log"/i.test(sql)) return risposta([]);

  // ⚠️ Nessuna istruzione a sorpresa: se la rotta ne manda una che qui non
  // sappiamo riconoscere, la prova deve accorgersene invece di rispondere
  // «niente» e tingersi di verde.
  registro.push({ sql: `NON-PREVISTA: ${sql}`, parametri });
  return risposta([]);
};

// La connessione transazionale non esiste su questa macchina. Il finto lo dice
// SUBITO, invece di lasciar scadere un tentativo di WebSocket verso una porta
// chiusa: stesso esito, tempi determinati.
class WebSocketAssente {
  constructor() {
    throw new Error("nessuna connessione transazionale in prova");
  }
}
neonConfig.webSocketConstructor = WebSocketAssente as never;

after(() => {
  neonConfig.fetchFunction = undefined as never;
});

// ── I DUE MONTAGGI ──────────────────────────────────────────────────────────
//
// ⚠️ `adminApp` è importato in cima, quindi il suo modulo viene caricato PRIMA
// delle righe qui sopra. Non è un problema, ed è misurato: `neonConfig` viene
// letto quando si esegue una query, non quando si costruisce il client — e il
// costruttore del WebSocket lo legge `preparaWebSocket()` alla prima
// transazione. Se un giorno fossero letti all'import, le prove qui sotto
// cadrebbero invece di tingersi di verde.

const autenticazione = () =>
  initAuthConfig(() => ({
    secret: SEGRETO,
    providers: [],
    session: { strategy: "jwt" as const },
  }));

/** L'applicazione admin VERA, montata come in produzione. */
const app = new Hono().use("*", autenticazione()).route("/admin", adminApp);

/** La STESSA funzione che monta `admin.ts`, con uno store controllato. */
const appConStore = (store: StorePagineRotta) =>
  new Hono().use("*", autenticazione()).route("/admin", creaRottePagine(store));

const cookieDiSessione = async (id = "super-prova-44") =>
  `${COOKIE}=${await encode({
    token: { sub: id, id },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  })}`;

/** Dichiara che cosa c'è in testa a una pagina. Non tocca le altre pagine. */
const conTesta = (pagina: string, testa: { id: string; content: string }) => {
  teste.set(pagina, testa);
};

type App = ReturnType<typeof appConStore>;

const leggiSu = (chi: App, cookie: string, pagina: string) =>
  chi.request(`/admin/pages/${pagina}`, { headers: { cookie, host: "localhost" } });

const pubblicaSu = (chi: App, cookie: string, corpo: unknown, pagina: string) =>
  chi.request(`/admin/pages/${pagina}`, {
    method: "POST",
    headers: { cookie, host: "localhost", "content-type": "application/json" },
    body: JSON.stringify(corpo),
  });

/**
 * Le istruzioni sui contenuti di UNA pagina. Si filtra per pagina perché il
 * registro è condiviso fra suite che girano insieme.
 */
const istruzioniContenuto = (pagina: string) =>
  registro
    .filter(
      (c) =>
        !/FROM "user"/.test(c.sql) &&
        !/insert into "activity_log"/i.test(c.sql) &&
        c.parametri.includes(pagina),
    )
    .map((c) => c.sql);

/** Le tracce d'attività per UNA pagina: la pubblicazione riuscita ne lascia una. */
const tracceAttivita = (pagina: string) =>
  registro.filter(
    (c) => /insert into "activity_log"/i.test(c.sql) && c.parametri.includes(pagina),
  );

const impreviste = () => registro.filter((c) => c.sql.startsWith("NON-PREVISTA"));

const storeControllato = (
  esito: EsitoSalvataggio,
  testa: LetturaPannello = { content: null, revisione: null },
) => {
  const salvataggi: Parameters<StorePagineRotta["salva"]>[0][] = [];
  const store: StorePagineRotta = {
    leggiPerPannello: async () => testa,
    cronologia: async () => [],
    salva: async (args) => {
      salvataggi.push(args);
      return esito;
    },
  };
  return { store, salvataggi };
};

const SEZIONI_MISTE = {
  blocks: [],
  sections: {
    hero: { heading: "Titolo nuovo", body: "" },
    gratis: { heading: "Da scartare", body: "" },
  },
};

// ── I PERMESSI: si fallisce CHIUSI (montaggio vero) ─────────────────────────

describe("chi può arrivare al pannello pagine", () => {
  it("CONTROLLO POSITIVO: senza sessione è 401, quindi la rotta è montata", async () => {
    // Se fosse 404 tutto il resto del file non misurerebbe niente: staremmo
    // interrogando una rotta che non c'è.
    const r = await leggiSu(app, "", "home");
    assert.equal(r.status, 401, "senza cookie deve rispondere 401, non 404");
  });

  it("sessione valida ma nessun ruolo: 401, e il contenuto non esce", async () => {
    conTesta("beta", { id: "r2", content: CONTENUTO_R2 });
    const r = await leggiSu(app, await cookieDiSessione("senza-ruolo-44"), "beta");
    assert.equal(r.status, 401);
    assert.deepEqual(
      istruzioniContenuto("beta"),
      [],
      "una sessione senza ruolo ha comunque fatto leggere i contenuti",
    );
  });

  it("un «admin» legge, ma NON pubblica: la scrittura vuole il superuser", async () => {
    conTesta("collage", { id: "r2", content: CONTENUTO_R2 });
    const cookie = await cookieDiSessione("admin-prova-44");
    const lettura = await leggiSu(app, cookie, "collage");
    assert.equal(lettura.status, 200, `istruzioni viste:\n${JSON.stringify(registro, null, 1)}`);

    const scrittura = await pubblicaSu(app, cookie, { content: SEZIONI_MISTE, revision: null }, "collage");
    assert.equal(scrittura.status, 401, "un admin semplice ha potuto pubblicare");
    assert.equal(tracceAttivita("collage").length, 0);
  });
});

// ── LA LETTURA DEL PANNELLO (montaggio vero, store vero) ────────────────────

describe("GET /admin/pages/:page", () => {
  it("contenuto e revisione arrivano dalla STESSA riga, con UNA sola lettura in testa", async () => {
    conTesta("home", { id: "r2", content: CONTENUTO_R2 });
    const r = await leggiSu(app, await cookieDiSessione(), "home");
    assert.equal(r.status, 200);
    const corpo = (await r.json()) as {
      content: { sections?: { hero?: { heading?: string } } } | null;
      revisione: string | null;
    };

    assert.equal(corpo.revisione, "r2");
    assert.equal(corpo.content?.sections?.hero?.heading, "nuovo");

    // ⚠️ IL CUORE DI QUESTA PROVA. Una sola istruzione legge la riga in testa.
    // Prima ce n'erano due — contenuto dalla cache pubblica, revisione fresca —
    // e potevano cadere ai due lati della pubblicazione di un altro. Qui si
    // conta: se tornassero due, la coppia potrebbe di nuovo discordare.
    const inTestaLette = istruzioniContenuto("home").filter(
      (s) => /FROM "page_content"/.test(s) && !/to_char/.test(s),
    );
    assert.equal(
      inTestaLette.length,
      1,
      `letture della riga in testa: ${inTestaLette.length}\n${inTestaLette.join("\n---\n")}`,
    );
    assert.match(inTestaLette[0], /SELECT "id", "content"/);
    assert.deepEqual(impreviste(), [], "la rotta ha mandato istruzioni che questa prova non conosce");
  });

  it("nessuna versione pubblicata: coppia vuota, e non è un errore", async () => {
    const r = await leggiSu(app, await cookieDiSessione(), "diagrammi");
    assert.equal(r.status, 200);
    const corpo = (await r.json()) as { content: unknown; revisione: unknown };
    assert.equal(corpo.content, null);
    assert.equal(corpo.revisione, null);
  });

  it("pagina inesistente: 400, e non si interroga niente", async () => {
    const r = await leggiSu(app, await cookieDiSessione(), "non-esiste");
    assert.equal(r.status, 400);
    assert.deepEqual(istruzioniContenuto("non-esiste"), []);
  });
});

// ── LA SCRITTURA SUL MONTAGGIO VERO ─────────────────────────────────────────

describe("POST /admin/pages/:page (store vero, senza database)", () => {
  it("pagina inesistente: 400 prima di qualunque scrittura", async () => {
    const r = await pubblicaSu(
      app,
      await cookieDiSessione(),
      { content: SEZIONI_MISTE, revision: null },
      "non-esiste",
    );
    assert.equal(r.status, 400);
    assert.deepEqual(istruzioniContenuto("non-esiste"), []);
  });

  it("connessione transazionale assente: 503, e NON un 409", async () => {
    // ⚠️ È il ramo «guasto», e la distinzione conta: 503 manda il pannello a
    // dire «riprova», 409 a dire «ricarica». Un guasto che si presenta come
    // conflitto manda l'utente a rifare la cosa sbagliata.
    const r = await pubblicaSu(
      app,
      await cookieDiSessione(),
      { content: SEZIONI_MISTE, revision: "r1" },
      "modelli",
    );
    assert.equal(r.status, 503, "una transazione impossibile non ha prodotto 503");
    const corpo = (await r.json()) as { ok: boolean; error: string; conflitto?: boolean };
    assert.equal(corpo.ok, false);
    assert.notEqual(corpo.conflitto, true, "un guasto si è dichiarato conflitto");
    assert.equal(corpo.error, NON_SALVATO);
    assert.deepEqual(
      istruzioniContenuto("modelli"),
      [],
      "ha scritto fuori dalla transazione dopo che la transazione è fallita",
    );
    assert.equal(tracceAttivita("modelli").length, 0);
  });

  it("contenuto vuoto: 503 senza toccare il database", async () => {
    // Il cancello del contenuto sta PRIMA della transazione: un contenuto che
    // non ha niente da salvare non deve nemmeno provare ad aprirla.
    const r = await pubblicaSu(
      app,
      await cookieDiSessione(),
      { content: { blocks: [], sections: {} }, revision: null },
      "prova",
    );
    assert.equal(r.status, 503);
    assert.equal(((await r.json()) as { error: string }).error, NIENTE_DA_SALVARE);
    assert.deepEqual(istruzioniContenuto("prova"), []);
  });
});

// ── GLI ESITI CHE NASCONO DENTRO LA TRANSAZIONE ─────────────────────────────

describe("gli esiti dello store diventano stati HTTP (stesso gestore, store controllato)", () => {
  it("pubblicazione riuscita: 200 con la revisione nuova, contenuto ripulito, attività registrata", async () => {
    const { store, salvataggi } = storeControllato({ ok: true, revisione: "r3" });
    // Su /prezzi l'unica sezione riscrivibile è `hero`: `gratis` deve sparire
    // dalla risposta, o il pannello crederebbe di aver salvato ciò che il
    // server ha scartato.
    const r = await pubblicaSu(
      appConStore(store),
      await cookieDiSessione(),
      { content: SEZIONI_MISTE, revision: "r2" },
      "prezzi",
    );

    assert.equal(r.status, 200);
    const corpo = (await r.json()) as {
      ok: boolean;
      revisione: string;
      content: { sections?: Record<string, unknown> };
    };
    assert.equal(corpo.ok, true);
    assert.equal(corpo.revisione, "r3");
    assert.deepEqual(
      Object.keys(corpo.content.sections ?? {}),
      ["hero"],
      "la risposta riporta una sezione che il server ha scartato",
    );

    assert.equal(salvataggi.length, 1);
    assert.equal(salvataggi[0].page, "prezzi");
    assert.equal(salvataggi[0].authorId, "super-prova-44");
    assert.equal(
      salvataggi[0].revisioneAttesa,
      "r2",
      "la revisione dichiarata dal pannello non è arrivata allo store",
    );
    assert.equal(
      tracceAttivita("prezzi").length,
      1,
      "una pubblicazione riuscita non ha lasciato traccia nel registro attività",
    );
  });

  it("revisione superata: 409, e una rilettura dà lo stato attuale", async () => {
    const { store, salvataggi } = storeControllato(
      { ok: false, error: REVISIONE_SUPERATA, conflitto: true },
      // Lo stato attuale: qualcun altro ha pubblicato, e la testa ora è «r9».
      { content: null, revisione: "r9" },
    );
    const chi = appConStore(store);
    const r = await pubblicaSu(
      chi,
      await cookieDiSessione(),
      { content: SEZIONI_MISTE, revision: "r2" },
      "sottotitoli",
    );

    assert.equal(r.status, 409, "una revisione superata non ha prodotto 409");
    const corpo = (await r.json()) as { ok: boolean; error: string; conflitto?: boolean };
    assert.equal(corpo.ok, false);
    assert.equal(
      corpo.conflitto,
      true,
      "il 409 non è marcato come conflitto: il pannello direbbe «riprova» invece di «ricarica»",
    );
    assert.equal(corpo.error, REVISIONE_SUPERATA);
    assert.equal(salvataggi[0].revisioneAttesa, "r2");
    assert.equal(
      tracceAttivita("sottotitoli").length,
      0,
      "un conflitto ha lasciato traccia di una pubblicazione che non è avvenuta",
    );

    // «con lo stato attuale»: dopo il rifiuto il pannello ricarica, e la
    // rilettura gli dà la revisione che ha causato il conflitto — cioè da dove
    // ripartire. ⚠️ Il corpo del 409 non cambia forma: qui si prova il giro,
    // non si aggiungono campi alla risposta.
    const dopo = await leggiSu(chi, await cookieDiSessione(), "sottotitoli");
    assert.equal(dopo.status, 200);
    assert.equal(((await dopo.json()) as { revisione: string }).revisione, "r9");
  });

  it("guasto dello store: 503, e NON si dichiara conflitto", async () => {
    const { store } = storeControllato({ ok: false, error: NON_SALVATO });
    const r = await pubblicaSu(
      appConStore(store),
      await cookieDiSessione(),
      { content: SEZIONI_MISTE, revision: null },
      "rimuovi-sfondo",
    );
    assert.equal(r.status, 503);
    const corpo = (await r.json()) as { error: string; conflitto?: boolean };
    assert.equal(corpo.error, NON_SALVATO);
    assert.notEqual(corpo.conflitto, true, "un guasto si è dichiarato conflitto");
    assert.equal(tracceAttivita("rimuovi-sfondo").length, 0);
  });

  it("i permessi valgono anche qui: un «admin» non pubblica, e lo store non viene toccato", async () => {
    const { store, salvataggi } = storeControllato({ ok: true, revisione: "mai" });
    const r = await pubblicaSu(
      appConStore(store),
      await cookieDiSessione("admin-prova-44"),
      { content: SEZIONI_MISTE, revision: null },
      "changelog",
    );
    assert.equal(r.status, 401);
    assert.equal(salvataggi.length, 0, "lo store è stato chiamato senza permesso");
  });

  it("pagina inesistente: 400, e lo store non viene toccato", async () => {
    const { store, salvataggi } = storeControllato({ ok: true, revisione: "mai" });
    const r = await pubblicaSu(
      appConStore(store),
      await cookieDiSessione(),
      { content: SEZIONI_MISTE, revision: null },
      "non-esiste",
    );
    assert.equal(r.status, 400);
    assert.equal(salvataggi.length, 0);
  });

  it("GET: contenuto e revisione escono dalla lettura unica dello store", async () => {
    const { store } = storeControllato(
      { ok: true, revisione: "mai" },
      {
        content: { blocks: [], sections: { hero: { heading: "dal negozio", body: "" } } },
        revisione: "r7",
      },
    );
    const r = await leggiSu(appConStore(store), await cookieDiSessione(), "immaginia-vs-canva");
    assert.equal(r.status, 200);
    const corpo = (await r.json()) as {
      content: { sections?: { hero?: { heading?: string } } } | null;
      revisione: string | null;
    };
    assert.equal(corpo.revisione, "r7");
    assert.equal(corpo.content?.sections?.hero?.heading, "dal negozio");
  });
});

// ── LA STESSA FUNZIONE, NON UNA COPIA ───────────────────────────────────────

describe("STRUTTURALE: il gestore delle pagine è uno solo", () => {
  it("admin.ts monta `creaRottePagine` e non definisce più un gestore suo", () => {
    // ⚠️ AFFERMAZIONE STRUTTURALE. Le prove sugli esiti girano su
    // `creaRottePagine(storeControllato)`: valgono solo se è **la stessa
    // funzione** che serve le richieste vere. Questa lo fissa — e vieta la
    // seconda copia, che è il modo in cui una prova comincia a misurare
    // qualcosa che nessun utente esegue.
    const sorgente = readFileSync(
      join(fileURLToPath(new URL("..", import.meta.url)), "src/app/api/[[...route]]/admin.ts"),
      "utf8",
    );
    assert.match(sorgente, /creaRottePagine\(/, "admin.ts non monta la funzione estratta");
    assert.doesNotMatch(
      sorgente,
      /"\/pages\/:page"/,
      "admin.ts definisce ancora un gestore delle pagine: sarebbe una seconda copia",
    );
  });
});
