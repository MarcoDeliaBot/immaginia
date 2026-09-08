import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";

import { conGuardiaNascita } from "../scripts/nasci-db.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const batchVietato = async () => { throw new Error("La guardia deve usare soltanto letture"); };

test("194: i due nomi npm entrano nello stesso migratore canonico", () => {
  const { scripts } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(scripts["db:migrate"], "node scripts/migra-db.mjs");
  assert.equal(scripts["db:migrate"], scripts["db:migra"]);
});

test("194: ciascun marker di adozione ferma la nascita prima di ogni scrittura", async () => {
  for (const rows of [
    [{ baseline: "drizzle.__immaginia_baseline", migrazioni: null }],
    [{ baseline: null, migrazioni: "drizzle.__immaginia_migrations" }],
    [],
  ]) {
    let letture = 0, scritture = 0, chiusure = 0;
    const connect = async () => ({
      query: async (sql: string) => {
        letture++;
        assert.match(sql, /^SELECT /);
        assert.match(sql, /to_regclass\('drizzle\.__immaginia_baseline'\)/);
        assert.match(sql, /to_regclass\('drizzle\.__immaginia_migrations'\)/);
        return rows;
      },
      batch: batchVietato,
      close: async () => { chiusure++; },
    });
    await assert.rejects(conGuardiaNascita("fixture", async () => { scritture++; }, connect), /nascita vietata/);
    assert.deepEqual({ letture, scritture, chiusure }, { letture: 1, scritture: 0, chiusure: 1 });
  }
});

test("194: senza marker la nascita prosegue; un marker apparso dopo ferma la fase successiva", async () => {
  let adottato = false, fasi = 0, chiusure = 0;
  const connect = async () => ({
    query: async () => [{ baseline: adottato ? "drizzle.__immaginia_baseline" : null, migrazioni: null }],
    batch: batchVietato,
    close: async () => { chiusure++; },
  });
  await conGuardiaNascita("fixture", async (ricontrolla: () => Promise<void>) => {
    await ricontrolla();
    fasi++;
  }, connect);
  assert.equal(fasi, 1);
  await assert.rejects(conGuardiaNascita("fixture", async (ricontrolla: () => Promise<void>) => {
    adottato = true;
    await ricontrolla();
    fasi++;
  }, connect), /nascita vietata/);
  assert.equal(fasi, 1);
  assert.equal(chiusure, 2);
});

test("194: un errore della lettura non permette di iniziare il DDL", async () => {
  let fasi = 0, chiusure = 0;
  await assert.rejects(conGuardiaNascita("fixture", async () => { fasi++; }, async () => ({
    query: async () => { throw new Error("lettura non disponibile"); },
    batch: batchVietato,
    close: async () => { chiusure++; },
  })), /lettura non disponibile/);
  assert.equal(fasi, 0);
  assert.equal(chiusure, 1);
});

test("194: CLI migrate/push si fermano prima di dotenv, generate legge la configurazione", () => {
  const dir = mkdtempSync(join(tmpdir(), "ingressi-194-"));
  const probe = join(dir, "probe.mjs");
  const require = createRequire(import.meta.url);
  const tsx = pathToFileURL(require.resolve("tsx")).href;
  writeFileSync(join(dir, ".env.local"), "DB194_DOTENV_PROBE=letto\nDATABASE_URL=postgresql://fixture:fixture@localhost/banco194\n");
  writeFileSync(probe, `
    globalThis.fetch = async () => { throw new Error("RETE VIETATA nella prova"); };
    let errore = "";
    try { await import(${JSON.stringify(pathToFileURL(join(root, "drizzle.config.ts")).href)}); }
    catch (e) { errore = e.message; }
    console.log(JSON.stringify({ errore, letto: process.env.DB194_DOTENV_PROBE === "letto" }));
  `);
  const env = { ...process.env };
  delete env.DATABASE_URL; delete env.DB194_DOTENV_PROBE; delete env.NODE_TEST_CONTEXT; delete env.NODE_OPTIONS;
  try {
    for (const azione of ["migrate", "push", "generate"]) {
      const child = spawnSync(process.execPath, ["--import", tsx, probe, azione], { cwd: dir, env, encoding: "utf8" });
      assert.equal(child.status, 0, child.stderr);
      const risultato = JSON.parse(child.stdout.trim().split("\n").at(-1)!);
      if (azione === "generate") {
        assert.equal(risultato.errore, "");
        assert.equal(risultato.letto, true, "controllo positivo: generate deve poter leggere la stessa fixture dotenv");
      } else {
        assert.match(risultato.errore, /194: usa npm run db:migra/);
        assert.equal(risultato.letto, false);
      }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
