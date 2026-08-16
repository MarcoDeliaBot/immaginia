import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

// ---------------------------------------------------------------------------
// I CONTROLLI PESANTI DI react-color ARRIVANO DIFFERITI (peso editor).
//
// color-picker.tsx importava STATICAMENTE ChromePicker e CirclePicker da
// react-color. Quei due, tramite Circle/Swatches, si trascinano dietro la
// palette INTERA di material-colors (decine di sfumature: rosso ffebee,
// b71c1c; ambra ffecb3; ...) di cui il selettore non mostra nemmeno un valore,
// e il bundler la faceva finire nel chunk 4488, CONTATO dal budget di apertura
// dell editor. Lo split del catalogo (catalogs/colors.ts, valori letterali)
// aveva gia tolto la dipendenza material-colors dal NOSTRO grafo, ma i due
// componenti di react-color se la riportavano dentro da soli.
//
// La correzione: i due controlli escono in una FOGLIA dedicata
// (color-picker-controls.tsx), unico modulo che nomina react-color, e
// color-picker.tsx la carica con un import() genuino (React.lazy) dietro un
// <Suspense>. Il chunk di react-color diventa cosi un chunk async con una sua
// chiave nel react-loadable-manifest, FUORI dall insieme contato: la stessa
// tecnica gia in uso per il barcode artistico, la libreria creativa e il
// testo-nella-forma. L effetto in byte lo misura il budget-gate; qui si fissa
// la STRUTTURA del sorgente che quel guadagno rende possibile.
//
// Queste prove sono STRUTTURALI (ispezionano il sorgente): non simulano un
// browser ne esercitano il render. Non sostituiscono ne indeboliscono le prove
// di comportamento del selettore colore, che restano.
// ---------------------------------------------------------------------------

const PICKER = "src/features/editor/components/color-picker.tsx";
const LEAF = "src/features/editor/components/color-picker-controls.tsx";
const UTILS = "src/features/editor/utils.ts";

const leggi = (rel: string) => readFileSync(rel, "utf8");

// Cammino su tutto src/ una volta sola: serve alla prova 3 (chi nomina
// react-color) e alla ricerca di barrel che lo ri-esportino.
const cammina = (dir: string): string[] =>
  readdirSync(dir).flatMap((voce) => {
    const abs = path.join(dir, voce);
    return statSync(abs).isDirectory() ? cammina(abs) : [abs];
  });
const SORGENTI = cammina("src").filter((f) => /\.(ts|tsx)$/.test(f));

// -- 1) [struttura] Nessun import RUNTIME di react-color in color-picker.tsx --
test("[struttura] color-picker.tsx non importa react-color a runtime", () => {
  const src = leggi(PICKER);
  // Nessun import di valore (named o default) da react-color.
  assert.doesNotMatch(
    src,
    /^import\s+(?!type\b)[^;]*\bfrom\s+"react-color"/m,
    "color-picker.tsx non deve avere alcun import runtime da react-color",
  );
  assert.doesNotMatch(
    src,
    /\b(ChromePicker|CirclePicker)\b[^;]*from\s+"react-color"/,
    "ChromePicker/CirclePicker non devono essere importati staticamente qui",
  );
});

// -- 2) [struttura] Confine dinamico genuino verso una foglia dedicata -------
test("[struttura] i controlli pesanti arrivano con un import() genuino dietro Suspense", () => {
  const src = leggi(PICKER);
  assert.match(
    src,
    /lazy\(\s*\(\)\s*=>\s*import\(\s*"@\/features\/editor\/components\/color-picker-controls"\s*\)/,
    "color-picker.tsx deve caricare la foglia con lazy(() => import(...))",
  );
  assert.match(
    src,
    /import\s+\{[^}]*\blazy\b[^}]*\}\s+from\s+"react"/,
    "lazy deve venire da react",
  );
  assert.match(
    src,
    /import\s+\{[^}]*\bSuspense\b[^}]*\}\s+from\s+"react"/,
    "Suspense deve venire da react",
  );
  assert.match(src, /<Suspense\b/, "il confine deve essere avvolto in <Suspense>");

  const leaf = leggi(LEAF);
  assert.match(
    leaf,
    /import\s+\{[^}]*\bChromePicker\b[^}]*\}\s+from\s+"react-color"/,
    "la foglia deve importare ChromePicker da react-color",
  );
  assert.match(
    leaf,
    /import\s+\{[^}]*\bCirclePicker\b[^}]*\}\s+from\s+"react-color"/,
    "la foglia deve importare CirclePicker da react-color",
  );
});

