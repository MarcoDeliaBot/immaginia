import assert from "node:assert/strict";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 446 — LA FEDELTÀ NON PIÙ SOLAMENTE LATINA.
// Collaudo dal vivo (e2e/collaudo-446-tre-lingue.mjs): una negazione tradotta
// FEDELMENTE in arabo («لا») o giapponese («ない», «ません») veniva respinta
// come «negazione-persa» perché la lista parlava solo le lingue con spazi
// latine. Controllo positivo: la negazione DAVVERO persa resta respinta.
// ─────────────────────────────────────────────────────────────────────────────

import { adattaDimensione, verificaFedelta } from "../src/features/editor/utils/traduzione-immagine";

test("446: la negazione araba fedele passa — «لا»", () => {
  assert.deepEqual(verificaFedelta("Non perdere l'offerta", "لا تفوّت العرض"), []);
});

test("446: la negazione giapponese fedele passa — dentro, senza spazi", () => {
  assert.deepEqual(verificaFedelta("Non perdere l'offerta", "オファーをお見逃しなく"), []);
  assert.deepEqual(verificaFedelta("Non si entra", "入場できません"), []);
});

test("446: fedeltà nell'altro senso — un originale giapponese nega, l'italiano risponde", () => {
  assert.deepEqual(verificaFedelta("入場できません", "Non si entra"), []);
});

test("446: controllo positivo — la negazione DAVVERO persa resta un problema", () => {
  assert.deepEqual(verificaFedelta("Non perdere l'offerta", "Perdi l'offerta"), [
    { tipo: "negazione-persa" },
  ]);
  assert.deepEqual(verificaFedelta("Non perdere l'offerta", "特別オファー"), [
    { tipo: "negazione-persa" },
  ]);
});

test("446: l'articolo apostrofato letto in maiuscolo dall'OCR non diventa un nome fantasma", () => {
  // «l'offerta» letto «I'offerta»: prima della cura ogni traduzione veniva
  // respinta con «nome-mancante: Iofferta»
  assert.deepEqual(verificaFedelta("Non perdere I'offerta", "Do not miss the offer"), []);
  // un nome proprio VERO resta sorvegliato
  assert.deepEqual(verificaFedelta("Vieni da Immaginia", "Come to Zulily"), [
    { tipo: "nome-mancante", nome: "Immaginia" },
  ]);
});

test("446: i glifi CJK si misurano per em intero — il giapponese stringe, non sporge", () => {
  const box = { x: 0, y: 0, larghezza: 1000, altezza: 130 };
  const latino = adattaDimensione("Only 9,99 € today", box, 100);
  const giapponese = adattaDimensione("今日だけ9,99ユーロ", box, 100);
  assert.equal(latino.esito, "entra");
  assert.notEqual(giapponese.esito, "entra", "il giapponese a fattore latino usciva dal bordo");
  assert.ok(giapponese.dimensione < 100, "stringe invece di sporgere");
});
