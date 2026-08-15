import { fabric } from "fabric";
import { ITextboxOptions } from "fabric/fabric-impl";
import * as material from "material-colors";

import type { GridState } from "@/features/editor/utils/grid-guides";
import type { EditorPluginId } from "@/features/editor/plugins/editor-plugin-manifest";
import type {
  EditorCommand,
  EditorCommandBatch,
  EditorCommandReceipt,
  EditorCommandResult,
  EditorCommandSource,
} from "@/features/editor/utils/editor-commands";
import type {
  TextEffect,
  TextMesh,
  TextShape,
  TextTexture,
} from "@/features/editor/utils/text-effects";
import type {
  AnimKind,
  LoopKind,
} from "@/features/editor/utils/animation";

export type { GridState, GridMode } from "@/features/editor/utils/grid-guides";
export type {
  TextEffect,
  TextMesh,
  TextShape,
  TextTexture,
} from "@/features/editor/utils/text-effects";

/** Movimento pronto applicabile mentre un SVG entra nel documento. */
export interface SvgAnimationOptions {
  entry?: AnimKind;
  exit?: AnimKind;
  loop?: LoopKind;
  delay?: number;
  duration?: number;
}

// Regolazioni foto live (#59) — pannello "Ritocco"
export interface ImageAdjust {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  blur: number;
}

export const DEFAULT_ADJUST: ImageAdjust = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  blur: 0,
};

export const JSON_KEYS = [
  // Identità stabile per command layer, AI e futuro MCP. Viene assegnata
  // automaticamente anche ai vecchi progetti al primo caricamento.
  "objectId",
  "name",
  "gradientAngle",
  "selectable",
  "hasControls",
  "linkData",
  "linkPageId",
  "altText",
  "editable",
  "extensionType",
  "extension",
  "locked",
  "filterName",
  "adjust",
  "textEffect",
  "effectBaseFill",
  "curve",
  // La FORMA della deformazione (voce 62, 8/8). `curve` da sola dice solo
  // «quanto»: senza questa chiave un testo a onda riaperto domani tornerebbe
  // un arco, cioè il lavoro cambiato senza un errore che lo dica. Assente
  // vale «arco», che è come si comportava il #57.
  "textShape",
  // Il motivo dentro le lettere (voce 62, 8/8). Si salva il NOME, non
  // l'immagine: un `Pattern` serializzato porterebbe la texture in chiaro
  // dentro ogni progetto. Si ridisegna all'apertura.
  "textTexture",
  // La deformazione del disegno (mesh, voce 62). Come le altre due: si salva
  // il NOME, e la deformazione si rifà al rendering.
  "textMesh",
  "label",
  // Abbinamenti tipografici #138: i due testi restano indipendenti, ma la
  // provenienza permette di riconoscere titolo e corpo dopo riapertura/undo.
  "fontPairingId",
  "fontPairingRole",
  // Grafici #139: conservare la fonte evita di trasformare i dati in soli
  // rettangoli/tracciati impossibili da ricostruire dopo salvataggio e undo.
  "chartType",
  "chartData",
  "frameName",
  // Connettori dei diagrammi (25/7): senza questa chiave, dopo un salvataggio
  // il legame fra le due caselle si perderebbe e la linea tornerebbe un
  // disegno qualunque, che non segue più nulla.
  "connector",
  // Barcode artistico (2/8): senza questa chiave, dopo un salvataggio il codice
  // resterebbe un disegno qualunque — riaprendo il progetto non si potrebbe piu'
  // modificare il valore, ne' il formato, ne' la sagoma. E' la differenza fra
  // «un barcode» e «l'immagine di un barcode».
  "barcodeConfig",
  // Cornici porta-immagine (#76)
  "isFrame",
  "frameId",
  "frameImageSrc",
  // Dove sta la foto dentro la cornice (26/7): ingrandimento e punto a fuoco.
  // Senza questa chiave, al ricaricamento ogni foto tornerebbe centrata e chi
  // aveva inquadrato un viso ritroverebbe il centro della fotografia — cioè il
  // lavoro perso senza un errore che lo dica.
  "framePlacement",
  // Le misure naturali della foto: servono a rifare i conti dopo un
  // ridimensionamento, e rileggerle dall'immagine costerebbe un caricamento.
  "frameImageSize",
  // Livello di ritocco del timbro clone (26/7): senza questa chiave, riaperto
  // il progetto il ritocco non saprebbe più a quale foto appartiene e
  // smetterebbe di seguirla.
  "retouchOf",
  // Animazioni (27/7, A1): senza questa chiave, riaperto il progetto ogni
  // entrata e ogni uscita sarebbero perse — e non ci sarebbe nessun errore a
  // dirlo, solo un filmato tornato immobile.
  "anim",
  // Maschere sui livelli (26/7, B1). `clipPath` lo serializza Fabric da solo,
  // ma NON `absolutePositioned`: senza, alla riapertura la maschera tornerebbe
  // relativa al centro del livello e si ritroverebbe da tutt'altra parte.
  "absolutePositioned",
  "inverted",
  "maskEditing",
  "maskInverted",
  "isMaskShape",
  "maskOwnerId",
  // Testo dentro le forme (Marco 19/7)
  "labelAnchor",
  "attachedTo",
  "labelOffset",
  // Il corpo a cui la scritta TORNA quando la casella si riallarga (voce 43,
  // 13/8). Senza questa chiave, un progetto riaperto avrebbe come punto di
  // partenza il corpo rimpicciolito: la scritta non tornerebbe mai grande
  // com'era, e nessun errore lo direbbe.
  "baseFontSize",
  // Quale forma del catalogo è (voce 43): decide quanta parte della forma è
  // scrivibile. Senza, un rombo riaperto tornerebbe a comportarsi come un
  // rettangolo e il testo uscirebbe dagli spigoli.
  "diagramShape",
  // Angoli arrotondati delle forme (Marco 19/7)
  "shapeRoundPct",
  "rx",
  "ry",
  // Effetti immagine V2 (Marco 19/7)
  "fx",
  // Foto-sfondo pagina ([A5]): marca l'immagine di sfondo così una nuova
  // scelta sostituisce la precedente e sopravvive al salvataggio.
  "isPageBackground",
  // L'oggetto resta modificabile ma può essere escluso dagli export finali.
  "showInExport",
  // Filigrana creativa volontaria: normale nel design oppure visibile soltanto
  // durante l'export. Non è mai la filigrana commerciale del piano gratuito.
  "isWatermark",
  "watermarkMode",
  "watermarkKind",
];

