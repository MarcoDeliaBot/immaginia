import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { PLANNER_CATALOG } from "../src/features/planner/planner-catalog";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("127: ogni voce del catalogo porta la sua provenienza — cancello permanente", () => {
  for (const item of PLANNER_CATALOG) {
    assert.ok(item.license, `${item.id}: deve avere una licenza`);
    assert.ok(item.license.code.startsWith("Immaginia-"), `${item.id}: la licenza deve essere Immaginia-*, non ${item.license.code}`);
    assert.equal(item.license.sourceName, "Immaginia", `${item.id}: la fonte deve essere Immaginia`);
    assert.equal(item.license.original, true, `${item.id}: deve essere originale, non importato`);
    assert.ok(item.version >= 1, `${item.id}: versione >= 1`);
    assert.ok(item.tags.length > 0, `${item.id}: almeno un tag`);
  }
});

test("127: il catalogo è cresciuto — le tre voci nuove ci sono e sono gratis", () => {
  const ids = PLANNER_CATALOG.map((i) => i.id);
  assert.ok(ids.includes("planner-review"), "manca planner-review");
  assert.ok(ids.includes("planner-seasonal"), "manca planner-seasonal");
  assert.ok(ids.includes("planner-goals"), "manca planner-goals");
  for (const id of ["planner-review", "planner-seasonal", "planner-goals"]) {
    const item = PLANNER_CATALOG.find((i) => i.id === id)!;
    assert.equal(item.minimumPlan, "gratis", `${id}: deve essere gratis, non ${item.minimumPlan}`);
    assert.equal(item.kind, "planner", `${id}: deve essere un planner`);
  }
  // il catalogo NON ha perso nessuna voce di prima
  for (const id of ["planner-focus", "planner-wellness", "planner-study", "planner-creator",
    "tracker-finance", "tracker-meals", "tracker-mood", "tracker-routine",
    "paper-blank", "paper-lines", "paper-dots", "paper-grid", "paper-cornell"]) {
    assert.ok(ids.includes(id), `sparita la voce storica ${id}`);
  }
});

test("127: la ricerca legge anche il tipo, non solo il titolo", () => {
  const drawer = leggi("src/features/planner/planner-catalog-drawer.tsx");
  assert.match(drawer, /item\.kind/);
  assert.match(drawer, /\$\{item\.kind\}/);
});
