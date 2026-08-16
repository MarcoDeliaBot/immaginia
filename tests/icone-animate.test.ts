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
  // ⚠️ QUI PRIMA C'ERA IL NUMERO SCRITTO A MANO, CERCATO ESATTO.
  // `/12\.294 · SVG/` congelava due difetti insieme: il totale non veniva dal
  // manifest (poteva restare fermo mentre il pacchetto cambiava) e «12.294» e'
  // formattazione italiana, servita a tutte e 36 le lingue.
  // Questa riga misura UNA COSA SOLA, sul SORGENTE: che il totale sia derivato
  // e formattato nella lingua attiva. Che i numeri siano poi giusti in ognuna
  // delle 36 lingue lo prova `tests/icone-licenze-lingua.test.ts` (N0/N1/N2),
  // rendendo il pannello vero.
  assert.doesNotMatch(
    pannello,
    /12\.294 · SVG/,
    "il totale non deve tornare a essere un numero scritto a mano",
  );
  assert.match(
    pannello,
    /\{TOTALE_ICONE\.toLocaleString\(locale\)\} · SVG/,
    "il totale deve venire dal manifest e leggersi nella lingua attiva",
  );
  assert.doesNotMatch(
    pannello,
    /12k\+ · MIT · SVG/,
    "una libreria composta da famiglie diverse non deve promettere una sola licenza",
  );
  // ⚠️ QUI PRIMA C'ERA LA FRASE ITALIANA, CERCATA ESATTA.
  // «Tabler e Bootstrap: MIT · Material: Apache 2.0» era cablata nel pannello, e
  // questa riga la CONGELAVA: usciva verde mentre 35 lingue su 36 leggevano
  // italiano. Una prova che congela un difetto lo rende permanente, perche'
  // correggerlo diventa «rompere i test».
  //
  // Adesso qui si misura UNA COSA SOLA, ed e' una misura sul SORGENTE: che nel
  // pannello non ci sia piu' nessuna frase di licenza scritta a mano. Che le
  // licenze siano giuste, complete, tradotte in 36 lingue e accessibili lo
  // provano invece, montando il pannello vero in un DOM,
  // `tests/icone-licenze-lingua.test.ts` e la sezione 1 di
  // `e2e/smoke-icone-libreria.mjs`.
  assert.doesNotMatch(
    pannello,
    /Tabler e Bootstrap: MIT/,
    "la nota licenze non deve tornare a essere una frase cablata in italiano",
  );
  assert.match(
    pannello,
    /t\("shapes\.library\.licenses", \{ famiglie: ELENCO_LICENZE_ICONE \}\)/,
    "la nota licenze deve venire dal dizionario e dall'elenco delle famiglie",
  );
  assert.match(pannello, /name: iconMotion === "nessuno" \? "icon" : "animated-icon"/);
  assert.match(pannello, /entry: "ingrandisci"/);
  assert.match(pannello, /exit: "dissolvenza"/);
});

test("l'animazione entra nell'SVG prima del primo salvataggio", () => {
  const editor = leggi("src/features/editor/utils/creative-library-tools.ts");
  const tipi = leggi("src/features/editor/types.ts");
  const chiavi = leggi("src/features/editor/serialization-keys.ts");
  const identita = editor.indexOf("ensureAddedObjectId(canvas, obj)");
  const metadati = editor.indexOf("anim: {", identita);
  const aggiunta = editor.indexOf("addToCanvas(obj)", metadati);

  assert.ok(identita >= 0, "manca l'identita stabile");
  assert.ok(metadati > identita, "anim deve usare l'identita assegnata");
  assert.ok(aggiunta > metadati, "anim deve esistere prima di object:added/save");
  assert.match(tipi, /animation\?: SvgAnimationOptions/);
  assert.match(chiavi, /"anim"/);
});
