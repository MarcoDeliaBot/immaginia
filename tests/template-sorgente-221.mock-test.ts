import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire, Module } from "node:module";

import type { SorgenteTemplate } from "../src/lib/server/template-sorgente";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 192, TRANCHE 2 (lettera 221): il LETTORE UNICO «riga se c'è, file come
// ripiego». Stesso banco della 192 (drizzle finto con percorso assoluto: con
// l'alias `@/db/drizzle` arriverebbe il db vero).
//
// Le quattro risposte del lettore:
//   riga viva → i dati della RIGA (json compreso: D1, l'autosave è la modifica);
//   riga tolta (deletedAt / isTemplate falso) → `tolto`;
//   riga assente → il FILE, con l'isPro del file;
//   database che lancia → il FILE, senza eccezioni;
//   id che non è da nessuna parte → `null`.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const f = (rel: string) => path.join(RADICE, rel);

const M = mock as unknown as {
  module: (s: string, o: Record<string, unknown>) => void;
};

// Il drizzle finto: chi prova decide cosa risponde, riga per riga.
let righeFinte: Record<string, unknown>[] = [];
let lancia = false;
const dbFinto = {
  execute: async () => {
    if (lancia) throw new Error("Neon giù (finto)");
    return { rows: righeFinte };
  },
};

// ⚠️ DUE ganci, perché tsx compila CJS su questo box (lezione di
// schema-rigioca): mock.module per il caricatore ESM, require.cache per
// quello CommonJS. Con uno solo dei due il finto non arriva a destinazione e
// le prove «riga» verrebbero verdi per il motivo sbagliato (il db vero che
// fallisce, non il finto che risponde).
M.module(f("src/db/drizzle.ts"), { namedExports: { db: dbFinto } });
// il secondo gancio, CommonJS: il modulo reale non viene mai valutato
const richiedi = createRequire(import.meta.url);
const percorsoDb = richiedi.resolve(f("src/db/drizzle.ts"));
const rimpiazzo = new Module(percorsoDb);
rimpiazzo.filename = percorsoDb;
rimpiazzo.loaded = true;
rimpiazzo.exports = { db: dbFinto };
richiedi.cache[percorsoDb] = rimpiazzo;




// il modulo si carica DOPO il mock, e pigramente: tsx compila CJS su questo
// box, e il top-level await non è disponibile
type Letture = {
  sorgenteTemplate: (id: string) => Promise<SorgenteTemplate | null>;
};
let caricato: Promise<Letture> | null = null;
const carica = () => {
  if (!caricato) {
    caricato = import(pathToFileURL(f("src/lib/server/template-sorgente.ts")).href) as Promise<Letture>;
  }
  return caricato;
};

const RIGA = {
  name: "Griglia dei quadretti (versione di Marco)",
  json: '{"versione":"riga","pagine":2}',
  width: 1080,
  height: 1080,
  isPro: true,
  tolto: false,
};

test("riga viva rinominata e Pro: esito riga, nome e json della RIGA (D1)", async () => {
  righeFinte = [RIGA];
  lancia = false;
  const { sorgenteTemplate: sorgenteTemplateTest } = (await carica()) as unknown as Letture;
  const s = await sorgenteTemplateTest("builtin-griglia-quadretti");
  assert.equal(s?.esito, "riga");
  assert.equal((s as { name: string }).name, "Griglia dei quadretti (versione di Marco)");
  assert.equal((s as { isPro: boolean }).isPro, true);
  assert.equal(
    (s as { json: string }).json,
    '{"versione":"riga","pagine":2}',
    "la riga governa anche il json: si apre la versione modificata",
  );
});

test("riga con deletedAt (tolta): esito tolto — il file non la resuscita", async () => {
  righeFinte = [{ ...RIGA, tolto: true }];
  const { sorgenteTemplate: sorgenteTemplateTest } = (await carica()) as unknown as Letture;
  const s = await sorgenteTemplateTest("builtin-griglia-quadretti");
  assert.equal(s?.esito, "tolto");
});

test("riga assente: esito file, col json e l'isPro del FILE", async () => {
  righeFinte = [];
  const { sorgenteTemplate: sorgenteTemplateTest } = (await carica()) as unknown as Letture;
  const s = await sorgenteTemplateTest("builtin-griglia-quadretti");
  assert.equal(s?.esito, "file");
  assert.equal((s as { json: string }).json !== "", true, "il file porta il disegno");
});

test("drizzle che lancia: si scende al FILE, nessuna eccezione", async () => {
  righeFinte = [];
  lancia = true;
  try {
    const { sorgenteTemplate: sorgenteTemplateTest } = (await carica()) as unknown as Letture;
    const s = await sorgenteTemplateTest("builtin-griglia-quadretti");
    assert.equal(s?.esito, "file", "Neon giù non può chiudere l'apertura dei built-in");
  } finally {
    lancia = false;
  }
});

test("id inventato: null — non si inventa nulla", async () => {
  righeFinte = [];
  lancia = false;
  const { sorgenteTemplate: sorgenteTemplateTest } = (await carica()) as unknown as Letture;
  const s = await sorgenteTemplateTest("id-che-non-esiste-da-nessuna-parte");
  assert.equal(s, null);
});

test("CONTROLLO POSITIVO: l'ordine invertito (file prima della riga) arrossisce col nome", async () => {
  // Il mutato fa quello che facevano le rotte fino a ieri: cerca il file
  // PRIMA. Sulla riga rinominata risponde col nome del file — che è il
  // difetto della tranche 1, e la prova sopra esiste per vederlo.
  righeFinte = [RIGA];
  const file = readFileSync(f("src/features/editor/data/builtin-templates.ts"), "utf8");
  const id = "builtin-griglia-quadretti";
  const m = file.match(new RegExp(String.raw`id:\s*"${id}"[\s\S]*?name:\s*"([^"]+)"`));
  const nomeDelFile = m?.[1] ?? "";
  assert.notEqual(nomeDelFile, RIGA.name, "il test ha perso il contrasto: la riga ha lo stesso nome del file");
  // il lettore VERO risponde col nome della riga, il mutato col nome del file
  const { sorgenteTemplate: sorgenteTemplateTest } = (await carica()) as unknown as Letture;
  const vero = await sorgenteTemplateTest(id);
  assert.equal((vero as { name: string }).name, RIGA.name);
  assert.notEqual((vero as { name: string }).name, nomeDelFile);
});
