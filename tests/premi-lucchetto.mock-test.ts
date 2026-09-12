// ────────────────────────────────────────────────────�
// IL LUCCHETTO DELLA CASSA DEI PREMI C'E' DAVVERO, ED E' IL PRIMO (tranche 0
// della voce 248, 3/9).
//
// ── PERCHE' QUESTO FILE ESISTE ──
// `e2e/test-tre-corse-pg.ts` prova la corsa contro un Postgres vero, ma vuole
// un contenitore acceso. Qui si guarda il PERCORSO di produzione senza database:
// `prenotaPremioAllaCassa` con `@/db/drizzle-tx` intercettato, e si legge la
// SEQUENZA DI ISTRUZIONI che esce davvero — non il sorgente con un'espressione
// regolare, ma quello che il codice manda al database.
//
// Le quattro cose da tenere ferme (le stesse di `contatti-quota.mock-test.ts`):
//  1. si apre UNA transazione;
//  2. la PRIMA istruzione e' il lock consultivo di transazione;
//  3. la chiave del lock contiene la PERSONA — non e' una costante: altrimenti
//     tutte le casse del sito starebbero in una fila sola;
//  4. la lettura del saldo e la scrittura della prenotazione vengono DOPO, e
//     sulla STESSA transazione: un lock preso su un'altra connessione non
//     protegge niente — ed e' esattamente cio' che faceva `statoPremi`, che
//     legge col `db` di neon-http.
//
// Si chiama `.mock-test.ts` e non `.test.ts` perche' usa `mock.module`, che
// vuole `--experimental-test-module-mocks`: `scripts/prove-unita.mjs` non lo
// passa. Si lancia con `npm run test:premi-lucchetto`.
// ────────────────────────────────────────────────────�
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const DRIZZLE = pathToFileURL(path.join(RADICE, "src/db/drizzle.ts")).href; // cura 359-cancelli: file URL, non path (Windows)
const DRIZZLE_TX = pathToFileURL(path.join(RADICE, "src/db/drizzle-tx.ts")).href; // cura 359-cancelli: file URL, non path (Windows)
const PREMI = pathToFileURL(path.join(RADICE, "src/lib/server/premi.ts")).href;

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
  istruzioni: Array<{ maniglia: unknown; testo: string }>;
  transazioni: number;
  /** ⚠️ Quello che passa dalla connessione NON transazionale: li' il lock non vale. */
  fuoriTransazione: string[];
}

/**
 * Monta un finto `getDbTx` che registra tutto e risponde con un saldo scelto,
 * e restituisce `prenotaPremioAllaCassa` da un'istanza FRESCA del modulo.
 */
const conTransazione = async (saldo: { paganti: number; spesi: number }, caso: string) => {
  M.reset();
  const registro: Registro = { istruzioni: [], transazioni: 0, fuoriTransazione: [] };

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
              if (/FROM "premio_codice"/i.test(testo)) return { rows: [{ codice: "CODICEX" }] };
              if (/DISTINCT ON/i.test(testo)) return { rows: [{ n: saldo.paganti }] };
              if (/FROM "premio_uso" WHERE "codice"/i.test(testo)) return { rows: [{ tot: saldo.paganti }] };
              if (/FROM "feedback"/i.test(testo)) return { rows: [{ tot: 0 }] };
              if (/SUM\("mesi"\)/i.test(testo)) return { rows: [{ n: saldo.spesi }] };
              if (/INSERT INTO "premio_speso"/i.test(testo)) return { rows: [{ riferimento: "x" }] };
              return { rows: [] };
            },
          };
          return corpo(tx);
        },
      }),
      chiudiDbTx: async () => {},
    },
  });

  const modulo = (await import(`${PREMI}?caso=${caso}`)) as {
    prenotaPremioAllaCassa: (
      userId: string,
      decidi: (s: { invitatiPaganti: number; segnalazioniAccettate: number; mesiSpesi: number }) => number,
    ) => Promise<{ mesi: number; riferimento: string | null }>;
  };
  return { prenota: modulo.prenotaPremioAllaCassa, registro };
};

const PERSONA = "persona-289";
/** La decisione della cassa: tutto il saldo, sul mensile. */
const tuttoIlSaldo = (s: { invitatiPaganti: number; segnalazioniAccettate: number; mesiSpesi: number }) =>
  Math.max(0, s.invitatiPaganti - s.mesiSpesi);

