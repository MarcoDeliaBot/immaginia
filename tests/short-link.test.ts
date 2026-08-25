// ─────────────────────────────────────────────────────────────────────────────
// I LINK CORTI (voce 221): le parti pure. L'alfabeto che si detta al
// telefono, i percorsi che si accorciano — e quelli che NON si accorciano
// mai, perche' un abbreviatore generico sul nostro dominio finisce a servire
// phishing (release 54, stessa forma).
// ─────────────────────────────────────────────────────────────────────────────
import test from "node:test";
import assert from "node:assert/strict";

import {
  ALFABETO_CORTO,
  CODICE_CORTO,
  generaCodiceCorto,
  PERCORSO_CORTO,
} from "../src/lib/server/short-link.ts";

test("l'alfabeto non contiene i caratteri ambigui", () => {
  for (const vietato of ["0", "O", "1", "l", "I"]) {
    assert.ok(!ALFABETO_CORTO.includes(vietato), ` "${vietato}" e' ambiguo al telefono`);
  }
});

test("un codice generato passa la propria forma", () => {
  for (let i = 0; i < 200; i += 1) {
    const code = generaCodiceCorto();
    assert.ok(CODICE_CORTO.test(code));
    assert.equal(code.length, 8);
  }
});

test("il generatore e' deterministico con la sua fonte", () => {
  // fonte FISSA: stesso seme, stesso codice — e' cio' che serve per ripeterlo
  const casuale = () => 0.5;
  assert.equal(generaCodiceCorto(4, casuale), generaCodiceCorto(4, casuale));
  assert.equal(generaCodiceCorto(6, casuale).length, 6);
});

test("i percorsi NOSTRI si accorciano", () => {
  assert.ok(PERCORSO_CORTO.test("/d/0f26ce72-297b-423e-b675-1b9dbfc00d29"));
  assert.ok(PERCORSO_CORTO.test("/review/abc123_-XYZ"));
  assert.ok(PERCORSO_CORTO.test("/u/marco"));
});

test("nessun percorso di altri si accorcia MAI", () => {
  for (const vietato of [
    "https://evil.example.com/phish",
    "https://www.immaginia.com//evil.example.com",
    "/d/../admin",
    "/api/admin",
    "/d/" + "a".repeat(100),
    "//evil.example.com",
  ]) {
    assert.ok(
      !PERCORSO_CORTO.test(vietato),
      `"${vietato}" non deve passare: e' la porta del phishing`,
    );
  }
});
