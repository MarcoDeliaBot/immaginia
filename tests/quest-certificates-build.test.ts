// Prove della REGOLA DEGLI ATTESTATI (30/7).
//
// La regola stava scritta dentro la rotta `/api/quest`. Dal 30/7 la usa anche il
// profilo pubblico: due copie vogliono dire che il giorno che si aggiunge un
// tipo di attestato una delle due resta indietro, e le due superfici cominciano
// a dire cose diverse dello stesso traguardo. Estratta, e provata qui.
import assert from "node:assert/strict";
import { test } from "node:test";

import { attestatiDaQuest } from "../src/lib/quest-certificates-build";

const quest = (p: Partial<Parameters<typeof attestatiDaQuest>[0]> = {}) => ({
  xp: 120,
  level: { name: "quest.level.artisan" },
  paths: [
    { path: "create", xp: 40, achieved: 3, total: 3 },
    { path: "explore", xp: 30, achieved: 1, total: 4 },
  ],
  ...p,
});

const ORA = Date.UTC(2026, 6, 30, 12, 0, 0);

test("senza @handle non si emette NIENTE", () => {
  // Un attestato e' pubblico e non deve mai portare l'email: l'unico
  // identificatore mostrabile e' l'@handle. Chi non l'ha scelto non ne riceve.
  assert.deepEqual(attestatiDaQuest(quest(), "", ORA), []);
  assert.deepEqual(attestatiDaQuest(quest(), "   ", ORA), []);
});

test("un livello con zero XP non e' un traguardo", () => {
  // Sarebbe un premio per essersi iscritti.
  const senza = attestatiDaQuest(quest({ xp: 0 }), "marco", ORA);
  assert.equal(senza.filter((a) => a.kind === "level").length, 0);
});

test("si emette il livello e SOLO i percorsi completati", () => {
  const a = attestatiDaQuest(quest(), "marco", ORA);
  assert.equal(a.length, 2, "livello + un percorso su due");
  assert.equal(a[0].kind, "level");
  assert.equal(a[1].kind, "path");
  assert.equal(a[1].subject, "create");
});

test("un percorso vuoto non risulta completato per vacuita'", () => {
  // `achieved === total` e' vero anche con 0 su 0: senza il controllo su
  // `total > 0` un percorso senza traguardi darebbe un attestato a tutti.
  const a = attestatiDaQuest(
    quest({ paths: [{ path: "vuoto", xp: 0, achieved: 0, total: 0 }] }),
    "marco",
    ORA,
  );
  assert.equal(a.filter((x) => x.kind === "path").length, 0);
});

test("lo stesso istante da' gli STESSI token", () => {
  // Serve a due cose: le prove sono riproducibili, e la lettura in cache del
  // profilo pubblico non cambia risposta a ogni richiesta.
  const a = attestatiDaQuest(quest(), "marco", ORA);
  const b = attestatiDaQuest(quest(), "marco", ORA);
  assert.deepEqual(a.map((x) => x.token), b.map((x) => x.token));
  const c = attestatiDaQuest(quest(), "marco", ORA + 1_000);
  assert.notDeepEqual(a.map((x) => x.token), c.map((x) => x.token));
});

test("il token porta l'@handle di chi lo ha guadagnato", () => {
  const a = attestatiDaQuest(quest(), "marco", ORA);
  const [payload] = a[0].token.split(".");
  assert.ok(Buffer.from(payload, "base64url").toString().includes("marco"));
});
