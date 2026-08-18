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
  // l'onError c'è, avvisa in console con l'URL e accende il ripiego
  assert.match(sorgente, /onError=\{\(\)\s*=>\s*\{[\s\S]*?console\.warn[\s\S]*?setErrore\(true\)/);
  // il ripiego DISTINGUE (18/8): l'asset nostro mancante e l'URL remoto guasto
  // dicono cose diverse, e l'indirizzo si VEDE — niente rotto nascosto
  assert.match(sorgente, /asset mancante/);
  assert.match(sorgente, /URL remoto non raggiungibile/);
  assert.match(sorgente, /template-thumb-url/);
  assert.match(sorgente, /anteprima in preparazione/);
  // il template resta cliccabile anche senza anteprima: il componente è DENTRO il bottone, non al posto suo
  assert.match(sorgente, /disabled.*busyId/);
});
