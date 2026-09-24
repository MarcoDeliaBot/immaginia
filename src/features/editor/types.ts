import { fabric } from "fabric";
import type { EsitoFiltro } from "@/features/editor/utils/filtri-fuori-thread";
import { ITextboxOptions } from "fabric/fabric-impl";

import type { EsitoSpaziatura } from "@/features/editor/utils/align-distribute";
import type {
  GridState,
  StatoGriglia,
} from "@/features/editor/utils/grid-guides";
import type { EsitoCollage } from "@/features/editor/utils/frame-fill-run";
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
  /**
   * VOCE 140, tranche 5 (253): l'id del `<g>` dentro l'SVG che riceve QUESTA
   * animazione come sotto-gruppo (il resto dell'adesivo sta fermo). Assente =
   * l'animazione è della cima, com'è oggi.
   */
  gruppo?: string;
  /**
   * LETTERA 404 (voce 140): quanto è veloce il movimento, come moltiplicatore
   * del tempo del ciclo (0,5 = lenta, 1 = normale, 2 = veloce). Assente = 1.
   * Viaggia DENTRO `anim` al salvataggio: la whitelist porta la chiave «anim»
   * intera, quindi la velocità sopravvive alla riapertura senza schema nuovo.
   */
  velocita?: VelocitaMovimento;
}

/** I tre passi del controllo di velocità (lettera 404): tre, non di più. */
export type VelocitaMovimento = 0.5 | 1 | 2;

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
  /**
   * VOCE 229: il cursore CONSOLIDATO della collaborazione, letto al momento
   * in cui la busta viene serializzata — finisce in `collabCursore` e dice a
   * chi riaprirà fin dove la storia è già dentro il json. Una funzione, non
   * un valore: il numero giusto è quello di ADESSO, non quello del render.
   */
  collabCursore?: () => number;
};

