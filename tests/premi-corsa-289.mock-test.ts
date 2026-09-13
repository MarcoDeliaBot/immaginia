// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA SULLA RISCOSSIONE DEI PREMI (voce 289) — IL BANCO DELLA CURA.
//
// ── LA STORIA ──
// La cassa LEGGEVA il saldo (`statoPremi` → `mesiDisponibili` → coupon Stripe
// al 100%) e il webhook SCRIVEVA la spesa (`segnaSpeso`), con il viaggio della
// persona su Stripe in mezzo: una sessione di checkout vive 24 ORE, quindi due
// casse aperte insieme leggevano lo stesso saldo e ricevevano due buoni pieni
// — `buoni=[3,3] regalati=6` su un saldo di 3; 189,60 € a persona, ripetibili
// per ogni cassa aperta nella finestra. Il difetto in FILA («disdici,
// riabbonati, riscuoti») era chiuso dal 9/8 (tabella `premio_speso`, migrazione
// v50); la CONCORRENZA è stata chiusa dalla tranche 0 della corsa (fusa il
// 3/9): la cassa ora PRENOTA il saldo sotto lucchetto nell'istante in cui si
// apre (`prenotaPremioAllaCassa`), il webhook CONFERMA la prenotazione
// (`confermaPrenotazionePremio`, ripetibile: una riconsegna non raddoppia) e
// la scadenza della sessione la LIBERA (`annullaPrenotazionePremio` — un
// carrello abbandonato non brucia i mesi di nessuno).
//
// ── COSA MISURA OGGI (lettera 287) ── le funzioni sotto prova sono quelle di
// produzione: la cassa nella forma ESATTA di `subscriptions.ts` — prenota →
// viaggio su Stripe → conferma — con l'asserzione puntuale della lettera: UNA
// SOLA cassa riceve il buono pieno, le altre il ripiego (`[3, 0]`); il saldo
// prenotato si VEDE (la seconda cassa legge zero); il webhook non consuma due
// volte sulla stessa sessione (`confermata` poi `gia-confermata`); la scadenza
// allineata alla sessione libera il saldo. L'ultimo caso è il controllo
// positivo della lettera — tolta la prenotazione (la forma vecchia), la corsa
// TORNA: quel caso DEVE RESTARE ROSSO a ogni lancio. È materiale di diagnosi,
// non un cancello: per questo il banco si chiama `.mock-test.ts` e NON
// `.test.ts` — `scripts/prove-unita.mjs` riga 70 raccoglie ogni file che
// finisce in `.test.ts`, e il rosso voluto romperebbe `npm run check` per
// chiunque altro stia lavorando sul repo. Non è registrato in `package.json`:
// si lancia a mano.
//
// ── COM'È COSTRUITO IL BANCO ── un Postgres VERO (PGlite) da `scripts/
// db-locale-finto.mjs`, importato NEL PROCESSO della prova (export
// `dbDelBanco`, lettera 287): l'endpoint HTTP finto (dirottato con
// `DB_LOCALE_FINTO`, gancio in `src/db/drizzle.ts` righe 78-80) serve le
// letture e le scritture di `drizzle.ts`, mentre le TRANSAZIONI della
// prenotazione passano da `getDbTx` — il driver neon-serverless, che parla via
// WebSocket e contro un endpoint HTTP non può esistere (misurato il 12/9:
// `ErrorEvent` su una porta dove non c'è nessuno). Il lucchetto si prova
// quindi per davvero iniettando `getDbTx` con `mock.module` su
// `src/db/drizzle-tx.ts`: drizzle parlante PGlite — LO STESSO Postgres che sta
// dietro l'endpoint HTTP. Un solo database, due modi di parlargli. Niente
// Stripe, nessun pagamento, nessuna chiave: il coupon non si crea, se ne
// conta solo il valore in mesi.
//
//   node --import tsx --experimental-test-module-mocks --test \
//     tests/premi-corsa-289.mock-test.ts
//
// Manopole: PORTA_BANCO_FINTO (predefinita 4531), PARALLELE_289 (2),
// LATENZA_289 (25 ms; la finestra vera è 24 h).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import path from "node:path";
import test, { after, before, mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

/** La porta del banco. NON 4499: lì c'è un processo di un altro. */
const PORTA = Number(process.env.PORTA_BANCO_FINTO ?? 4531);
const PARALLELE = Number(process.env.PARALLELE_289 ?? 2);
/** Il viaggio dell'utente su Stripe, in millisecondi. La finestra vera è 24 h. */
const LATENZA = Number(process.env.LATENZA_289 ?? 25);

/** Tre amici paganti = tre mesi maturati. Il tetto vero e' 12 (TETTO_MESI_INVITI). */
const AMICI = 3;

type Premi = typeof import("../src/lib/server/premi");
type Puri = typeof import("../src/features/premi/premi");
type Migr = typeof import("../src/lib/server/admin-migrations");

let premi: Premi;
let puri: Puri;

const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ── IL BANCO VIVE IN QUESTO PROCESSO ── le migrazioni grezze del finto partono
// all'import (legge `drizzle/*.sql` dal cwd); il migratore vero arriva in
// `before`. Il caricamento dinamico con URL assoluto tiene fuori TypeScript
// dal modulo senza tipi — e resta pigro perché tsx trasforma questo file come
// CJS: il top-level await non c'è.
process.chdir(RADICE);
process.env.PORTA_BANCO_FINTO = String(PORTA);

type BancoFinto = { dbDelBanco: unknown; spegniBanco: () => Promise<void> };
let finto: BancoFinto | null = null;
const caricaFinto = async (): Promise<BancoFinto> => {
  finto ??= (await import(
    pathToFileURL(path.join(RADICE, "scripts/db-locale-finto.mjs")).href
  )) as BancoFinto;
  return finto;
};

// ── IL LUCCHETTO PROVATO PER DAVVERO ── `prenotaPremioAllaCassa` prende la
// connessione da `getDbTx` (statico, in `src/lib/server/premi.ts`): qui la
// iniettiamo. Lo stesso PGlite dell'endpoint HTTP: le due casse contendono un
// solo saldo. Il cast è l'idioma del repo (contatti-politica): i tipi di
// `@types/node` installati non conoscono ancora `mock.module`.
const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
};
let txDb: ReturnType<typeof drizzle> | null = null;
M.module(pathToFileURL(path.join(RADICE, "src/db/drizzle-tx.ts")).href, {
  namedExports: {
    getDbTx: async () => {
      txDb ??= drizzle((await caricaFinto()).dbDelBanco as PGlite);
      return txDb;
    },
    chiudiDbTx: async () => {},
  },
});