// -- 3) [struttura] react-color e nominato SOLO dalla foglia; nessun barrel --
test("[struttura] react-color e importato solo dalla foglia e nessun barrel lo ri-esporta", () => {
  const nominano = SORGENTI.filter((f) => /"react-color"/.test(readFileSync(f, "utf8")));
  const attesi = [path.normalize(LEAF)];
  assert.deepEqual(
    nominano.map((f) => path.normalize(f)).sort(),
    attesi.sort(),
    "react-color deve comparire solo nella foglia, invece: " + nominano.join(", "),
  );

  for (const f of SORGENTI) {
    const t = readFileSync(f, "utf8");
    assert.doesNotMatch(
      t,
      /export\s+[^;]*from\s+"react-color"/,
      f + " non deve ri-esportare react-color",
    );
    if (path.normalize(f) === path.normalize(PICKER)) continue;
    assert.doesNotMatch(
      t,
      /^import\s+[^;]*from\s+"[^"]*color-picker-controls"/m,
      f + " non deve importare STATICAMENTE la foglia (solo import() dinamico e lecito)",
    );
  }

  assert.doesNotMatch(
    leggi(UTILS),
    /from\s+"react-color"/,
    "utils.ts non deve importare react-color (tipo RGB locale ed equivalente)",
  );
});

// -- 4) [struttura] API pubblica, colori brand/progetto e pipetta intatti ----
test("[struttura] l API pubblica di ColorPicker e i suoi gusci restano", () => {
  const src = leggi(PICKER);
  assert.match(src, /export const ColorPicker\b/, "ColorPicker deve restare esportato");
  for (const prop of ["value", "onChange", "onPickFromCanvas", "projectColors"]) {
    assert.ok(src.includes(prop + ","), "la prop pubblica " + prop + " deve restare (firma destrutturata)");
  }
  assert.match(src, /data-testid="eyedropper-btn"/, "il guscio pipetta deve restare");
  assert.match(src, /data-testid="brand-colors-picker"/, "i colori del brand devono restare");
  assert.match(src, /data-brand-color=/, "i bottoni-colore del brand devono restare");
  assert.match(src, /data-testid="project-colors"/, "i colori del progetto devono restare");
  assert.match(src, /data-project-color=/, "i bottoni-colore del progetto devono restare");

  assert.match(
    src,
    /<ColorPickerControls[\s\S]*value=\{value\}[\s\S]*onChange=\{onChange\}/,
    "la foglia deve ricevere value e onChange (comportamento preservato)",
  );

  const leaf = leggi(LEAF);
  assert.match(leaf, /<ChromePicker\b/, "la foglia deve rendere ChromePicker");
  assert.match(leaf, /<CirclePicker\b/, "la foglia deve rendere CirclePicker");
  assert.match(leaf, /colors=\{colors\}/, "CirclePicker deve ricevere la palette");
});

// -- 5) [struttura] Guscio di caricamento accessibile e veritiero ------------
test("[struttura] il fallback di Suspense e un guscio di caricamento accessibile", () => {
  const src = leggi(PICKER);
  assert.match(
    src,
    /<Suspense[\s\S]*fallback=\{[\s\S]*role="status"/,
    "il fallback deve essere annunciabile (role=status)",
  );
  assert.match(
    src,
    /t\(\s*"common\.loading"\s*\)/,
    "il guscio deve dire la verita con la chiave common.loading",
  );
});
