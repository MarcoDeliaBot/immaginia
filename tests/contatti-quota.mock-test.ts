// ─────────────────────────────────────────────────────────────────────────────
// IL LOCK C'È DAVVERO, ED È IL PRIMO (voce 36, 15/8).
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// `tests/contatti-quota-concorrenza.test.ts` prova il MODELLO: che la decisione
// sul tetto non venga presa in due tempi. Ma quel modello usa un finto database
// con una fila per mittente — la serratura è nel banco di prova, non nel
// prodotto. Se in produzione la transazione non prendesse nessun lock, quella
// prova resterebbe verde e il tetto sarebbe scavalcabile esattamente come
// prima.
//
// Qui si guarda il percorso di produzione: `dipendenzeReali().scriviSottoIlTetto`
// con `@/db/drizzle-tx` intercettato, e si legge la SEQUENZA DI ISTRUZIONI che
// esce davvero. Non è il sorgente letto con un'espressione regolare: è quello
// che il codice manda al database.
//
// Le quattro cose da tenere ferme:
//  1. si apre UNA transazione;
//  2. la PRIMA istruzione è il lock consultivo di transazione;
//  3. la chiave del lock contiene il MITTENTE — non è una costante, altrimenti
//     tutto il sito starebbe in una fila sola e il tetto di uno conterebbe le
//     richieste di un altro;
//  4. conteggio e inserimento vengono DOPO, e sulla STESSA transazione: un lock
//     preso su un'altra connessione non protegge niente.
//
// ── ⚠️ LIMITE DICHIARATO, E VALE PER TUTTO IL PROGETTO ──
// Che PostgreSQL onori davvero `pg_advisory_xact_lock` — cioè che la seconda
// transazione ASPETTI — non è provato qui e non è provato da nessuna parte in
// questo progetto. Servirebbe una corsa a due connessioni verso un database
// vero, che nessuna prova apre. Qui si prova che il lock viene CHIESTO, con la
// chiave giusta, nell'ordine giusto e sulla connessione giusta. Il resto è
// comportamento documentato di PostgreSQL, non una misura nostra.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const DRIZZLE = pathToFileURL(path.join(RADICE, "src/db/drizzle.ts")).href; // cura 359-cancelli: file URL, non path (Windows)
const DRIZZLE_TX = pathToFileURL(path.join(RADICE, "src/db/drizzle-tx.ts")).href; // cura 359-cancelli: file URL, non path (Windows)
const STORE = pathToFileURL(path.join(RADICE, "src/lib/server/contatti-store.ts")).href;

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
  reset: () => void;
};

/** Il testo di una query drizzle, parametri compresi. */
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

type Righe = { rows: unknown[] };

interface Registro {
  /** Ogni istruzione: su quale maniglia di transazione, e che testo aveva. */
  istruzioni: Array<{ maniglia: unknown; testo: string }>;
  transazioni: number;
  /** ⚠️ Quello che passa dalla connessione NON transazionale: lì il lock non vale. */
  fuoriTransazione: string[];
}

/**
 * Monta un finto `getDbTx` che registra tutto, e restituisce
 * `scriviSottoIlTetto` da un'istanza FRESCA del modulo di prodotto.
 */
