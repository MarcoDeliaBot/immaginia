import type { PermessiPlugin } from "./plugin-permessi";
import {
  Clapperboard,
  Crop,
  Frame,
  Grid3x3,
  ImageIcon,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Package,
  Palette,
  Pencil,
  PenTool,
  QrCode,
  Rows3,
  Scaling,
  Settings,
  Shapes,
  Share2,
  Sparkles,
  Sticker,
  Type,
  Wallpaper,
  type LucideIcon,
} from "lucide-react";

export interface EditorRailPlugin {
  key: string;
  labelKey: string;
  icon: LucideIcon;
  defaultVisible: boolean;
  configurable: boolean;
  testId?: string;
  magic?: boolean;
}

export interface EditorPluginDefinition {
  id: string;
  permessi: PermessiPlugin;
  panel: boolean;
  requiresSelection?: boolean;
  canvasMode?: "draw";
  rail?: EditorRailPlugin;
  /**
   * Lo strumento fa aspettare (voce 55, chiesta da Marco il 5/8).
   *
   * ⚠️ NON E' UN BOOLEANO, e la differenza e' tutta la voce.
   * `"oggetto"` = il lavoro lento avviene **su un oggetto gia' sul foglio**: li'
   * l'effetto deve stare sull'immagine, con la banda che scorre, il messaggio e
   * il «Riprova» — e' il confine 1 di Marco.
   * `"pannello"` = il lavoro lento **produce** qualcosa che ancora non esiste
   * (genera un'immagine, impacchetta uno zip, carica un file): non c'e' nessun
   * oggetto su cui posare l'effetto, e il segnale corretto resta nel pannello.
   *
   * Dichiararlo QUI, e non nel componente, e' cio' che rende possibile il
   * controllo che Marco ha chiesto: si **derivano** gli strumenti lenti dal
   * manifesto e si pretendono gli stati per ognuno. Senza, «il decimo
   * strumento nasce senza e non se ne accorge nessuno».
   */
  lento?: "oggetto" | "pannello";
}

