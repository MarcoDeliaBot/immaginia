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

// Per ogni chiave d'effetto: la stringa che DEVE stare nella sorgente dichiarata.
const AGGANCI: Record<string, { fonte: string; prova: string }> = {
  "scorciatoie.apri": { fonte: "hotkeys", prova: 'event.key === "?"' },
  "scorciatoie.annulla": { fonte: "hotkeys", prova: 'event.key.toLowerCase() === "z"' },
  "scorciatoie.ripeti": { fonte: "hotkeys", prova: 'event.key === "y"' },
  "scorciatoie.copia": { fonte: "hotkeys", prova: 'event.key === "c"' },
  "scorciatoie.incolla": { fonte: "editor", prova: "paste" },
  "scorciatoie.salva": { fonte: "hotkeys", prova: 'event.key === "s"' },
  "scorciatoie.duplica": { fonte: "hotkeys", prova: 'event.key.toLowerCase() === "d"' },
  "scorciatoie.selezionaTutto": { fonte: "hotkeys", prova: 'event.key === "a"' },
  "scorciatoie.raggruppa": { fonte: "hotkeys", prova: 'event.key.toLowerCase() === "g"' },
  "scorciatoie.separa": { fonte: "hotkeys", prova: "toActiveSelection" },
  "scorciatoie.portaAvanti": { fonte: "hotkeys", prova: 'event.code === "BracketRight"' },
  "scorciatoie.portaDietro": { fonte: "hotkeys", prova: 'event.code === "BracketLeft"' },
  "scorciatoie.primoPiano": { fonte: "hotkeys", prova: "bringToFront" },
  "scorciatoie.secondoPiano": { fonte: "hotkeys", prova: "sendToBack" },
  "scorciatoie.spostaPx": { fonte: "hotkeys", prova: "NUDGE[event.key]" },
  "scorciatoie.spostaDieciPx": { fonte: "hotkeys", prova: "event.shiftKey ? 10 : 1" },
  "scorciatoie.elimina": { fonte: "hotkeys", prova: "deleteSelected" },
  "scorciatoie.deseleziona": { fonte: "hotkeys", prova: 'event.key === "Escape"' },
  "scorciatoie.rinomina": { fonte: "hotkeys", prova: 'event.key === "F2"' },
  "scorciatoie.strumentoSelezione": { fonte: "editor", prova: 'onChangeActiveTool("select")' },
  "scorciatoie.strumentoTesto": { fonte: "editor", prova: 'onChangeActiveTool("text")' },
  "scorciatoie.strumentoRettangolo": { fonte: "editor", prova: "addRectangle" },
  "scorciatoie.strumentoCerchio": { fonte: "editor", prova: "addCircle" },
  "scorciatoie.strumentoLinea": { fonte: "editor", prova: "addLine" },
  "scorciatoie.livelli": { fonte: "editor", prova: 'e.key === "1"' },
  "scorciatoie.pannelloPagine": { fonte: "editor", prova: 'toggleEditorPanel("pagine")' },
  "scorciatoie.pannelloStrumenti": { fonte: "editor", prova: 'toggleEditorPanel("dock")' },
  "scorciatoie.pannelloBarra": { fonte: "editor", prova: 'toggleEditorPanel("barra")' },
};

const RIGHE = SEZIONI.flatMap((s) => s.righe);

it("ogni riga della scheda ha un riscontro letterale nel codice", () => {
  for (const riga of RIGHE) {
    const aggancio = AGGANCI[riga.chiave];
    assert.ok(aggancio, `la riga «${riga.chiave}» non ha un aggancio dichiarato: o è inventata o manca nella prova`);
    const sorgente = aggancio.fonte === "hotkeys" ? HOTKEYS : EDITOR;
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

it("il canale del «?» è unico: use-hotkeys emette, footer e dialogo ascoltano lo stesso evento", () => {
  assert.ok(HOTKEYS.includes(`new Event("${EVENTO_SCORCIATOIE}")`), "use-hotkeys non emette l'evento della scheda");
  assert.ok(FOOTER.includes(`"${EVENTO_SCORCIATOIE}"`), "il footer non ascolta l'evento");
  // il guard isInput viene PRIMA del ramo «?»: in un campo di testo il ? si scrive
  const idxInput = HOTKEYS.indexOf("if (isInput) return;");
  const idxQ = HOTKEYS.indexOf('event.key === "?"');
  assert.ok(idxInput > -1 && idxQ > idxInput, "il «?» deve stare dopo il guard dei campi di testo");
  assert.ok(FOOTER.includes("ScorciatoieDialog"), "il footer non monta la scheda");
});
