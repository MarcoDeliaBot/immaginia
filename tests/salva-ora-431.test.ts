import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 431 — «SALVA ORA» È CABLATO A save(true) (voce 146).
//
// Perché alla FORMA: la Navbar tira dentro next/navigation e next-auth —
// montarla in jsdom combatterebbe con provider che non c'entrano col
// cablaggio, e il criterio voce-146 (che è la guarda di casa) misura il
// cablaggio sul SORGENTE con la sua forma a riga sola. Qui si prova la stessa
// forma, più i due controlli che la rendono una prova e non un grep:
//   · la chiamata forzata `save?.(true)` è UNA sola nel file, e sta dentro
//     onSaveNow — senza clic non parte da sola;
//   · il gestore non si limita a mettere in coda: `flush` spedisce subito.
// ─────────────────────────────────────────────────────────────────────────────

const navbar = readFileSync("src/features/editor/components/navbar.tsx", "utf8");
const editor = readFileSync("src/features/editor/components/editor.tsx", "utf8");
const history = readFileSync("src/features/editor/hooks/use-history.ts", "utf8");

test("il bottone «Salva ora» c'è e passa dritto alla prop onSaveNow", () => {
  assert.ok(navbar.includes('data-testid="navbar-save-now"'), "il bottone esiste");
  assert.ok(navbar.includes("onSaveNow?: () => void;"), "la prop dichiarata");
  // i punti di clic sono tre (desktop, telefono, menu File) e TUTTI fanno
  // la stessa cosa, che è una cosa sola
  const punti = navbar.match(/onClick=\{\(\) => onSaveNow\?\.\(\)\}/g) ?? [];
  assert.ok(punti.length >= 3, `i punti di clic sono ${punti.length} e chiamano solo onSaveNow`);
  // e la Navbar non chiama NESSUNA save da sola: non sa nemmeno cos'è
  assert.doesNotMatch(navbar, /save\?\.\(true\)|\.save\(\)/, "la navbar non salva: passa la palla");
});

test("il cablaggio: clic → save(true) → flush subito, sulla riga che il criterio legge", () => {
  // la FORMA del criterio voce-146 (la stessa sua espressione)
  assert.match(editor, /onSaveNow=\{\(\) =>.*save\?\.\(true\)/, "onSaveNow chiama save?.(true) sulla riga della freccia");
  // nella riga del cablaggio c'è ANCHE il flush: messo in coda = spedito subito
  const riga = editor.split("\n").find((r) => r.includes("onSaveNow={() =>")) ?? "";
  assert.ok(riga.includes("save?.(true)"), "la chiamata è sulla riga della freccia");
  assert.ok(riga.includes("debouncedSave.flush()"), "e il flush spedisce subito nella stessa riga");
});

test("controllo positivo: la chiamata forzata è UNA sola, e senza clic non parte", () => {
  const chiamate = editor.match(/\(editorRef\.current \?\? editor\)\?\.save\?\.\(true\)/g) ?? [];
  assert.equal(chiamate.length, 1, `la chiamata forzata è una sola (trovate ${chiamate.length})`);
  // sta dentro onSaveNow: il solo modo di farla partire è il clic
  const pos = editor.indexOf("(editorRef.current ?? editor)?.save?.(true)");
  assert.ok(pos >= 0, "la chiamata esiste");
  const dalTag = editor.lastIndexOf("onSaveNow", pos);
  assert.ok(dalTag >= 0 && pos - dalTag < 400, "la chiamata sta nel gestore di onSaveNow, non altrove");
  // l'autosalvataggio NON usa true: passa dai valori del debounce, altra strada
  assert.match(editor, /debouncedSave\(\{ \.\.\.values, seq: saveSeqRef\.current \}\)/, "l'autosave è la strada sua");
});

test("la firma save(skip) mente? No: true salta SOLO il passo di undo, il salvataggio corre", () => {
  assert.match(history, /const save = useCallback\(\(skip = false\)/, "la firma citata dal criterio");
  // il ramo guarded da skip è SOLO lo stack di undo…
  assert.match(history, /if \(!skip && !skipSave\.current\) \{/, "con true non tocca la history");
  // …e il salvataggio vero (la PATCH via saveCallback) sta FUORI da quel ramo
  const corpo = history.slice(history.indexOf("const save = useCallback"), history.indexOf("const undo = useCallback"));
  const chiusuraRamo = corpo.indexOf("if (!skip && !skipSave.current) {");
  const patch = corpo.indexOf("saveCallback?.({");
  assert.ok(chiusuraRamo >= 0 && patch > chiusuraRamo, "la PATCH corre fuori dal ramo di skip: true = salva adesso, senza undo");
});