const conTransazione = async (
  conteggio: number,
  righeInserite: number,
  caso: string,
  attesa: number | null = 900,
) => {
  M.reset();
  const registro: Registro = { istruzioni: [], transazioni: 0, fuoriTransazione: [] };

  // ⚠️ Anche `@/db/drizzle` va intercettato: `ensureContattiTables` lo usa, e
  // senza intercettarlo la prova proverebbe ad aprire una connessione vera.
  M.module(DRIZZLE, {
    namedExports: {
      db: {
        execute: async (q: unknown): Promise<Righe> => {
          registro.fuoriTransazione.push(testoSql(q));
          return { rows: [] };
        },
      },
      risolviConnessione: () => "finto",
    },
  });

  M.module(DRIZZLE_TX, {
    namedExports: {
      getDbTx: async () => ({
        transaction: async (corpo: (tx: unknown) => Promise<unknown>) => {
          registro.transazioni += 1;
          const maniglia = { nome: `tx-${registro.transazioni}` };
          const tx = {
            ...maniglia,
            execute: async (q: unknown): Promise<Righe> => {
              const testo = testoSql(q);
              registro.istruzioni.push({ maniglia, testo });
              if (/SELECT COUNT/i.test(testo)) {
                return { rows: [{ n: conteggio, attesa }] };
              }
              if (/INSERT INTO/i.test(testo)) {
                return { rows: new Array(righeInserite).fill({ id: "r1" }) };
              }
              return { rows: [] };
            },
          };
          return corpo(tx);
        },
      }),
      chiudiDbTx: async () => {},
    },
  });

  const store = (await import(`${STORE}?caso=${caso}`)) as {
    dipendenzeReali: (
      notifica: () => Promise<void>,
      registra: () => void,
    ) => {
      scriviSottoIlTetto: (
        dati: Record<string, string>,
        tetto: { limite: number; ore: number },
      ) => Promise<{ esito: string }>;
    };
  };

  const deps = store.dipendenzeReali(
    async () => {},
    () => {},
  );
  return { deps, registro };
};

const DATI = {
  id: "r1",
  mittenteId: "cliente-42",
  destinatarioId: "creator-7",
  motivo: "lavoro",
  messaggio: "Ciao, mi servirebbe una locandina per un concerto a maggio.",
  impronta: "lavoro|ciao",
};

const TETTO = { limite: 5, ore: 24 };

// ── 1 · IL CONTROLLO POSITIVO DELLA SONDA ────────────────────────────────────
test("la sonda vede davvero le istruzioni della transazione", async () => {
  const { deps, registro } = await conTransazione(0, 1, "sonda");
  const esito = await deps.scriviSottoIlTetto(DATI, TETTO);

  assert.equal(esito.esito, "scritta");
  assert.ok(
    registro.istruzioni.length >= 3,
    `registrate solo ${registro.istruzioni.length} istruzioni: la sonda legge il vuoto`,
  );
  assert.equal(registro.transazioni, 1, "il lavoro non sta in UNA transazione sola");
});

// ── 2 · ⚠️ IL LOCK È IL PRIMO, E LA CHIAVE È DEL MITTENTE ───────────────────
test("la prima istruzione è il lock consultivo, con la chiave del mittente", async () => {
  const { deps, registro } = await conTransazione(0, 1, "lock-primo");
  await deps.scriviSottoIlTetto(DATI, TETTO);

  const prima = registro.istruzioni[0]?.testo ?? "";
  assert.match(
    prima,
    /pg_advisory_xact_lock/i,
    `la prima istruzione della transazione non è il lock: «${prima.slice(0, 80)}»`,
  );
  assert.ok(
    prima.includes(DATI.mittenteId),
    "la chiave del lock non contiene il mittente: è una costante, e mette tutto il sito in una fila sola",
  );
  assert.match(prima, /contatti:/, "la chiave non è nello spazio dei nomi dei contatti");
});

test("il lock viene PRIMA del conteggio e prima della scrittura", async () => {
  const { deps, registro } = await conTransazione(0, 1, "ordine");
  await deps.scriviSottoIlTetto(DATI, TETTO);

  const posizione = (schema: RegExp) =>
    registro.istruzioni.findIndex((i) => schema.test(i.testo));
  const lock = posizione(/pg_advisory_xact_lock/i);
  const conteggio = posizione(/SELECT COUNT/i);
  const inserimento = posizione(/INSERT INTO "richiesta_contatto"/i);

  assert.ok(lock >= 0, "nessun lock consultivo");
  assert.ok(conteggio >= 0, "nessun conteggio");
  assert.ok(inserimento >= 0, "nessun inserimento");
  // ⚠️ Un lock preso DOPO il conteggio non protegge il conteggio: è la corsa
  // di prima con una serratura decorativa.
  assert.ok(lock < conteggio, "il lock arriva dopo il conteggio: non protegge niente");
  assert.ok(conteggio < inserimento, "si scrive prima di aver contato");
});

