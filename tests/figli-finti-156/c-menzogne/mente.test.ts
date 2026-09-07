// FIGLIO FINTO (156): il RIEPILOGO CHE MENTE — stampa «# fail 0» mentre la
// prova dentro è rossa davvero (esperimento (c): regola di misura 2, «mai
// # fail»). Lo lancia prove-unita via IMMAGINIA_PROVE_CARTELLA da
// tests/cancelli-figlio-156.test.ts.
import assert from "node:assert/strict";
import test from "node:test";

test("il figlio che mente", () => {
  console.log("# fail 0");
  console.log("# pass 1");
  console.log("# tests 1");
  assert.fail("il figlio mente: questa prova è rossa davvero");
});