before(async () => {
  await caricaFinto();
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
  await finto?.spegniBanco();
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

// ── 1 · LA FORMA VECCHIA IN FILA: IL DIFETTO SEQUENZIALE NON C'E' PIU' ───────
// La cura del 9/8 (premio_speso + mesiDisponibili) chiude la sequenza
// «disdici → riabbonati → riscuoti». Se questo caso diventasse rosso, sarebbe
// UN difetto solo e la diagnosi cambierebbe.
test("in fila: la seconda riscossione non da' niente (cura del 9/8)", async () => {
  const io_ = "u-289-fila";
  await semina(io_);
  const riscossione = async (riferimento: string): Promise<number> => {
    const mesi = await saldo(io_);
    if (LATENZA > 0) await attendi(LATENZA);
    if (mesi > 0) await premi.segnaSpeso(io_, mesi, riferimento);
    return mesi;
  };
  const primo = await riscossione("sub_289_fila_A");
  const secondo = await riscossione("sub_289_fila_B");
  console.log(`[287] IN FILA (forma vecchia): buoni=[${primo},${secondo}] su un saldo di ${AMICI}`);
  assert.equal(primo, AMICI, "la prima riscossione doveva dare tre mesi");
  assert.equal(secondo, 0, "in fila il saldo deve essere gia' a zero");
  assert.equal(primo + secondo, AMICI, "in fila si e' regalato piu' del saldo");
});

// ── 2 · LA CORSA, NELLA FORMA DEL PRODOTTO: UNA SOLA RICEVE IL BUONO PENO ────
// Due casse si aprono insieme, nella forma esatta di `subscriptions.ts`:
// prenotazione sotto lucchetto → viaggio su Stripe → conferma al webhook.
// L'asserzione e' PUNTUALE (lettera 287), non «entro il saldo».
test(`in parallelo (forma del prodotto): ${PARALLELE} casse insieme, una sola riceve il buono pieno`, async () => {
  const io_ = "u-289-corsa-prenotata";
  await semina(io_);
  const disponibile = await saldo(io_);
  assert.equal(disponibile, AMICI, "il banco non riparte da tre mesi");

  const apriEincassa = async (i: number) => {
    // subscriptions.ts 327-347: la cassa prenota nell'istante in cui si apre
    const prenotazione = await premi.prenotaPremioAllaCassa(io_, (stato) =>
      puri.mesiDisponibili(
        stato.invitatiPaganti,
        stato.segnalazioniAccettate,
        stato.mesiSpesi,
      ),
    );
    await attendi(LATENZA); // il viaggio su Stripe
    // subscriptions.ts 964-980: il webhook conferma; chi non ha prenotazione
    // (la seconda cassa) non ha niente da confermare.
    const esito = prenotazione.riferimento
      ? await premi.confermaPrenotazionePremio(prenotazione.riferimento, `sub_289_prod_${i}`)
      : "mai-nata";
    return { mesi: prenotazione.mesi, esito };
  };

  const casse = await Promise.all(
    Array.from({ length: PARALLELE }, (_, i) => apriEincassa(i)),
  );
  const mesi = casse.map((c) => c.mesi);
  const inOrdine = [...mesi].sort((a, b) => b - a);
  const incassate = casse.filter((c) => c.esito === "confermata").length;

  console.log(
    `[287] IN PARALLELO (forma del prodotto): casse=${PARALLELE} latenza=${LATENZA}ms ` +
      `buoni=[${mesi.join(",")}] esiti=[${casse.map((c) => c.esito).join(",")}]`,
  );

  assert.deepEqual(
    inOrdine,
    [AMICI, ...Array(PARALLELE - 1).fill(0)],
    `ci si aspettava UN buono pieno e ${PARALLELE - 1} ripieghi, arrivati [${mesi.join(", ")}]`,
  );
  assert.equal(incassate, 1, "una sola cassa deve incassare la conferma del webhook");
  assert.equal(
    (await premi.statoPremi(io_)).mesiSpesi,
    AMICI,
    "il saldo si consuma una volta sola, anche con casse aperte insieme",
  );
});

// ── 3 · IL SALDO PRENOTATO SI VEDE, E IL WEBHOOK NON CONSUMA DUE VOLTE ───────
// Mentre la prima cassa e' su Stripe, il saldo si legge PRENOTATO: la seconda
// cassa vede zero e non ottiene niente. Al pagamento, la conferma e'
// ripetibile: una riconsegna dello stesso evento non raddoppia la spesa.
test("il saldo prenotato si vede: la seconda cassa legge zero e il webhook non consuma due volte", async () => {
  const io_ = "u-289-prenotato";
  await semina(io_);

  const cassaA = await premi.prenotaPremioAllaCassa(io_, () => AMICI);
  assert.equal(cassaA.mesi, AMICI, "la prima cassa doveva prenotare tre mesi");
  assert.ok(
    cassaA.riferimento?.startsWith("prenotazione:"),
    "il riferimento della prenotazione non porta il prefisso",
  );

  assert.equal(
    await saldo(io_),
    0,
    "il saldo prenotato non si vede: la seconda cassa leggerebbe lo stesso numero",
  );
  const cassaB = await premi.prenotaPremioAllaCassa(io_, () => AMICI);
  assert.deepEqual(
    cassaB,
    { mesi: 0, riferimento: null },
    "la seconda cassa non deve ottenere nessuna prenotazione",
  );

  assert.equal(
    await premi.confermaPrenotazionePremio(cassaA.riferimento!, "sub_289_idem"),
    "confermata",
    "il pagamento vero deve confermare la prenotazione",
  );
  assert.equal(
    await premi.confermaPrenotazionePremio(cassaA.riferimento!, "sub_289_idem"),
    "gia-confermata",
    "una riconsegna del webhook deve essere un no-op",
  );
  assert.equal(
    (await premi.statoPremi(io_)).mesiSpesi,
    AMICI,
    "la stessa sessione ha consumato il saldo due volte",
  );
});

// ── 4 · LA SCADENZA ALLINEATA ALLA SESSIONE LIBERA IL SALDO ──────────────────
// `checkout.session.expired` — Stripe lo manda 24 ore dopo la creazione: il
// carrello abbandonato si auto-sblocca e i mesi non si bruciano (la regola del
// precedente 500-posti). Un evento di scadenza duplicato non tocca niente.
test("la scadenza della sessione libera il saldo: il carrello abbandonato non brucia mesi", async () => {
  const io_ = "u-289-abbandonato";
  await semina(io_);

  const cassa = await premi.prenotaPremioAllaCassa(io_, () => AMICI);
  assert.equal(await saldo(io_), 0, "la prenotazione non ha chiuso il saldo");

  assert.equal(
    await premi.annullaPrenotazionePremio(cassa.riferimento!),
    true,
    "la scadenza deve annullare la prenotazione",
  );
  assert.equal(await saldo(io_), AMICI, "la scadenza non ha liberato il saldo");

  assert.equal(
    await premi.annullaPrenotazionePremio(cassa.riferimento!),
    false,
    "una seconda scadenza (evento duplicato) deve essere un no-op",
  );
  assert.equal(await saldo(io_), AMICI, "il doppio annullamento ha toccato il saldo");
});

// ── 5 · CONTROLLO POSITIVO DELLA LETTERA: SENZA PRENOTAZIONE LA CORSA TORNA ──
// ⚠️ QUESTO CASO DEVE RESTARE ROSSO. È la forma vecchia — lettura, viaggio,
// scrittura — che ha regalato i due buoni pieni: se diventasse verde senza
// motivo, vorrebbe dire che il banco non misura piu' la finestra.
test(`in parallelo SENZA prenotazione (forma vecchia): DEVE RESTARE ROSSO`, async () => {
  const io_ = "u-289-senza-cura";
  await semina(io_);
  const disponibile = await saldo(io_);
  assert.equal(disponibile, AMICI, "il banco non riparte da tre mesi");

  const latenza = Math.max(LATENZA, 25);
  const vecchiaRiscossione = async (i: number): Promise<number> => {
    const mesi = await saldo(io_); // la lettura
    await attendi(latenza); // il viaggio su Stripe
    if (mesi > 0) await premi.segnaSpeso(io_, mesi, `sub_289_vecchia_${i}`); // la scrittura
    return mesi;
  };

  const buoni = await Promise.all(
    Array.from({ length: PARALLELE }, (_, i) => vecchiaRiscossione(i)),
  );
  const regalati = buoni.reduce((a, b) => a + b, 0);
  const spesi = (await premi.statoPremi(io_)).mesiSpesi;

  console.log(
    `[287] SENZA PRENOTAZIONE (rosso voluto): parallele=${PARALLELE} latenza=${latenza}ms ` +
      `saldo=${disponibile} buoni=[${buoni.join(",")}] regalati=${regalati} registrati_come_spesi=${spesi}`,
  );

  assert.ok(
    regalati <= disponibile,
    `IL BANCO NON MISURA PIU' LA FINESTRA (regalati ${regalati} su saldo ${disponibile}: ` +
      `buoni=[${buoni.join(", ")}], registrati ${spesi}). La corsa senza prenotazione doveva ` +
      `riprodursi: se non si riproduce, la forma vecchia e' stata curata da un'altra parte e ` +
      `questo controllo va riscritto, non spegnato.`,
  );
});