test("lock, conteggio e scrittura stanno sulla STESSA transazione", async () => {
  const { deps, registro } = await conTransazione(0, 1, "stessa-tx");
  await deps.scriviSottoIlTetto(DATI, TETTO);

  const maniglie = new Set(registro.istruzioni.map((i) => i.maniglia));
  assert.equal(
    maniglie.size,
    1,
    "le istruzioni viaggiano su connessioni diverse: un lock preso altrove non vale",
  );
  assert.equal(registro.transazioni, 1);
});

// ── 3 · IL TETTO SI DECIDE DENTRO LA SERRATURA ──────────────────────────────
test("tetto pieno: si conta dentro il lock e NON si scrive", async () => {
  const { deps, registro } = await conTransazione(TETTO.limite, 0, "tetto-pieno");
  const esito = await deps.scriviSottoIlTetto(DATI, TETTO);

  assert.equal(esito.esito, "tetto");
  assert.match(registro.istruzioni[0]?.testo ?? "", /pg_advisory_xact_lock/i);
  assert.equal(
    registro.istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length,
    0,
    "col tetto pieno è stata mandata una INSERT lo stesso",
  );
});

test("sotto il tetto si scrive, e l'ordine resta quello", async () => {
  // Il controesempio: senza, «non scrive mai» supererebbe la prova qui sopra.
  const { deps, registro } = await conTransazione(TETTO.limite - 1, 1, "sotto-tetto");
  const esito = await deps.scriviSottoIlTetto(DATI, TETTO);

  assert.equal(esito.esito, "scritta");
  assert.equal(
    registro.istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length,
    1,
  );
});

// ── 3-bis · ⚠️ L'ATTESA SI CALCOLA DENTRO LA STESSA TRANSAZIONE ────────────
//
// Il rifiuto per tetto pieno restituiva `retryAfter: 0`. Il numero giusto —
// quando la richiesta più vecchia esce dalla finestra — vive nella stessa
// tabella, sullo stesso indice, dentro lo stesso lock. Deve quindi uscire dalla
// query che c'è già: nessun secondo viaggio, nessun secondo lock, e soprattutto
// nessuna lettura fuori dalla transazione, dove il lock non protegge più niente.
test("l'attesa esce dalla STESSA istruzione del conteggio", async () => {
  const { deps, registro } = await conTransazione(5, 0, "attesa-stessa-query", 1234);
  await deps.scriviSottoIlTetto(DATI, TETTO);

  const letture = registro.istruzioni.filter((i) => /^SELECT (?!pg_advisory)/i.test(i.testo));
  assert.equal(
    letture.length,
    1,
    `dentro la transazione ci sono ${letture.length} letture: l'attesa costa un viaggio in più`,
  );
  assert.match(
    letture[0]?.testo ?? "",
    /COUNT/i,
    "la lettura non è più quella del conteggio",
  );
});

test("il numero restituito è QUELLO DEL DATABASE, non uno inventato", async () => {
  // ⚠️ È la prova che distingue un calcolo da un segnaposto: se lo store
  // rispondesse con una costante, o con zero, il valore del finto database non
  // comparirebbe da nessuna parte.
  for (const dato of [1, 37, 1234, 86_399]) {
    const { deps } = await conTransazione(5, 0, `attesa-${dato}`, dato);
    const esito = (await deps.scriviSottoIlTetto(DATI, TETTO)) as {
      esito: string;
      attesaSecondi?: number;
    };
    assert.equal(esito.esito, "tetto");
    assert.equal(
      esito.attesaSecondi,
      dato,
      "l'attesa non arriva dal database: è un valore inventato dallo store",
    );
  }
});

test("nessuna lettura del conteggio fuori dalla transazione", async () => {
  const { deps, registro } = await conTransazione(5, 0, "niente-fuori", 60);
  await deps.scriviSottoIlTetto(DATI, TETTO);

  const conteggiFuori = registro.fuoriTransazione.filter((t) => /SELECT COUNT/i.test(t));
  assert.equal(
    conteggiFuori.length,
    0,
    "il conteggio è stato letto anche fuori dalla transazione, dove il lock non vale",
  );
});

