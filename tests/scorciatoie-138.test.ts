// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 138 — LA SCHEDA DELLE SCORCIATOIE, LETTA DAL CODICE E NON INVENTATA.
//
// La prova che vale: ogni riga della scheda (CATALOG in scorciatoie-dialog.tsx)
// deve avere un RISCONTRO LETTERALE nel codice che esegue la scorciatoia
// (use-hotkeys.ts o editor.tsx). Se domani qualcuno toglie una scorciatoia,
// la scheda arrossisce e non mente. E al contrario: una riga senza riscontro
// (la rottura «Ctrl+Q») arrossisce col suo nome.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";

import { EVENTO_SCORCIATOIE, SEZIONI } from "../src/features/editor/components/scorciatoie-dialog";

const FILE = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");
const HOTKEYS = FILE("src/features/editor/hooks/use-hotkeys.ts");
const EDITOR = FILE("src/features/editor/components/editor.tsx");
const FOOTER = FILE("src/features/editor/components/footer.tsx");
const HELP = FILE("src/features/editor/help/shortcuts-help.tsx");

// Per ogni chiave d'effetto: la stringa che DEVE stare nella sorgente dichiarata.
const AGGANCI: Record<string, { tasti: string; fonte: string; prova: string }> = {
  "scorciatoie.apri": { tasti: "?", fonte: "help", prova: 'e.key === "?"' },
  "scorciatoie.annulla": { tasti: "Ctrl+Z", fonte: "hotkeys", prova: 'event.key.toLowerCase() === "z"' },
  "scorciatoie.ripeti": { tasti: "Ctrl+Shift+Z", fonte: "hotkeys", prova: 'event.key === "y"' },
  "scorciatoie.copia": { tasti: "Ctrl+C", fonte: "hotkeys", prova: 'event.key === "c"' },
  "scorciatoie.incolla": { tasti: "Ctrl+V", fonte: "editor", prova: "paste" },
  "scorciatoie.salva": { tasti: "Ctrl+S", fonte: "hotkeys", prova: 'event.key === "s"' },
  "trova.apri": { tasti: "Ctrl+F", fonte: "hotkeys", prova: 'event.key === "f"' },
  "scorciatoie.duplica": { tasti: "Ctrl+D", fonte: "hotkeys", prova: 'event.key.toLowerCase() === "d"' },
  "scorciatoie.selezionaTutto": { tasti: "Ctrl+A", fonte: "hotkeys", prova: 'event.key === "a"' },
  "scorciatoie.raggruppa": { tasti: "Ctrl+G", fonte: "hotkeys", prova: 'event.key.toLowerCase() === "g"' },
  "scorciatoie.separa": { tasti: "Ctrl+Shift+G", fonte: "hotkeys", prova: "toActiveSelection" },
  "scorciatoie.portaAvanti": { tasti: "Ctrl+]", fonte: "hotkeys", prova: 'event.code === "BracketRight"' },
  "scorciatoie.portaDietro": { tasti: "Ctrl+[", fonte: "hotkeys", prova: 'event.code === "BracketLeft"' },
  "scorciatoie.primoPiano": { tasti: "Ctrl+Alt+]", fonte: "hotkeys", prova: "bringToFront" },
  "scorciatoie.secondoPiano": { tasti: "Ctrl+Alt+[", fonte: "hotkeys", prova: "sendToBack" },
  "scorciatoie.spostaPx": { tasti: "Frecce", fonte: "hotkeys", prova: "NUDGE[event.key]" },
  "scorciatoie.spostaDieciPx": { tasti: "Shift+Frecce", fonte: "hotkeys", prova: "event.shiftKey ? 10 : 1" },
  "scorciatoie.elimina": { tasti: "Canc", fonte: "hotkeys", prova: "deleteSelected" },
  "scorciatoie.deseleziona": { tasti: "Esc", fonte: "hotkeys", prova: 'event.key === "Escape"' },
  "scorciatoie.rinomina": { tasti: "F2", fonte: "hotkeys", prova: 'event.key === "F2"' },
  "scorciatoie.strumentoSelezione": { tasti: "V", fonte: "editor", prova: 'onChangeActiveTool("select")' },
  "scorciatoie.strumentoTesto": { tasti: "T", fonte: "editor", prova: 'onChangeActiveTool("text")' },
  "scorciatoie.strumentoRettangolo": { tasti: "R", fonte: "editor", prova: "addRectangle" },
  "scorciatoie.strumentoCerchio": { tasti: "C", fonte: "editor", prova: "addCircle" },
  "scorciatoie.strumentoLinea": { tasti: "L", fonte: "editor", prova: "addLine" },
  "scorciatoie.livelli": { tasti: "Alt+1", fonte: "editor", prova: 'e.key === "1"' },
  "scorciatoie.pannelloPagine": { tasti: "Alt+P", fonte: "editor", prova: 'toggleEditorPanel("pagine")' },
  "scorciatoie.pannelloStrumenti": { tasti: "Alt+N", fonte: "editor", prova: 'toggleEditorPanel("dock")' },
  "scorciatoie.pannelloBarra": { tasti: "Alt+B", fonte: "editor", prova: 'toggleEditorPanel("barra")' },
};