export type BuildEditorProps = {
  /** VOCE 293 tranche 0: false = gli oggetti Pro si caricano bloccati. */
  puoAprire: boolean;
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
  grigliaRef: React.MutableRefObject<StatoGriglia>;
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

export interface Editor extends ReturnType<typeof import("./utils/campaign-bridge").createCampaignBridge> {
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
  saveSvg: (filename?: string, opzioni?: { trasparente?: boolean }) => void;
  // variant "stampa" = stessa PDF ma a risoluzione tripla, per la stampa
  savePdf: (
    filename?: string,
    variant?: "standard" | "stampa",
    opzioni?: { segniTaglio?: boolean; pagine?: number[]; comprimi?: boolean; separati?: boolean },
  ) => Promise<void>;
  savePsd: (filename?: string) => Promise<void>;
  // La GIF (PROMPT 4): pagina corrente per i documenti piatti, GIF animata
  // dell'intero documento quando ci sono animazioni (stesso motore dell'Anima).
  saveGif: (filename?: string) => Promise<void>;
  savePptx: (filename?: string) => Promise<void>;
  // PSD a livelli veri (voce 240): ag-psd caricato solo al primo export.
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
  /** VOCE 230: gli stop espliciti (posizioni e direzione decise), e la
      lettura del gradiente attivo per rieditarlo. */
  applyGradientStops: (
    stops: { offset: number; color: string }[],
    angleDeg: number,
    radiale?: boolean,
  ) => void;
  getActiveGradient: () => {
    stops: { offset: number; color: string }[];
    angleDeg: number;
    radiale: boolean;
  } | null;
  importSvgAsLayers: (svgText: string) => Promise<SvgImportResult>;
  importPsdAsLayers: (buffer: ArrayBuffer) => Promise<{
    imported: number;
    skipped: number;
  }>;
  // Voce 115: l'altro verso del PPTX — ogni slide diventa una pagina nuova
  // aggiunta in coda (null se il file non si riesce a leggere).
  importaPptx: (file: File) => Promise<{
    aggiunte: number;
    scartati: number;
    tagliate: number;
  } | null>;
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
  // L'opzione è quella di `applicaVincoliPro` (voce 293): chi chiama la
  // dichiara (voce 35, incarico 230) — il premio la dichiara falsa.
  loadJson: (json: string, opzioni?: { daTemplatePro?: boolean }) => void;
  // Griglia, guide, righelli (#55)
  getGrid: () => GridState;
  setGrid: (patch: Partial<GridState>) => void;
  getSmartGuides: () => boolean;
  setSmartGuides: (on: boolean) => void;
  getRulersVisible: () => boolean;
  setRulersVisible: (on: boolean) => void;
  getGuidesLocked: () => boolean;
  setGuidesLocked: (locked: boolean) => void;
  // Voce 155/210: restituisce la linea creata (undefined se il foglio manca)
  addGuide: (orientation: "h" | "v", pos?: number) => fabric.Line | undefined;
  clearGuides: () => void;
  // Allinea & distribuisci (#56)
  alignObjects: (dir: AlignDirection) => void;
  distributeObjects: (axis: "h" | "v") => void;
  // Un pulsante solo, asse dedotto dalla forma della selezione (23/8). Torna
  // l'asse usato, cosi' chi lo preme puo' sapere che cosa e' successo.
  spaziaUniformemente: () => EsitoSpaziatura | null;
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
  setTextShape: (shape: TextShape | null) => void;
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
  /**
   * Ridisegna il grafico SELEZIONATO con dati e aspetto nuovi (#139).
   * `false` = non c'era un grafico selezionato, oppure la combinazione non è
   * disegnabile: in nessuno dei due casi il foglio viene toccato.
   */
  updateChart: (
    aggiornamento: import("@/features/editor/utils/editor-chart-tools").ChartUpdate,
  ) => Promise<boolean>;
  // LETTERA 463: azione a caricamento differito.
  setImageFrame: (name: import("@/features/editor/utils/frames").FrameName) => Promise<void>;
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
  // Ridisegna la tabella selezionata da un modello nuovo (voce 154, 3ª tranche).
  // Torna `false` se non c'è una tabella selezionata: il pannello lo usa per
  // dirlo invece di far finta che sia andata bene.
  updateTable: (tabella: import("@/features/editor/tables-modello").TabellaV1) => Promise<boolean>;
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
  // VOCE 152: cambio formato col riflusso intelligente. Torna gli avvisi del
  // riflusso (vuoto = nessuna decisione da raccontare): li mostra chi chiama.
  changeSizeRiflusso: (
    value: { width: number; height: number },
  ) => Promise<readonly string[]>;
  // Multi-pagina (#35): niente nuova colonna DB, il campo json esistente
  // ora può contenere una busta {v:2, pages:[...]} — vedi utils/pages.ts
  getPages: () => import("@/features/editor/utils/pages").PageState[];
  getActivePageId: () => string;
  /** VOCE 229 (seconda metà): la pagina di cui la tela parla ADESSO, per il
   *  sondaggio della collaborazione — `null` durante una transizione di
   *  pagina (tela svuotata o caricata a metà: nessun giro deve fotografarla).
   *  `prima` è la prima pagina: la storia vecchia senza prefisso è sua. */
  paginaSondaggio: () => { attiva: string; prima: string; pagine: number } | null;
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
  // Voce 298/203: lettura e scrittura del zoom per la barra (la matematica
  // logaritmica sta in utils/zoom-barra.ts, il centro fermo in use-editor).
  getZoom: () => number;
  setZoom: (z: number) => void;
  getWorkspace: () => fabric.Object | undefined;
  getProjectColors: () => string[];
  changeBackground: (value: string) => void;
  changeSize: (value: { width: number; height: number }) => void;
  enableDrawingMode: () => void;
  disableDrawingMode: () => void;
  onCopy: () => void;
  onPaste: () => void;
  changeImageFilter: (value: string) => Promise<EsitoFiltro>;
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
   *
   * ⚠️ TORNA L'OGGETTO, NON UN `true` (voce 114). Serve a chi deve fare
   * qualcosa SU QUEL LIVELLO: «Rimuovi sfondo» non sostituisce l'immagine, ne
   * crea una nuova, e il confronto prima/dopo posa la tenda sopra quella —
   * sapere soltanto CHE è entrata non basta a sapere DOVE.
   * ⚠️ La verità/falsità è identica a prima (un oggetto è vero, `null` è
   * falso), quindi `corsaConImmagine` e i chiamanti che leggono solo «è
   * andata?» restano validi parola per parola.
   */
  // Il tipo del ramo 114: l'inserimento restituisce L'OGETTO creato (serve
  // al confronto prima/dopo per sapere che cosa mostrare). null = fallito.
  // I chiamanti che aspettavano un booleano continuano a funzionare: un
  // oggetto e' veritiero e null no.
  addImage: (value: string) => Promise<fabric.Image | null>;
  /** Il video della tela (voce 159): un filmato muto che si muove sul foglio. */
  addVideo: (value: string) => Promise<fabric.Image | null>;
  /** Lo sfondo dell'hero generato dall'AI (voce 12, incarico 232): l'immagine
   *  prende la geometria del fondo, va un passo sopra il clip e il fondo esce.
   *  Sostituzione atomica: un solo passo di Undo. Falso se l'immagine non
   *  arriva. */
  sostituisciSfondo: (value: string, fondo: fabric.Object) => Promise<boolean>;
  /** Sostituisce una foto con la sua versione espansa, mantenendo allineati i pixel originali. */
  replaceWithExpandedImage: (
    value: string,
    direction: "sinistra" | "destra" | "alto" | "basso",
    pixels: number,
    target?: fabric.Image,
  ) => Promise<fabric.Image | null>;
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
  /**
   * Il disegno con i valori della PRIMA riga del foglio, reso piccolo per
   * l'anteprima (voce 266). Null se non ci sono segnaposto o righe.
   */
  bulkPreview: (table: { headers: string[]; rows: string[][] }) => Promise<string | null>;
  /** Un file per riga (PNG o PDF, voce 266) dentro uno zip, senza toccare il progetto. */
  bulkZip: (
    table: { headers: string[]; rows: string[][] },
    nome: (row: readonly string[], index: number) => string,
    onProgress?: (fatte: number, totale: number) => void,
    formato?: "png" | "pdf",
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
  /**
   * Mette una foto dentro una cornice porta-foto. ⚠️ **TORNA UNA PROMESSA, E
   * ASPETTARLA CONTA** (voce 95), esattamente come `addImage`: il caricamento
   * passa dalla rete, quindi la funzione rientrava prima che la foto esistesse.
   *
   * `true` = la foto è dentro la cornice ed è stata salvata. `false` = non
   * c'è una cornice porta-foto, oppure il caricamento è fallito. Non rifiuta
   * mai.
   */
  // Voce 179: lo stesso contratto di addImage — l'oggetto entrato o null.
  fillFrameWithImage: (url: string, target?: fabric.Object) => Promise<fabric.Image | null>;
  /**
   * Voce 169: una foto su un GRUPPO di cornici si riparte per geometria.
   * Torna quante cornici hanno ricevuto la foto; 0 se il gruppo non ha
   * cornici o la foto non è entrata.
   */
  riempiGruppoCornici: (url: string, gruppo: fabric.Group) => Promise<number>;
  /** VOCE 302, tranche 1 (incarico 240): una forma chiusa diventa cornice
   *  porta-foto a tutti gli effetti. Torna la cornice promossa, o `null` se
   *  la promozione è rifiutata (immagini, testi, già cornice, bloccati,
   *  clip del foglio). */
  /** VOCE 302, tranche 1 (incarico 240): una forma chiusa diventa cornice
   *  porta-foto a tutti gli effetti. Torna la cornice promossa, o `null` se
   *  la promozione è rifiutata (immagini, testi, già cornice, bloccati,
   *  clip del foglio).
   *  LETTERA 463: l'azione aspetta il motore delle cornici (caricato al
   *  primo gesto) e POI agisce — la promessa si risolve con l'esito vero. */
  trasformaInCornice: (
    target?: fabric.Object,
    opzioni?: { salva?: boolean },
  ) => Promise<fabric.Object | null>;
  /**
   * Riempie le celle vuote del collage in ordine di lettura.
   *
   * ⚠️ **TORNA UNA PROMESSA, E IL NUMERO È QUELLO VERO** (voce 95). Prima
   * tornava `Math.min(celle, foto)` in modo sincrono — un conteggio deciso
   * prima che partisse un caricamento — e il pannello lo mostrava come «{n} foto
   * inserite» anche quando nessuna era entrata.
   *
   * `entrate` = quante sono davvero dentro una cella. `tentate` = quante ci
   * si è provato: la differenza fra i due è ciò che va detto a chi guarda.
   */
  fillEmptyFrames: (urls: (string | null)[]) => Promise<EsitoCollage>;
  // LETTERA 463: azione a caricamento differito — promessa che si risolve
  // dopo lo scambio.
  swapFrameImages: (a: fabric.Object, b: fabric.Object) => Promise<boolean>;
  // ── Cornici in stile Adobe (26/7) ──
  // LETTERA 463: i predicati e i lettori restano SINCRONI (vanno senza aspettare);
  // le azioni aspettano il motore delle cornici e poi agiscono — promessa che
  // si risolve con l'esito vero, mai prima.
  isPictureFrame: (object: fabric.Object | null | undefined) => boolean;
  /** Un contenitore vuoto della misura che serve, da riempire dopo. */
  addEmptyFrame: (kind?: "rect" | "rounded" | "circle", size?: number) => Promise<fabric.Object>;
  /** Sposta la foto DENTRO la cornice: il contenitore non si muove. */
  panFrameImage: (dx: number, dy: number) => Promise<boolean>;
  /** Ingrandisce la foto dentro la cornice. 1 = coperta esatta. */
  zoomFrameImage: (factor: number) => Promise<boolean>;
  getFrameZoom: () => number;
  /** Identità della cornice selezionata: serve a rimontare i comandi. */
  getFrameKey: () => string;
  getFrameState: () => { frame: boolean; photo: boolean };
  /** Toglie la foto e lascia il contenitore: non cancella la cornice. */
  clearFrameImage: () => Promise<boolean>;
  bakeFrameResize: (target: fabric.Object | undefined) => Promise<boolean>;
  /**
   * Mette la foto dentro la forma (o dentro i figli del gruppo). Torna `false`
   * subito se la selezione non e' riempibile; `opzioni.fallito` scatta invece
   * **dopo**, se la foto non si e' caricata — sono due guasti diversi e
   * fino al 23/8 il secondo non lo diceva nessuno.
   */
  fillShapeWithImage: (url: string, opzioni?: { fallito?: () => void }) => boolean;
  clearShapeImageFill: () => void;
  startImageShift: () => boolean;
  zoomShapeImage: (factor: number) => void;
  endImageShift: () => void;
  // Preset di testo stilizzati (#77)
  addTextPreset: (
    presetId: string,
    override?: import("@/features/editor/utils/text-presets").TextPreset,
  ) => void;
  // Attende le facce esatte della coppia prima di costruire i due Textbox:
  // il chiamante puo' ignorare la promessa, il tipo non deve mentire.
  addTextPairing: (
    pairingId: string,
    copy: { heading: string; body: string },
    override?: import("@/features/editor/utils/font-pairings").FontPairing,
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
