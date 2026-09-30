import assert from "node:assert/strict";
import test from "node:test";

import {
  chiediAvvisoDueSchede,
  decidi,
  type SceltaDueSchede,
} from "../src/features/editor/components/avviso-due-schede";

// LETTERA 425 — IL NEGOZIO A PROMESSA DELL'AVVISO.
// Il salvataggio in conflitto fa `await chiediAvvisoDueSchede()` e DEVE restare
// fermo finché la persona non sceglie; la scelta risolve con la strada presa.
test("l'avviso delle due schede: la promessa resta ferma finché non si sceglie", async () => {
  let risolto: SceltaDueSchede | null = null;
  const attesa = chiediAvvisoDueSchede().then((scelta) => {
    risolto = scelta;
    return scelta;
  });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(risolto, null, "finché nessuno sceglie, il salvataggio resta in attesa");
  decidi("ricarica");
  assert.equal(await attesa, "ricarica", "«Ricarica» risolve con la strada di ricarica");
});

test("la scelta «salva comunque» risolve con il ritentativo voluto", async () => {
  const attesa = chiediAvvisoDueSchede();
  await new Promise((r) => setTimeout(r, 30));
  decidi("salva-comunque");
  assert.equal(await attesa, "salva-comunque", "«Salva comunque» risolve con il ritentativo voluto");
});
