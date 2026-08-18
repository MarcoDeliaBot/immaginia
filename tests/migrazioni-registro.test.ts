import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DELLE MIGRAZIONI: UN NUMERO È UN POSTO, NON UN NOME
//
// ── IL DIFETTO CHE QUESTA PROVA ESISTE PER FERMARE ──
// Due voci sviluppate in parallelo prendono lo stesso numero. Rimontandole
// insieme, `const v59` viene dichiarata due volte nello stesso modulo: in
// JavaScript è un errore di ridichiarazione, ma prima ancora è un difetto di
// PRODOTTO — nel runner c'è una sola riga `await v59();`, quindi una delle due
// migrazioni non gira. Il database resta senza la sua tabella e non lo dice
// nessuno: la rotta che la usa risponderà «relation does not exist» a runtime,
// mesi dopo, in produzione.
//
// ⚠️ **E la prova ingenua è VERDE lo stesso.** `tests/contatti-migrazione.test.ts`
// controlla che esista `await v59();`: in collisione quella riga c'è — è quella
// dell'altra voce — e la prova conferma «la migrazione viene eseguita» mentre
// la migrazione dei contatti non è mai stata chiamata. Un controllo che cerca
// UNA riga non può vedere una collisione: bisogna guardare l'INSIEME.
//
// ── PERCHÉ NON SI PRETENDE LA CONTIGUITÀ ──
// Sarebbe l'invariante più facile da scrivere («niente buchi») e sarebbe
// SBAGLIATA. I numeri si prenotano prima di fondere: qui la v60 è tenuta
// libera per l'integrazione in corso della voce 125. Un buco è una prenotazione
// legittima; due volte lo stesso numero non lo è mai. Quindi si pretendono
// unicità e ordine, non contiguità — l'eccezione larga («salta il controllo
// per la v60») non serve e non c'è.
// ─────────────────────────────────────────────────────────────────────────────

const sorgente = readFileSync(
  fileURLToPath(new URL("../src/lib/server/admin-migrations.ts", import.meta.url)),
  "utf8",
);

/** I numeri delle migrazioni DICHIARATE, nell'ordine in cui compaiono. */
const dichiarate = [...sorgente.matchAll(/^const v(\d+) = async/gm)].map((m) => Number(m[1]));

/** I numeri delle migrazioni CHIAMATE dentro `runAdminMigrations`. */
const chiamate = (): number[] => {
  const inizio = sorgente.indexOf("export const runAdminMigrations");
  assert.ok(inizio > 0, "il runner non c'è più: la sonda non ha niente da leggere");
  const fine = sorgente.indexOf("\n};", inizio);
  assert.ok(fine > inizio, "il runner non si chiude come previsto");
  const corpo = sorgente.slice(inizio, fine);
  return [...corpo.matchAll(/^ {2}await v(\d+)\(\);/gm)].map((m) => Number(m[1]));
};

test("controllo positivo: la sonda vede davvero il registro", () => {
  // Senza questo, un cambio di forma del file farebbe leggere due elenchi
  // vuoti e ogni asserzione sotto direbbe «tutto a posto» sul nulla.
  assert.ok(
    dichiarate.length >= 30,
    `dichiarazioni lette: ${dichiarate.length} — la sonda sta leggendo il vuoto`,
  );
  assert.ok(
    chiamate().length >= 30,
    `chiamate lette: ${chiamate().length} — la sonda sta leggendo il vuoto`,
  );
});

test("ogni migrazione è dichiarata UNA volta sola", () => {
  const doppie = dichiarate.filter((n, i) => dichiarate.indexOf(n) !== i);
  assert.deepEqual(
    [...new Set(doppie)],
    [],
    "due voci hanno preso lo stesso numero: una delle due non girerà mai",
  );
});

test("ogni migrazione è chiamata UNA volta sola", () => {
  const c = chiamate();
  const doppie = c.filter((n, i) => c.indexOf(n) !== i);
  assert.deepEqual([...new Set(doppie)], [], "una migrazione è chiamata due volte nel runner");
});

test("dichiarate e chiamate sono lo stesso insieme", () => {
  const c = chiamate();
  const mai = dichiarate.filter((n) => !c.includes(n)).sort((a, b) => a - b);
  const fantasma = c.filter((n) => !dichiarate.includes(n)).sort((a, b) => a - b);
  assert.deepEqual(mai, [], "migrazioni dichiarate che nessuno chiama: non girerebbero mai");
  assert.deepEqual(fantasma, [], "il runner chiama migrazioni che non esistono");
});

test("il runner le esegue in ordine strettamente crescente", () => {
  // Strettamente: l'ordine è la garanzia che una migrazione veda lo schema
  // lasciato dalle precedenti. I buchi sono ammessi (numeri prenotati), i
  // ritorni indietro e i pari no.
  const c = chiamate();
  const atteso = [...c].sort((a, b) => a - b);
  assert.deepEqual(c, atteso, `ordine di esecuzione non crescente: ${c.join(",")}`);
  assert.equal(new Set(c).size, c.length, "l'ordine contiene ripetizioni");
});

test("v59 è la scorsa del feed, v61 è le richieste di contatto", () => {
  // L'identità, non solo il conteggio: se un rimontaggio futuro rinumerasse
  // la voce 36 di nuovo sopra la 38, i controlli d'insieme qui sopra
  // resterebbero verdi finché il numero è unico. Questo li ancora ai fatti.
  const corpo = (n: number): string => {
    const inizio = sorgente.indexOf(`const v${n} = async () => {`);
    assert.ok(inizio > 0, `la v${n} non esiste`);
    return sorgente.slice(inizio, sorgente.indexOf("\n};", inizio));
  };
  assert.match(corpo(59), /feed_scorsa/, "la v59 non è più la scorsa del feed (voce 38)");
  assert.match(corpo(61), /richiesta_contatto/, "la v61 non è le richieste di contatto (voce 36)");
  assert.doesNotMatch(corpo(59), /richiesta_contatto/, "la voce 36 è finita dentro la v59");
});
