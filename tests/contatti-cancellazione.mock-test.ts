// ─────────────────────────────────────────────────────────────────────────────
// IL TESTO LIBERO NON SOPRAVVIVE ALLA ROTTURA DEL RAPPORTO (voce 36, 15/8).
//
// ── IL DIFETTO CHE QUESTA PROVA ESISTE PER FERMARE ──
// `chiudiRichiesteFra` è la pulizia che parte quando qualcuno **blocca**
// qualcun altro (`src/app/api/[[...route]]/social-messages.ts`). Chiudeva la
// richiesta — `stato = 'rifiutata'` — e lasciava nel database **il messaggio
// che quella persona aveva scritto**. Cioè: ti proteggi da qualcuno, e il suo
// testo resta conservato a tempo indeterminato in una riga che nessuno
// guarderà mai più. Non c'è nessuna finalità che lo tenga in piedi: la
// richiesta è chiusa, e il canale esiste proprio per non far circolare
// contenuti fuori dal controllo di chi li riceve.
//
// ── ⚠️ E CANCELLARE SOLO `messaggio` NON BASTA ──
// `impronta` è `motivo|normalizzaTesto(messaggio)` (`src/lib/contatti.ts`), e
// `normalizzaTesto` fa NFKC, taglia gli spazi e abbassa le maiuscole: il testo
// resta **leggibile**, solo in minuscolo. Svuotare `messaggio` lasciando
// `impronta` sposterebbe il contenuto di una colonna, non lo toglierebbe. Le
// due colonne si puliscono insieme o non si è pulito niente.
//
// ── PERCHÉ UNA PROVA SULLE ISTRUZIONI E NON SUL DATABASE ──
// Il database qui non c'è. Ma la domanda non è «che righe restano»: è **quale
// istruzione parte**, e quella si legge intercettando `@/db/drizzle` e
// guardando l'SQL che il prodotto produce davvero. È lo stesso schema di
// `tests/contatti-quota.mock-test.ts`.
//
// ⚠️ Si intercetta per PERCORSO ASSOLUTO: l'alias `@/db/drizzle` non viene
// catturato e la prova riceverebbe il database vero.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const DRIZZLE = pathToFileURL(path.join(RADICE, "src/db/drizzle.ts")).href; // cura 359-cancelli: file URL, non path (Windows)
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

const A = "utente-che-blocca";
const B = "utente-bloccato";
const ESTRANEO = "utente-che-non-c-entra";

/** Esegue la pulizia con il database intercettato e restituisce le istruzioni. */
const istruzioniDelBlocco = async (caso: string): Promise<string[]> => {
  const eseguite: string[] = [];
  M.module(DRIZZLE, {
    namedExports: {
      db: {
        execute: async (q: unknown) => {
          eseguite.push(testoSql(q));
          return { rows: [] };
        },
      },
      risolviConnessione: () => "finto",
    },
  });
  const store = (await import(`${STORE}?caso=${caso}`)) as {
    chiudiRichiesteFra: (a: string, b: string) => Promise<void>;
  };
  await store.chiudiRichiesteFra(A, B);
  M.reset();
  return eseguite;
};

/** Le sole istruzioni che toccano la tabella delle richieste. */
const suRichieste = (tutte: string[]): string[] =>
  tutte.filter((s) => /richiesta_contatto/i.test(s));

/** L'istruzione di pulizia vera e propria. */
const pulizia = (tutte: string[]): string => {
  const u = suRichieste(tutte).filter((s) => /^UPDATE/i.test(s.trim()));
  assert.equal(u.length, 1, `istruzioni di aggiornamento trovate: ${u.length}, attesa 1`);
  return u[0];
};

test("controllo positivo: la sonda vede davvero l'SQL del blocco", async () => {
  // Senza questo, ogni asserzione sotto direbbe «a posto» leggendo un elenco
  // vuoto — che è il modo tipico in cui una prova su un finto smette di misurare.
  const tutte = await istruzioniDelBlocco("positivo");
  assert.ok(tutte.length > 0, "nessuna istruzione intercettata: la sonda non misura");
  assert.ok(
    suRichieste(tutte).length > 0,
    "nessuna istruzione nomina richiesta_contatto: la sonda non misura",
  );
  assert.match(pulizia(tutte), /UPDATE "richiesta_contatto"/i);
});

test("bloccare qualcuno CANCELLA il testo che aveva scritto", async () => {
  const sql = pulizia(await istruzioniDelBlocco("testo"));
  assert.match(
    sql,
    /"messaggio"\s*=\s*''/i,
    "la pulizia chiude la richiesta ma lascia il messaggio nel database",
  );
});

test("e cancella anche l'impronta, che il messaggio lo contiene", async () => {
  const sql = pulizia(await istruzioniDelBlocco("impronta"));
  assert.match(
    sql,
    /"impronta"\s*=\s*''/i,
    "l'impronta resta: è motivo|testo normalizzato, cioè il messaggio in minuscolo",
  );
});

test("vale nei DUE versi: chi ha scritto e chi ha ricevuto", async () => {
  const sql = pulizia(await istruzioniDelBlocco("versi"));
  // Il blocco è unilaterale, la pulizia no: se valesse in un verso solo,
  // basterebbe essere stati il mittente per lasciare lì il proprio testo.
  const versoAB = new RegExp(`"mittenteId"\\s*=\\s*${A}[\\s\\S]*"destinatarioId"\\s*=\\s*${B}`);
  const versoBA = new RegExp(`"mittenteId"\\s*=\\s*${B}[\\s\\S]*"destinatarioId"\\s*=\\s*${A}`);
  assert.match(sql, versoAB, "manca il verso «chi blocca aveva scritto»");
  assert.match(sql, versoBA, "manca il verso «chi è bloccato aveva scritto»");
});

test("non tocca le righe di nessun altro", async () => {
  const tutte = await istruzioniDelBlocco("estranei");
  const sql = pulizia(tutte);
  // ⚠️ Il punto delicato di ogni pulizia: cancellare «tutto quello che
  // riguarda una persona» significherebbe toccare righe di terzi. Qui la
  // condizione nomina ESATTAMENTE i due, e nessun altro identificatore.
  assert.ok(sql.includes(A) && sql.includes(B), "la condizione non nomina i due interessati");
  assert.ok(!sql.includes(ESTRANEO), "la condizione nomina qualcuno che non c'entra");
  assert.doesNotMatch(
    sql,
    /WHERE\s+"stato"\s*=\s*'in_attesa'\s*$/i,
    "la condizione non è ristretta alla coppia",
  );
  // e nessuna cancellazione fisica di righe altrui
  for (const s of suRichieste(tutte)) {
    if (/^DELETE/i.test(s.trim())) {
      assert.ok(s.includes(A) && s.includes(B), `una DELETE non ristretta alla coppia: ${s}`);
    }
  }
});
