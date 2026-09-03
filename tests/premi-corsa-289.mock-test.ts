// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA SULLA RISCOSSIONE DEI PREMI (voce 289) — PROVA DI RIPRODUZIONE.
//
// ⚠️ QUESTA PROVA DEVE ESSERE ROSSA. È materiale di diagnosi, non un cancello:
// per questo si chiama `.mock-test.ts` e NON `.test.ts` — `scripts/prove-unita.mjs`
// riga 70 raccoglie ogni file che finisce in `.test.ts`, e un rosso lì dentro
// romperebbe `npm run check` per chiunque altro stia lavorando sul repo. Non è
// registrata in `package.json`: si lancia a mano (il comando è in fondo).
//
// ── IL DIFETTO ──
// La cassa LEGGE il saldo (`src/app/api/[[...route]]/subscriptions.ts` righe
// 246-268: `statoPremi` → `mesiDisponibili` → coupon Stripe al 100%) e il
// webhook SCRIVE la spesa (righe 805-810: `segnaSpeso`). Fra le due c'è il
// viaggio dell'utente su Stripe: una sessione di checkout vive 24 ore. Due
// casse aperte prima che il primo webhook arrivi leggono **lo stesso saldo** e
// ricevono **due buoni pieni**.
//
// ── PERCHÉ NON BASTA UNA PROVA IN FILA ──
// Il difetto sequenziale — «disdici, riabbonati, riscuoti lo stesso saldo» — è
// stato CHIUSO il 9/8 (tabella `premio_speso`, migrazione v50, e il passaggio
// da `mesiTotali` a `mesiDisponibili`). Una prova in fila oggi è VERDE. Il
// primo caso qui sotto lo dimostra apposta: è il controllo positivo che
// separa «la cura del 9/8 regge» da «il banco non misura niente».
//
// ── COM'È COSTRUITO IL BANCO ──
// Nessun mock del database: un Postgres VERO (PGlite) dietro il finto endpoint
// HTTP di Neon di `scripts/db-locale-finto.mjs`, dirottato con `DB_LOCALE_FINTO`
// (il gancio è in `src/db/drizzle.ts` righe 78-80). Le tabelle le crea il
// migratore vero (`runAdminMigrations`), e le funzioni sotto prova sono quelle
// di produzione: `statoPremi`, `segnaSpeso`, `mesiDisponibili`. Niente Stripe,
// nessun pagamento, nessuna chiave: il coupon non si crea, se ne conta solo il
// valore in mesi.
//
//   node --import tsx --test tests/premi-corsa-289.mock-test.ts
//
// Manopole: PORTA_BANCO_289 (predefinita 4531), PARALLELE_289, LATENZA_289.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

/** La porta del banco. NON 4499: lì c'è un processo di un altro. */
const PORTA = Number(process.env.PORTA_BANCO_289 ?? 4531);
const PARALLELE = Number(process.env.PARALLELE_289 ?? 2);
/** Il viaggio dell'utente su Stripe, in millisecondi. La finestra vera è 24 h. */
const LATENZA = Number(process.env.LATENZA_289 ?? 0);

/** Tre amici paganti = tre mesi maturati. Il tetto vero e' 12 (TETTO_MESI_INVITI). */
const AMICI = 3;

type Premi = typeof import("../src/lib/server/premi");
type Puri = typeof import("../src/features/premi/premi");
type Migr = typeof import("../src/lib/server/admin-migrations");

let banco: ChildProcessWithoutNullStreams | null = null;
let premi: Premi;
let puri: Puri;

const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Accende il banco e aspetta che DICA di essere pronto. Mai uno `sleep` a caso. */
const accendiBanco = () =>
  new Promise<void>((risolvi, rifiuta) => {
    const p = spawn(
      process.execPath,
      ["scripts/db-locale-finto.mjs", `--porta=${PORTA}`],
      { cwd: RADICE, env: { ...process.env } },
    );
    banco = p;
    let uscita = "";
    const scaduto = setTimeout(
      () => rifiuta(new Error(`il banco non e' partito in 90 s:\n${uscita}`)),
      90_000,
    );
    p.stdout.on("data", (c: Buffer) => {
      uscita += String(c);
      if (uscita.includes("database finto pronto")) {
        clearTimeout(scaduto);
        risolvi();
      }
    });
    p.stderr.on("data", (c: Buffer) => {
      uscita += String(c);
    });
    p.on("exit", (code) => {
      clearTimeout(scaduto);
      rifiuta(new Error(`il banco e' morto (uscita ${code}):\n${uscita}`));
    });
  });

before(async () => {
  await accendiBanco();
  // ⚠️ PRIMA dell'import: `src/db/drizzle.ts` risolve la connessione nel momento
  // in cui il modulo viene valutato. Se questa riga arrivasse dopo, il driver
  // andrebbe a cercare Neon — cioe' fuori da questa macchina.
  process.env.DATABASE_URL = "postgresql://finto:finto@127.0.0.1:5432/finto";
  process.env.DB_LOCALE_FINTO = `http://127.0.0.1:${PORTA}/sql`;

  const migr: Migr = await import("../src/lib/server/admin-migrations");
  await migr.runAdminMigrations();

  premi = await import("../src/lib/server/premi");
  puri = await import("../src/features/premi/premi");
});

after(async () => {
  banco?.kill("SIGTERM");
  await attendi(200);
  if (banco && banco.exitCode === null) banco.kill("SIGKILL");
});

