import { JSON_KEYS } from "../src/features/editor/serialization-keys";
import {
  EDITOR_CONFIGURABLE_RAIL_PLUGINS,
  EDITOR_PLUGIN_MANIFEST,
  EDITOR_RAIL_PLUGINS,
  editorPluginRequiresSelection,
  getEditorPlugin,
  validateEditorPluginManifest,
  type EditorPluginId,
} from "../src/features/editor/plugins/editor-plugin-manifest";

const failures: string[] = [];
let total = 0;
const check = (condition: boolean, message: string) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

check(
  // Un connettore senza questa chiave, dopo un salvataggio, torna un disegno
  // qualunque: la linea smette di seguire le caselle.
  (JSON_KEYS as readonly string[]).includes("connector"),
  "il legame dei connettori viene serializzato nel progetto",
);
check(
  validateEditorPluginManifest().length === 0,
  "il manifesto non contiene id, rail o lifecycle incoerenti",
);
// 32 dal 2/8: si aggiunge Hero (zone sicure, anteprima responsive, export SEO).
// 34 dal 26/8 (voce 236): Ridimensiona come strumento della barra, da Polotno.
// 33 dal 17/8 (voce 139): la modifica di un grafico già inserito. Non ha una
// voce nella barra — ci si arriva dal grafico selezionato — quindi i conteggi
// della rail qui sotto NON cambiano, ed è proprio quello che devono dire.
// 35 dal 26/8 (voce 154, terza tranche): la modifica di una tabella già
// inserita. Come il grafico, non ha una voce nella barra laterale — ci si
// arriva dalla tabella selezionata — quindi i conteggi della rail qui sotto
// restano fermi, ed è proprio quello che devono dire.
// 36 dal 29/8 (Fase 2, richiesta Marco): le App — l'ULTIMA voce della rail.
// Da qui in poi le funzioni aggiuntive del censimento entrano nel pannello
// App, NON allungano la barra: questi conteggi sono la contromisura.
// 37 dal 30/9 (lettera 495, voce 56): la Carta stampabile — una voce della
// rail CHIESTA dalla lettera (quadretti, puntinata, righe, Cornell), non una
// funzione del censimento: la barra si allunga di uno, e questo conteggio lo
// dice.
check(EDITOR_PLUGIN_MANIFEST.length === 37, "tutti i 37 strumenti esistenti sono registrati");
check(
  EDITOR_PLUGIN_MANIFEST.filter(({ panel }) => panel).length === 36,
  "ogni strumento tranne Seleziona possiede un pannello dichiarato",
);
check(
  EDITOR_RAIL_PLUGINS.length === 22 && EDITOR_CONFIGURABLE_RAIL_PLUGINS.length === 21,
  "la rail conserva le voci configurabili più Impostazioni sempre accessibile, più la Carta",
);
check(
  getEditorPlugin("apps")?.rail?.testId === "sidebar-apps" &&
    getEditorPlugin("apps")?.rail?.defaultVisible === true,
  "le App sono l'ultimo pulsante, trovabile senza preferenze",
);
check(
  getEditorPlugin("settings")?.rail?.configurable === false &&
    getEditorPlugin("settings")?.rail?.testId === "sidebar-settings",
  "Impostazioni resta fissa e mantiene il selettore E2E",
);
check(
  getEditorPlugin("shapes")?.rail?.testId === "sidebar-shapes" &&
    getEditorPlugin("ai")?.rail?.magic === true,
  "metadati speciali di Elementi e AI restano nel manifesto",
);

const hiddenByDefault = EDITOR_CONFIGURABLE_RAIL_PLUGINS
  .filter(({ rail }) => !rail.defaultVisible)
  .map(({ rail }) => rail.key)
  .sort();
check(
  hiddenByDefault.join(",") === "bulk,frames,qr,stickers",
  "le preferenze iniziali della barra non cambiano",
);

const selectionTools = EDITOR_PLUGIN_MANIFEST
  .filter(({ id }) => editorPluginRequiresSelection(id as EditorPluginId))
  .map(({ id }) => id)
  .sort();
check(
  selectionTools.join(",") ===
    "chart,clone-stamp,fill,filter,font,magic-eraser,magic-wand,mask,opacity,remove-bg,stroke-color,stroke-width,table",
  "i pannelli dipendenti dalla selezione conservano la chiusura automatica",
);
check(
  // La chiave della vista sta accanto a quella dei dati: senza, un grafico
  // riaperto tornerebbe alla vista predefinita e nessun errore lo direbbe.
  (JSON_KEYS as readonly string[]).includes("chartOptions"),
  "l'aspetto del grafico (assi, legenda, colori) viene serializzato nel progetto",
);
check(
  EDITOR_PLUGIN_MANIFEST.filter(({ id }) => getEditorPlugin(id)?.canvasMode === "draw")
    .map(({ id }) => id)
    .join(",") === "draw",
  "solo Disegna controlla il drawing mode del canvas",
);
check(
  EDITOR_RAIL_PLUGINS.every(({ id, panel, rail }) => panel && rail.key === id),
  "ogni voce rail punta a un pannello omonimo realmente registrato",
);

console.log(`\nEditor plugin contract: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
