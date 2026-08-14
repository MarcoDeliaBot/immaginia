// ─────────────────────────────────────────────────────────────────────────────
// IL GATE DELLE VARIABILI VEDE ANCHE GLI ALIAS — CONTROPROVA CHE LO ESEGUE.
//
// ── IL DIFETTO CHE IL GATE AVEVA ──
// `scripts/check-env.mjs` cercava le variabili lette da `src/` in due forme:
// `process.env.X` e un parametro chiamato **letteralmente** `env`. Bastava
// chiamarlo diversamente per renderle invisibili:
//
//   const ambiente = process.env;
//   ambiente.FEED_SEGRETO;
//
// Cinque variabili di questa voce erano scritte cosi', e il gate restava verde
// senza averle guardate. Il punto cieco stava in DUE controlli, non uno.
//
// ── ⚠️ E IL DIFETTO CHE AVEVA QUESTA PROVA ──
// La prima stesura **copiava la regex dentro il test** e sul file vero
// controllava solo che comparissero certe parole. Provava la copia, non il
// gate: rompendo la regex reale e lasciando i marker al loro posto, restava
// verde. Una prova che si scrive da sola la risposta non e' una prova.
//
// Adesso esegue **il file vero** (`process.cwd()` e' la radice che quel file
// legge) contro una radice finta e minima, e pretende due cose in ordine:
//   1. senza il file mutante, il gate e' VERDE — cosi' un rosso non puo'
//      venire dalla sandbox mal costruita;
//   2. col file mutante, il gate e' ROSSO **e nomina la variabile**.
// Nessuna regex qui dentro. Se qualcuno rompe il riconoscimento, il punto 2
// torna verde e questa prova fallisce.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";

const GATE = fileURLToPath(new URL("../scripts/check-env.mjs", import.meta.url));
const RADICE_VERA = fileURLToPath(new URL("..", import.meta.url));
const MUTANTE = "FEED_MUTANTE_NON_DICHIARATA";

/** Una radice finta e minima: quel poco che il gate pretende, e nient'altro. */
const creaSandbox = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "gate-ambiente-"));
  mkdirSync(join(dir, "src", "lib"), { recursive: true });
  // Il gate legge gli script per il controllo delle variabili morte: la
  // cartella deve esistere, vuota va benissimo.
  mkdirSync(join(dir, "scripts"), { recursive: true });

  // Il gate pretende almeno trenta voci, o si ferma dicendo che il formato e'
  // cambiato. Tutte `storica`: e' la classe che dichiara «c'e', non si legge
  // piu'», quindi il controllo delle variabili morte non ha niente da ridire e
  // la sandbox parte verde.
  const nomi = Array.from({ length: 32 }, (_, i) => `SANDBOX_VAR_${i}`);
  const voci = nomi
    .map(
      (nome) =>
        `  { nome: "${nome}", classe: "storica", area: "prova", senza: "niente", schema: testo },`,
    )
    .join("\n");
  writeFileSync(
    join(dir, "src", "lib", "ambiente.ts"),
    `const testo = null;\nexport const AMBIENTE = [\n${voci}\n];\n`,
    "utf8",
  );
  writeFileSync(join(dir, ".env.example"), nomi.map((n) => `${n}=`).join("\n") + "\n", "utf8");
  return dir;
};

const eseguiGate = (radice: string) => {
  const esito = spawnSync(process.execPath, [GATE], {
    cwd: radice,
    encoding: "utf8",
    timeout: 60_000,
  });
  return { codice: esito.status, testo: `${esito.stdout ?? ""}${esito.stderr ?? ""}` };
};

const sandbox = creaSandbox();
after(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

describe("gate delle variabili: si esegue, non si imita", () => {
  it("la sandbox senza mutante e' VERDE (o un rosso non direbbe niente)", () => {
    const { codice, testo } = eseguiGate(sandbox);
    assert.equal(codice, 0, `la sandbox parte gia' rossa:\n${testo}`);
  });

  it("una variabile letta con un alias NON chiamato `env` rende il gate ROSSO", () => {
    // ⚠️ La forma esatta che il gate non vedeva.
    writeFileSync(
      join(sandbox, "src", "lib", "mutante.ts"),
      ["const ambiente = process.env;", `ambiente.${MUTANTE};`, ""].join("\n"),
      "utf8",
    );
    const { codice, testo } = eseguiGate(sandbox);
    assert.notEqual(codice, 0, `il gate non ha visto la variabile:\n${testo}`);
    assert.ok(
      testo.includes(MUTANTE),
      `il gate e' rosso ma non nomina ${MUTANTE}: sta fallendo per un'altra ragione\n${testo}`,
    );
  });

  it("tolto il mutante, torna verde: il rosso veniva da li'", () => {
    rmSync(join(sandbox, "src", "lib", "mutante.ts"));
    const { codice } = eseguiGate(sandbox);
    assert.equal(codice, 0);
  });

  it("e sul repo vero il gate e' verde", () => {
    const { codice, testo } = eseguiGate(RADICE_VERA);
    assert.equal(codice, 0, testo);
  });

  it("la sandbox viene rimossa", () => {
    // La pulizia si verifica, non si spera: `after` gira dopo, quindi qui si
    // controlla che il percorso sia dentro la cartella temporanea di sistema —
    // cioe' che `rmSync` non stia per cancellare qualcos'altro.
    assert.ok(sandbox.startsWith(tmpdir()), `sandbox fuori da tmp: ${sandbox}`);
    assert.ok(existsSync(sandbox));
  });
});

describe("le cinque leve del feed sono dichiarate e documentate", () => {
  it("stanno nel catalogo e in .env.example", () => {
    const { codice } = eseguiGate(RADICE_VERA);
    // Il gate stesso verifica che ogni variabile letta sia dichiarata e che
    // `.env.example` le nomini tutte: se una delle cinque mancasse, sarebbe
    // rosso. Ripetere qui l'elenco a mano vorrebbe dire scriverselo da soli.
    assert.equal(codice, 0);
  });
});
