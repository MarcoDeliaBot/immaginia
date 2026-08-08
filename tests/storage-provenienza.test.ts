import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  ContabilitaRotta,
  bytesDaScalare,
  totaleDopoCancellazione,
} from "../src/features/storage/prenotazione-logica";

// ─────────────────────────────────────────────────────────────────────────────
// LA PROVENIENZA DI OGNI RIGA (8/8, difetto trovato da Marco)
//
// `GREATEST(0, byte_confermati - peso)` poteva sottrarre dal contatore un file
// storico che nel contatore non era mai entrato:
//
//   byte_confermati = 100, che sono i byte di un file NUOVO contabilizzato;
//   in `user_file` c'e' anche una riga STORICA da 100, mai inclusa nel conto;
//   si cancella la storica -> 100 - 100 = 0, e i byte del file nuovo spariscono.
//
// Il `GREATEST` non impediva l'errore: nascondeva il sintomo. Ora ogni riga
// dichiara se e' dentro al conto, e non c'e' nessun clamp: se il totale
// andrebbe sotto zero la contabilita' e' rotta e si deve VEDERE.
// ─────────────────────────────────────────────────────────────────────────────

const nuovo = (peso: number) => ({ peso, conteggiato: true });
const storico = (peso: number) => ({ peso, conteggiato: false });

// ── LE CINQUE PROVE DELLO SCENARIO ─────────────────────────────────────────

test("1. cancellazione di un file nuovo contabilizzato: il contatore scende", () => {
  assert.equal(totaleDopoCancellazione(100, [nuovo(100)]), 0);
  assert.equal(totaleDopoCancellazione(250, [nuovo(100)]), 150);
});

test("2. cancellazione di un file storico non contabilizzato: il contatore NON cambia", () => {
  assert.equal(totaleDopoCancellazione(100, [storico(100)]), 100);
  assert.equal(bytesDaScalare([storico(100)]), 0);
});

test("3. file nuovo presente + cancellazione dello storico: i byte del nuovo restano", () => {
  // ⚠️ E' LO SCENARIO ESATTO DEL DIFETTO. Con `GREATEST(0, 100 - 100)` qui
  // usciva 0, e il file nuovo spariva dal conto pur essendo ancora su R2.
  const totale = 100; // i byte del file NUOVO, gia' contabilizzati
  assert.equal(totaleDopoCancellazione(totale, [storico(100)]), 100);
});

test("4. doppia cancellazione: nessun secondo decremento", () => {
  // La prima volta la riga c'e' e i byte scendono; la seconda la DELETE tocca
  // zero righe, quindi l'elenco da scalare e' vuoto e non si sottrae niente.
  const dopoLaPrima = totaleDopoCancellazione(100, [nuovo(100)]);
  assert.equal(dopoLaPrima, 0);
  assert.equal(totaleDopoCancellazione(dopoLaPrima, []), 0);
  assert.equal(bytesDaScalare([]), 0);
});

test("5. cancellazione in lotto con righe miste: sottrae SOLO le contabilizzate", () => {
  const lotto = [nuovo(30), storico(500), nuovo(20), storico(70)];
  assert.equal(bytesDaScalare(lotto), 50);
  assert.equal(totaleDopoCancellazione(100, lotto), 50);
});

// ── NIENTE CLAMP: UN ERRORE DI CONTABILITA' SI VEDE ────────────────────────

test("se il contatore andrebbe sotto zero la transazione FALLISCE", () => {
  // ⚠️ Non si smussa a zero: un totale sbagliato che sembra corretto non lo
  // andrebbe a cercare mai nessuno.
  assert.throws(
    () => totaleDopoCancellazione(10, [nuovo(100)]),
    (e: unknown) => e instanceof ContabilitaRotta,
  );
});