export type WatermarkMode = "design" | "export";

export interface WatermarkConfig {
  kind: "text" | "logo";
  text?: string;
  logoDataUrl?: string;
  mode: WatermarkMode;
  repeat: boolean;
  opacity: number;
  angle: number;
  size: number;
  spacing: number;
  color: string;
}

export const filters = [
  "none",
  "polaroid",
  "sepia",
  "kodachrome",
  "contrast",
  "brightness",
  "greyscale",
  "brownie",
  "vintage",
  "technicolor",
  "pixelate",
  "invert",
  "blur",
  "sharpen",
  "emboss",
  "removecolor",
  "blacknwhite",
  "vibrance",
  "blendcolor",
  "huerotate",
  "resize",
  "saturation",
  "gamma",
  "duotone-viola",
  "duotone-fucsia",
  "duotone-oro",
];

export const fonts = [
  "Arial",
  "Arial Black",
  "Verdana",
  "Helvetica",
  "Tahoma",
  "Trebuchet MS",
  "Times New Roman",
  "Georgia",
  "Garamond",
  "Courier New",
  "Brush Script MT",
  "Palatino",
  "Bookman",
  "Comic Sans MS",
  "Impact",
  "Space Grotesk",
  "Fraunces",
  "Inter",
  "Poppins",
  "Montserrat",
  "Playfair Display",
  "Oswald",
  "Lobster",
  "Pacifico",
  "Bebas Neue",
  "Caveat",
  "Abril Fatface",
  // #80 — famiglie editoriali/display open (OFL, self-hosted via fontsource)
  "DM Serif Text",
  "Bodoni Moda",
  "Arbutus Slab",
  "Copse",
  "Platypi",
  "Scope One",
  "Monomakh",
  // #F1 (20/7, Marco): 42 famiglie Google free in più, self-hostate (fontsource).
  // Sans
  "Roboto", "Open Sans", "Lato", "Raleway", "Nunito", "Work Sans", "Rubik",
  "Manrope", "DM Sans", "Quicksand", "Josefin Sans", "Kanit", "Barlow",
  "Outfit", "Plus Jakarta Sans",
  // Serif
  "Merriweather", "Lora", "PT Serif", "Cormorant Garamond", "EB Garamond",
  "Libre Baskerville", "Crimson Text", "Noto Serif",
  // Display / grassetti d'impatto
  "Anton", "Righteous", "Alfa Slab One", "Fredoka", "Archivo Black", "Staatliches",
  // Corsivo / scrittura a mano
  "Dancing Script", "Great Vibes", "Satisfy", "Sacramento", "Permanent Marker",
  "Amatic SC", "Indie Flower", "Shadows Into Light", "Courgette",
  // Monospazio
  "Roboto Mono", "JetBrains Mono", "Source Code Pro", "Space Mono",
  // #F2 (22/7, Marco: "aggiungi un po' di font"): nuove famiglie OFL self-hostate.
  // Serif eleganti/editoriali (in coppia con Cormorant Garamond, già presente)
  "Cormorant", "Spectral", "Source Serif 4", "Newsreader", "Bitter",
  // Sans versatili moderni
  "Sora", "Figtree", "Urbanist", "Hanken Grotesk", "Onest",
  // Display / scrittura a mano
  "Syne", "Kalam",
  // Nuove famiglie Google gratuite (Marco 23/7)
  "Nunito Sans", "Mulish", "Karla", "Libre Franklin", "Cabin",
  "Titillium Web", "Exo 2", "Archivo", "Red Hat Display", "Chivo",
  "Comfortaa", "Baloo 2", "Cinzel", "Marcellus", "Fjalla One", "Zilla Slab",
  // Ondata #F3 (Marco 23/7): +16 famiglie OFL, self-hostate via fontsource
  // (vedi src/app/fonts-design.css). Script, display d'impatto, serif e mono.
  "Kaushan Script", "Yellowtail", "Cookie", "Patrick Hand",
  "Bangers", "Lilita One", "Titan One", "Bungee",
  "Alegreya", "Vollkorn", "Domine",
  "Heebo", "Assistant", "Saira",
  "IBM Plex Mono", "Inconsolata",
  // Ondata #F4 (Marco 23/7): +16 famiglie OFL, self-hostate via fontsource.
  "Overpass", "Public Sans", "Albert Sans", "Be Vietnam Pro",
  "Schibsted Grotesk", "Instrument Sans",
  "Frank Ruhl Libre", "Gelasio", "Piazzolla",
  "Chewy", "Luckiest Guy", "Concert One", "Rowdies",
  "Marck Script", "Gochi Hand", "Fira Code",
  // Ondata #F5 (Marco 23/7): +16 famiglie OFL, self-hostate via fontsource.
  "Jost", "Sen", "Epilogue", "Mukta",
  "Besley", "Literata", "Petrona",
  "Paytone One", "Sigmar One", "Monoton", "Shrikhand",
  "Allura", "Parisienne", "Damion",
  "DM Mono", "Red Hat Mono",
  "Lucida Sans Unicode",
  "Geneva",
  "Lucida Console",
];

