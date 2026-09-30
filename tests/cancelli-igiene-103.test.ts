import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// I DUE CANCELLI DI IGIENE (incarico 103)
//
//  · `check-scarti`: gli strumenti usa-e-getta (fix-*, cure-*, avvia-*, tmp-*,
//    e alla radice .py/.cjs/.sh fuori lista) non finiscono nei commit — è
//    successo due volte in due giorni (taglia-32.cjs, i sei .py di b29d1211)
//    e nessun cancello se accorgeva.
//  · `check-conteggi`: i conteggi testuali senza build, con regex e tetti
//    ESTRATTI a runtime da `check-quality-budgets.mjs` — due cancelli che
//    danno numeri diversi sono peggio di nessun cancello, quindi qui
//    divergere è impossibile per costruzione.
//
// Entrambi girano sull'albero vero via variabile d'ambiente (SCARTI_ROOT /
// CONTEGGI_ROOT): la prova li punta a una copia, come `I18N_DIR` fa per il
// cancello i18n. `package.json` è fuori territorio: i due cancelli non sono
// ancora in `npm run check` — la riga di aggancio sta nella ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const scarti = fileURLToPath(new URL("../scripts/check-scarti.mjs", import.meta.url));
const conteggi = fileURLToPath(new URL("../scripts/check-conteggi.mjs", import.meta.url));

const fixture = () => {
  const dir = mkdtempSync(join(tmpdir(), "cancelli-igiene-103-"));
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, "package.json"), "{}\n");
  writeFileSync(join(dir, "src", "app.ts"), "export const x: string = \"ciao\";\n");
  return dir;
};

test("check-scarti: nomina lo scarto alla radice e in profondità, e tace quando è pulito", () => {
  const dir = fixture();
  try {
    // Pulito: verde.
    assert.equal(spawnSync(process.execPath, [scarti], { encoding: "utf8", env: { ...process.env, SCARTI_ROOT: dir } }).status, 0);

    // Lo scarto del delitto originale: `.py` alla radice, e un `tmp-*`
    // sepolto in profondità — il prefisso vale in QUALUNQUE cartella.
    writeFileSync(join(dir, "fix-103.py"), "print('usa e getta')\n");
    writeFileSync(join(dir, "src", "tmp-prova.ts"), "export {}\n");
    const rosso = spawnSync(process.execPath, [scarti], { encoding: "utf8", env: { ...process.env, SCARTI_ROOT: dir } });
    assert.equal(rosso.status, 1, `exit ${rosso.status}\n${rosso.stdout}${rosso.stderr}`);
    assert.ok(rosso.stderr.includes("fix-103.py"), `non nomina lo scarto alla radice:\n${rosso.stderr}`);
    assert.ok(rosso.stderr.includes("src/tmp-prova.ts"), `non nomina lo scarto in profondità:\n${rosso.stderr}`);

    // Rimessi: torna verde.
    rmSync(join(dir, "fix-103.py"));
    rmSync(join(dir, "src", "tmp-prova.ts"));
    assert.equal(spawnSync(process.execPath, [scarti], { encoding: "utf8", env: { ...process.env, SCARTI_ROOT: dir } }).status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-scarti: un tmp/ o un .log TRACCIATI nell'indice arrossiscono col percorso", () => {
  const dir = mkdtempSync(join(tmpdir(), "scarti-indice-103-"));
  const git = (args: string[], cwd = dir) =>
    spawnSync("git", args, { cwd, encoding: "utf8" });
  try {
    // Un repo vero: fuori da git il cancello dichiara di non poter valutare.
    mkdirSync(join(dir, "tmp"), { recursive: true });
    writeFileSync(join(dir, "tmp", "corse.log"), "log\n");
    writeFileSync(join(dir, "app.log"), "log\n");
    writeFileSync(join(dir, "src.ts"), "export {};\n");
    git(["init", "-q"]);
    git(["config", "user.email", "prova@locale"]);
    git(["config", "user.name", "Prova"]);

    // Non tracciati = lavoro in corso, non scarti: verde.
    assert.equal(
      spawnSync(process.execPath, [scarti], { encoding: "utf8", env: { ...process.env, SCARTI_ROOT: dir } }).status,
      0,
    );

    // Tracciati = scarti: rosso col PERCORSO di ciascuno.
    git(["add", "tmp/corse.log", "app.log"]);
    const rosso = spawnSync(process.execPath, [scarti], { encoding: "utf8", env: { ...process.env, SCARTI_ROOT: dir } });
    assert.equal(rosso.status, 1, `exit ${rosso.status}\n${rosso.stdout}${rosso.stderr}`);
    assert.ok(rosso.stderr.includes("tmp/corse.log"), `non nomina tmp/corse.log:\n${rosso.stderr}`);
    assert.ok(rosso.stderr.includes("app.log"), `non nomina app.log:\n${rosso.stderr}`);

    // Tolti dall'indice: torna verde.
    git(["rm", "--cached", "-q", "tmp/corse.log", "app.log"]);
    assert.equal(
      spawnSync(process.execPath, [scarti], { encoding: "utf8", env: { ...process.env, SCARTI_ROOT: dir } }).status,
      0,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-conteggi: estrae i tetti dal provvinciale, conta, e arrossisce sopra tetto", () => {
  const dir = fixture();
  try {
    // Un solo `as any`: sotto tetto, verde, e il numero si vede.
    writeFileSync(join(dir, "src", "uno.ts"), "const a = b as any;\n");
    const verde = spawnSync(process.execPath, [conteggi], { encoding: "utf8", env: { ...process.env, CONTEGGI_ROOT: dir } });
    assert.equal(verde.status, 0, `exit ${verde.status}\n${verde.stdout}${verde.stderr}`);
    assert.ok(verde.stdout.includes("as any`: 1 /"), `il conteggio non si stampa:\n${verde.stdout}`);

    // 239 `as any`: sopra il tetto del provvinciale (82, dalla tranche 4 della voce 42, lettera 497) — arrossisce COL
    // NOME del metro, senza build.
    writeFileSync(join(dir, "src", "uno.ts"), Array.from({ length: 111 }, () => "const a = b as any;").join("\n"));
    const rosso = spawnSync(process.execPath, [conteggi], { encoding: "utf8", env: { ...process.env, CONTEGGI_ROOT: dir } });
    assert.equal(rosso.status, 1, `exit ${rosso.status}\n${rosso.stdout}${rosso.stderr}`);
    assert.ok(rosso.stdout.includes("as any`: 111 / 82"), `il conteggio sopra tetto non si vede:\n${rosso.stdout}`);
    assert.ok(rosso.stderr.includes("asserzioni TypeScript"), `non nomina il metro in rosso:\n${rosso.stderr}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