// Manifesto interno, dichiarativo e senza codice eseguibile di terze parti.
// È la fonte unica per tipo ActiveTool, barra, preferenze, lifecycle leggero
// e renderer dei pannelli. Nuovi strumenti entrano qui + nel mapping React.
export const EDITOR_PLUGIN_MANIFEST = [
  { id: "select", permessi: {"scopes": ["read:canvas"]}, panel: false },
  {
    id: "templates",
    permessi: {"scopes": ["read:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "templates",
      labelKey: "rail.templates",
      icon: LayoutTemplate,
      defaultVisible: true,
      configurable: true,
    },
  },
  {
    id: "images",
    permessi: {"scopes": ["read:canvas", "write:canvas", "network", "storage:local", "ui:panel", "ui:rail"]},
    panel: true,
    lento: "pannello",
    rail: {
      key: "images",
      labelKey: "rail.images",
      icon: ImageIcon,
      defaultVisible: true,
      configurable: true,
    },
  },
  {
    id: "background",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "background",
      labelKey: "rail.background",
      icon: Wallpaper,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-background",
    },
  },
  {
    id: "text",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "text",
      labelKey: "rail.text",
      icon: Type,
      defaultVisible: true,
      configurable: true,
      // Voce 176 (26/8): i blocchi di contenuto vivono in questo pannello, e
      // le prove devono poterlo aprire senza agganciarsi all'etichetta
      // tradotta — che cambia in 36 lingue.
      testId: "sidebar-text",
    },
  },
  {
    id: "shapes",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "shapes",
      labelKey: "rail.shapes",
      icon: Shapes,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-shapes",
    },
  },
  {
    id: "styles",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "styles",
      labelKey: "rail.styles",
      icon: Palette,
      defaultVisible: true,
      configurable: true,
    },
  },
  {
    id: "frames",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "frames",
      labelKey: "rail.frames",
      icon: Frame,
      defaultVisible: false,
      configurable: true,
    },
  },
  {
    id: "stickers",
    permessi: {"scopes": ["read:canvas", "write:canvas", "storage:local", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "stickers",
      labelKey: "rail.stickers",
      icon: Sticker,
      defaultVisible: false,
      configurable: true,
    },
  },
  {
    id: "draw",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    canvasMode: "draw",
    rail: {
      key: "draw",
      labelKey: "rail.draw",
      icon: Pencil,
      defaultVisible: true,
      configurable: true,
    },
  },
  {
    id: "layers",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "layers",
      labelKey: "rail.layers",
      icon: Layers,
      defaultVisible: true,
      configurable: true,
    },
  },
  {
    id: "qr",
    permessi: {"scopes": ["write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "qr",
      labelKey: "rail.qr",
      icon: QrCode,
      defaultVisible: false,
      configurable: true,
    },
  },
  {
    id: "ai",
    permessi: {"scopes": ["read:canvas", "write:canvas", "network", "ui:panel", "ui:rail"]},
    panel: true,
    lento: "pannello",
    rail: {
      key: "ai",
      labelKey: "rail.ai",
      icon: Sparkles,
      defaultVisible: true,
      configurable: true,
      magic: true,
    },
  },
  {
    id: "diagram",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "diagram",
      labelKey: "rail.diagram",
      icon: Share2,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-diagram",
    },
  },
  // Hero (2/8): zone sicure e punto focale, anteprima responsive ed
  // esportazione coi campi SEO — tre voci della coda in un pannello solo,
  // perche' sono la stessa domanda posta tre volte: «dove viene tagliata
  // questa immagine?».
  //
  // ⚠️ `defaultVisible: true`, e non e' la scelta che avevo fatto per prima.
  // Il primo istinto era nasconderlo (la barra e' gia' lunga, e questo serve a
  // chi pubblica su un sito). Ma tre voci piu' sotto, sul mockup, c'e' scritto
  // il prezzo di quell'istinto: «nascondere una funzione nuova dietro le
  // preferenze della barra e' il modo piu' rapido perche' nessuno la trovi — la
  // bacchetta magica irraggiungibile e' costata una consegna intera». Chi non
  // la vuole la spegne; chi non sa che esiste non la cerchera' mai.
  {
    id: "hero",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "hero",
      labelKey: "rail.hero",
      icon: Crop,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-hero",
    },
  },
  // VOCE 236 (26/8, da Polotno): il ridimensionamento e' uno STRUMENTO, non
  // una impostazione nascosta. px/cm/in e i formati pronti, col magic resize
  // (voce 152) acceso per default.
  {
    id: "resize",
    permessi: {"scopes": ["read:canvas", "write:canvas", "read:project", "write:project", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "resize",
      labelKey: "rail.resize",
      icon: Scaling,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-resize",
    },
  },
  // Modifica di un grafico già inserito (#139). ⚠️ NON ha una voce nella
  // barra, e non è una dimenticanza: senza un grafico selezionato non avrebbe
  // niente da mostrare, e una voce di barra che apre un pannello vuoto insegna
  // a non premerla più. Ci si arriva dall'unico posto dove la domanda ha senso
  // — il grafico selezionato — cioè dalla barra in alto, come per «Ritocco» e
  // «Carattere». `requiresSelection` lo richiude da sé quando la selezione
  // cade, che è ciò che deve succedere: il pannello parla di QUEL grafico.
  { id: "chart", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  // Le tabelle (voce 154): stesso ragionamento del grafico qui sopra. Ci si
  // arriva dalla barra in alto con la tabella selezionata, e `requiresSelection`
  // richiude il pannello quando la selezione cade — perché il pannello parla di
  // QUELLA tabella, e su nessuna non avrebbe niente da dire.
  { id: "table", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  { id: "fill", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  { id: "stroke-color", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  { id: "stroke-width", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  { id: "font", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  { id: "opacity", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  // Effetti (voce 95): Marco li ha nominati — «filtri complessi» — fra le
  // operazioni che devono avere i tre stati. Lavorano su una foto che è già sul
  // foglio, quindi la famiglia è `"oggetto"` e non `"pannello"`. ⚠️ Il lavoro è
  // SINCRONO: il collegamento serve all'errore e alla fila unica del canvas, non
  // a far comparire la banda — il perché sta scritto in `filter-sidebar.tsx`.
  { id: "filter", permessi: {"scopes": ["read:canvas", "write:canvas", "network", "ui:panel"]}, panel: true, requiresSelection: true, lento: "oggetto" },
  { id: "remove-bg", permessi: {"scopes": ["read:canvas", "write:canvas", "network", "ui:panel"]}, panel: true, requiresSelection: true, lento: "oggetto" },
  { id: "magic-layers", permessi: {"scopes": ["read:canvas", "write:canvas", "network", "ui:panel"]}, panel: true, lento: "oggetto" },
  { id: "magic-eraser", permessi: {"scopes": ["read:canvas", "write:canvas", "network", "ui:panel"]}, panel: true, requiresSelection: true, lento: "oggetto" },
  // Bacchetta magica (26/7): serve un'immagine selezionata, come la gomma.
  { id: "magic-wand", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  // Timbro clone (26/7): come la bacchetta, lavora sui pixel di un'immagine,
  // quindi senza immagine selezionata non ha su cosa lavorare.
  { id: "clone-stamp", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  // Maschere sui livelli (26/7, B1): serve un livello selezionato — o una
  // forma e un livello insieme.
  { id: "mask", permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel"]}, panel: true, requiresSelection: true },
  // Penna Bézier (27/7, A4): non dipende dalla selezione — si disegna sul
  // foglio vuoto — quindi ha la sua voce nella barra, come Forme o Testo. La
  // roadmap la chiamava «l'unica cosa per cui un utente deve uscire da
  // Immaginia»: nasconderla dietro una selezione sarebbe stato mancarne il
  // senso.
  {
    id: "pen",
    permessi: {"scopes": ["write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "pen",
      labelKey: "rail.pen",
      icon: PenTool,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-pen",
    },
  },
  // Mockup di prodotto (27/7, B4): lavora sulla pagina intera, non su una
  // selezione — fotografa quello che c'e' e lo stampa sul prodotto.
  {
    id: "mockup",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    lento: "pannello",
    rail: {
      key: "mockup",
      labelKey: "rail.mockup",
      icon: Package,
      // Visibile fin da subito. Nascondere una funzione nuova dietro le
      // preferenze della barra e' il modo piu' rapido perche' nessuno la trovi
      // — la bacchetta magica irraggiungibile e' costata una consegna intera.
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-mockup",
    },
  },
  // Animazioni ed export animato (27/7, A1). Non dipende dalla selezione: la
  // durata e l'anteprima valgono per la pagina intera, e il pannello chiede di
  // selezionare un elemento SOLO per la parte che riguarda quell'elemento.
  {
    id: "animate",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    lento: "oggetto",
    rail: {
      key: "animate",
      labelKey: "rail.animate",
      icon: Clapperboard,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-animate",
    },
  },
  // Creazione in blocco (26/7, B2): non dipende dalla selezione — lavora sulla
  // pagina intera — quindi sta nella barra laterale come Modelli o Livelli.
  {
    id: "bulk",
    permessi: {"scopes": ["read:canvas", "write:canvas", "read:project", "ui:panel", "ui:rail"]},
    panel: true,
    lento: "pannello",
    rail: {
      key: "bulk",
      labelKey: "rail.bulk",
      icon: Rows3,
      defaultVisible: false,
      configurable: true,
      testId: "sidebar-bulk",
    },
  },
  // Carta stampabile (voce 56, lettera 495 — prima parte): quadretti,
  // puntinata, righe, Cornell applicati alla pagina come gruppo bloccato sul
  // fondo. Il pannello è lazy e il motore della carta si scarica con import()
  // alla prima applicazione: all'apertura dell'editor questa voce è l'unico
  // peso nuovo (lettera 495: al massimo 300 B raw). Il posto è PRIMA delle
  // App: Impostazioni resta l'ultima voce della colonna (voce 308, il
  // contratto di ordine-rail-342), e la coda della rail non si tocca.
  {
    id: "carta",
    permessi: {"scopes": ["read:canvas", "write:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "carta",
      labelKey: "rail.carta",
      icon: Grid3x3,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-carta",
    },
  },
  // LE APP (richiesta Marco, 29/8): «un punto d'ingresso unico per tutte le
  // funzioni aggiuntive. La barra non si allarga: le funzioni nuove entrano
  // nelle App». ⚠️ QUESTA e` l'ultima voce che la barra si prende: ogni
  // funzione del censimento che arriva d'ora in poi (onde audio, emoji,
  // video Pexels...) compare qui dentro, non allunga la rail. Il contratto
  // (e2e/test-editor-plugin-contract.ts) conserva i conteggi per ricordarlo.
  {
    id: "apps",
    permessi: {"scopes": ["read:canvas", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "apps",
      labelKey: "rail.apps",
      icon: LayoutGrid,
      defaultVisible: true,
      configurable: true,
      testId: "sidebar-apps",
    },
  },
  // ── VOCE 308 (incarico 342): Impostazioni scende sotto App, penultimo
  // posto della colonna (l'ultimo è il «?» dell'aiuto, voce fissa). Ordine
  // di Marco 10/9 (P18): una voce sola si muove, le altre non cambiano posto.
    {
    id: "settings",
    permessi: {"scopes": ["read:project", "write:project", "ui:panel", "ui:rail"]},
    panel: true,
    rail: {
      key: "settings",
      labelKey: "rail.settings",
      icon: Settings,
      defaultVisible: true,
      configurable: false,
      testId: "sidebar-settings",
    },
  },
] as const satisfies readonly EditorPluginDefinition[];

export type EditorPluginId = (typeof EDITOR_PLUGIN_MANIFEST)[number]["id"];
export type EditorPanelPluginId = Extract<
  (typeof EDITOR_PLUGIN_MANIFEST)[number],
  { panel: true }
>["id"];

// Ordine DOM storico: i pannelli restano tutti montati per conservarne lo
// stato locale. È quindi parte del contratto di compatibilità (focus, overlay,
// selettori E2E), distinto dall'ordine visivo della rail.
export const EDITOR_PANEL_PLUGIN_IDS = [
  "shapes",
  "styles",
  "stickers",
  "fill",
  "stroke-color",
  "stroke-width",
  "opacity",
  "text",
  "font",
  "images",
  "background",
  "frames",
  "templates",
  "filter",
  "ai",
  "remove-bg",
  "magic-layers",
  "magic-eraser",
  "layers",
  "qr",
  "diagram",
  "draw",
  "settings",
  // In fondo, non accanto alla gomma: l'ordine di questo elenco è l'ordine nel
  // DOM, ed è parte del contratto (focus, overlay, selettori E2E). Uno
  // strumento nuovo si aggiunge in coda, non si infila in mezzo.
  "magic-wand",
  "clone-stamp",
  "mask",
  "bulk",
  "pen",
  "mockup",
  "animate",
  "hero",
  "chart",
  "resize",
  "table",
  // In coda, come tutte le voci nuove: l'ordine di questo elenco e` ordine
  // nel DOM ed e` parte del contratto (focus, overlay, selettori E2E).
  "apps",
  // Carta stampabile (voce 56, lettera 495): in coda, come le voci nuove.
  "carta",
] as const satisfies readonly EditorPanelPluginId[];

export const EDITOR_RAIL_PLUGINS = EDITOR_PLUGIN_MANIFEST.filter(
  (plugin): plugin is Extract<(typeof EDITOR_PLUGIN_MANIFEST)[number], { rail: object }> =>
    "rail" in plugin,
);

export type RailKey = Extract<
  (typeof EDITOR_RAIL_PLUGINS)[number],
  { rail: { configurable: true } }
>["rail"]["key"];

export const EDITOR_CONFIGURABLE_RAIL_PLUGINS = EDITOR_RAIL_PLUGINS.filter(
  (plugin): plugin is Extract<
    (typeof EDITOR_RAIL_PLUGINS)[number],
    { rail: { configurable: true } }
  > => plugin.rail.configurable,
);

export const getEditorPlugin = (id: EditorPluginId) =>
  EDITOR_PLUGIN_MANIFEST.find((plugin) => plugin.id === id) as
    | (EditorPluginDefinition & { id: EditorPluginId })
    | undefined;

export const editorPluginRequiresSelection = (id: EditorPluginId) =>
  getEditorPlugin(id)?.requiresSelection === true;

export const validateEditorPluginManifest = (): string[] => {
  const errors: string[] = [];
  // VOCE 9-A1 (401): un plugin senza permessi è RIFIUTATO. Questo è il
  // cancello del modello dei permessi: non è una difesa runtime (l'isolamento
  // è della tranche successiva), ma è il contratto che il runtime verificherà.
  for (const definition of EDITOR_PLUGIN_MANIFEST) {
    if (!definition.permessi || !definition.permessi.scopes?.length) {
      errors.push(`plugin senza permessi dichiarati: ${definition.id}`);
    }
  }
  const definitions: readonly EditorPluginDefinition[] = EDITOR_PLUGIN_MANIFEST;
  const ids = EDITOR_PLUGIN_MANIFEST.map(({ id }) => id);
  const railKeys = EDITOR_RAIL_PLUGINS.map(({ rail }) => rail.key);
  if (new Set(ids).size !== ids.length) errors.push("duplicate plugin id");
  if (new Set(railKeys).size !== railKeys.length) errors.push("duplicate rail key");
  const declaredPanels = definitions.filter(({ panel }) => panel).map(({ id }) => id);
  if (
    new Set(EDITOR_PANEL_PLUGIN_IDS).size !== EDITOR_PANEL_PLUGIN_IDS.length ||
    declaredPanels.length !== EDITOR_PANEL_PLUGIN_IDS.length ||
    declaredPanels.some((id) => !EDITOR_PANEL_PLUGIN_IDS.includes(id as EditorPanelPluginId))
  ) {
    errors.push("panel mount order does not cover the manifest");
  }
  if (definitions.filter(({ canvasMode }) => canvasMode === "draw").length > 1) {
    errors.push("multiple draw canvas modes");
  }
  EDITOR_RAIL_PLUGINS.forEach((plugin) => {
    if (!plugin.panel) errors.push(`rail plugin without panel: ${plugin.id}`);
    if (!plugin.rail.labelKey.startsWith("rail.")) {
      errors.push(`invalid rail label: ${plugin.id}`);
    }
  });
  return errors;
};
