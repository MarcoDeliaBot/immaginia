import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { z } from "zod";
import { projectsInsertSchema } from "@/db/schema";

// ─────────────────────────────────────────────────────────────────────────────
// COLLAUDO SALVA / RIAPRI / CORREGGI SUL CLOUD (voce 120 del registro —
// incarico 171; il «120» qui è la voce roadmap, non l'incarico del tetto).
//
// ── DOVE VIVE IL SALVATAGGIO (misurato, non ricordato) ──
// `PATCH /api/projects/:id` in `src/app/api/[[...route]]/projects.ts` —
// l'autosave, le rinomine, le cartelle e la stella passano tutti da lì; lo
// chiama l'editor (`src/features/editor/components/editor.tsx`, che manda
// `attesoUpdatedAt` a ogni PATCH e ritenta una volta dopo un 409). La
// riapertura è `GET /api/projects/:id` nello stesso file.
//
// ── PERCHÉ QUESTA PROVA È STRUTTURALE + SCHEMA VERO ──
// Le rotte usano il `db` globale del modulo (neon-http): provarle a
// comportamento chiederebbe il database vero o i mock di modulo, che vivono
// in chiavi npm fuori territorio — la stessa ragione scritta in testa a
// `tests/versioni-rotte-148.test.ts`, da cui questa prende lo stampo.
// La metà dei campi però si può provare DAVVERO: il validatore del PATCH è
// `projectsInsertSchema` (da `@/db/schema`), che qui si importa e si fa
// girare con la STESSA catena che la rotta applica — il che ha senso solo
// perché le ancore strutturali qui sotto inchiodano la rotta a quella catena.
//
// ── LE TRE VERIFICHE CHE LA VOCE CHIEDE ──
//  1. salvare scrive esattamente i campi dichiarati (zod spoglia i campi a
//     sorpresa; la `.set()` non aggiunge nulla fuori dai valori validati);
//  2. riaprire restituisce la riga intera senza trasformazioni (`select()`
//     pieno, `data[0]` crudo: il json torna byte per byte);
//  3. una correzione (secondo salvataggio con un campo solo) tocca un campo
//     solo (`.partial()` + spread dei soli valori validati).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const rotte = readFileSync(
  join(QUI, "../src/app/api/[[...route]]/projects.ts"),
  "utf8",
).replace(/\r\n/g, "\n");

// ── I DUE BLOCCHI, PRESI DAI MONTAGGI UNICI ──
// Se un domani queste ancore combaciassero due volte, i blocchi qui sotto
// starebbero a metà: meglio saperlo subito che misurare il file sbagliato.
const ANCORE = ['.patch(\n    "/:id",', '.get(\n    "/:id",'];
for (const ancora of ANCORE)
  assert.equal(
    rotte.split(ancora).length - 1,
    1,
    `l'ancora «${ancora.replace("\n", "⏎")}» non è più unica in projects.ts: questo file va riallineato`,
  );

const patch = rotte.slice(
  rotte.indexOf(ANCORE[0]),
  rotte.indexOf("\n  .get(", rotte.indexOf(ANCORE[0])),
);
const lettura = rotte.slice(
  rotte.indexOf(ANCORE[1]),
  rotte.indexOf("\n  .post(", rotte.indexOf(ANCORE[1])),
);

// La catena di validazione del PATCH, identica a quella che la rotta applica
// (l'ancora strutturale qui sotto la inchioda al file).
const catenaPatch = () =>
  projectsInsertSchema
    .omit({
      id: true,
      userId: true,
      createdAt: true,
      updatedAt: true,
      isTemplate: true,
      isPro: true,
    })
    .partial()
    .extend({
      attesoUpdatedAt: z.union([z.string(), z.number()]).optional(),
    });

