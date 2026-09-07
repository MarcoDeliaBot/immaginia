// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 137 — LE TRE GRIGLIE STAMPABILI (voce 56, tranche 0).
//
// Cosa si pretende dai tre modelli nuovi (quadretti, puntinata, isometrica —
// A4 a 300 DPI):
//  · UN SOLO oggetto per modello: rect a piena pagina con fill pattern SVG
//    (data URL), non selezionabile, non evented — si scrive sopra;
//  · le tre voci registrate in BUILTIN_TEMPLATES con isPro: false e
//    thumbnailUrl che punta a una miniatura SVG esistente;
//  · il generatore è DETERMINISTICO: rilanciato, non cambia un byte
//    (la rottura: cambia lo spessore senza rigenerare → arrossisce col file).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";

import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";

const IDS = ["builtin-griglia-quadretti", "builtin-griglia-puntinata", "builtin-griglia-isometrica"];

it("le tre griglie sono registrate in BUILTIN_TEMPLATES, gratis, con miniatura esistente", () => {
  for (const id of IDS) {
    const v = BUILTIN_TEMPLATES.find((t) => t.id === id);
    assert.ok(v, `manca la voce ${id} in BUILTIN_TEMPLATES`);
    assert.equal(v.isPro, false, `${id} deve essere gratis (è carta)`);
    const miniatura = join(process.cwd(), "public", v.thumbnailUrl.replace(/^\//, ""));
    assert.ok(existsSync(miniatura), `la miniatura non esiste: ${v.thumbnailUrl}`);
  }
});

it("i tre JSON: un oggetto, A4 300 DPI, fill pattern SVG, non selezionabili", () => {
  for (const id of IDS) {
    const v = BUILTIN_TEMPLATES.find((t) => t.id === id)!;
    const doc = JSON.parse(v.json);
    assert.equal(v.width, 2480, `${id}: larghezza A4 300 DPI`);
    assert.equal(v.height, 3508, `${id}: altezza A4 300 DPI`);
    assert.equal(doc.objects.length, 1, `${id}: deve avere UN solo oggetto`);
    const o = doc.objects[0];
    assert.equal(o.type, "rect", `${id}: l'oggetto non è un rect`);
    assert.equal(o.selectable, false, `${id}: la griglia non deve essere selezionabile`);
    assert.equal(o.evented, false, `${id}: la griglia non deve intercettare eventi`);
    assert.equal(o.fill.type, "pattern", `${id}: il fill non è un pattern`);
    assert.match(o.fill.source, /^data:image\/svg\+xml/, `${id}: il source non è un data URL SVG`);
  }
});

it("il generatore è deterministico: rilanciato, i sei file non cambiano un byte", () => {
  const percorsi = [
    "src/features/editor/data/templates/griglia-quadretti.json",
    "src/features/editor/data/templates/griglia-puntinata.json",
    "src/features/editor/data/templates/griglia-isometrica.json",
    "public/templates/griglia-quadretti.svg",
    "public/templates/griglia-puntinata.svg",
    "public/templates/griglia-isometrica.svg",
  ];
  // ⚠️ Il confronto normalizza i fine riga: su Windows il checkout riscrive
  // LF→CRLF e il confronto «un byte» sarebbe rosso per configurazione della
  // macchina, non per nondeterminismo del generatore. Il contenuto vero
  // (dopo normalizzazione) non deve cambiare di un carattere.
  const normalizza = (p: string) =>
    readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");
  const prima = percorsi.map(normalizza);
  execFileSync("node", ["scripts/genera-griglie.mjs"], { cwd: process.cwd() });
  for (let i = 0; i < percorsi.length; i++) {
    const dopo = normalizza(percorsi[i]);
    assert.equal(
      dopo,
      prima[i],
      `${percorsi[i]} è cambiato al rilancio: il generatore non è deterministico`,
    );
  }
});
