import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { GIORNO_RINNOVO, periodoDi } from "../src/features/storage/prenotazione-logica";

// ─────────────────────────────────────────────────────────────────────────────
// LA RICONCILIAZIONE IN SOLA OSSERVAZIONE, E IL PERIODO VERO (9/8)
//
// Marco ha mandato le schermate del pannello Cloudflare, e dentro c'erano due
// cose: quanto spazio e' occupato (238,24 MB su 10 GB fra i due bucket) e —
// non richiesto ma decisivo — che il periodo di fatturazione va **dal 16 al
// 16**, non dal primo del mese.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const SCANSIONE = leggi("../src/lib/server/storage-riconciliazione.ts");
const ROTTE = leggi("../src/app/api/[[...route]]/maintenance.ts");
const PANNELLO = leggi("../src/app/admin/admin-storage-panel.tsx");

// ── IL PERIODO NON E' IL MESE DI CALENDARIO ────────────────────────────────

test("il periodo si rinnova il 16, non il primo del mese", () => {
  // ⚠️ Col mese di calendario il contatore si azzerava il 1º agosto mentre
  // Cloudflare no: dal 16 luglio al 1º agosto 900.000 operazioni, dal 1º al 16
  // altre 900.000, e per Cloudflare erano 1,8 milioni dentro un ciclo da un
  // milione. Il tetto permetteva quasi il doppio di quello che dichiarava.
  assert.equal(GIORNO_RINNOVO, 16);
  // Il 15 agosto appartiene ancora al ciclo aperto il 16 luglio.
  assert.equal(periodoDi(new Date("2026-08-15T12:00:00Z")), "2026-07");
  // Il 16 agosto ne apre uno nuovo.
  assert.equal(periodoDi(new Date("2026-08-16T00:00:00Z")), "2026-08");
  assert.equal(periodoDi(new Date("2026-08-31T23:59:59Z")), "2026-08");
});

test("il primo del mese NON apre un periodo nuovo", () => {
  // E' esattamente il caso che produceva il doppio conteggio.
  assert.equal(
    periodoDi(new Date("2026-08-01T00:00:00Z")),
    periodoDi(new Date("2026-07-20T00:00:00Z")),
    "il 1º agosto e il 20 luglio devono stare nello stesso ciclo",
  );
});

test("il cambio d'anno non rompe il periodo", () => {
  assert.equal(periodoDi(new Date("2027-01-10T00:00:00Z")), "2026-12");
  assert.equal(periodoDi(new Date("2027-01-16T00:00:00Z")), "2027-01");
});

test("due istanti dentro lo stesso ciclo danno la stessa stringa", () => {
  const a = periodoDi(new Date("2026-08-16T00:00:00Z"));
  const b = periodoDi(new Date("2026-09-15T23:00:00Z"));
  assert.equal(a, b, "il ciclo 16/8-16/9 deve avere un nome solo");
});

// ── LA SCANSIONE NON SCRIVE ────────────────────────────────────────────────