export const colors = [
  material.red["500"],
  material.pink["500"],
  material.purple["500"],
  material.deepPurple["500"],
  material.indigo["500"],
  material.blue["500"],
  material.lightBlue["500"],
  material.cyan["500"],
  material.teal["500"],
  material.green["500"],
  material.lightGreen["500"],
  material.lime["500"],
  material.yellow["500"],
  material.amber["500"],
  material.orange["500"],
  material.deepOrange["500"],
  material.brown["500"],
  material.blueGrey["500"],
  "transparent",
];

export type ActiveTool = EditorPluginId;

export const FILL_COLOR = "rgba(0,0,0,1)";
export const STROKE_COLOR = "rgba(0,0,0,1)";
export const STROKE_WIDTH = 2;
export const STROKE_DASH_ARRAY = [];
export const FONT_FAMILY = "Arial";
export const FONT_SIZE = 32;
export const FONT_WEIGHT = 400;

export const CIRCLE_OPTIONS = {
  radius: 225,
  left: 100,
  top: 100,
  fill: FILL_COLOR,
  stroke: STROKE_COLOR,
  strokeWidth: STROKE_WIDTH,
};

export const RECTANGLE_OPTIONS = {
  left: 100,
  top: 100,
  fill: FILL_COLOR,
  stroke: STROKE_COLOR,
  strokeWidth: STROKE_WIDTH,
  width: 400,
  height: 400,
  angle: 0,
};

export const DIAMOND_OPTIONS = {
  left: 100,
  top: 100,
  fill: FILL_COLOR,
  stroke: STROKE_COLOR,
  strokeWidth: STROKE_WIDTH,
  width: 600,
  height: 600,
  angle: 0,
};

export const TRIANGLE_OPTIONS = {
  left: 100,
  top: 100,
  fill: FILL_COLOR,
  stroke: STROKE_COLOR,
  strokeWidth: STROKE_WIDTH,
  width: 400,
  height: 400,
  angle: 0,
};

export const TEXT_OPTIONS = {
  type: "textbox",
  left: 100,
  top: 100,
  fill: FILL_COLOR,
  fontSize: FONT_SIZE,
  fontFamily: FONT_FAMILY,
};

export interface EditorHookProps {
  defaultState?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  clearSelectionCallback?: () => void;
  saveCallback?: (values: {
    json: string;
    height: number;
    width: number;
  }) => void;
};

export type BuildEditorProps = {
  undo: () => void;
  redo: () => void;
  save: (skip?: boolean) => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  autoZoom: () => void;
  copy: () => void;
  paste: () => void;
  canvas: fabric.Canvas;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  selectedObjects: fabric.Object[];
  strokeDashArray: number[];
  fontFamily: string;
  setStrokeDashArray: (value: number[]) => void;
  setFillColor: (value: string) => void;
  setStrokeColor: (value: string) => void;
  setStrokeWidth: (value: number) => void;
  setFontFamily: (value: string) => void;
  gridRef: React.MutableRefObject<GridState>;
  smartRef: React.MutableRefObject<boolean>;
  rulersRef: React.MutableRefObject<boolean>;
  guidesLockedRef: React.MutableRefObject<boolean>;
  cropRef: React.MutableRefObject<import("@/features/editor/utils/crop").CropController | null>;
  // Multi-pagina (#35)
  pagesRef: React.MutableRefObject<import("@/features/editor/utils/pages").PageState[]>;
  activePageIdRef: React.MutableRefObject<string>;
  pageHistoryCacheRef: React.MutableRefObject<
    Map<string, { stack: string[]; index: number }>
  >;
  pageTransitionRef: React.MutableRefObject<boolean>;
  skipSave: React.MutableRefObject<boolean>;
  canvasHistory: React.MutableRefObject<string[]>;
  getHistoryIndex: () => number;
  setHistoryIndex: React.Dispatch<React.SetStateAction<number>>;
  commandJournalRef: React.MutableRefObject<EditorCommandReceipt[]>;
};

