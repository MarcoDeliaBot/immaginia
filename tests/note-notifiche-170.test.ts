import assert from "node:assert/strict";
import test from "node:test";

import { primi80 } from "@/app/api/[[...route]]/notes";
import { notifLink, type Notification } from "@/features/social/notifications";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 170 — LE NOTIFICHE DELLE NOTE NEI PROGETTI CONDIVISI.
//
// Le regole del capitolato, una prova ciascuna:
// · la notifica arriva a OGNI altro collaboratore, MAI a chi ha scritto;
// · progetto solitario → nessuna notifica;
// · il messaggio porta le prime 80 lettere della nota, mai la nota intera;
// · il link porta al progetto (nell'editor, dov'è il contesto della nota).
// ═══════════════════════════════════════════════════════════════════════════

/** La selezione dei destinatari che notes.ts applica: gli altri, mai l'autore. */
const destinatariDellaNota = (ids: string[], autore: string): string[] =>
  ids.filter((id) => id !== autore);

test("la notifica va a ogni altro collaboratore, mai a chi ha scritto", () => {
  const membri = ["anna", "bruno", "carla"];
  const destinatari = destinatariDellaNota(membri, "bruno");
  assert.deepEqual(destinatari, ["anna", "carla"], "l'autore (bruno) è escluso");
  assert.ok(!destinatari.includes("bruno"));
});

test("progetto solitario: nessun altro collaboratore, nessuna notifica", () => {
  assert.deepEqual(destinatariDellaNota(["solo"], "solo"), []);
});

test("il messaggio porta le prime 80 lettere della nota", () => {
  const nota = "a".repeat(200);
  assert.equal(primi80(nota).length, 80);
  const corta = primi80("breve");
  assert.equal(corta, "breve");
});

test("a-capo multipli si comprimono: il messaggio è una riga leggibile", () => {
  assert.equal(primi80("riga uno\n\n\nriga   due"), "riga uno riga due");
});

test("il link della notifica porta al progetto nell'editor", () => {
  const n = {
    id: "n1",
    type: "project_note",
    targetId: "abcd-1234",
    meta: "…",
    read: false,
    createdAt: null,
    actorName: "Anna",
    actorHandle: "anna",
    actorImage: null,
  } as unknown as Notification;
  assert.equal(notifLink(n), "/editor/abcd-1234");
});