test("la scansione NON tocca R2: niente put, niente delete", () => {
  // ⚠️ E' la garanzia che la rende sicura da lanciare anche quando non si sa
  // cosa aspettarsi. Il primo disegno che cancellava in automatico e' stato
  // respinto tre volte, e ogni volta perche' una decisione presa su
  // un'osservazione parziale distrugge roba vera.
  const codice = senzaCommenti(SCANSIONE);
  assert.doesNotMatch(codice, /\.put\(/, "la scansione scrive su R2");
  assert.doesNotMatch(codice, /\.delete\(/, "la scansione cancella da R2");
});

test("la scansione NON tocca il registro ne' i contatori dei byte", () => {
  const codice = senzaCommenti(SCANSIONE);
  assert.doesNotMatch(codice, /DELETE FROM/i, "la scansione cancella righe");
  assert.doesNotMatch(codice, /INSERT INTO/i, "la scansione scrive righe");
  assert.doesNotMatch(codice, /byte_confermati/, "la scansione tocca i byte");
  assert.doesNotMatch(codice, /scritture_bloccate/, "la scansione apre o chiude");
  // L'unica scrittura ammessa e' il conteggio delle operazioni gia' spese.
  const scritture = codice.match(/UPDATE "storage_budget"/g) ?? [];
  assert.equal(scritture.length, 1, "c'e' piu' di una scrittura");
  assert.match(codice, /"class_a_periodo" \+ \$\{pagine\}/);
});

test("un conteggio parziale si DICHIARA, e non cerca fantasmi", () => {
  // ⚠️ Con un elenco troncato ogni chiave non ancora vista sembrerebbe sparita,
  // e il pannello annuncerebbe una catastrofe che non esiste.
  assert.match(SCANSIONE, /completa = false;/);
  assert.match(SCANSIONE, /if \(completa\) \{/);
  assert.match(PANNELLO, /Conteggio PARZIALE/);
});

test("senza registro non si risponde, invece di dire «sono tutti orfani»", () => {
  // Un confronto con un registro vuoto darebbe la bugia piu' allarmante
  // possibile.
  const i = SCANSIONE.indexOf("Non riesco a leggere il registro");
  assert.ok(i > 0, "manca il rifiuto quando il registro non si legge");
  assert.match(SCANSIONE.slice(i - 400, i), /catch/);
});

test("il numero da dichiarare e' quello MISURATO SU R2, non quello del registro", () => {
  // E' lo spazio che Cloudflare fattura, orfani compresi.
  assert.match(SCANSIONE, /byteDaDichiarare: byte,/);
  assert.doesNotMatch(SCANSIONE, /byteDaDichiarare: byteRegistrati/);
});

// ── IL PULSANTE ────────────────────────────────────────────────────────────

test("la scansione ha una rotta sua, in POST e da superuser", () => {
  assert.match(ROTTE, /\.post\("\/storage-scansione", scansionaStorage\)/);
  const i = ROTTE.indexOf("const scansionaStorage = async (c: Ctx)");
  assert.ok(i > 0, "manca il gestore");
  assert.match(ROTTE.slice(i, ROTTE.indexOf("\n};", i)), /allowAdminSuper\(c\)/);
});

test("il campo si riempie DA SOLO col numero misurato", () => {
  // ⚠️ Era l'unico passo che chiedeva a una persona di leggere un pannello
  // esterno e trascrivere una cifra, cioe' il punto in cui si sbaglia.
  assert.match(PANNELLO, /setGb\(inGigabyte\(s\.byteDaDichiarare\)\)/);
});

test("il riquadro dice che la scansione non ha scritto niente", () => {
  assert.match(PANNELLO, /non ha scritto niente/);
});

test("il numero misurato si manda ESATTO, non riconvertito dal testo", () => {
  // ⚠️ Alla prima prova vera 20,6 MB misurati sono diventati 20,4 dichiarati:
  // un gigabyte con tre decimali ha una granularita' di 1,07 MB, e la perdita
  // va nella direzione sbagliata — il tetto si crede piu' libero di quanto sia.
  assert.match(PANNELLO, /const nonToccato = byteMisurati !== null && gb === inGigabyte\(byteMisurati\)/);
  assert.match(PANNELLO, /nonToccato\s*\?\s*byteMisurati/);
});

test("il riquadro dice che la scansione vede UN BUCKET SOLO", () => {
  // ⚠️ Le credenziali dell'applicazione sono legate al bucket di Immaginia, ma
  // i 10 GB gratuiti si contano per ACCOUNT: senza questa riga il campo — che
  // chiede il totale dell'account — verrebbe riempito col numero di un bucket
  // solo, e nessuno se ne accorgerebbe.
  assert.match(PANNELLO, /solo il bucket di Immaginia/);
  assert.match(PANNELLO, /sommato a mano/);
});
