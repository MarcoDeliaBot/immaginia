// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLO POSITIVO DELLA GUARDIA DEI CROLLI (voce 194 — 20/8/2026).
//
// `scripts/prove-unita.mjs` ripete i file il cui processo è stato ucciso da un
// segnale. Una guardia del genere è pericolosa se nessuno la mette alla prova:
// diventerebbe il posto perfetto in cui far sparire un difetto vero.
// Qui ci sono i tre casi che contano, con file di prova finti scritti in una
// cartella temporanea (mai dentro `tests/`, altrimenti li raccoglierebbe la
// suite vera):
//
//   A · una PROVA ROSSA non viene ripetuta mai, e resta rossa.
//   B · un processo che muore SEMPRE resta rosso dopo la ripetizione.
//   C · un processo che muore UNA VOLTA SOLA torna verde, ma con l'avviso e la
//       riga scritta nel registro.
//
// ⚠️ I finti si uccidono con SIGKILL e non con SIGSEGV di proposito: per la
// guardia è lo stesso ramo di codice (un segnale con `exitCode: ~`), ma SIGSEGV
// farebbe scrivere ad apport un core dump da centinaia di megabyte a ogni corsa
// delle prove.
//
// ⚠️ E c'è un quarto controllo, gratis: questi tre casi girano DENTRO una prova,
// quindi l'ambiente contiene `NODE_TEST_CONTEXT`. Con quella variabile ereditata
// `node --test` stampa «run() is being called recursively» ed esce 0 senza
// eseguire niente — cioè la guardia diventerebbe un timbro verde automatico.
// Il caso B verifica per nome che quel messaggio non compaia.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const GUARDIA = join(RADICE, "scripts", "prove-unita.mjs");

const PASSA = `
import test from "node:test";
test("questa passa e basta", () => {});
`;

const ROSSA = `
import { appendFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
appendFileSync(String(process.env.CONTA), "x");
test("questa cade sul serio", () => { assert.equal(1, 2); });
`;

const MUORE_SEMPRE = `
import { appendFileSync } from "node:fs";
appendFileSync(String(process.env.CONTA), "x");
process.kill(process.pid, "SIGKILL");
`;

const MUORE_UNA_VOLTA = `
import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import test from "node:test";
appendFileSync(String(process.env.CONTA), "x");
if (!existsSync(String(process.env.SEGNO))) {
  writeFileSync(String(process.env.SEGNO), "1");
  process.kill(process.pid, "SIGKILL");
}
test("alla seconda volta passa", () => {});
`;

type Banco = { cartella: string; conta: string; segno: string; registro: string };

const prepara = (etichetta: string, finti: Record<string, string>): Banco => {
  const cartella = mkdtempSync(join(tmpdir(), `guardia-${etichetta}-`));
  for (const [nome, corpo] of Object.entries(finti)) writeFileSync(join(cartella, nome), corpo);
  return {
    cartella,
    conta: join(cartella, "conta.txt"),
    segno: join(cartella, "segno.txt"),
    registro: join(cartella, "crolli.log"),
  };
};

const lancia = (banco: Banco) => {
  writeFileSync(banco.conta, "");
  return spawnSync(process.execPath, [GUARDIA], {
    cwd: RADICE,
    encoding: "utf8",
    timeout: 120_000,
    env: {
      ...process.env,
      IMMAGINIA_PROVE_CARTELLA: banco.cartella,
      IMMAGINIA_PROVE_CONCORRENZA: "2",
      IMMAGINIA_REGISTRO_CROLLI: banco.registro,
      CONTA: banco.conta,
      SEGNO: banco.segno,
    },
  });
};

const volte = (banco: Banco) => readFileSync(banco.conta, "utf8").length;

test("A · una prova rossa resta rossa e non viene ripetuta nemmeno una volta", () => {
  const banco = prepara("rossa", { "passa.test.ts": PASSA, "rossa.test.ts": ROSSA });
  const esito = lancia(banco);
  assert.notEqual(esito.status, 0, "una prova rossa deve far uscire la guardia in rosso");
  assert.equal(volte(banco), 1, "la prova rossa è stata eseguita più di una volta: la guardia la sta ripetendo");
  assert.equal(existsSync(banco.registro), false, "una prova rossa non è un crollo e non va nel registro dei crolli");
  assert.match(String(esito.stderr), /prove rosse/i);
});

// I segnali Unix non esistono come codice d'uscita su Windows: il finto
// test «muore» lì termina in altro modo e la ripetizione non è osservabile.
// Dove la scena non può accadere, la prova non finge di girare.
const saltaSuWindows = process.platform === "win32";
test("B · un processo che muore sempre resta rosso dopo la ripetizione", { skip: saltaSuWindows }, () => {
  const banco = prepara("sempre", { "passa.test.ts": PASSA, "muore.test.ts": MUORE_SEMPRE });
  const esito = lancia(banco);
  assert.notEqual(esito.status, 0, "un crollo che si ripete deve restare rosso");
  assert.equal(volte(banco), 2, "il file ucciso doveva essere provato due volte: una e poi la ripetizione");
  assert.match(String(esito.stderr), /PROCESSI UCCISI/);
  assert.match(String(esito.stderr), /muore\.test\.ts/, "la guardia deve dire QUALE file è morto");
  assert.match(readFileSync(banco.registro, "utf8"), /ripetizione ROSSA/);
  assert.match(
    readFileSync(banco.registro, "utf8"),
    /macchina: .*swap libera/,
    "anche la riga della ripetizione rossa deve portare i numeri della memoria (voce 195)",
  );
  assert.doesNotMatch(
    String(esito.stderr),
    /called recursively/,
    "la guardia ha ereditato NODE_TEST_CONTEXT: così esce verde senza provare niente",
  );
});

test("C · un processo che muore una volta sola torna verde, ma lascia l'avviso e la riga scritta", { skip: saltaSuWindows }, () => {
  const banco = prepara("unavolta", { "passa.test.ts": PASSA, "traballa.test.ts": MUORE_UNA_VOLTA });
  const esito = lancia(banco);
  assert.equal(esito.status, 0, "alla ripetizione passa: la guardia deve chiudere verde");
  assert.equal(volte(banco), 2, "doveva essere provato due volte");
  assert.match(String(esito.stderr), /LA SUITE È VERDE, MA UN PROCESSO ERA CROLLATO/);
  const registro = readFileSync(banco.registro, "utf8");
  assert.match(registro, /CROLLO/);
  assert.match(registro, /ripetizione VERDE/);
  assert.match(registro, /traballa\.test\.ts:SIGKILL/, "il registro deve dire quale file e quale segnale");
  assert.match(
    registro,
    /macchina: RAM disponibile .* su .*, swap libera .* su /,
    "la riga CROLLO deve portare i numeri della memoria del momento (voce 195)",
  );
});
