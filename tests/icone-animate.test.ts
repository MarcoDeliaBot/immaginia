import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  objectStateAt,
  type LoopKind,
  type ObjectAnimation,
} from "../src/features/editor/utils/animation";

const leggi = (path: string) => readFileSync(path, "utf8");

const stato = (loop: LoopKind) => {
  const anim: ObjectAnimation = {
    objectId: "icona-1",
    entry: "nessuna",
    exit: "nessuna",
    loop,
    delay: 0,
    duration: 0.6,
  };
  return objectStateAt(anim, 0.4, 4);
};

test("i tre preset continui producono movimenti distinti", () => {
  assert.ok(stato("pulsa").scale > 1.03);
  assert.ok(stato("ondeggia").dy > 0.02);
  assert.ok(stato("ruota").angle > 2);
  assert.deepEqual(stato("nessuno"), {
    opacity: 1,
    dx: 0,
    dy: 0,
    scale: 1,
    angle: 0,
  });
});

test("la libreria espone fermo, pulsa, fluttua e oscilla senza duplicare le icone", () => {
  const pannello = leggi("src/features/editor/components/shape-sidebar.tsx");
  for (const movimento of ["nessuno", "pulsa", "ondeggia", "ruota"]) {
    assert.match(pannello, new RegExp(`value: \\"${movimento}\\"`));
    assert.match(pannello, new RegExp(`icon-motion-\\$\\{motion\\.value\\}`));
  }
  assert.match(pannello, /12\.294 · SVG/);
  assert.doesNotMatch(
    pannello,
    /12k\+ · MIT · SVG/,
    "una libreria composta da famiglie diverse non deve promettere una sola licenza",
  );
  assert.match(
    pannello,
    /Tabler e Bootstrap: MIT · Material: Apache 2\.0/,
    "le famiglie devono dichiarare le rispettive licenze senza accorparle",
  );
  assert.match(pannello, /name: iconMotion === "nessuno" \? "icon" : "animated-icon"/);
  assert.match(pannello, /entry: "ingrandisci"/);
  assert.match(pannello, /exit: "dissolvenza"/);
});

test("l'animazione entra nell'SVG prima del primo salvataggio", () => {
  const editor = leggi("src/features/editor/hooks/use-editor.ts");
  const tipi = leggi("src/features/editor/types.ts");
  const identita = editor.indexOf("ensureAddedObjectId(canvas, obj)");
  const metadati = editor.indexOf("anim: {", identita);
  const aggiunta = editor.indexOf("addToCanvas(obj)", metadati);

  assert.ok(identita >= 0, "manca l'identita stabile");
  assert.ok(metadati > identita, "anim deve usare l'identita assegnata");
  assert.ok(aggiunta > metadati, "anim deve esistere prima di object:added/save");
  assert.match(tipi, /animation\?: SvgAnimationOptions/);
  assert.match(tipi, /"anim"/);
});
