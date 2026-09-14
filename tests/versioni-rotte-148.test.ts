import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LE ROTTE DELLE VERSIONI (incarico 148 — abilita la 141)
//
// ⚠️ Perché STRUTTURALE: le prove a comportamento di queste rotte chiedono un
// database vero (neon-http contro un banco che non parte) o i mock di modulo,
// che vivono in chiavi npm fuori territorio. Lo stampo «database finto» delle
// prove di `projects` esistenti non esiste: `salvataggio-concorrente` e
// `project-workflow` provano funzioni PURHE. Quindi qui si inchioda il
// contratto testuale che la 141 consumerà — i TRE percorsi, le TRE forme di
// risposta, le guardie e i vincoli — e ogni ancoretta è rompibile a mano
// (la controprova in ricevuta la rompe davvero).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const rotte = readFileSync(
  join(QUI, "../src/app/api/[[...route]]/projects.ts"),
  "utf8",
).replace(/\r\n/g, "\n");

const blocco = (nome: string, metodo = "get") => {
  const inizio = rotte.indexOf(`  .${metodo}(\n    ${nome},`);
  assert.ok(inizio >= 0, `manca la rotta ${nome}`);
  // Stop at the next route: the list check must not inspect the detail route,
  // whose response deliberately includes the full saved drawing.
  const seguito = rotte.slice(inizio + 3);
  const fine = seguito.search(/\n  \.(?:get|post|patch|delete)\(/);
  return fine < 0 ? rotte.slice(inizio) : rotte.slice(inizio, inizio + 3 + fine);
};

test("GET /:id/versioni: lista SENZA json, ordinate, massimo 50, guardia di proprietà", () => {
  const b = blocco('"/:id/versioni"');
  assert.match(b, /thumbnailUrl: projectVersions\.thumbnailUrl/);
  assert.match(b, /orderBy\(desc\(projectVersions\.createdAt\)\)/);
  assert.match(b, /\.limit\(50\)/);
  // il campo pesante non viaggia in lista
  assert.ok(!/json: projectVersions\.json/.test(b), "la lista porta il json: è l'egress del 26/7");
  // la guardia è la clausola di proprietà di casa, copiata da PATCH/DELETE
  assert.match(b, /eq\(projects\.userId, auth\.token\.id\)/);
});

test("GET /:id/versioni/:vid: il where controlla ENTRAMBI gli id", () => {
  const b = blocco('"/:id/versioni/:vid"');
  assert.match(
    b,
    /and\(eq\(projectVersions\.id, vid\), eq\(projectVersions\.projectId, id\)\)/,
    "la lettura non lega la versione al suo progetto: un id indovinato cross-project si leggerebbe",
  );
  // 394: il mestiere è cresciuto — la lettura porta il json E l'intenzione
  // del documento (registrata nella versione, o ereditata dalle vecchie)
  assert.match(
    b,
    /return c\.json\(\{ data: \{ \.\.\.riga\[0\], \.\.\.intenzione \} \}\)/,
    "la lettura porta il json e l'intenzione: è il suo mestiere",
  );
});

test("POST /:id/versioni: nome 1–80, json DAL DATABASE, tetto 100, freno condiviso", () => {
  const b = blocco('"/:id/versioni"', "post");
  assert.match(b, /name: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(80\)/);
  // il corpo della richiesta NON ha un campo json: l'istantanea fotografa il
  // documento salvato.
  const validatore = b.slice(
    b.indexOf("z.object({ name"),
    b.indexOf("z.object({ name") + b.slice(b.indexOf("z.object({ name")).indexOf("})"),
  );
  assert.ok(!validatore.includes("json"), "il validatore accetta un json dal corpo");
  assert.match(b, /json: progetto\.json/, "l'istantanea non usa il json del database");
  assert.match(b, />= 100/, "manca il tetto di prodotto delle 100 versioni");
  assert.match(b, /troppe-versioni/, "manca il codice del 409");
  assert.match(b, /consumeRateLimitCondiviso/, "manca il freno condiviso");
  assert.match(b, /getDbTx/, "il freno non parla col driver che usa contatti.ts");
  assert.match(b, /201/, "la creazione non risponde 201");
});

test("le guardie sono il doppione dichiarato delle rotte vicine", () => {
  // La clausola di proprietà di PATCH/DELETE: la confrontiamo per presenza —
  // è la stessa riga, copiata testualmente (arresto 2 evitato, dichiarato).
  const patch = rotte.slice(rotte.indexOf('.patch(\n    "/:id"'));
  assert.match(patch, /eq\(projects\.userId, auth\.token\.id\)/);
  assert.match(blocco('"/:id/versioni"'), /eq\(projects\.userId, auth\.token\.id\)/);
});