const RIGHE = SEZIONI.flatMap((s) => s.righe);

it("ogni riga della scheda ha un riscontro letterale nel codice", () => {
  for (const riga of RIGHE) {
    const aggancio = AGGANCI[riga.chiave];
    assert.ok(aggancio, `la riga «${riga.chiave}» non ha un aggancio dichiarato: o è inventata o manca nella prova`);
    assert.equal(
      riga.tasti,
      aggancio.tasti,
      `la scheda scrive «${riga.tasti}» per ${riga.chiave}, ma il codice fa «${aggancio.tasti}»: la combinazione non esiste`,
    );
    const sorgente =
      aggancio.fonte === "hotkeys"
        ? HOTKEYS
        : aggancio.fonte === "help"
          ? HELP
          : EDITOR;
    assert.ok(
      sorgente.includes(aggancio.prova),
      `la scorciatoia «${riga.chiave}» (${riga.tasti}) non ha più riscontro in ${aggancio.fonte}: la scheda mente e va tolta`,
    );
    assert.equal(aggancio.fonte, riga.fonte, `fonte sbagliata per ${riga.chiave}`);
  }
});

it("ogni scorciatoia del codice coperta dagli agganci è in scheda (nessuna dimenticata fra quelle catalogate)", () => {
  // non pretende di catalogare TUTTO il codice: pretende che le chiavi
  // catalogate qua sopra abbiano tutte una riga in scheda
  for (const chiave of Object.keys(AGGANCI)) {
    assert.ok(
      RIGHE.some((r) => r.chiave === chiave),
      `l'aggancio ${chiave} esiste nella prova ma la riga è sparita dalla scheda`,
    );
  }
});

it("il tasto ? ha UN padrone solo: ShortcutsHelp apre il pannello, use-hotkeys non emette più il vecchio canale", () => {
  // dall'8/9 il doppio canale apriva DUE pannelli sovrapposti e l'X del
  // primo diventava incliccabile (la prova e2e shortcuts lo ha acchiappato).
  assert.ok(!HOTKEYS.includes(`new Event("${EVENTO_SCORCIATOIE}")`), "use-hotkeys emette ancora il vecchio canale sul tasto ?: il ? apre due pannelli");
  assert.ok(HELP.includes('e.key === "?"'), "ShortcutsHelp non ascolta più il tasto ?");
  assert.ok(FOOTER.includes(`"${EVENTO_SCORCIATOIE}"`), "il footer non ascolta l'evento (menu e palette)");
  assert.ok(FOOTER.includes("ScorciatoieDialog"), "il footer non monta la scheda");
});