test("un'attesa non valida dal database diventa «guasto», non un numero inventato", async () => {
  // ⚠️ Con il tetto pieno l'attesa esiste sempre (c'è almeno una riga). Se il
  // database rispondesse comunque `null`, l'unica risposta onesta è «non ho
  // potuto»: inventare 1 vorrebbe dire mandare qualcuno a riprovare subito.
  for (const rotto of [null, 0]) {
    const { deps } = await conTransazione(5, 0, `attesa-rotta-${rotto}`, rotto);
    const esito = await deps.scriviSottoIlTetto(DATI, TETTO);
    assert.equal(
      esito.esito,
      "guasto",
      `un'attesa «${rotto}» è stata trasformata in un tetto con un numero inventato`,
    );
  }
});

test("l'inserimento ammesso resta invariato: tre istruzioni e nessuna in più", async () => {
  const { deps, registro } = await conTransazione(0, 1, "ammesso-invariato", null);
  const esito = await deps.scriviSottoIlTetto(DATI, TETTO);

  assert.equal(esito.esito, "scritta");
  assert.equal(
    registro.istruzioni.length,
    3,
    `il percorso ammesso manda ${registro.istruzioni.length} istruzioni invece di tre`,
  );
  assert.equal(
    registro.fuoriTransazione.filter((t) => /SELECT COUNT|INSERT INTO/i.test(t)).length,
    0,
    "il percorso ammesso interroga il database anche fuori dalla transazione",
  );
});

// ── 4 · LE ALTRE DUE RISPOSTE, SEMPRE DAL PERCORSO VERO ─────────────────────
test("zero righe dall'INSERT vuol dire duplicata, non guasto", async () => {
  const { deps } = await conTransazione(0, 0, "duplicata");
  const esito = await deps.scriviSottoIlTetto(DATI, TETTO);
  assert.equal(esito.esito, "duplicata");
});

// ─────────────────────────────────────────────────────────────────────────────
// 5 · LA ROTTA SERIALIZZA L'ATTESA, E NON LA INGHIOTTE
//
// ── ⚠️ IL FILTRO CHE HA NASCOSTO IL DIFETTO PER UN CICLO INTERO ──
// `contatti.ts:203-209` serializzava l'attesa così:
//
//     ...(esito.retryAfter ? { retryAfter: esito.retryAfter } : {})
//
// Un controllo di verità. Lo `0` del tetto pieno era falsy, quindi il campo
// spariva e il 429 usciva muto — ed è la ragione per cui uno zero sbagliato è
// rimasto in produzione senza che nessuna prova lo vedesse: la rotta lo
// cancellava prima che arrivasse a qualcuno.
//
// Adesso il filtro guarda `undefined`. Quello che lo store dice ESCE, giusto o
// sbagliato che sia: se un giorno tornasse a dire zero, si vedrebbe.
//
// Qui si chiama il route handler VERO — lo stesso `POST` che esegue Next, con
// il montaggio Hono di `route.ts` compreso — con una sessione firmata davvero.
// ─────────────────────────────────────────────────────────────────────────────
const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-contatti-0123456789abcdef";
const NOME_COOKIE = "__Secure-authjs.session-token";
const ROTTA = pathToFileURL(path.join(RADICE, "src/app/api/[[...route]]/route.ts")).href;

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

/**
 * Monta la rotta vera con lo store intercettato, per poter far uscire un
 * rifiuto per tetto senza database.
 *
 * ⚠️ `@/db/drizzle` risponde alla sola lettura che serve prima del rifiuto: la
 * risoluzione dell'@handle (`userIdByHandleStretto`). Senza, la rotta
 * risponderebbe 503 e non arriverebbe mai al ramo che ci interessa.
 */
let rifiutoCorrente: Record<string, unknown> = {};
let rottaCaricata: Promise<{ POST: (r: Request) => Promise<Response> }> | null = null;