// ── 1 · IL CONTROLLO POSITIVO DELLA SONDA ────────────────────────────────────
test("la sonda vede davvero le istruzioni della transazione", async () => {
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 0 }, "sonda");
  const esito = await prenota(PERSONA, tuttoIlSaldo);
  assert.equal(esito.mesi, 3);
  assert.match(esito.riferimento ?? "", /^prenotazione:/);
  assert.ok(registro.istruzioni.length >= 4, `registrate solo ${registro.istruzioni.length} istruzioni: la sonda legge il vuoto`);
  assert.equal(registro.transazioni, 1, "il lavoro non sta in UNA transazione sola");
});

// ── 2 · ⚠️ IL LOCK E' IL PRIMO, E LA CHIAVE E' DELLA PERSONA ────────────────
test("la prima istruzione e' il lock consultivo, con la chiave della persona", async () => {
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 0 }, "lock-primo");
  await prenota(PERSONA, tuttoIlSaldo);
  const prima = registro.istruzioni[0]?.testo ?? "";
  assert.match(prima, /pg_advisory_xact_lock/i, `la prima istruzione non e' il lock: «${prima.slice(0, 80)}»`);
  assert.ok(prima.includes(PERSONA), "la chiave del lock non contiene la persona: e' una costante, e mette tutte le casse in una fila sola");
  assert.match(prima, /premi:/, "la chiave non e' nello spazio dei nomi dei premi");
});

test("il lock viene PRIMA della lettura del saldo e prima della scrittura", async () => {
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 0 }, "ordine");
  await prenota(PERSONA, tuttoIlSaldo);
  const posizione = (schema: RegExp) => registro.istruzioni.findIndex((i) => schema.test(i.testo));
  const lock = posizione(/pg_advisory_xact_lock/i);
  const spesi = posizione(/SUM\("mesi"\)/i);
  const paganti = posizione(/DISTINCT ON/i);
  const inserimento = posizione(/INSERT INTO "premio_speso"/i);
  assert.ok(lock >= 0 && spesi >= 0 && paganti >= 0 && inserimento >= 0, "manca un'istruzione");
  assert.ok(lock < spesi && lock < paganti, "il lock arriva dopo una lettura: non la protegge");
  assert.ok(spesi < inserimento && paganti < inserimento, "si scrive prima di aver letto");
});

test("lock, letture e scrittura stanno sulla STESSA transazione — e niente passa da neon-http", async () => {
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 0 }, "stessa-tx");
  await prenota(PERSONA, tuttoIlSaldo);
  const maniglie = new Set(registro.istruzioni.map((i) => i.maniglia));
  assert.equal(maniglie.size, 1, "le istruzioni viaggiano su connessioni diverse: un lock preso altrove non vale");
  assert.equal(registro.transazioni, 1);
  // ⚠️ E' la trappola di `statoPremi`: legge col `db` di neon-http, cioe' su
  // un'altra connessione, dove il lock non protegge niente. Qui non deve
  // passare NESSUNA lettura del saldo fuori dalla transazione.
  const fuori = registro.fuoriTransazione.filter((t) => /premio_/i.test(t));
  assert.deepEqual(fuori, [], `letture dei premi fuori dalla transazione: ${fuori.join(" | ")}`);
});

// ── 3 · LA DECISIONE SI PRENDE DENTRO IL LUCCHETTO ──────────────────────────
test("saldo a zero: si legge dentro il lock e NON si scrive", async () => {
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 3 }, "saldo-zero");
  const esito = await prenota(PERSONA, tuttoIlSaldo);
  assert.equal(esito.mesi, 0);
  assert.equal(esito.riferimento, null);
  assert.match(registro.istruzioni[0]?.testo ?? "", /pg_advisory_xact_lock/i);
  assert.equal(registro.istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length, 0, "col saldo a zero e' stata mandata una INSERT lo stesso");
});

test("la regola non puo' chiedere piu' del saldo: chi decide troppo non scrive", async () => {
  // Il controesempio della prova sopra, e una difesa in piu': se la decisione
  // pura chiedesse dieci mesi su un saldo di tre, la prenotazione non parte.
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 0 }, "troppo");
  const esito = await prenota(PERSONA, () => 10);
  assert.equal(esito.mesi, 0);
  assert.equal(registro.istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length, 0);
});

test("sotto il saldo si scrive, con i mesi decisi e un riferimento provvisorio", async () => {
  const { prenota, registro } = await conTransazione({ paganti: 3, spesi: 1 }, "sotto");
  const esito = await prenota(PERSONA, tuttoIlSaldo);
  assert.equal(esito.mesi, 2);
  const ins = registro.istruzioni.filter((i) => /INSERT INTO "premio_speso"/i.test(i.testo));
  assert.equal(ins.length, 1);
  assert.ok(ins[0].testo.includes("prenotazione:"), "il riferimento non e' provvisorio");
  assert.ok(ins[0].testo.includes(PERSONA));
});