test("nel codice non e' rimasto nessun GREATEST sui contatori", () => {
  const guardia = readFileSync(
    new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  const pota = readFileSync(
    new URL("../src/lib/server/cestino-pota.ts", import.meta.url), "utf8");
  assert.doesNotMatch(guardia, /GREATEST\(0, "byte_confermati"/);
  assert.doesNotMatch(pota, /GREATEST\(\s*0,/);
});

// ── LA PROVENIENZA NELLO SCHEMA E NEL CODICE ──────────────────────────────

test("le righe storiche nascono false, le nuove nascono true", () => {
  const mig = readFileSync(
    new URL("../src/lib/server/admin-migrations.ts", import.meta.url), "utf8");
  assert.match(mig, /"conteggiato_nel_budget" boolean NOT NULL DEFAULT false/);
  const guardia = readFileSync(
    new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  assert.match(guardia, /"sha256","conteggiato_nel_budget"\)/);
  assert.match(guardia, /\$\{String\(r\.sha256_atteso\)\}, true\)/);
});

test("si sottrae leggendo la provenienza dalla riga TOLTA, non da quella vista prima", () => {
  const guardia = readFileSync(
    new URL("../src/lib/server/storage-guard.ts", import.meta.url), "utf8");
  assert.match(guardia, /DELETE FROM "user_file"[\s\S]{0,80}RETURNING "peso","conteggiato_nel_budget"/);
  const pota = readFileSync(
    new URL("../src/lib/server/cestino-pota.ts", import.meta.url), "utf8");
  assert.match(pota, /RETURNING "userId", "peso", "conteggiato_nel_budget"/);
  assert.match(pota, /FROM "tolte" WHERE "conteggiato_nel_budget" GROUP BY/);
});

// ── LA SCANSIONE DELLE LETTURE ─────────────────────────────────────────────

const RADICE = fileURLToPath(new URL("../src", import.meta.url));

/** Ogni file `.ts`/`.tsx` sotto `src/`, cosi' la scansione non salta nulla. */
const sorgenti = (): { percorso: string; testo: string }[] => {
  const out: { percorso: string; testo: string }[] = [];
  const scendi = (dir: string) => {
    for (const voce of readdirSync(dir)) {
      const pieno = join(dir, voce);
      if (statSync(pieno).isDirectory()) scendi(pieno);
      else if (/\.tsx?$/.test(voce)) {
        out.push({
          percorso: pieno.slice(RADICE.length + 1).replace(/\\/g, "/"),
          testo: readFileSync(pieno, "utf8"),
        });
      }
    }
  };
  scendi(RADICE);
  return out;
};

/**
 * Le letture di diagnostica, dichiarate una per una.
 *
 * ⚠️ Sono ammesse perche' spendono dalla RISERVA OPERATIVA di sistema: la
 * scrittura passa da `scriviSonda`, che conta sul tetto di sistema, e la
 * rilettura serve solo a verificare che quel che ha scritto sia tornato
 * indietro. Sono due operazioni per corsa, su chiave fissa, e non le innesca
 * un utente. Ogni voce di questo elenco e' una deroga esplicita: se un giorno
 * qualcuno ne aggiunge una, deve scriverla qui e dire perche'.
 */
const DIAGNOSTICHE = new Set([
  "lib/server/storage-health.ts",
  "lib/storage/selftest.ts",
]);

test("ogni lettura da R2 passa dal budget Class B, o e' diagnostica dichiarata", () => {
  const scoperte: string[] = [];
  for (const f of sorgenti()) {
    if (!/(?:storage|getStorage\(\))\s*\n?\s*\.get\(/.test(f.testo)) continue;
    if (DIAGNOSTICHE.has(f.percorso)) {
      // ⚠️ Una diagnostica deve passare comunque dalla riserva operativa: la
      // sua scrittura e' `scriviSonda`, che conta. Se non c'e', non e' una
      // diagnostica: e' una lettura non contata con una scusa.
      if (!/scriviSonda\(/.test(f.testo)) scoperte.push(`${f.percorso} (diagnostica senza riserva)`);
      continue;
    }
    if (!/prenotaLettura\(/.test(f.testo)) scoperte.push(f.percorso);
  }
  assert.deepEqual(scoperte, [],
    `queste letture da R2 non passano dal budget Class B: ${scoperte.join(", ")}`);
});