const preparaRotta = async () => {
  // ⚠️ La rotta si carica UNA volta sola, e l'esito lo decide una variabile.
  // Registrare di nuovo il finto store e reimportare la rotta con un'altra
  // stringa di query non basta: il modulo intercettato resta quello di prima, e
  // la seconda prova riceveva la risposta della prima. Misurato: 429 dove
  // doveva uscire 403.
  if (rottaCaricata) return rottaCaricata;
  M.reset();
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;

  M.module(DRIZZLE, {
    namedExports: {
      db: {
        execute: async (q: unknown): Promise<Righe> => {
          const t = testoSql(q);
          if (/FROM "user"/i.test(t)) return { rows: [{ id: "creator-7" }] };
          return { rows: [] };
        },
      },
      risolviConnessione: () => "finto",
    },
  });

  const STORE_PATH = pathToFileURL(path.join(RADICE, "src/lib/server/contatti-store.ts")).href; // cura 359-cancelli: file URL, non path (Windows)
  M.module(STORE_PATH, {
    namedExports: {
      creaRichiestaContatto: async () => rifiutoCorrente,
      dipendenzeReali: () => ({}),
      agisciSuRichiesta: async () => ({ ok: false, errore: "non-trovata" }),
      daLeggere: async () => 0,
      richiesteDi: async () => ({ ricevute: [], inviate: [] }),
      segnaLette: async () => {},
      contattoAccettato: async () => false,
      formattaRichiesta: () => ({}),
      dipendenzeAzioneReali: {},
      chiudiRichiesteFra: async () => {},
      preferenzaContatti: async () => "tutti",
      politicaContatto: async () => ({
        aperti: false,
        puoi: false,
        inAttesa: false,
        accettata: false,
      }),
    },
  });

  rottaCaricata = import(`${ROTTA}?rotta=unica`) as Promise<{
    POST: (r: Request) => Promise<Response>;
  }>;
  return rottaCaricata;
};

const conRotta = async (rifiuto: Record<string, unknown>) => {
  rifiutoCorrente = rifiuto;
  const rotta = await preparaRotta();
  const risposta = await rotta.POST(
    new Request(`${BASE}/api/contatti`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: await sessione("cliente-42"),
        origin: BASE,
      },
      body: JSON.stringify({
        handle: "ada",
        motivo: "lavoro",
        messaggio: "Buongiorno, mi servirebbe una locandina per un concerto di maggio.",
      }),
    }),
  );
  return risposta;
};

test("[rotta] il 429 porta l'attesa nel corpo E nell'intestazione", async () => {
  const r = await conRotta({ ok: false, motivo: "limite-raggiunto", retryAfter: 4242 });
  assert.equal(r.status, 429, "il tetto pieno non risponde 429");
  const corpo = (await r.json()) as { error?: string; retryAfter?: number };
  assert.equal(corpo.error, "limite");
  assert.equal(corpo.retryAfter, 4242, "l'attesa non è nel corpo della risposta");
  assert.equal(
    r.headers.get("Retry-After"),
    "4242",
    "manca l'intestazione Retry-After: il client deve indovinare quando riprovare",
  );
});

test("[rotta] un'attesa di zero NON viene inghiottita dal filtro di verità", async () => {
  // ⚠️ Zero dallo store è un difetto dello store. La rotta non deve nasconderlo:
  // è esattamente così che uno zero sbagliato è sopravvissuto a un ciclo intero.
  const r = await conRotta({ ok: false, motivo: "limite-raggiunto", retryAfter: 0 });
  assert.equal(r.status, 429);
  const corpo = (await r.json()) as { retryAfter?: number };
  assert.equal(
    corpo.retryAfter,
    0,
    "il filtro di verità ha cancellato il campo: un valore sbagliato resta invisibile",
  );
  assert.equal(r.headers.get("Retry-After"), "0");
});

test("[rotta] un rifiuto senza attesa non inventa nessuna intestazione", async () => {
  // Il controesempio: `contatti-chiusi` non ha un'attesa, e non deve averne una.
  const r = await conRotta({ ok: false, motivo: "contatti-chiusi" });
  assert.equal(r.status, 403);
  const corpo = (await r.json()) as { retryAfter?: number };
  assert.equal(corpo.retryAfter, undefined, "è comparsa un'attesa dal nulla");
  assert.equal(r.headers.get("Retry-After"), null, "intestazione inventata su un rifiuto senza attesa");
});
