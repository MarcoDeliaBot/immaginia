// ─────────────────────────────────────────────────────────────────────────────
// VOCE 247 — LE REGOLE DEL CODICE PERSONALIZZATO, pur come il modulo che le
// contiene. Ogni rifiuto di Marco ha il suo caso: forma sbagliata, parola
// riservata, volgarità evidente. E ogni caso contrario.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  CODICE_PERSONALIZZATO,
  PAROLE_RISERVATE,
  validaCodicePersonalizzato,
} from "../src/lib/server/short-link";

test("un codice scelto bene passa: 3–40, alfabeto senza ambigui", () => {
  assert.deepEqual(validaCodicePersonalizzato("padel-club"), {
    ok: true,
    codice: "padel-club",
  });
  assert.deepEqual(validaCodicePersonalizzato("  Vacanze-Roma2026  "), {
    ok: true,
    codice: "Vacanze-Roma2026",
  });
});

test("la forma rifiuta: troppo corto, troppo lungo, caratteri strani, trattini di bordo", () => {
  assert.equal(validaCodicePersonalizzato("ab").ok, false);
  assert.equal(validaCodicePersonalizzato("a").ok, false);
  assert.equal(validaCodicePersonalizzato("a".repeat(41)).ok, false);
  assert.equal(validaCodicePersonalizzato("p4del!").ok, false);
  assert.equal(validaCodicePersonalizzato("-padel").ok, false);
  assert.equal(validaCodicePersonalizzato("padel-").ok, false);
  // lettere ambigue (O, l, 0, 1) sono LEGITTIME in uno slug scritto:
  assert.equal(validaCodicePersonalizzato("P4del-O").ok, true);
  assert.equal(validaCodicePersonalizzato("p4del-l").ok, true);
});

test("le parole riservate sono le pagine nostre", () => {
  for (const parola of ["admin", "login", "api", "dashboard", "prezzi", "roadmap"]) {
    assert.equal(validaCodicePersonalizzato(parola).ok, false, parola);
    assert.ok(PAROLE_RISERVATE.has(parola), parola);
  }
});

test("la volgarità evidente si rifiuta (contenuta, non censura)", () => {
  assert.equal(validaCodicePersonalizzato("cazzaro").ok, false);
  assert.equal(validaCodicePersonalizzato("fuck-off").ok, false);
  // una parola pulita che CONTIENE un frammento ambiguo passa
  assert.equal(validaCodicePersonalizzato("classico").ok, true);
});

test("il range della rotta di redirect copre i codici personalizzati", () => {
  assert.ok(CODICE_PERSONALIZZATO.test("abc"));
  assert.ok(CODICE_PERSONALIZZATO.test("a".repeat(40)));
  assert.ok(!CODICE_PERSONALIZZATO.test("a".repeat(41)));
});
