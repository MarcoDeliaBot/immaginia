import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("144-D: le anteprime dei template gestiscono l'errore, non lo nascondono", () => {
  const sorgente = leggi("src/features/editor/components/template-sidebar.tsx");
  // il componente esiste
  assert.match(sorgente, /TemplateThumb/);
  // l'onError c'è e accende il ripiego
  assert.match(sorgente, /onError.*setErrore\(true\)/);
  // il ripiego dice le parole oneste, non un riquadro vuoto
  assert.match(sorgente, /anteprima non disponibile/);
  assert.match(sorgente, /anteprima in preparazione/);
  // il template resta cliccabile anche senza anteprima: il componente è DENTRO il bottone, non al posto suo
  assert.match(sorgente, /disabled.*busyId/);
});