test("il PATCH valida con la catena dichiarata: schema vero, omit, partial, attesoUpdatedAt", () => {
  assert.match(patch, /projectsInsertSchema\s*\.omit\(\{/);
  for (const campo of [
    "id",
    "userId",
    "createdAt",
    "updatedAt",
    "isTemplate",
    "isPro",
  ])
    assert.match(
      patch,
      new RegExp(`^\\s+${campo}: true,$`, "m"),
      `manca l'omit di «${campo}»: un campo che non deve passare dal PATCH generico`,
    );
  assert.match(patch, /\.partial\(\)/);
  assert.match(
    patch,
    /attesoUpdatedAt: z\.union\(\[z\.string\(\), z\.number\(\)\]\)\.optional\(\)/,
  );
});

test("un salvataggio non porta via nessun campo a sorpresa", () => {
  const esito = catenaPatch().safeParse({
    name: "Progetto",
    json: '{"objects":[]}',
    width: 800,
    height: 600,
    attesoUpdatedAt: "2026-09-05T10:00:00.000Z",
    // tentativi di sorpresa: campi tolti dal PATCH generato e uno inventato
    id: "soffiato",
    userId: "altrui",
    isPro: true,
    isTemplate: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    campoInventato: 42,
  });
  const messaggio = esito.success
    ? ""
    : `il corpo legittimo viene rifiutato: ${JSON.stringify(esito.error.issues)}`;
  assert.ok(esito.success, messaggio);
  const dati = esito.data as Record<string, unknown>;
  for (const sorpresa of [
    "id",
    "userId",
    "isPro",
    "isTemplate",
    "createdAt",
    "updatedAt",
    "campoInventato",
  ])
    assert.ok(
      !(sorpresa in dati),
      `il campo «${sorpresa}» sopravvive alla validazione: finirebbe nel `.concat(
        "`.set()`",
      ),
    );
  assert.equal(dati.name, "Progetto");
  assert.equal(dati.json, '{"objects":[]}');
  assert.equal(dati.attesoUpdatedAt, "2026-09-05T10:00:00.000Z");
});

test("una correzione che manda un campo solo valida a UN campo solo", () => {
  // La rinomina dell'editor manda `name` senza `json`; l'autosave manda il
  // json. In entrambi i casi i campi assenti NON devono nascere vuoti: la
  // `.set()` della rotta scrive i soli valori validati (ancora qui sotto).
  const rinomina = catenaPatch().safeParse({ name: "Solo rinomina" });
  assert.ok(rinomina.success, "la rinomina viene rifiutata");
  assert.deepEqual(
    Object.keys(rinomina.data as Record<string, unknown>).sort(),
    ["name"],
    "la validazione inventa campi che il client non ha mandato",
  );
  const vuoto = catenaPatch().safeParse({});
  assert.ok(vuoto.success, "un corpo vuoto non è più accettabile");
});

test("la scrittura è esattamente i valori validati più updatedAt, e non rispedisce il json", () => {
  // Nessun campo scritto a mano accanto allo spread: se un domani un campo
  // entrasse qui, salterebbe per ogni salvataggio anche quando il client non
  // l'ha mandato — il contrario della correzione che la voce 120 chiede.
  assert.match(patch, /\.set\(\{\s*\.\.\.values,\s*updatedAt: adesso,\s*\}\)/);
  // Il salvataggio risponde solo id e updatedAt: il json pesante non torna
  // indietro (egress Neon, 22/7) — e il client ha già quello che ha mandato.
  assert.match(patch, /returning\(\{ id: projects\.id, updatedAt: projects\.updatedAt \}\)/);
  assert.ok(!/returning\(\{[^}]*json/.test(patch), "il returning porta il json");
  // Le blindature scartano il campo, non il salvataggio: larghezze assurde
  // non raggiungono mai il `.set()`.
  assert.match(patch, /values\.width < 10/);
  assert.match(patch, /values\.height < 10/);
});

test("la scrittura resta legata al proprietario, anche in demo", () => {
  // Il divieto di demo e la proprietà sono le due condizioni della WHERE:
  // senza la seconda, un id indovinato scriverebbe il progetto di un altro.
  assert.match(patch, /eq\(projects\.id, id\)/);
  assert.match(patch, /eq\(projects\.userId, auth\.token\.id\)/);
});

test("la riapertura restituisce la riga intera, byte per byte", () => {
  // `select()` SENZA proiezione: la riga torna intera, json compreso. E
  // nessuna trasformazione fra il database e la risposta: il byte che il
  // client ha salvato è il byte che riottiene, e il riordino o il reparse
  // del disegno non sono affari del server.
  assert.match(lettura, /\.select\(\)\s*\n\s*\.from\(projects\)/);
  assert.match(lettura, /eq\(projects\.id, id\)/);
  assert.match(lettura, /eq\(projects\.userId, auth\.token\.id\)/);
  assert.match(lettura, /c\.json\(\{ data: data\[0\] \}\)/);
  assert.ok(
    !/JSON\.(parse|stringify)/.test(lettura),
    "la riapertura manipola il json: il byte-per-byte della voce 120 si romperebbe qui",
  );
});