// ═══ CORSA 2 — LO SCONTO D'INVITO: LA STESSA MANO, LA CHIAVE DEL CODICE ══════

/** Come `conTransazione`, ma per `prenotaScontoInvito`: il conteggio del mese lo sceglie la prova. */
const conTransazioneInvito = async (usati: number, caso: string) => {
  M.reset();
  const registro: Registro = { istruzioni: [], transazioni: 0, fuoriTransazione: [] };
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
              if (/SELECT COUNT/i.test(testo)) return { rows: [{ n: usati }] };
              if (/INSERT INTO "premio_sconto"/i.test(testo)) return { rows: [{ id: "x" }] };
              return { rows: [] };
            },
          };
          return corpo(tx);
        },
        execute: async () => ({ rows: [] }),
      }),
      chiudiDbTx: async () => {},
    },
  });
  const modulo = (await import(`${PREMI}?caso=invito-${caso}`)) as {
    prenotaScontoInvito: (
      codice: string,
      userId: string,
      decidi: (usati: number) => boolean,
    ) => Promise<{ concesso: boolean; id: string | null }>;
  };
  return { prenota: modulo.prenotaScontoInvito, registro };
};

const CODICE = "INVITOX";
const sottoIlTetto = (usati: number) => usati < 5;

test("invito: la prima istruzione e' il lock, con la chiave del CODICE (e' lui che ha il tetto)", async () => {
  const { prenota, registro } = await conTransazioneInvito(4, "lock");
  const esito = await prenota(CODICE, "amico-1", sottoIlTetto);
  assert.equal(esito.concesso, true);
  const prima = registro.istruzioni[0]?.testo ?? "";
  assert.match(prima, /pg_advisory_xact_lock/i, `la prima istruzione non e' il lock: «${prima.slice(0, 80)}»`);
  assert.ok(prima.includes(CODICE), "la chiave del lock non contiene il codice");
  assert.match(prima, /premi:invito:/, "la chiave non e' nello spazio dei nomi dello sconto d'invito");
  assert.equal(prima.includes("amico-1"), false, "la chiave e' della PERSONA: due amici dello stesso codice non si aspetterebbero");
});

test("invito: conteggio e scrittura DOPO il lock, sulla STESSA transazione, niente da neon-http", async () => {
  const { prenota, registro } = await conTransazioneInvito(4, "ordine");
  await prenota(CODICE, "amico-1", sottoIlTetto);
  const posizione = (schema: RegExp) => registro.istruzioni.findIndex((i) => schema.test(i.testo));
  const lock = posizione(/pg_advisory_xact_lock/i);
  const conteggio = posizione(/SELECT COUNT/i);
  const inserimento = posizione(/INSERT INTO "premio_sconto"/i);
  assert.ok(lock >= 0 && conteggio >= 0 && inserimento >= 0);
  assert.ok(lock < conteggio, "il lock arriva dopo il conteggio: non protegge niente");
  assert.ok(conteggio < inserimento, "si scrive prima di aver contato");
  assert.equal(new Set(registro.istruzioni.map((i) => i.maniglia)).size, 1);
  assert.equal(registro.transazioni, 1);
  assert.deepEqual(registro.fuoriTransazione.filter((t) => /premio_/i.test(t)), []);
});

test("invito: al tetto si conta dentro il lock e NON si scrive", async () => {
  const { prenota, registro } = await conTransazioneInvito(5, "tetto");
  const esito = await prenota(CODICE, "amico-6", sottoIlTetto);
  assert.equal(esito.concesso, false);
  assert.equal(esito.id, null);
  assert.equal(registro.istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length, 0, "al tetto e' partita una INSERT lo stesso");
});

test("invito: la scrittura porta il codice e la persona, e l'id torna alla cassa", async () => {
  const { prenota, registro } = await conTransazioneInvito(0, "sotto");
  const esito = await prenota(CODICE, "amico-2", sottoIlTetto);
  assert.equal(esito.concesso, true);
  assert.ok(esito.id, "senza id la scadenza non saprebbe cosa togliere");
  const ins = registro.istruzioni.filter((i) => /INSERT INTO "premio_sconto"/i.test(i.testo));
  assert.equal(ins.length, 1);
  assert.ok(ins[0].testo.includes(CODICE) && ins[0].testo.includes("amico-2"));
});