export type AlignDirection =
  | "left"
  | "centerH"
  | "right"
  | "top"
  | "middleV"
  | "bottom";

// Esito dell'import SVG ([A13]): quanti livelli, quante immagini esterne
// incorporate in base64 e quante NON si sono potute incorporare (da segnalare).
export interface SvgImportResult {
  imported: number;
  inlined: number;
  failed: number;
}

export interface Editor {
  /**
   * Rimanda al server il documento di ADESSO, passando dal salvataggio
   * automatico di sempre. `skip: true` non crea un passo di Annulla: serve a
   * chi ripete una scrittura (voce 108, «Riprova»), non a chi disegna.
   *
   * ⚠️ ESISTEVA IN `BuildEditorProps` E NON QUI, e il 13/8 e' costato un
   * pulsante muto: `editorRef` era `any`, `?.save?.(true)` non e' un errore
   * per nessuno, e «Riprova» non faceva niente in silenzio. Un metodo che
   * serve fuori dal hook va scritto nel tipo che esce dal hook.
   */
  save: (skip?: boolean) => void;
  /** Command layer V1: allowlist validata, serializzabile e atomica. */
  executeCommand: (
    command: EditorCommand,
    source?: EditorCommandSource,
  ) => Promise<EditorCommandResult>;
  executeCommands: (batch: EditorCommandBatch) => Promise<EditorCommandResult>;
  getCommandJournal: () => EditorCommandReceipt[];
  getHistoryStats: () => { length: number; index: number; characters: number };
  savePng: (filename?: string) => void;
  saveJpg: (filename?: string) => void;
  /** WebP: ~30% di peso in meno. `false` se il browser non lo produce. */
  /**
   * Torna `false` se il browser non sa produrre WebP — e dal 29/7 puo' tornare
   * la PROMESSA di quel `false`: il modulo di export si carica a richiesta
   * (voce 2g), quindi al primo clic la risposta arriva un attimo dopo. Chi la
   * legge deve attenderla.
   */
  /** Scalda il modulo di export: si chiama aprendo il menu «Scarica». */
  preparaExport?: () => void;
  saveWebp: (filename?: string) => boolean | Promise<boolean>;
  /**
   * L'immagine del foglio come `data:` URL, senza scaricare niente (2/8).
   * Torna `null` se il browser non sa produrre il formato chiesto. Come gli
   * altri, la prima volta arriva come promessa: il modulo di export e' pigro.
   */
  immagineDataUrl: (
    kind?: "png" | "jpg" | "webp",
    multiplier?: number,
  ) => (string | null) | Promise<string | null>;
  saveSvg: (filename?: string) => void;
  // variant "stampa" = stessa PDF ma a risoluzione tripla, per la stampa
  savePdf: (filename?: string, variant?: "standard" | "stampa") => Promise<void>;
  savePptx: (filename?: string) => Promise<void>;
  getPresentationImages: () => Promise<string[]>;
  getThumbnail: () => Promise<string>;
  setImageAsBackground: () => boolean;
  setBackgroundImage: (url: string) => void;
  /** C'e' gia' una foto come sfondo? Serve al pannello per offrire di toglierla. */
  hasBackgroundImage: () => boolean;
  /** Toglie la foto di sfondo. Il colore o il gradiente sotto restano. */
  removeBackgroundImage: () => void;
  /** Lo sfondo e' momentaneamente sbloccato per essere aggiustato? */
  sfondoPaginaInModifica: () => boolean;
  /** Sblocca la foto di sfondo e la seleziona: si sposta, si allarga, si ritaglia. */
  modificaSfondoPagina: () => boolean;
  /** Richiude la modifica: i blocchi tornano, l'inquadratura scelta resta. */
  fineModificaSfondoPagina: () => boolean;
  setBackgroundGradient: (colors: string[], angleDeg: number) => void;
  applyGradientFill: (colors: string[], angleDeg: number) => void;
  importSvgAsLayers: (svgText: string) => Promise<SvgImportResult>;
  importPsdAsLayers: (buffer: ArrayBuffer) => Promise<{
    imported: number;
    skipped: number;
  }>;
  copyStyle: () => boolean;
  pasteStyle: () => boolean;
  startShapeCrop: () => boolean;
  applyShapeCrop: () => void;
  cancelShapeCrop: () => void;
  removeShapeCrop: () => void;
  saveJson: (filename?: string) => void;
  /**
   * La copia di soccorso: TUTTE le pagine nella stessa busta che il server
   * riceve a ogni salvataggio (voce 108). `saveJson` qui sopra esporta invece
   * il solo foglio aperto, ed è giusto così — sono due cose diverse.
   */
  esportaProgetto: (filename?: string) => void;
  /** Accetta sia un foglio (`canvas.toJSON`) sia una busta di progetto. */
  loadJson: (json: string) => void;
  // Griglia, guide, righelli (#55)
  getGrid: () => GridState;
  setGrid: (patch: Partial<GridState>) => void;
  getSmartGuides: () => boolean;
  setSmartGuides: (on: boolean) => void;
  getRulersVisible: () => boolean;
  setRulersVisible: (on: boolean) => void;
  getGuidesLocked: () => boolean;
  setGuidesLocked: (locked: boolean) => void;
  addGuide: (orientation: "h" | "v", pos?: number) => void;
  clearGuides: () => void;
  // Allinea & distribuisci (#56)
  alignObjects: (dir: AlignDirection) => void;
  distributeObjects: (axis: "h" | "v") => void;
  // Raggruppa / separa + Blocca (#60)
  groupSelection: () => void;
  ungroupSelection: () => void;
  canGroup: () => boolean;
  canUngroup: () => boolean;
  toggleLock: () => void;
  isSelectionLocked: () => boolean;
  // Ritocco foto (#59)
  changeImageAdjust: (patch: Partial<ImageAdjust>) => void;
  getImageAdjust: () => ImageAdjust;
  flipHorizontal: () => void;
  flipVertical: () => void;
  startCrop: () => void;
  applyCrop: () => void;
  cancelCrop: () => void;
  isCropping: () => boolean;
  // Effetti testo (#57)
  setTextEffect: (effect: TextEffect) => void;
  getTextEffect: () => TextEffect;
  setTextCurve: (amount: number) => void;
  getTextCurve: () => number;
  setTextShape: (shape: TextShape) => void;
  getTextShape: () => TextShape;
  setTextTexture: (texture: TextTexture | null) => void;
  getTextTexture: () => TextTexture | null;
  setTextMesh: (mesh: TextMesh | null) => void;
  getTextMesh: () => TextMesh | null;
  // Export extra (#65)
  savePngTransparent: (filename?: string) => void;
  // Grafici (#62) + Cornici (#61)
  addChart: (
    type: import("@/features/editor/utils/charts").ChartType,
    data: import("@/features/editor/utils/charts").ChartData,
    labels?: import("@/features/editor/utils/charts").ChartLabels,
  ) => Promise<void>;
  setImageFrame: (name: import("@/features/editor/utils/frames").FrameName) => void;
  getImageFrame: () => import("@/features/editor/utils/frames").FrameName;
  setImageRound: (pct: number) => void;
  getImageRound: () => number;
  setImageShadow: (
    opts: { color: string; blur: number; offsetY: number } | null,
  ) => void;
  getImageShadow: () => { color: string; blur: number; offsetY: number } | null;
  getImageDominantColor: () => string;
  // Tabelle + collage (#73)
  addTable: (rows: number, cols: number) => void;
  makeCollage: () => void;
  duplicate: () => void;
  // Livelli Magici (#76): smonta un'immagine piatta in livelli editabili
  applyMagicLayers: (
    result: import("@/lib/magic-layers").MagicLayersResult,
  ) => void;
  // Tipografia avanzata (#58)
  changeCharSpacing: (value: number) => void;
  getActiveCharSpacing: () => number;
  changeLineHeight: (value: number) => void;
  getActiveLineHeight: () => number;
  toggleUppercase: () => void;
  changeTextCase: (mode: "lower" | "title") => void;
  updateSelectedText: (value: string) => void;
  // Elementi (#63) + vignetta (#66)
  addSvg: (
    svg: string,
    options?: {
      width?: number;
      label?: string;
      meta?: Record<string, unknown>;
      animation?: SvgAnimationOptions;
    },
  ) => void;
  addVignette: () => void;
  // Ridimensiona magico (#47)
  changeSizeMagic: (value: { width: number; height: number }) => void;
  // Multi-pagina (#35): niente nuova colonna DB, il campo json esistente
  // ora può contenere una busta {v:2, pages:[...]} — vedi utils/pages.ts
  getPages: () => import("@/features/editor/utils/pages").PageState[];
  getActivePageId: () => string;
  switchPage: (id: string) => void;
  addPage: () => boolean; // false = limite MAX_PAGES raggiunto
  deletePage: (id: string) => void;
  duplicatePage: (id: string) => boolean; // false = limite raggiunto
  renamePage: (id: string, name: string) => void;
  movePage: (id: string, direction: "left" | "right") => void;
  movePageTo: (id: string, toIndex: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  autoZoom: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  getWorkspace: () => fabric.Object | undefined;
  getProjectColors: () => string[];
  changeBackground: (value: string) => void;
  changeSize: (value: { width: number; height: number }) => void;
  enableDrawingMode: () => void;
  disableDrawingMode: () => void;
  onCopy: () => void;
  onPaste: () => void;
  changeImageFilter: (value: string) => void;
  /**
   * Mette un'immagine sul foglio. ⚠️ **TORNA UNA PROMESSA, E ASPETTARLA CONTA**
   * (voce 95): `fabric.Image.fromURL` carica dalla rete, quindi la funzione
   * RIENTRA PRIMA che l'immagine esista sul canvas. Chi dichiarava «fatto»
   * subito dichiarava il falso — l'attesa spariva mentre il foglio era ancora
   * vuoto — e un caricamento **fallito** non lo diceva nessuno: `fromURL`
   * richiama comunque il suo callback, con un'immagine senza `width`.
   *
   * `true` = l'immagine è davvero entrata. `false` = non è entrata, e i motivi
   * sono due: il caricamento è fallito, **oppure non c'è un foglio**.
   *
   * ⚠️ IL SECONDO NON È PEDANTERIA (voce 95, trovato da Codex). Qui c'era
   * `scaleToWidth(workspace?.width || 0)`: senza foglio l'immagine veniva
   * scalata a **zero per zero** — e `center()` si arrende a sua volta, quindi
   * finiva pure fuori posto. Il risultato era un oggetto invisibile sul canvas
   * dichiarato come inserito: per l'AI, una richiesta pagata per niente e un
   * «fatto» che non era vero. Senza foglio adesso non entra e lo dice.
   *
   * Non rifiuta mai: i dieci chiamanti che non la aspettano non devono
   * produrre rifiuti non gestiti.
   */
  addImage: (value: string) => Promise<boolean>;
  /** Livelli Magici: sostituisce l'immagine indicata (o quella attiva) con
   *  Sfondo + Soggetto. `target` va passato dal chiamante e catturato PRIMA
   *  dell'elaborazione asincrona, così la selezione può cambiare senza danni. */
  replaceWithLayers: (
    backgroundUrl: string,
    subjectUrl: string,
    target?: fabric.Image,
  ) => void;
  /** Livelli Magici COMPLETI (alla Canva): sostituisce l'immagine con Sfondo
   *  ricostruito + Soggetto scontornato (opzionale) + le SCRITTE come caselle
   *  di testo modificabili, e seleziona tutti i livelli creati. */
  replaceWithDecomposition: (
    payload: {
      backgroundUrl: string;
      subjectUrl?: string | null;
      /** Piu oggetti separati dalla stessa matte (voce 2i, 29/7). Vince su `subjectUrl`. */
      subjectUrls?: string[];
      /** Nome del livello: chi estrae un oggetto alla volta sa contare meglio. */
      etichettaSoggetto?: string;
      blocks: import("@/lib/magic-layers").MagicLayerBlock[];
      naturalWidth: number;
      naturalHeight: number;
    },
    target?: fabric.Image,
  ) => void;
  delete: () => void;
  changeFontSize: (value: number) => void;
  getActiveFontSize: () => number;
  changeTextAlign: (value: string) => void;
  getActiveTextAlign: () => string;
  changeFontUnderline: (value: boolean) => void;
  getActiveFontUnderline: () => boolean;
  changeFontLinethrough: (value: boolean) => void;
  getActiveFontLinethrough: () => boolean;
  changeFontStyle: (value: string) => void;
  getActiveFontStyle: () => string;
  changeFontWeight: (value: number) => void;
  getActiveFontWeight: () => number;
  getActiveFontFamily: () => string;
  changeFontFamily: (value: string) => void;
  addText: (value: string, options?: ITextboxOptions) => void;
  // Nota post-it: sul foglio ma mai negli export (Marco 19/7)
  addNote: (text: string, at?: { x: number; y: number }) => void;
  getActiveOpacity: () => number;
  changeOpacity: (value: number) => void;
  /** Come il livello si mescola con quello sotto: vedi `utils/blend-modes.ts`. */
  changeBlendMode: (value: string) => void;
  getActiveBlendMode: () => string;
  /** Avviso quando il PSD importato porta una fusione che non offriamo. */
  getActiveBlendNotice: () => string;
  /** Il colore pieno dietro un oggetto, o `null` se sotto c'è una foto. */
  getBackgroundUnder: (target: fabric.Object) => string | null;
  /**
   * Modalità pennello del foglio: finché è accesa, toccare l'immagine dipinge
   * invece di trascinarla. La chiamano i pannelli di bacchetta e timbro
   * all'apertura e alla chiusura.
   */
  setPixelToolActive: (active: boolean) => void;
  /** Bacchetta magica: dal clic al pixel sorgente, e via. */
  applyWand: (opts: {
    point: { x: number; y: number };
    tolerance: number;
    contiguous: boolean;
    mode: "cancella" | "tieni";
  }) => { ok: boolean; selected: number; motivo?: string };
  /** Timbro clone: prima si sceglie da dove prendere, poi si dipinge. */
  setStampAnchor: (point: { x: number; y: number }) => boolean;
  hasStampAnchor: () => boolean;
  clearStampAnchor: () => void;
  /** Lo scarto sopravvive fra un tratto e l'altro (come «allineato» in Photoshop). */
  getStampAligned: () => boolean;
  setStampAligned: (aligned: boolean) => void;
  /** I due cerchi che mostrano cosa si sta per copiare, e da dove. */
  previewStamp: (point: { x: number; y: number }, radius: number) => void;
  hideStampPreview: () => void;
  /** Il ritocco vive su un livello suo: la foto sotto non si tocca mai. */
  getRetouchState: () => { presente: boolean; opacity: number };
  setRetouchOpacity: (value: number) => void;
  clearRetouch: () => boolean;
  endStampSession: () => void;
  beginStamp: (point: { x: number; y: number }, mode?: "timbra" | "cancella") => boolean;
  moveStamp: (opts: {
    point: { x: number; y: number };
    radius: number;
    hardness: number;
    flow: number;
    /** «cancella» toglie dal livello di ritocco, senza toccare la foto. */
    mode?: "timbra" | "cancella";
  }) => void;
  endStamp: () => boolean;
  // ── Penna Bézier (27/7, A4) ──
  /** Entra in modalità penna: congela la selezione, il cursore diventa una croce. */
  penBegin: (stile?: Partial<{ stroke: string; strokeWidth: number; fill: string | null }>) => void;
  /** Esce e butta via il tracciato non confermato. */
  penEnd: () => void;
  /** Toglie l'ultimo punto posato (o riapre un tracciato appena chiuso). */
  penUndoNode: () => void;
  /** Trasforma il tracciato in un oggetto vero sul foglio. */
  penCommit: () => boolean;
  /** Quello che serve al pannello per accendere e spegnere i comandi. */
  penState: () => { attiva: boolean; punti: number; chiuso: boolean; confermabile: boolean };
  /**
   * Il pannello si iscrive ai cambi invece di interrogare a intervalli.
   *
   * Un pannello agganciato a `editor` si rismonta a ogni salvataggio: qui
   * l'iscrizione vive nella `WeakMap` del canvas e sopravvive.
   */
  penSubscribe: (f: () => void) => () => void;
  // ── Mockup di prodotto (27/7, B4) ──
  /**
   * Applica un mockup al disegno corrente e lo aggiunge come immagine sola.
   *
   * La fotografia del foglio si scatta PRIMA di aggiungere il mockup, o al
   * secondo si stamperebbe il mockup dentro se stesso.
   */
  applyMockup: (id: string) => Promise<boolean>;
  // ── Animazioni ed export animato (27/7, A1) ──
  getAnimation: (objectId: string) => import("@/features/editor/utils/animation").ObjectAnimation;
  /** Cambia l'animazione dell'oggetto selezionato. Falso se non ce n'e' uno. */
  setAnimation: (
    patch: Partial<Omit<import("@/features/editor/utils/animation").ObjectAnimation, "objectId">>,
  ) => Promise<boolean>;
  animatedCount: () => number;
  /** Anteprima sul foglio. Alla fine rimette tutto com'era. */
  animPlay: (durata: number) => Promise<void>;
  animStop: () => void;
  animPlaying: () => boolean;
  /** Registra e torna un file scaricabile, o `null` se il browser non sa filmare. */
  animExport: (
    durata: number,
    preferisci?: "mp4" | "webm",
  ) => Promise<{ url: string; ext: string; bytes: number } | null>;
  /**
   * La GIF animata (29/7, voce 3). `null` se non si è potuta leggere.
   *
   * A differenza del filmato NON registra in tempo reale: chiede lo stato a
   * istanti calcolati, quindi esce identica su qualunque macchina.
   */
  animGifExport: (
    durata: number,
    opzioni?: { fps?: number; latoMax?: number },
  ) => Promise<{ url: string; bytes: number; fotogrammi: number } | null>;
  // ── Creazione in blocco da un foglio di calcolo (26/7, B2) ──
  /** I segnaposto `{{nome}}` scritti nel disegno corrente. */
  getBulkPlaceholders: () => string[];
  /** Quanti posti restano nel progetto per pagine nuove. */
  getFreePageSlots: () => number;
  /** Una pagina per riga, fino ai posti liberi. Torna quante ne ha create. */
  bulkPages: (table: { headers: string[]; rows: string[][] }) => number;
  /** Un PNG per riga dentro uno zip, senza toccare il progetto. */
  bulkZip: (
    table: { headers: string[]; rows: string[][] },
    nome: (row: readonly string[], index: number) => string,
    onProgress?: (fatte: number, totale: number) => void,
  ) => Promise<Blob | null>;
  /** Blocchi di contenuto (27/7, C2): pezzi mezzi disegnati da lasciar cadere. */
  addContentBlock: (blockId: string) => void;
  /** Rimette sul foglio un blocco salvato dall'utente (27/7, C3). */
  addSavedBlock: (json: string) => void;
  /** Il JSON della selezione, per salvarla come blocco. Vuoto se non c'è. */
  getSelectionJson: () => string;
  /** Numeri e statistiche (27/7, C4): anello, barra, pittogramma. */
  addStatWidget: (opts: {
    kind: "ring" | "bar" | "pictogram";
    percent: number;
    label?: string;
  }) => void;
  // ── Ricolorare tutto il disegno (27/7, C5) ──
  /** I colori del disegno, dal più usato al meno usato. */
  getDesignPalette: () => { color: string; count: number }[];
  /** Ricolora tutto con la tavolozza indicata. Torna quante sostituzioni. */
  applyDesignPalette: (nuova: readonly string[]) => number;
  /** Sostituisce un colore preciso in tutto il disegno. */
  replaceDesignColor: (vecchio: string, nuovo: string) => number;
  // ── Maschere sui livelli (26/7, B1) ──
  /** Maschera il livello selezionato con una forma nuova, all'80% e centrata. */
  addMask: () => { ok: boolean; motivo?: string };
  /** Maschera con una sagoma del catalogo: un clic, niente da disegnare. */
  maskWithShape: (shapeId: string) => { ok: boolean; motivo?: string };
  /** Usa la forma selezionata come maschera dell'altro oggetto selezionato. */
  maskWithSelection: () => { ok: boolean; motivo?: string };
  /** Rimette la sagoma sul foglio per cambiarla: il livello si vede intero. */
  editMask: () => boolean;
  /** Rimette la sagoma al suo posto sul livello a cui appartiene. */
  finishMask: () => boolean;
  /** Nasconde il dentro invece del fuori. */
  invertMask: () => boolean;
  getMaskInverted: () => boolean;
  /** Toglie la maschera: il livello torna intero, la sagoma non riappare. */
  removeMask: () => boolean;
  getMaskState: () => "senza" | "mascherato" | "in-modifica";
  bringForward: () => void;
  sendBackwards: () => void;
  bringToFront: () => void;
  sendToBack: () => void;
  /** Pipetta fallback (Safari/Firefox): campiona un colore dal foglio */
  pickColorFromCanvas: () => Promise<string | null>;
  changeStrokeWidth: (value: number) => void;
  changeFillColor: (value: string) => void;
  changeStrokeColor: (value: string) => void;
  changeStrokeDashArray: (value: number[]) => void;
  addCircle: () => void;
  addSoftRectangle: () => void;
  addRectangle: () => void;
  addTriangle: () => void;
  addInverseTriangle: () => void;
  addDiamond: () => void;
  addStar: () => void;
  addPentagon: () => void;
  addHexagon: () => void;
  addArrow: () => void;
  addLine: () => void;
  addHeart: () => void;
  // Catalogo forme e linee (#75)
  addCatalogShape: (id: string) => void;
  addStyledLine: (styleId: string) => void;
  // Elements decorativi (blob, onde, coriandoli, badge, splash, angoli)
  addDecorElement: (id: string) => void;
  addButtonElement: (id: string) => void;
  // Frecce vettoriali originali (Marco 19/7)
  addArrowElement: (id: string) => void;
  addDiagramShape: (id: string) => void;
  addCollage: (options: {
    layoutId: string;
    ratioId?: string;
    gap?: number;
  }) => void;
  // Angoli arrotondati delle forme (Marco 19/7)
  setShapeRound: (pct: number) => void;
  getShapeRound: () => number;
  // Effetti immagine V2 (Marco 19/7)
  setImageFx: (
    type: import("@/features/editor/utils/fx-core").FxType,
    amount: number,
  ) => void;
  getImageFx: () => {
    type: import("@/features/editor/utils/fx-core").FxType;
    amount: number;
  };
  setShowInExport: (visible: boolean) => void;
  getShowInExport: () => boolean;
  // Filigrana creativa per bozze cliente/branding (mai imposta dal piano).
  setWatermark: (config: WatermarkConfig) => Promise<boolean>;
  removeWatermark: () => void;
  hasWatermark: () => boolean;
  // Cornici porta-immagine (#76)
  addPictureFrame: (frameId: string) => void;
  getActiveFrame: () => fabric.Object | null;
  fillFrameWithImage: (url: string, target?: fabric.Object) => boolean;
  /** Riempie le celle vuote del collage in ordine di lettura. Torna quante. */
  fillEmptyFrames: (urls: string[]) => number;
  swapFrameImages: (a: fabric.Object, b: fabric.Object) => boolean;
  // ── Cornici in stile Adobe (26/7) ──
  isPictureFrame: (object: fabric.Object | null | undefined) => boolean;
  /** Un contenitore vuoto della misura che serve, da riempire dopo. */
  addEmptyFrame: (kind?: "rect" | "rounded" | "circle", size?: number) => fabric.Object;
  /** Sposta la foto DENTRO la cornice: il contenitore non si muove. */
  panFrameImage: (dx: number, dy: number) => boolean;
  /** Ingrandisce la foto dentro la cornice. 1 = coperta esatta. */
  zoomFrameImage: (factor: number) => boolean;
  getFrameZoom: () => number;
  /** Identità della cornice selezionata: serve a rimontare i comandi. */
  getFrameKey: () => string;
  getFrameState: () => { frame: boolean; photo: boolean };
  /** Toglie la foto e lascia il contenitore: non cancella la cornice. */
  clearFrameImage: () => boolean;
  bakeFrameResize: (target: fabric.Object | undefined) => boolean;
  fillShapeWithImage: (url: string) => boolean;
  clearShapeImageFill: () => void;
  startImageShift: () => boolean;
  zoomShapeImage: (factor: number) => void;
  endImageShift: () => void;
  // Preset di testo stilizzati (#77)
  addTextPreset: (presetId: string) => void;
  // Attende le facce esatte della coppia prima di costruire i due Textbox:
  // il chiamante puo' ignorare la promessa, il tipo non deve mentire.
  addTextPairing: (
    pairingId: string,
    copy: { heading: string; body: string },
  ) => Promise<void>;
  // QR con cornice grafica (#78)
  addQrComposition: (opts: {
    qrDataUrl: string;
    style: "card" | "badge";
    label: string;
  }) => void;
  canvas: fabric.Canvas;
  getActiveFillColor: () => string;
  getActiveFillDisplay: () => {
    kind: "solid" | "gradient" | "pattern" | "none";
    css: string;
    solid: string | null;
  };
  getActiveStrokeColor: () => string;
  getActiveStrokeWidth: () => number;
  getActiveStrokeDashArray: () => number[];
  selectedObjects: fabric.Object[];
};