/** Il saldo di una persona, letto come lo legge la cassa. */
const saldo = async (chi: string): Promise<number> => {
  const stato = await premi.statoPremi(chi);
  return puri.mesiDisponibili(
    stato.invitatiPaganti,
    stato.segnalazioniAccettate,
    stato.mesiSpesi,
  );
};

/**
 * UNA riscossione, nella forma esatta del prodotto:
 *   1. la cassa legge il saldo e crea un buono da quel numero di mesi;
 *   2. l'utente va su Stripe (la latenza);
 *   3. il webhook scrive la spesa.
 * Torna i mesi REGALATI da questo giro.
 */
const riscossione = async (chi: string, riferimento: string): Promise<number> => {
  const mesi = await saldo(chi); // subscriptions.ts:250-255
  if (LATENZA > 0) await attendi(LATENZA);
  if (mesi > 0) await premi.segnaSpeso(chi, mesi, riferimento); // subscriptions.ts:809
  return mesi;
};

/**
 * ⚠️ OGNI CASO HA IL SUO UTENTE, E NON E' PIGNOLERIA. Al primo giro questa
 * prova era rossa per il motivo SBAGLIATO: il caso in fila aveva gia' speso il
 * saldo, e il caso in parallelo partiva da zero. Un rosso che arriva dalla
 * sporcizia del banco invece che dal difetto e' peggio di un verde: convince.
 */
const semina = async (chi: string): Promise<string> => {
  const codice = await premi.codicePersonale(chi);
  assert.ok(codice, "il banco non sa nemmeno creare un codice: non misura niente");
  for (let i = 0; i < AMICI; i++) {
    const amico = `${chi}-amico-${i}`;
    assert.ok(await premi.registraUso(codice, amico), `invito ${i} non registrato`);
    await premi.segnaPagato(amico);
  }
  return codice;
};

// ── 0 · CONTROLLO POSITIVO: il banco vede davvero il saldo ───────────────────
// Senza questo, ogni asserzione sotto direbbe «tutto a posto» sul nulla: un
// banco che risponde sempre zero fa passare qualunque prova sulla spesa.
test("controllo positivo: tre amici paganti valgono tre mesi", async () => {
  const io_ = "u-289-controllo";
  await semina(io_);
  const stato = await premi.statoPremi(io_);
  assert.equal(stato.invitatiPaganti, AMICI, "il registro non conta i paganti");
  assert.equal(stato.mesiSpesi, 0, "risulta gia' speso qualcosa: il banco e' sporco");
  assert.equal(await saldo(io_), AMICI, "il saldo di partenza non e' tre mesi");
});

// ── 1 · CONTROLLO POSITIVO: IN FILA IL DIFETTO NON C'E' PIU' ─────────────────
// E' la misura che separa i due difetti. La cura del 9/8 (premio_speso +
// mesiDisponibili) chiude la sequenza «disdici → riabbonati → riscuoti».
// Se questo caso diventasse rosso, sarebbe UN difetto solo e la diagnosi
// cambierebbe.
test("in fila: la seconda riscossione non da' niente (cura del 9/8)", async () => {
  const io_ = "u-289-fila";
  await semina(io_);
  const primo = await riscossione(io_, "sub_289_fila_A");
  const secondo = await riscossione(io_, "sub_289_fila_B");
  console.log(`[289] IN FILA: buoni=[${primo},${secondo}] su un saldo di ${AMICI}`);
  assert.equal(primo, AMICI, "la prima riscossione doveva dare tre mesi");
  assert.equal(secondo, 0, "in fila il saldo deve essere gia' a zero");
  assert.equal(primo + secondo, AMICI, "in fila si e' regalato piu' del saldo");
});

// ── 2 · LA CORSA: LE STESSE RISCOSSIONI, IN PARALLELO ────────────────────────
// ⚠️ Identica alla precedente in tutto tranne `Promise.all`. Se questa e' rossa
// e quella verde, il difetto e' la CONCORRENZA, non il conteggio.
test(`in parallelo: ${PARALLELE} riscossioni insieme non devono superare il saldo`, async () => {
  const io_ = "u-289-corsa";
  await semina(io_);
  const disponibile = await saldo(io_);
  assert.equal(disponibile, AMICI, "il banco non riparte da tre mesi");

  const buoni = await Promise.all(
    Array.from({ length: PARALLELE }, (_, i) =>
      riscossione(io_, `sub_289_par_${i}`),
    ),
  );
  const regalati = buoni.reduce((a, b) => a + b, 0);
  const spesi = (await premi.statoPremi(io_)).mesiSpesi;

  console.log(
    `[289] IN PARALLELO: parallele=${PARALLELE} latenza=${LATENZA}ms ` +
      `saldo=${disponibile} buoni=[${buoni.join(",")}] ` +
      `regalati=${regalati} registrati_come_spesi=${spesi}`,
  );

  assert.ok(
    regalati <= disponibile,
    `REGALATI ${regalati} MESI SU UN SALDO DI ${disponibile}. ` +
      `${PARALLELE} casse aperte insieme hanno letto lo stesso saldo e ricevuto ` +
      `${buoni.length} buoni: [${buoni.join(", ")}]. ` +
      `A listino il tetto e' 12 mesi (TETTO_MESI_INVITI), cioe' 189,60 € a persona, ` +
      `ripetibile per ogni checkout aperto nella finestra di 24 ore.`,
  );
});
