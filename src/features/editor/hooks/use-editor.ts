import { fabric } from "fabric";
import { useCallback, useState, useMemo, useRef } from "react";

import { 
  Editor,
  FILL_COLOR,
  STROKE_WIDTH,
  STROKE_COLOR,
  BuildEditorProps,
  EditorHookProps,
  STROKE_DASH_ARRAY,
  TEXT_OPTIONS,
  FONT_FAMILY,
  FONT_WEIGHT,
  FONT_SIZE,
  JSON_KEYS,
  ImageAdjust,
  DEFAULT_ADJUST,
  WatermarkConfig,
  SvgAnimationOptions,
} from "@/features/editor/types";
import { useHistory } from "@/features/editor/hooks/use-history";
import {
  downloadFile,
  isTextType,
  transformText
} from "@/features/editor/utils";
import {
  GridState,
  initGridGuides,
  isGuide,
  makeGuide,
} from "@/features/editor/utils/grid-guides";
import { applyLockProps, isLocked } from "@/features/editor/utils/lock";
import { attivaScalaProporzionaleSulleFoto } from "@/features/editor/utils/scala-proporzionale";
import {
  apriModificaSfondo,
  chiudiModificaSfondo,
  impostaSfondoPagina,
  normalizzaSfondoPagina,
  promuoviASfondoPagina,
  sfondoInModifica,
  togliSfondoPagina,
  trovaSfondoPagina,
} from "@/features/editor/utils/page-background";
// I grafici (charts.ts, ~270 righe) servono solo all'azione "aggiungi grafico":
// import dinamico, così escono dal bundle iniziale dell'editor. I tipi restano
// import-only (costo zero a runtime). Marco 23/7.
import type { ChartData, ChartLabels, ChartType } from "@/features/editor/utils/charts";
import {
  PageState,
  MAX_PAGES,
  newPageId,
  createWorkspace,
  ensureWorkspace,
  normalizeProjectJson,
  serializePages,
  isAutoPageName,
} from "@/features/editor/utils/pages";
import { applyFrame, getFrameName, FrameName } from "@/features/editor/utils/frames";
import { roundedPolygonPath, straightPathPoints } from "@/features/editor/utils/round-corners";
import { initShapeText } from "@/features/editor/utils/shape-text";
import { FxType } from "@/features/editor/utils/fx-core";
import { FRAME_PLACEHOLDER_FILL } from "@/features/editor/utils/frame-shapes";
import { TEXT_PRESETS } from "@/features/editor/utils/text-presets";
import {
  fontPairingById,
  larghezzaCoppia,
} from "@/features/editor/utils/font-pairings";
import { buildTable } from "@/features/editor/utils/tables";
import { startCrop as beginCrop, CropController } from "@/features/editor/utils/crop";
import type { MagicLayersResult } from "@/lib/magic-layers";
import { t } from "@/lib/i18n";
import {
  normalizzaFormeTesto,
  senzaTracciatiDelTesto,
} from "@/features/editor/utils/text-effects";
import { createTextTools } from "@/features/editor/utils/editor-text-tools";
import { useHotkeys } from "@/features/editor/hooks/use-hotkeys";
import { useClipboard } from "@/features/editor/hooks//use-clipboard";
import { useAutoResize } from "@/features/editor/hooks/use-auto-resize";
import { useCanvasEvents } from "@/features/editor/hooks/use-canvas-events";
import { useLoadState } from "@/features/editor/hooks/use-load-state";
import { logClientActivity } from "@/lib/activity-client";
import {
  EditorCommand,
  EditorCommandBatch,
  EditorCommandReceipt,
  EditorCommandSource,
  executeEditorCommands,
} from "@/features/editor/utils/editor-commands";
import {
  ensureAddedObjectId,
  ensureCanvasObjectIds,
} from "@/features/editor/utils/object-id";
import {
  buildWatermark,
  normalizeWatermarkStack,
} from "@/features/editor/utils/watermark";
// Helper puri estratti (Marco 23/7: "spezzare i moduli giganti").
import {
  setupRotationControl,
  isStyledLine,
  recolorStyledLine,
  getStyledLineColor,
  rebuildImageFilters,
} from "@/features/editor/utils/editor-object-helpers";
import {
  alignObjects as alignObjectsUtil,
  distributeObjects as distributeObjectsUtil,
  type AlignDir,
} from "@/features/editor/utils/align-distribute";
import { createExportBridge } from "@/features/editor/utils/editor-export-bridge";
import { createImportBridge } from "@/features/editor/utils/editor-import-bridge";
import { createAllFrameTools } from "@/features/editor/utils/editor-frames";
import { createShapeImageTools } from "@/features/editor/utils/editor-shape-image";
import { createDecomposeTools } from "@/features/editor/utils/editor-decompose";
import { createBlendTools } from "@/features/editor/utils/editor-blend";
import { createPixelTools } from "@/features/editor/utils/editor-pixel-tools";
import { createQrCompositionTools } from "@/features/editor/utils/editor-qr-composition";
import { createBulkTools } from "@/features/editor/utils/editor-bulk";
import { createPaletteTools } from "@/features/editor/utils/editor-palette";
import { createCollageTools } from "@/features/editor/utils/editor-collage";
import { createStyleCropTools } from "@/features/editor/utils/editor-style-crop";
import { createShapeFactories } from "@/features/editor/utils/editor-shape-factories";
import { indirizzoInterno, jsonConIndirizziInterni } from "@/lib/storage/indirizzo-interno";

// I control di rotazione, gli helper del colore delle linee stilizzate e la
// ricostruzione della catena filtri immagine vivono ora in
// utils/editor-object-helpers.ts (Marco 23/7). Il setup del controllo di
// rotazione va eseguito una volta al caricamento del modulo (è idempotente).
setupRotationControl();

// ── Marcatori nostri sugli oggetti Fabric (26/7, sesto split) ──
// Erano letti con `as any` sparsi: tre tipi qui valgono più di venti
// asserzioni là, perché dicono anche *che cosa* significano quei campi.
type FilterMark = fabric.Object & { filterName?: string };

/**
 * Eventi nostri sul canvas. Fabric tipizza solo i suoi, e ogni `fire` di un
 * evento personalizzato richiedeva un `as any`: qui l'asserzione è **una**, e
 * ha un nome che spiega perché serve.
 */
const fireCanvasEvent = (canvas: fabric.Canvas, name: string) => {
  (canvas.fire as (event: string) => void)(name);
};

const buildEditor = ({
  save,
  undo,
  redo,
  canRedo,
  canUndo,
  autoZoom,
  copy,
  paste,
  canvas,
  fillColor,
  fontFamily,
  setFontFamily,
  setFillColor,
  strokeColor,
  setStrokeColor,
  strokeWidth,
  setStrokeWidth,
  selectedObjects,
  strokeDashArray,
  setStrokeDashArray,
  gridRef,
  smartRef,
  rulersRef,
  guidesLockedRef,
  cropRef,
  pagesRef,
  activePageIdRef,
  pageHistoryCacheRef,
  pageTransitionRef,
  skipSave,
  canvasHistory,
  getHistoryIndex,
  setHistoryIndex,
  commandJournalRef,
}: BuildEditorProps): Editor => {
  // Le funzioni di export (savePng/saveSvg/savePngTransparent/saveJpg/savePdf/
  // savePptx) + i loro helper (generateSaveOptions, withExportObjectsHidden)
  // vivono ora in utils/editor-exporters.ts (Marco 23/7: "estrarre i gruppi
  // coesi come le funzioni di export"). Vengono create sotto, dopo getWorkspace,
  // via createExporters(...) con le dipendenze esplicite.

  // IMPORTA SVG COME LIVELLI (richiesta Marco 18/7: "copiare i livelli da
  // Canva"): Canva → Scarica come SVG → qui ogni elemento diventa un
  // oggetto VERO e separato (fabric ha il parser nativo).
  // Import SVG rinforzato ([A13]): PRE-INCORPORA in base64 le immagini con URL
  // esterni (così non spariscono, non tainano la tela), ATTENDE il load prima
  // di salvare e RIPORTA quante immagini esterne non si sono potute incorporare.
  // COPIA/INCOLLA STILE (menu destro V2): pennello formato. Copia aspetto
  // (fill anche gradiente, bordo, opacità, tipografia) e lo applica alla
  // selezione. Clipboard sullo window (sopravvive ai re-render).
  // Pennello formato e ritaglio forma: estratti in
  // `utils/editor-style-crop.ts` (quinto split, 26/7). Ricevono canvas e save
  // in modo esplicito, quindi si leggono senza avere in testa tutto il hook.
  const {
    copyStyle,
    pasteStyle,
    startShapeCrop,
    endShapeCrop,
    applyShapeCrop,
    cancelShapeCrop,
    removeShapeCrop,
  } = createStyleCropTools({ canvas, save });

  // GRADIENTI (richiesta Marco 18/7): riempimento sfumato per testi, forme
  // e simboli. Lineare a N colori, angolo in gradi; coords in percentuale
  // così la sfumatura segue l'oggetto a qualsiasi dimensione. fabric la
  // serializza nativamente nel JSON (round-trip gratis).
  const applyGradientFill = (colors: string[], angleDeg: number) => {
    const objs = canvas.getActiveObjects();
    if (!objs.length || colors.length < 2) return;
    const rad = ((angleDeg % 360) * Math.PI) / 180;
    // direzione: centro 0.5,0.5, semiasse lungo l'angolo
    const dx = Math.cos(rad) / 2;
    const dy = Math.sin(rad) / 2;
    const coords = {
      x1: 0.5 - dx, y1: 0.5 - dy,
      x2: 0.5 + dx, y2: 0.5 + dy,
    };
    const stops = colors.map((color, i) => ({
      offset: colors.length === 1 ? 0 : i / (colors.length - 1),
      color,
    }));
    objs.forEach((o) => {
      const g = new fabric.Gradient({
        type: "linear",
        gradientUnits: "percentage",
        coords,
        colorStops: stops,
      });
      o.set({ fill: g });
    });
    canvas.requestRenderAll();
    save();
  };

  // ── UN'IMMAGINE GIA' SUL FOGLIO DIVENTA LO SFONDO (9/8) ──
  // Marco, con uno scatto del pannello Livelli: «voglio che l'immagine vada
  // nello sfondo… l'immagine del gelato colorato non e' andata nello sfondo».
  //
  // ⚠️ Questa funzione c'era gia' e faceva meta' del lavoro: ingrandiva
  // l'immagine e la mandava in fondo, ma NON la marcava `isPageBackground`.
  // Quindi restava un oggetto qualunque — trascinabile, dentro l'elenco dei
  // livelli, e la riga «Sfondo» del pannello continuava a mostrare il colore.
  // Il blocco del 7/8 (voce 84) non la toccava: sorvegliava solo la strada del
  // pannello «Sfondo». Erano due strade per la stessa cosa, e divergevano.
  // Adesso il lavoro lo fa `promuoviASfondoPagina`, la stessa che usa il
  // pannello: una funzione sola non puo' piu' divergere da se stessa.
  const setImageAsBackground = () => {
    const fatto = promuoviASfondoPagina(canvas, canvas.getActiveObject(), getWorkspace());
    if (fatto) save();
    return fatto;
  };

  // Pannello SFONDI ([A5]): imposta una FOTO come sfondo pagina da un URL
  // (senza doverla prima aggiungere e selezionare). Copre tutta la pagina
  // (come `setImageAsBackground`), sta subito sopra il workspace — dietro a
  // tutto — ed è marcata `isPageBackground` così una nuova scelta SOSTITUISCE
  // la precedente (una sola foto-sfondo per pagina, stile Canva).
  const setBackgroundImage = (url: string) => {
    const foglio = getWorkspace();
    if (foglio) impostaSfondoPagina(canvas, url, foglio, save);
  };

  // Dashboard V2: anteprima del progetto (SEMPRE pagina 1, come Canva) da
  // salvare in project.thumbnailUrl a ogni autosalvataggio. JPEG piccolo
  // (~400px, sfondo bianco) per non appesantire il DB.
  const getThumbnail = async (): Promise<string> => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const first = pages[0];
    if (!first?.json) return "";
    const { renderPageToPng } = await import(
      "@/features/editor/utils/page-render"
    );
    const ws = getWorkspace();
    const w = ws?.width ?? 900;
    return renderPageToPng(first.json, {
      multiplier: Math.min(1, 420 / w),
      format: "jpeg",
      quality: 0.78,
      background: "#ffffff",
    });
  };

  // Modalità presentatore (V2): tutte le pagine come PNG per lo schermo
  // intero. La pagina attiva viene serializzata al volo (come savePptx).
  const getPresentationImages = async (): Promise<string[]> => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const { renderPageToPng } = await import(
      "@/features/editor/utils/page-render"
    );
    const out: string[] = [];
    for (const p of pages) {
      out.push(await renderPageToPng(p.json, { multiplier: 1 }));
    }
    return out.filter(Boolean);
  };

  const saveJson = async (filename?: string) => {
    const dataUrl = canvas.toJSON(JSON_KEYS);

    await transformText(dataUrl.objects);
    const fileString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataUrl, null, "\t"),
    )}`;
    if (!downloadFile(fileString, "json", filename)) return;
    logClientActivity("export.json");
  };

  const esportaProgetto = async (filename?: string) => {
    const { esportaProgettoIntero } = await import(
      "@/features/editor/utils/project-envelope"
    );
    esportaProgettoIntero({
      canvas,
      pages: pagesRef.current,
      activePageId: activePageIdRef.current,
      filename,
    });
  };

  const loadJson = async (json: string) => {
    const { caricaJsonProgetto } = await import(
      "@/features/editor/utils/project-envelope"
    );
    caricaJsonProgetto({
      json,
      canvas,
      sostituisciPagine: (pages, activePageId) => {
        pagesRef.current = pages;
        activePageIdRef.current = activePageId;
      },
      azzeraCronologia: () => pageHistoryCacheRef.current.clear(),
      comunicaPagine: firePagesChanged,
      save,
      autoZoom,
      skipSave,
    });
  };

  const getWorkspace = () => {
    return canvas
    .getObjects()
    .find((object) => object.name === "clip");
  };

  const { importSvgAsLayers, importPsdAsLayers } = createImportBridge({
    canvas,
    getWorkspace,
    save,
    skipSave,
    pageTransitionRef,
  });

  // Gli export restano nel ponte differito e ricevono solo le dipendenze che
  // usano; l'oggetto viene montato più sotto senza duplicarne tutte le chiavi.
  const exporters = createExportBridge({
    canvas,
    getWorkspace,
    autoZoom,
    pagesRef,
    activePageIdRef,
  });

  const center = (object: fabric.Object) => {
    const workspace = getWorkspace();
    const center = workspace?.getCenterPoint();

    if (!center) return;

    // @ts-expect-error
    canvas._centerObject(object, center);
  };

  const addToCanvas = (object: fabric.Object) => {
    center(object);
    canvas.add(object);
    canvas.setActiveObject(object);
  };

  // Fabbriche di forme estratte in utils/editor-shape-factories.ts (terzo
  // refactoring, 24/7): primitive, catalogo esteso, bottoni, decori, frecce,
  // linee stilizzate e cornici. Riversate nell'Editor con lo spread, sotto.
  const shapeFactories = createShapeFactories({
    canvas,
    addToCanvas,
    getWorkspace,
    fillColor,
    strokeColor,
    strokeWidth,
    strokeDashArray,
  });

  // ── Multi-pagina (#35) ────────────────────────────────────────────────
  // Estratta come funzione (non un metodo dell'oggetto Editor restituito
  // sotto) perché deve poter essere richiamata da addPage/deletePage/
  // duplicatePage — stesso motivo per cui getWorkspace/addToCanvas sopra
  // sono funzioni "libere" e non metodi.
  const firePagesChanged = () => {
    fireCanvasEvent(canvas, "pages:changed");
  };

  const switchPage = (id: string) => {
    // FIX (verifica indipendente 16/7): senza questa guardia, un doppio clic
    // veloce su due pagine diverse mentre la prima transizione è ancora in
    // volo (loadFromJSON è asincrono quando la pagina di destinazione ha
    // immagini) faceva ripartire una SECONDA switchPage prima che
    // activePageIdRef.current fosse aggiornato dalla prima — la seconda
    // chiamata catturava come "uscente" un canvas a metà transizione
    // (vuoto/parziale) e lo scriveva sopra il contenuto vero della pagina
    // di partenza, con due loadFromJSON concorrenti sullo stesso canvas che
    // finivano in ordine non deterministico. pageTransitionRef è già true
    // per l'intera durata della transizione: basta ignorare i clic che
    // arrivano durante quella finestra.
    if (pageTransitionRef.current) return;
    if (id === activePageIdRef.current) return;
    const target = pagesRef.current.find((p) => p.id === id);
    if (!target) return;

    const ws = getWorkspace() as fabric.Rect | undefined;
    const w = ws?.width ?? 0;
    const h = ws?.height ?? 0;

    // 1) fissa lo stato della pagina che si sta lasciando (il canvas sta
    // per essere svuotato: se non lo salviamo ORA nell'array, si perde)
    const outgoingId = activePageIdRef.current;
    const outgoingJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    pagesRef.current = pagesRef.current.map((p) =>
      p.id === outgoingId ? { ...p, json: outgoingJson } : p,
    );
    // COPIA, non riferimento: canvasHistory.current continuerà a essere
    // mutato in place da save() (anche dai push "spuri" scatenati da
    // clear()/loadFromJSON qui sotto, vedi pageTransitionRef) — se qui
    // salvassimo solo il riferimento, quei push contaminerebbero
    // retroattivamente lo storico che stiamo "congelando" per outgoingId.
    pageHistoryCacheRef.current.set(outgoingId, {
      stack: [...canvasHistory.current],
      index: getHistoryIndex(),
    });

    const finish = () => {
      // fine della transizione: da qui in poi i salvataggi tornano normali
      pageTransitionRef.current = false;
      normalizeWatermarkStack(canvas);
      canvas.renderAll();
      const cached = pageHistoryCacheRef.current.get(id);
      if (cached) {
        canvasHistory.current = cached.stack;
        setHistoryIndex(cached.index);
      } else {
        const seed = JSON.stringify(canvas.toJSON(JSON_KEYS));
        canvasHistory.current = [seed];
        setHistoryIndex(0);
      }
      activePageIdRef.current = id;
      save(true); // persiste l'intero array pagine, non tocca l'undo
      // FIX definitivo allineamento pagine (Marco 17/7, secondo giro): la
      // vista deve RI-CENTRARSI sul workspace della pagina appena aperta.
      // Senza questo, se le pagine hanno origini diverse salvate nei dati
      // (tutti i deck/progetti creati prima del fix di buildDeck), il
      // viewport resta puntato sull'origine della pagina precedente e la
      // nuova pagina appare spostata — e ogni nuovo elemento (es. frecce),
      // centrato sul VERO workspace, sembra atterrare fuori posto.
      // autoZoom cura anche i progetti vecchi, senza toccare i dati.
      autoZoom();
      firePagesChanged();
    };

    // 2) carica la pagina di destinazione (o un foglio bianco se è vuota —
    // stessa convenzione di un progetto nuovo, vedi init()). clear() e
    // loadFromJSON/createWorkspace scatenano object:added/object:removed
    // "spuri" (useCanvasEvents li ascolta per l'autosave): pageTransitionRef
    // li sospende finché finish() non ripristina activePageIdRef.
    pageTransitionRef.current = true;
    canvas.discardActiveObject();
    canvas.clear();
    if (target.json) {
      // ⚠️ Stesso trattamento di `loadJson`, e non è una ripetizione per
      // simmetria: questo è il percorso del CAMBIO PAGINA, quindi senza queste
      // due righe un testo deformato sulla pagina 2 farebbe fallire il
      // passaggio — con la pagina 1 che si è già svuotata.
      canvas.loadFromJSON(senzaTracciatiDelTesto(JSON.parse(target.json)), () => {
        ensureWorkspace(canvas, w, h); // paracadute pagina avvelenata (18/7)
        normalizzaSfondoPagina(canvas); // vedi loadJson: i blocchi non sono nel JSON
        normalizzaFormeTesto(canvas);
        finish();
      });
    } else {
      createWorkspace(canvas, w, h);
      finish();
    }
  };

  // ── Griglia, guide e righelli (#55) ──────────────────────────────────────
  const fireGridChanged = () => {
    // notifica UI (footer, settings, righelli) che lo stato è cambiato
    fireCanvasEvent(canvas, "gridguides:changed");
    canvas.requestRenderAll();
  };

  const gridGuides = {
    getGrid: () => gridRef.current,
    setGrid: (patch: Partial<GridState>) => {
      gridRef.current = { ...gridRef.current, ...patch };
      fireGridChanged();
    },
    getSmartGuides: () => smartRef.current,
    setSmartGuides: (on: boolean) => {
      smartRef.current = on;
      // Bug 7 (Marco 23/7): la scelta va PERSISTITA, altrimenti le guide di
      // ancoraggio tornavano ad attivarsi a ogni ricarica ("non si possono
      // togliere"). Ora resta spenta finché non la riaccendi.
      try {
        localStorage.setItem("imm-smart-guides", on ? "1" : "0");
      } catch {}
      fireGridChanged();
    },
    getRulersVisible: () => rulersRef.current,
    setRulersVisible: (on: boolean) => {
      rulersRef.current = on;
      fireGridChanged();
    },
    getGuidesLocked: () => guidesLockedRef.current,
    setGuidesLocked: (locked: boolean) => {
      guidesLockedRef.current = locked;
      canvas
        .getObjects()
        .filter(isGuide)
        .forEach((g) => g.set({ selectable: !locked, evented: !locked }));
      if (locked) canvas.discardActiveObject();
      fireGridChanged();
    },
    addGuide: (orientation: "h" | "v", pos?: number) => {
      const ws = getWorkspace();
      if (!ws) return;
      const fallback =
        orientation === "v"
          ? (ws.left ?? 0) + (ws.width ?? 0) / 2
          : (ws.top ?? 0) + (ws.height ?? 0) / 2;
      const guide = makeGuide(
        orientation,
        pos ?? fallback,
        ws,
        guidesLockedRef.current,
      );
      canvas.add(guide);
      if (!guidesLockedRef.current) canvas.setActiveObject(guide);
      canvas.requestRenderAll();
    },
    clearGuides: () => {
      const gs = canvas.getObjects().filter(isGuide);
      if (!gs.length) return;
      gs.forEach((g) => canvas.remove(g));
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      save();
    },
  };

  // ── Raggruppa / separa + Blocca (#60) ────────────────────────────────────
  const groupSelection = () => {
    const objs = canvas
      .getActiveObjects()
      .filter((o) => !isGuide(o) && o.name !== "clip" && !isLocked(o));
    if (objs.length < 2) return;

    canvas.discardActiveObject();
    const sel = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(sel);
    const group = sel.toGroup();
    group.set({ name: "group" });
    // toGroup() imposta _activeObject direttamente senza emettere eventi:
    // notifichiamo noi la UI (pannelli, toolbar) del nuovo stato
    canvas.fire("selection:created", { selected: [group] });
    canvas.requestRenderAll();
    save();
  };

  const ungroupSelection = () => {
    const active = canvas.getActiveObject();
    if (!active || active.type !== "group" || isLocked(active)) return;
    const sel = (active as fabric.Group).toActiveSelection();
    canvas.fire("selection:created", { selected: sel.getObjects() });
    canvas.requestRenderAll();
    save();
  };

  const toggleLock = () => {
    const objs = canvas
      .getActiveObjects()
      .filter((o) => !isGuide(o) && o.name !== "clip");
    if (!objs.length) return;

    // se non tutti sono bloccati → blocca tutti; altrimenti sblocca
    const next = !objs.every((o) => isLocked(o));
    objs.forEach((o) => applyLockProps(o, next));

    // rinfresca la selezione così toolbar e pannelli si aggiornano subito
    canvas.discardActiveObject();
    if (objs.length === 1) {
      canvas.setActiveObject(objs[0]);
    } else if (!next) {
      canvas.setActiveObject(new fabric.ActiveSelection(objs, { canvas }));
    }
    canvas.requestRenderAll();
    save();
  };

  // ── Allinea & distribuisci (#56) ─────────────────────────────────────────
  // Allineamento/distribuzione estratti in utils/align-distribute.ts (Marco
  // 23/7). Qui restano i wrapper che iniettano canvas/getWorkspace/save.
  const alignObjects = (dir: AlignDir) =>
    alignObjectsUtil(canvas, getWorkspace, save, dir);

  const distributeObjects = (axis: "h" | "v") =>
    distributeObjectsUtil(canvas, save, axis);

  const executeCommands = (batch: EditorCommandBatch) =>
    executeEditorCommands(
      { canvas, save, autoZoom, skipSave, journal: commandJournalRef },
      batch,
    ).then((result) => {
      if (result.ok) {
        logClientActivity(
          "editor.commands",
          undefined,
          JSON.stringify({
            batchId: result.batchId,
            source: result.source,
            count: result.commands.length,
          }),
        );
      }
      return result;
    });

  // Scomposizione in livelli: costruita una volta, montata nell'oggetto Editor
  // più sotto. Riceve i due riferimenti della transazione perché il «solo
  // annulla» dipende dal poterli spegnere e riaccendere.
  const decomposeTools = createDecomposeTools({
    canvas,
    save,
    skipSave,
    pageTransition: pageTransitionRef,
    isLocked,
    fontFamily: FONT_FAMILY,
  });

  const executeCommand = (
    command: EditorCommand,
    source: EditorCommandSource = "ui",
  ) =>
    executeCommands({
      version: 1,
      source,
      commands: [command],
    });

  return {
    executeCommand,
    executeCommands,
    getCommandJournal: () =>
      JSON.parse(JSON.stringify(commandJournalRef.current)) as EditorCommandReceipt[],
    getHistoryStats: () => ({
      length: canvasHistory.current.length,
      index: getHistoryIndex(),
      characters: canvasHistory.current.reduce(
        (total, snapshot) => total + snapshot.length,
        0,
      ),
    }),
    ...exporters,
    getPresentationImages,
    getThumbnail,
    setImageAsBackground,
    applyGradientFill,
    importSvgAsLayers,
    importPsdAsLayers,
    copyStyle,
    pasteStyle,
    startShapeCrop,
    applyShapeCrop,
    cancelShapeCrop,
    removeShapeCrop,
    saveJson,
    loadJson,
    canUndo,
    canRedo,
    autoZoom,
    getWorkspace,
    // Colori del progetto (Marco 23/7): raccoglie i colori davvero usati nel
    // disegno (sfondo + fill/stroke di ogni oggetto, gruppi inclusi, e gli stop
    // dei gradienti) per proporli nel selettore colore — come lo "stile" di
    // Canva/Adobe. Dedup, niente trasparenti, max 24.
    getProjectColors: () => {
      const seen: string[] = [];
      const push = (c: unknown) => {
        if (typeof c === "string") {
          const v = c.trim();
          if (v && v !== "transparent" && v !== "rgba(0,0,0,0)" && !seen.includes(v)) {
            seen.push(v);
          }
        } else if (c && typeof c === "object" && Array.isArray((c as any).colorStops)) {
          (c as any).colorStops.forEach((s: any) => {
            if (typeof s?.color === "string" && !seen.includes(s.color)) seen.push(s.color);
          });
        }
      };
      const ws = getWorkspace();
      if (ws) push(ws.get("fill"));
      const walk = (objs: fabric.Object[]) => {
        objs.forEach((o) => {
          if (o.name === "clip" || isGuide(o)) return;
          push(o.get("fill"));
          push(o.get("stroke"));
          if (o.type === "group") walk((o as fabric.Group).getObjects());
        });
      };
      walk(canvas.getObjects());
      return seen.slice(0, 24);
    },
    ...gridGuides,
    alignObjects,
    distributeObjects,
    groupSelection,
    ungroupSelection,
    toggleLock,
    canGroup: () =>
      canvas
        .getActiveObjects()
        .filter((o) => !isGuide(o) && !isLocked(o)).length > 1,
    canUngroup: () => {
      const a = canvas.getActiveObject();
      return !!a && a.type === "group" && !isLocked(a);
    },
    isSelectionLocked: () => {
      const objs = canvas.getActiveObjects();
      return objs.length > 0 && objs.every((o) => isLocked(o));
    },
    zoomIn: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio += 0.05;
      const center = canvas.getCenter();
      canvas.zoomToPoint(
        new fabric.Point(center.left, center.top),
        zoomRatio > 1 ? 1 : zoomRatio
      );
    },
    zoomOut: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio -= 0.05;
      const center = canvas.getCenter();
      canvas.zoomToPoint(
        new fabric.Point(center.left, center.top),
        zoomRatio < 0.2 ? 0.2 : zoomRatio,
      );
    },
    changeSize: (value: { width: number; height: number }) => {
      const workspace = getWorkspace();

      workspace?.set(value);
      autoZoom();
      save();
    },
    changeBackground: (value: string) => {
      const workspace = getWorkspace();
      workspace?.set({ fill: value });
      canvas.renderAll();
      save();
    },
    setBackgroundImage,
    // ⚠️ ESISTE PERCHE' L'IMMAGINE ADESSO NON SI CLICCA. Finche' era un oggetto
    // qualunque la si toglieva selezionandola e premendo Canc; da quando il
    // clic le passa attraverso, senza questo comando chi mette una foto per
    // sbaglio non ha piu' nessun modo di levarla. Un blocco senza la sua via
    // d'uscita non e' una protezione, e' una trappola.
    hasBackgroundImage: () => !!trovaSfondoPagina(canvas),
    removeBackgroundImage: () => {
      if (!togliSfondoPagina(canvas)) return;
      save();
    },
    // ── AGGIUSTARE LO SFONDO (9/8, Marco) ──
    // «voglio poterla aggiustare, spostare, modificare, allargare, e poi… non
    // si puo' toccare come a un altro tipo di livello». Il blocco resta il
    // comportamento normale; questa e' la porta per entrarci.
    // ⚠️ Aprire NON salva: non e' cambiato niente che vada scritto nel
    // progetto, e un salvataggio qui ricostruirebbe l'editor per nulla.
    // Chiudere salva, perche' li' l'inquadratura puo' essere cambiata.
    sfondoPaginaInModifica: () => sfondoInModifica(canvas),
    modificaSfondoPagina: () => apriModificaSfondo(canvas),
    fineModificaSfondoPagina: () => {
      if (!chiudiModificaSfondo(canvas)) return false;
      save();
      return true;
    },
    // Pannello SFONDI ([A5]): riempie la pagina con un gradiente lineare
    // (stessa matematica di `applyGradientFill`, ma sul workspace).
    setBackgroundGradient: (colors: string[], angleDeg: number) => {
      const workspace = getWorkspace();
      if (!workspace || colors.length < 2) return;
      const rad = ((angleDeg % 360) * Math.PI) / 180;
      const dx = Math.cos(rad) / 2;
      const dy = Math.sin(rad) / 2;
      const gradient = new fabric.Gradient({
        type: "linear",
        gradientUnits: "percentage",
        coords: { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy },
        colorStops: colors.map((color, i) => ({
          offset: colors.length === 1 ? 0 : i / (colors.length - 1),
          color,
        })),
      });
      workspace.set({ fill: gradient });
      canvas.renderAll();
      save();
    },
    enableDrawingMode: () => {
      canvas.discardActiveObject();
      canvas.renderAll();
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush.width = strokeWidth;
      canvas.freeDrawingBrush.color = strokeColor;
    },
    disableDrawingMode: () => {
      canvas.isDrawingMode = false;
    },
    onUndo: () => undo(),
    onRedo: () => redo(),
    onCopy: () => copy(),
    onPaste: () => paste(),
    changeImageFilter: (value: string) => {
      const objects = canvas.getActiveObjects();
      objects.forEach((object) => {
        if (object.type === "image") {
          (object as FilterMark).filterName = value;
          rebuildImageFilters(object as fabric.Image);
        }
      });
      canvas.renderAll();
    },
    changeImageAdjust: (patch: Partial<ImageAdjust>) => {
      canvas.getActiveObjects().forEach((object) => {
        if (object.type === "image") {
          const current = {
            ...DEFAULT_ADJUST,
            ...((object as any).adjust ?? {}),
          };
          (object as any).adjust = { ...current, ...patch };
          rebuildImageFilters(object as fabric.Image);
        }
      });
      canvas.renderAll();
    },
    getImageAdjust: (): ImageAdjust => {
      const o = selectedObjects[0];
      return { ...DEFAULT_ADJUST, ...(((o as any)?.adjust as ImageAdjust) ?? {}) };
    },
    // ── Effetti V2 (Marco 19/7): un effetto artistico alla volta, con
    // intensità 1..10. Persistenza via prop custom `fx` (in JSON_KEYS) +
    // rebuildImageFilters — convive con preset e regolazioni. ────────────
    setImageFx: (type: FxType, amount: number) => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image" || isLocked(o)) return;
      o.fx = type === "none" ? undefined : { type, amount: Math.max(1, Math.min(10, Math.round(amount || 5))) };
      rebuildImageFilters(o as fabric.Image);
      canvas.requestRenderAll();
      save();
    },
    getImageFx: (): { type: FxType; amount: number } => {
      const o = canvas.getActiveObject() as any;
      const fx = o?.fx;
      if (!fx?.type || fx.type === "none") return { type: "none", amount: 5 };
      return { type: fx.type as FxType, amount: fx.amount ?? 5 };
    },
    setShowInExport: (visible: boolean) => {
      const objects = canvas
        .getActiveObjects()
        .filter((o) => o.name !== "clip" && !isGuide(o) && !isLocked(o));
      if (!objects.length) return;
      // `undefined` mantiene snello il JSON dei progetti normali; solo la
      // scelta negativa ha bisogno di essere serializzata.
      objects.forEach((o: any) => {
        o.showInExport = visible ? undefined : false;
      });
      canvas.requestRenderAll();
      save();
    },
    getShowInExport: (): boolean => {
      const objects = canvas.getActiveObjects() as any[];
      return objects.every((o) => o.showInExport !== false);
    },
    setWatermark: async (config: WatermarkConfig): Promise<boolean> => {
      const workspace = getWorkspace();
      if (!workspace) return false;
      let watermark: fabric.Object | null = null;
      try {
        watermark = await buildWatermark(config, workspace);
      } catch {
        return false;
      }
      if (!watermark) return false;

      // Sostituzione atomica: un solo passo nella cronologia, anche se Fabric
      // emette un evento per ogni rimozione e per il nuovo inserimento.
      skipSave.current = true;
      try {
        canvas
          .getObjects()
          .filter((object) => (object as any).isWatermark)
          .forEach((object) => canvas.remove(object));
        canvas.add(watermark);
        watermark.bringToFront();
        if (config.mode === "design") canvas.setActiveObject(watermark);
        else canvas.discardActiveObject();
        canvas.requestRenderAll();
      } finally {
        skipSave.current = false;
      }
      save();
      canvas.fire("watermark:changed" as any);
      return true;
    },
    removeWatermark: () => {
      const watermarks = canvas
        .getObjects()
        .filter((object) => (object as any).isWatermark);
      if (!watermarks.length) return;
      skipSave.current = true;
      try {
        watermarks.forEach((object) => canvas.remove(object));
        canvas.discardActiveObject();
        canvas.requestRenderAll();
      } finally {
        skipSave.current = false;
      }
      save();
      canvas.fire("watermark:changed" as any);
    },
    hasWatermark: () =>
      canvas.getObjects().some((object) => (object as any).isWatermark),
    flipHorizontal: () => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isGuide(o) && !isLocked(o)) o.set("flipX", !o.flipX);
      });
      canvas.renderAll();
      save();
    },
    flipVertical: () => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isGuide(o) && !isLocked(o)) o.set("flipY", !o.flipY);
      });
      canvas.renderAll();
      save();
    },
    startCrop: () => {
      if (cropRef.current) return;
      const obj = canvas.getActiveObject();
      if (!obj || obj.type !== "image" || isLocked(obj)) return;
      cropRef.current = beginCrop(canvas, obj as fabric.Image, () => {
        cropRef.current = null;
        canvas.fire("crop:changed" as any);
      });
      canvas.fire("crop:changed" as any);
    },
    applyCrop: () => cropRef.current?.apply(),
    cancelCrop: () => cropRef.current?.cancel(),
    isCropping: () => !!cropRef.current,
    // Effetti, curva e forme del testo: sono usciti da qui l'8/8 perché le
    // forme (voce 62) hanno sfondato il tetto di righe di questo file, e un
    // tetto non si alza — si paga il posto. Vedi `editor-text-tools.ts`.
    ...createTextTools({ canvas, save, selectedObjects, isTextType, isLocked }),
    // ── Grafici (#62): gruppo di forme vere, separabile e colorabile ──
    addChart: async (type: ChartType, data: ChartData, labels?: ChartLabels) => {
      const { buildChart } = await import("@/features/editor/utils/charts");
      const group = buildChart(type, data, labels);
      if (!group) return;
      const ws = getWorkspace();
      const target = Math.min(ws?.width ?? 800, ws?.height ?? 800) * 0.7;
      group.scaleToWidth(target);
      addToCanvas(group);
    },
    // ── Cornici mascheranti (#61) ──
    setImageFrame: (name: FrameName) => {
      canvas.getActiveObjects().forEach((o) => {
        if (o.type === "image" && !isLocked(o)) {
          applyFrame(o as fabric.Image, name);
        }
      });
      canvas.requestRenderAll();
      save();
    },
    getImageFrame: () => getFrameName(selectedObjects[0]),
    // ── Stile immagine (18/7, ispirato a ShadowImageView, Apache-2.0):
    // angoli arrotondati (clipPath in spazio-oggetto, si serializza da solo)
    // e OMBRA — morbida, intensa o COLORATA col colore dominante
    // dell'immagine (la firma del repo di riferimento). NOTA: gli angoli
    // usano lo stesso slot clipPath delle cornici #61: sono alternativi.
    setImageRound: (pct: number) => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image" || isLocked(o)) return;
      if (!pct || pct <= 0) {
        o.clipPath = undefined;
        o.__roundPct = 0;
      } else {
        const w = o.width ?? 0;
        const h = o.height ?? 0;
        const r = (Math.min(w, h) * Math.min(pct, 50)) / 100;
        o.clipPath = new fabric.Rect({
          left: -w / 2,
          top: -h / 2,
          width: w,
          height: h,
          rx: r,
          ry: r,
        });
        o.__roundPct = pct;
      }
      o.dirty = true;
      canvas.requestRenderAll();
      save();
    },
    getImageRound: () => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image") return 0;
      if (typeof o.__roundPct === "number") return o.__roundPct;
      const rx = o.clipPath?.rx ?? 0;
      const base = Math.min(o.width ?? 1, o.height ?? 1) || 1;
      return rx ? Math.round((rx / base) * 100) : 0;
    },
    // ── ANGOLI ARROTONDATI delle FORME (Marco 19/7): rettangoli via
    // rx/ry nativi; triangoli e poligoni (stella, rombo, penta/esagono…)
    // via clipPath coi vertici smussati (curve quadratiche) ──────────────
    setShapeRound: (pct: number) => {
      const o = canvas.getActiveObject() as any;
      if (!o || isLocked(o)) return;
      const p = Math.max(0, Math.min(100, Math.round(pct)));
      const w = o.width ?? 0;
      const h = o.height ?? 0;

      if (o.type === "rect") {
        const r = (Math.min(w, h) / 2) * (p / 100);
        o.set({ rx: r, ry: r });
      } else if (
        o.type === "triangle" ||
        o.type === "polygon" ||
        o.type === "polyline"
      ) {
        if (p <= 0) {
          o.clipPath = undefined;
        } else {
          const pts: { x: number; y: number }[] =
            o.type === "triangle"
              ? [
                  { x: w / 2, y: 0 },
                  { x: w, y: h },
                  { x: 0, y: h },
                ]
              : (o.points || []).map((pt: any) => ({
                  x: pt.x - (o.pathOffset?.x ?? 0) + w / 2,
                  y: pt.y - (o.pathOffset?.y ?? 0) + h / 2,
                }));
          if (pts.length < 3) return;
          const r = (Math.min(w, h) / 2) * (p / 100);
          // clipPath nello spazio oggetto centrato: con origin center e
          // left/top 0 il centro del path combacia col centro della forma
          o.clipPath = new fabric.Path(roundedPolygonPath(pts, r), {
            originX: "center",
            originY: "center",
            left: 0,
            top: 0,
          });
        }
      } else if (o.type === "path") {
        // Path a SOLI segmenti retti (M/L/H/V/Z — tipico di forme SVG
        // importate): i vertici formano un poligono da smussare come gli
        // altri. Le curve libere (matita: Q/C) non hanno angoli. (A10, 22/7)
        const pts = straightPathPoints(o.path ?? []);
        if (!pts) return;
        if (p <= 0) {
          o.clipPath = undefined;
        } else {
          const r = (Math.min(w, h) / 2) * (p / 100);
          o.clipPath = new fabric.Path(roundedPolygonPath(pts, r), {
            originX: "center",
            originY: "center",
            left: 0,
            top: 0,
          });
        }
      } else {
        return; // altre forme: niente angoli da smussare
      }
      o.shapeRoundPct = p;
      o.dirty = true;
      canvas.requestRenderAll();
      save();
    },
    getShapeRound: () => {
      const o = canvas.getActiveObject() as any;
      return typeof o?.shapeRoundPct === "number" ? o.shapeRoundPct : 0;
    },
    setImageShadow: (
      opts: { color: string; blur: number; offsetY: number } | null,
    ) => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image" || isLocked(o)) return;
      o.set(
        "shadow",
        opts
          ? new fabric.Shadow({
              color: opts.color,
              blur: opts.blur,
              offsetX: 0,
              offsetY: opts.offsetY,
            })
          : null,
      );
      canvas.requestRenderAll();
      save();
    },
    getImageShadow: () => {
      const o = canvas.getActiveObject() as any;
      const s: any = o?.shadow;
      return s
        ? { color: String(s.color ?? ""), blur: s.blur ?? 0, offsetY: s.offsetY ?? 0 }
        : null;
    },
    // colore dominante dell'immagine (media dei pixel, alpha esclusa) —
    // per l'ombra "colorata" alla ShadowImageView
    getImageDominantColor: () => {
      const o = canvas.getActiveObject() as any;
      const el = o?._originalElement || o?._element;
      if (!el) return "rgba(0, 0, 0, 0.45)";
      try {
        const cv = document.createElement("canvas");
        cv.width = 10;
        cv.height = 10;
        const cx = cv.getContext("2d");
        if (!cx) return "rgba(0, 0, 0, 0.45)";
        cx.drawImage(el, 0, 0, 10, 10);
        const d = cx.getImageData(0, 0, 10, 10).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 40) {
            r += d[i];
            g += d[i + 1];
            b += d[i + 2];
            n++;
          }
        }
        if (!n) return "rgba(0, 0, 0, 0.45)";
        return `rgba(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, 0.55)`;
      } catch {
        return "rgba(0, 0, 0, 0.45)";
      }
    },
    // ── Livelli Magici (#76): smonta un'immagine piatta in livelli editabili ──
    // lo sfondo "pulito" (ricostruito per diffusione) resta l'immagine
    // originale, sopra vengono aggiunte le scritte trovate come testo VERO,
    // modificabile e posizionato/ruotato esattamente come nell'originale.
    // ── Da una foto a livelli modificabili → `utils/editor-decompose.ts` ──
    // Settimo split (26/7): tre funzioni che stavano in punti distanti e
    // ricopiavano le stesse due idee difficili (la geometria si eredita, e la
    // transazione con un solo annulla). Ora si leggono vicine.
    ...decomposeTools,
    duplicate: () => {
      const obj = canvas.getActiveObject();
      if (!obj || isGuide(obj) || isLocked(obj)) return;
      obj.clone((cloned: fabric.Object) => {
        canvas.discardActiveObject();
        if (cloned.type === "activeSelection") {
          const sel = cloned as fabric.ActiveSelection;
          sel.canvas = canvas;
          sel.forEachObject((o) => {
            o.set({ left: (o.left ?? 0) + 24, top: (o.top ?? 0) + 24 });
            canvas.add(o);
          });
          sel.setCoords();
        } else {
          cloned.set({
            left: (cloned.left ?? 0) + 24,
            top: (cloned.top ?? 0) + 24,
          });
          canvas.add(cloned);
          canvas.setActiveObject(cloned);
        }
        canvas.requestRenderAll();
        save();
      }, JSON_KEYS);
    },
    // ── Tabelle (#73) ──
    addTable: (rows: number, cols: number) => {
      const r = Math.min(Math.max(rows, 1), 12);
      const c = Math.min(Math.max(cols, 1), 8);
      const group = buildTable(r, c);
      const ws = getWorkspace();
      group.scaleToWidth((ws?.width ?? 800) * 0.75);
      addToCanvas(group);
    },
    // ── Collage automatico (#73): 2-4 immagini selezionate → griglia ──
    ...createCollageTools({ canvas, save, getWorkspace, isLocked }),
    // ── Tipografia avanzata (#58) ──
    changeCharSpacing: (value: number) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type)) (o as fabric.Textbox).set({ charSpacing: value });
      });
      canvas.requestRenderAll();
    },
    getActiveCharSpacing: () => {
      const o = selectedObjects[0] as fabric.Textbox | undefined;
      return o && isTextType(o.type) ? o.charSpacing ?? 0 : 0;
    },
    changeLineHeight: (value: number) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type)) (o as fabric.Textbox).set({ lineHeight: value });
      });
      canvas.requestRenderAll();
    },
    getActiveLineHeight: () => {
      const o = selectedObjects[0] as fabric.Textbox | undefined;
      return o && isTextType(o.type) ? o.lineHeight ?? 1.16 : 1.16;
    },
    toggleUppercase: () => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isTextType(o.type)) return;
        const t = o as fabric.Textbox;
        const cur = t.text ?? "";
        t.set({ text: cur === cur.toUpperCase() ? cur.toLowerCase() : cur.toUpperCase() });
      });
      canvas.requestRenderAll();
      save();
    },
    // aa / Aa accanto ad AA (richiesta Marco 18/7)
    changeTextCase: (mode: "lower" | "title") => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isTextType(o.type)) return;
        const t = o as fabric.Textbox;
        const cur = t.text ?? "";
        const next =
          mode === "lower"
            ? cur.toLowerCase()
            : cur
                .toLowerCase()
                .replace(/(^|\s)(\S)/g, (_m, a: string, b: string) => a + b.toUpperCase());
        t.set({ text: next });
      });
      canvas.requestRenderAll();
      save();
    },
    updateSelectedText: (value: string) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type)) (o as fabric.Textbox).set({ text: value });
      });
      canvas.requestRenderAll();
      save();
    },
    // ── Elementi SVG (#63) ──
    addSvg: (
      svg: string,
      svgOptions?: {
        width?: number;
        label?: string;
        meta?: Record<string, unknown>;
        animation?: SvgAnimationOptions;
      },
    ) => {
      fabric.loadSVGFromString(svg, (objects, options) => {
        if (!objects?.length) return;
        const obj = fabric.util.groupSVGElements(objects, options);
        obj.scaleToWidth(svgOptions?.width ?? 140);
        Object.assign(obj, svgOptions?.label ? { label: svgOptions.label } : {}, svgOptions?.meta ?? {});

        // Le icone animate non sono una GIF opaca: restano gruppi SVG
        // colorabili. Il movimento entra nel documento prima di object:added,
        // così il primo salvataggio contiene già identità e animazione.
        if (svgOptions?.animation) {
          const objectId = ensureAddedObjectId(canvas, obj);
          const animation = svgOptions.animation;
          Object.assign(obj, {
            anim: {
              objectId,
              entry: animation.entry ?? "nessuna",
              exit: animation.exit ?? "nessuna",
              loop: animation.loop ?? "nessuno",
              delay: Math.max(0, animation.delay ?? 0),
              duration: Math.max(0.1, animation.duration ?? 0.6),
            },
          });
        }
        addToCanvas(obj);
      });
    },
    // ── Vignetta (#66): overlay a gradiente radiale sul foglio ──
    addVignette: () => {
      const ws = getWorkspace();
      if (!ws) return;
      const w = ws.width ?? 0;
      const h = ws.height ?? 0;
      const rect = new fabric.Rect({
        left: ws.left ?? 0,
        top: ws.top ?? 0,
        width: w,
        height: h,
        name: "vignette",
        fill: new fabric.Gradient({
          type: "radial",
          gradientUnits: "pixels",
          coords: {
            x1: w / 2, y1: h / 2, r1: Math.min(w, h) * 0.35,
            x2: w / 2, y2: h / 2, r2: Math.max(w, h) * 0.78,
          },
          colorStops: [
            { offset: 0, color: "rgba(0,0,0,0)" },
            { offset: 1, color: "rgba(0,0,0,0.55)" },
          ],
        }) as unknown as string,
      });
      canvas.add(rect);
      canvas.setActiveObject(rect);
      canvas.requestRenderAll();
    },
    // ── Ridimensiona magico (#47): adatta anche gli elementi ──
    changeSizeMagic: (value: { width: number; height: number }) => {
      const ws = getWorkspace();
      if (!ws) return;
      const old = {
        w: ws.width ?? 1,
        h: ws.height ?? 1,
        l: ws.left ?? 0,
        t: ws.top ?? 0,
      };
      const sx = value.width / old.w;
      const sy = value.height / old.h;
      const s = Math.min(sx, sy); // gli elementi scalano uniformi, mai deformati

      ws.set({ width: value.width, height: value.height });

      canvas.getObjects().forEach((o) => {
        if (o === ws || isGuide(o)) return;
        o.set({
          left: old.l + ((o.left ?? 0) - old.l) * sx,
          top: old.t + ((o.top ?? 0) - old.t) * sy,
          scaleX: (o.scaleX ?? 1) * s,
          scaleY: (o.scaleY ?? 1) * s,
        });
        o.setCoords();
      });

      autoZoom();
      canvas.requestRenderAll();
      save();
    },
    // Il canvas mostra una pagina; switchPage e pagesRef persistono l'intero
    // progetto nello stesso campo JSON, senza una seconda architettura.
    // Il tipo prometteva `save`, ma l'oggetto non lo esponeva: «Riprova»
    // diventava un no-op. Questa è la stessa funzione usata dagli strumenti.
    save,
    getPages: () => pagesRef.current,
    getActivePageId: () => activePageIdRef.current,
    esportaProgetto,
    switchPage,
    addPage: () => {
      if (pagesRef.current.length >= MAX_PAGES) return false;
      const id = newPageId();
      pagesRef.current = [
        ...pagesRef.current,
        // name "" = automatico: etichetta localizzata calcolata al render
        // (pageDisplayName) — mai stringhe localizzate nel JSON salvato
        { id, name: "", json: "" },
      ];
      switchPage(id);
      return true;
    },
    deletePage: (id: string) => {
      if (pagesRef.current.length <= 1) return; // mai restare senza pagine
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return;

      const wasActive = id === activePageIdRef.current;
      const remaining = pagesRef.current.filter((p) => p.id !== id);
      pageHistoryCacheRef.current.delete(id);
      pagesRef.current = remaining;

      if (!wasActive) {
        save(true);
        firePagesChanged();
        return;
      }

      // era la pagina attiva: passa a quella successiva (o alla precedente
      // se era l'ultima della striscia)
      const nextIdx = Math.min(idx, remaining.length - 1);
      switchPage(remaining[nextIdx].id);
    },
    duplicatePage: (id: string) => {
      if (pagesRef.current.length >= MAX_PAGES) return false;
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      const source = pagesRef.current[idx];

      // se sto duplicando la pagina ATTIVA, pagesRef potrebbe non avere
      // ancora l'ultimissima modifica (si aggiorna solo su switch/save) —
      // in quel caso leggo lo stato vero dal canvas live.
      const json =
        id === activePageIdRef.current
          ? JSON.stringify(canvas.toJSON(JSON_KEYS))
          : source.json;

      const next = [...pagesRef.current];
      // la copia di una pagina con nome automatico resta automatica
      // (l'etichetta segue la posizione); solo i nomi custom prendono
      // il suffisso "(copy)"/"(copia)"
      const newPage = {
        id: newPageId(),
        name: isAutoPageName(source.name)
          ? ""
          : `${source.name} ${t("pages.copySuffix")}`,
        json,
      };
      next.splice(idx + 1, 0, newPage);
      pagesRef.current = next;
      switchPage(newPage.id);
      return true;
    },
    renamePage: (id: string, name: string) => {
      // stringa vuota = torna al nome automatico (etichetta localizzata)
      const trimmed = name.trim();
      pagesRef.current = pagesRef.current.map((p) =>
        p.id === id ? { ...p, name: trimmed } : p,
      );
      save(true);
      firePagesChanged();
    },
    movePage: (id: string, direction: "left" | "right") => {
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const targetIdx = direction === "left" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= pagesRef.current.length) return;

      const next = [...pagesRef.current];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      pagesRef.current = next;
      save(true);
      firePagesChanged();
    },
    // Riordino col TRASCINAMENTO (Marco 19/7): porta la pagina a un
    // indice preciso (drag & drop delle miniature nella striscia)
    movePageTo: (id: string, toIndex: number) => {
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const bounded = Math.max(0, Math.min(pagesRef.current.length - 1, toIndex));
      if (bounded === idx) return;

      const next = [...pagesRef.current];
      const [moved] = next.splice(idx, 1);
      next.splice(bounded, 0, moved);
      pagesRef.current = next;
      save(true);
      firePagesChanged();
    },
    addImage: (value: string) =>
      new Promise<boolean>((resolve) => {
        fabric.Image.fromURL(
          indirizzoInterno(value),
          (image) => {
            const foglio = getWorkspace();
            if (!image?.width || !foglio?.width || !foglio?.height) return resolve(false);
            image.scaleToWidth(foglio.width);
            image.scaleToHeight(foglio.height);
            addToCanvas(image);
            resolve(true);
          },
          { crossOrigin: "anonymous" },
        );
      }),
    // ── LIVELLI MAGICI (auto): l'immagine attiva viene sostituita da DUE
    // livelli alla SUA stessa posizione/scala/rotazione — "Sfondo" (sotto,
    // ricostruito senza il soggetto) e "Soggetto" (sopra, scontornato). I due
    // hanno le stesse dimensioni naturali dell'originale → si sovrappongono
    // esatti. Da quel momento si spostano/modificano separatamente. ──────────
    delete: () => {
      // gli elementi bloccati non si eliminano (prima sbloccali)
      canvas
        .getActiveObjects()
        .filter((object) => !isLocked(object))
        .forEach((object) => canvas.remove(object));
      canvas.discardActiveObject();
      canvas.renderAll();
    },
    addText: (value, options) => {
      const object = new fabric.Textbox(value, {
        ...TEXT_OPTIONS,
        fill: fillColor,
        ...options,
      });

      addToCanvas(object);
    },
    // ── NOTA post-it (richiesta Marco 18-19/7): appunto giallo sul foglio,
    // NON compare negli export (nascosto da withExportObjectsHidden come le guide).
    // Si salva nel progetto come qualsiasi oggetto — zero tabelle. ────────
    addNote: (text: string, at?: { x: number; y: number }) => {
      const note = new fabric.Textbox(text, {
        width: 260,
        fontSize: 26,
        fontFamily: "Caveat",
        fill: "#78350F",
        backgroundColor: "#FEF3C7",
        textAlign: "left",
        name: "note",
        shadow: new fabric.Shadow({
          color: "rgba(180, 130, 20, 0.35)",
          blur: 10,
          offsetX: 2,
          offsetY: 4,
        }),
        ...(at ? { left: at.x, top: at.y } : {}),
      });
      if (at) {
        canvas.add(note);
        canvas.setActiveObject(note);
        canvas.requestRenderAll();
        save();
      } else {
        addToCanvas(note);
      }
    },
    getActiveOpacity: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return 1;
      }

      const value = selectedObject.get("opacity") || 1;

      return value;
    },
    changeFontSize: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, fontSize exists.
          object.set({ fontSize: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontSize: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_SIZE;
      }

      // @ts-expect-error
      // Faulty TS library, fontSize exists.
      const value = selectedObject.get("fontSize") || FONT_SIZE;

      return value;
    },
    changeTextAlign: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, textAlign exists.
          object.set({ textAlign: value });
        }
      });
      canvas.renderAll();
    },
    getActiveTextAlign: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "left";
      }

      // @ts-expect-error
      // Faulty TS library, textAlign exists.
      const value = selectedObject.get("textAlign") || "left";

      return value;
    },
    changeFontUnderline: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, underline exists.
          object.set({ underline: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontUnderline: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-expect-error
      // Faulty TS library, underline exists.
      const value = selectedObject.get("underline") || false;

      return value;
    },
    changeFontLinethrough: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, linethrough exists.
          object.set({ linethrough: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontLinethrough: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-expect-error
      // Faulty TS library, linethrough exists.
      const value = selectedObject.get("linethrough") || false;

      return value;
    },
    changeFontStyle: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, fontStyle exists.
          object.set({ fontStyle: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontStyle: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "normal";
      }

      // @ts-expect-error
      // Faulty TS library, fontStyle exists.
      const value = selectedObject.get("fontStyle") || "normal";

      return value;
    },
    changeFontWeight: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, fontWeight exists.
          object.set({ fontWeight: value });
        }
      });
      canvas.renderAll();
    },
    changeOpacity: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        object.set({ opacity: value });
      });
      canvas.renderAll();
    },
    ...createBlendTools({ canvas, save }),
    ...createPixelTools({ canvas, save }),
    // Creazione in blocco da un foglio di calcolo (26/7, B2).
    ...createBulkTools({ canvas, save, pagesRef, newPageId, firePagesChanged, maxPages: MAX_PAGES }),
    // Ricolorare tutto il disegno in un clic (27/7, C5).
    ...createPaletteTools({ canvas, save, loadJson }),
    bringForward: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.bringForward(object);
      });

      canvas.renderAll();
      
      const workspace = getWorkspace();
      workspace?.sendToBack();
    },
    sendBackwards: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.sendBackwards(object);
      });

      canvas.renderAll();
      const workspace = getWorkspace();
      workspace?.sendToBack();
    },
    // Primo/secondo piano assoluti (Canva: Ctrl+Alt+] / Ctrl+Alt+[).
    // Il foglio (workspace) resta SEMPRE dietro tutto.
    bringToFront: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.bringToFront(object);
      });
      canvas.renderAll();
      getWorkspace()?.sendToBack();
    },
    sendToBack: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.sendToBack(object);
      });
      canvas.renderAll();
      // il foglio torna in fondo → l'oggetto resta appena sopra il foglio
      getWorkspace()?.sendToBack();
    },
    // PIPETTA — fallback per i browser SENZA EyeDropper nativa (Safari/Firefox):
    // il prossimo clic sul foglio campiona il colore del PIXEL sotto il cursore
    // (legge il canvas già renderizzato). Esc annulla. Non seleziona oggetti.
    pickColorFromCanvas: () => {
      return new Promise<string | null>((resolve) => {
        const el: HTMLCanvasElement =
          (canvas as any).lowerCanvasEl ?? (canvas.getElement() as HTMLCanvasElement);
        const prevCursor = canvas.defaultCursor;
        const prevSkip = canvas.skipTargetFind;
        canvas.defaultCursor = "crosshair";
        canvas.setCursor("crosshair");
        canvas.skipTargetFind = true; // il clic non seleziona/sposta oggetti
        const cleanup = () => {
          canvas.defaultCursor = prevCursor;
          canvas.skipTargetFind = prevSkip;
          canvas.setCursor(prevCursor || "default");
          canvas.off("mouse:down", onDown);
          window.removeEventListener("keydown", onKey);
        };
        const onDown = (opt: any) => {
          const e: MouseEvent = opt.e;
          let hex: string | null = null;
          try {
            const rect = el.getBoundingClientRect();
            const sx = el.width / rect.width;
            const sy = el.height / rect.height;
            const x = Math.round(Math.max(0, Math.min(el.width - 1, (e.clientX - rect.left) * sx)));
            const y = Math.round(Math.max(0, Math.min(el.height - 1, (e.clientY - rect.top) * sy)));
            const d = el.getContext("2d")!.getImageData(x, y, 1, 1).data;
            const to2 = (n: number) => n.toString(16).padStart(2, "0");
            hex = `#${to2(d[0])}${to2(d[1])}${to2(d[2])}`;
          } catch {
            hex = null; // canvas "tainted" (immagine cross-origin) → niente colore
          }
          cleanup();
          resolve(hex);
        };
        const onKey = (e: KeyboardEvent) => {
          if (e.key === "Escape") {
            cleanup();
            resolve(null);
          }
        };
        canvas.on("mouse:down", onDown);
        window.addEventListener("keydown", onKey);
      });
    },
    changeFontFamily: (value: string) => {
      setFontFamily(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-expect-error
          // Faulty TS library, fontFamily exists.
          object.set({ fontFamily: value });
        }
      });
      canvas.renderAll();
      // I font web (fontsource) si scaricano SOLO quando servono: senza questo
      // la tela mostrerebbe un ripiego finché il font non è pronto. Lo carichiamo
      // e ri-renderizziamo appena disponibile — così ogni famiglia (Cormorant
      // Garamond compreso) appare subito corretta.
      if (typeof document !== "undefined" && document.fonts?.load) {
        Promise.all([
          document.fonts.load(`16px "${value}"`),
          document.fonts.load(`700 16px "${value}"`),
        ])
          .then(() => canvas.requestRenderAll())
          .catch(() => {});
      }
    },
    changeFillColor: (value: string) => {
      setFillColor(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isStyledLine(object)) {
          recolorStyledLine(object, value);
          return;
        }
        // i gruppi (es. icone SVG) vanno colorati figlio per figlio
        if (object.type === "group") {
          (object as fabric.Group).forEachObject((child) =>
            child.set({ fill: value }),
          );
          object.dirty = true;
        } else {
          object.set({ fill: value });
        }
      });
      canvas.renderAll();
    },
    changeStrokeColor: (value: string) => {
      setStrokeColor(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isStyledLine(object)) {
          recolorStyledLine(object, value);
          return;
        }
        // Text types don't have stroke
        if (isTextType(object.type)) {
          object.set({ fill: value });
          return;
        }

        object.set({ stroke: value });
      });
      canvas.freeDrawingBrush.color = value;
      canvas.renderAll();
    },
    changeStrokeWidth: (value: number) => {
      setStrokeWidth(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeWidth: value });
      });
      canvas.freeDrawingBrush.width = value;
      canvas.renderAll();
    },
    changeStrokeDashArray: (value: number[]) => {
      setStrokeDashArray(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeDashArray: value });
      });
      canvas.renderAll();
    },
    ...shapeFactories,
    // ── Immagine dentro la forma → `utils/editor-shape-image.ts` ──
    // Sesto split (26/7): 300 righe di pattern Fabric, pan e zoom dentro la
    // sagoma. Erano il blocco più denso rimasto qui dentro, ed è anche dove
    // si concentravano più `as any`: fuori dal file sono diventate tipi con
    // un nome.
    ...createShapeImageTools({ canvas, save, fillColor: () => fillColor }),
    // ── CORNICI PORTA-FOTO → `utils/editor-frames.ts` (26/7) ──
    // Riempimento del collage, scambio fra celle, contenitori vuoti in stile
    // Adobe e la foto che si sposta DENTRO la cornice. Il riempimento e lo
    // svuotamento stavano qui: ci facevano gli stessi conti ma senza salvare
    // dove la foto fosse finita, quindi al primo ridimensionamento si stirava.
    ...createAllFrameTools({ canvas, save }),
    // ── Preset di testo stilizzati (#77) ──────────────────────────────────
    addTextPreset: (presetId: string) => {
      const preset = TEXT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const object = new fabric.Textbox(preset.text, {
        ...TEXT_OPTIONS,
        width: Math.min(
          720,
          Math.max(380, preset.text.length * preset.fontSize * 0.62),
        ),
        fontFamily: preset.fontFamily,
        fontWeight: preset.fontWeight ?? 400,
        fontStyle: preset.fontStyle ?? "normal",
        fontSize: preset.fontSize,
        fill: preset.fill,
        textAlign: "center",
        ...(preset.stroke
          ? {
              stroke: preset.stroke,
              strokeWidth: preset.strokeWidth ?? 2,
              paintFirst: preset.paintFirst ?? "fill",
            }
          : {}),
        ...(preset.charSpacing ? { charSpacing: preset.charSpacing } : {}),
        ...(preset.shadow
          ? { shadow: new fabric.Shadow(preset.shadow) }
          : {}),
      });
      addToCanvas(object);
    },
    // ── Abbinamenti tipografici (#138) ──────────────────────────────────
    // Titolo e corpo sono due Textbox indipendenti: una coppia deve essere
    // una buona partenza, non un gruppo sigillato impossibile da riscrivere.
    addTextPairing: async (
      pairingId: string,
      copy: { heading: string; body: string },
    ) => {
      const pairing = fontPairingById(pairingId);
      if (!pairing || !getWorkspace()) return;

      // ⚠️ SI MISURA DOPO AVER CARICATO, NON PRIMA. Un Textbox decide dove
      // andare a capo MISURANDO il testo con il contesto 2D, e lo fa
      // nell'istante in cui nasce. I font di Immaginia sono self-hosted e si
      // scaricano quando servono: se la coppia nascesse prima che la faccia sia
      // pronta, Fabric misurerebbe il ripiego di sistema e fisserebbe altezza e
      // andate a capo su metriche di un altro font — poi la faccia arriva, il
      // testo cambia forma e il riquadro resta quello sbagliato.
      // Si chiedono le facce ESATTE, peso compreso: `16px Fraunces` non
      // promette il 500. E' la stessa cura che `changeFontFamily` fa piu' in
      // basso in questo file.
      if (typeof document !== "undefined" && document.fonts?.load) {
        try {
          await Promise.all([
            document.fonts.load(
              `${pairing.titleWeight} 16px "${pairing.titleFont}"`,
            ),
            document.fonts.load(
              `${pairing.bodyWeight} 16px "${pairing.bodyFont}"`,
            ),
          ]);
        } catch {
          // Un font che non arriva non deve impedire l'inserimento: si va
          // avanti col ripiego, che e' meglio di nessun testo.
        }
      }

      // Il foglio si rilegge DOPO l'attesa: nel frattempo puo' essere cambiato
      // (formato, pagina) o l'editor puo' essere stato chiuso.
      const workspace = getWorkspace();
      const point = workspace?.getCenterPoint();
      if (!workspace || !point) return;

      const width = larghezzaCoppia(workspace.width ?? 900);
      const title = new fabric.Textbox(copy.heading, {
        ...TEXT_OPTIONS,
        left: point.x,
        top: point.y - 82,
        originX: "center",
        originY: "center",
        width,
        fontFamily: pairing.titleFont,
        fontWeight: pairing.titleWeight,
        fontSize: 68,
        fill: pairing.titleColor,
        textAlign: pairing.align,
        name: "font-pairing-title",
      });
      const body = new fabric.Textbox(copy.body, {
        ...TEXT_OPTIONS,
        left: point.x,
        top: point.y + 36,
        originX: "center",
        originY: "center",
        width,
        fontFamily: pairing.bodyFont,
        fontWeight: pairing.bodyWeight,
        fontSize: 28,
        lineHeight: 1.35,
        fill: pairing.bodyColor,
        textAlign: pairing.align,
        name: "font-pairing-body",
      });
      Object.assign(title, {
        fontPairingId: pairing.id,
        fontPairingRole: "title",
      });
      Object.assign(body, {
        fontPairingId: pairing.id,
        fontPairingRole: "body",
      });
      ensureAddedObjectId(canvas, title);
      ensureAddedObjectId(canvas, body);
      // Una coppia e' UN gesto solo. Senza questa parentesi `object:added`
      // salva una volta per testo: la cronologia registrerebbe prima il solo
      // titolo e poi la coppia, e un Annulla lascerebbe il titolo sul foglio.
      const previousSkip = skipSave.current;
      skipSave.current = true;
      try {
        canvas.add(title, body);
        canvas.setActiveObject(
          new fabric.ActiveSelection([title, body], { canvas }),
        );
        canvas.requestRenderAll();
      } finally {
        skipSave.current = previousSkip;
      }
      save();
    },
    // ── QR con cornice grafica (#78, parità LidoJS) ───────────────────────
    ...createQrCompositionTools({ addToCanvas }),
    canvas,
    getActiveFontWeight: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_WEIGHT;
      }

      // @ts-expect-error
      // Faulty TS library, fontWeight exists.
      const value = selectedObject.get("fontWeight") || FONT_WEIGHT;

      return value;
    },
    getActiveFontFamily: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fontFamily;
      }

      // @ts-expect-error
      // Faulty TS library, fontFamily exists.
      const value = selectedObject.get("fontFamily") || fontFamily;

      return value;
    },
    getActiveFillColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fillColor;
      }

      if (isStyledLine(selectedObject)) {
        return getStyledLineColor(selectedObject) ?? fillColor;
      }

      const value = selectedObject.get("fill") || fillColor;

      // Gradienti e pattern sono OGGETTI: i pannelli si aspettano una
      // stringa (.toLowerCase, swatch attivi…) — mai farli trapelare.
      return typeof value === "string" ? value : fillColor;
    },
    // ── Riempimento REALE dell'oggetto per il pannello proprietà (Marco
    // 19/7: "si devono aprire le opzioni di come è ATTUALMENTE composto").
    // Distingue tinta unita / gradiente / immagine e ne dà l'anteprima CSS
    // così il pannello rispecchia davvero l'oggetto invece di ripiegare
    // sul colore di default. ────────────────────────────────────────────
    getActiveFillDisplay: () => {
      const o = selectedObjects[0] as any;
      if (!o) return { kind: "none" as const, css: "transparent", solid: null };
      const f = o.get("fill");
      if (!f) return { kind: "none" as const, css: "transparent", solid: null };
      if (typeof f === "string")
        return { kind: "solid" as const, css: f, solid: f };
      // gradiente fabric → CSS per l'anteprima
      if (f.colorStops) {
        const stops = [...f.colorStops]
          .sort((a: any, b: any) => a.offset - b.offset)
          .map((s: any) => `${s.color} ${Math.round(s.offset * 100)}%`)
          .join(", ");
        if (f.type === "radial")
          return { kind: "gradient" as const, css: `radial-gradient(circle, ${stops})`, solid: null };
        const c = f.coords || {};
        const dx = (c.x2 ?? 1) - (c.x1 ?? 0);
        const dy = (c.y2 ?? 0) - (c.y1 ?? 0);
        const ang = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
        return { kind: "gradient" as const, css: `linear-gradient(${ang}deg, ${stops})`, solid: null };
      }
      // pattern immagine (immagine dentro la forma)
      if (f.source) return { kind: "pattern" as const, css: "", solid: null };
      return { kind: "solid" as const, css: fillColor, solid: fillColor };
    },
    getActiveStrokeColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeColor;
      }

      if (isStyledLine(selectedObject)) {
        return getStyledLineColor(selectedObject) ?? strokeColor;
      }

      const value = selectedObject.get("stroke") || strokeColor;

      return value;
    },
    getActiveStrokeWidth: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeWidth;
      }

      // ATTENZIONE: 0 è un valore VALIDO (forma senza bordo) → niente `||`,
      // altrimenti "nessun bordo" verrebbe scambiato per il default.
      const value = selectedObject.get("strokeWidth");

      return typeof value === "number" ? value : strokeWidth;
    },
    getActiveStrokeDashArray: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeDashArray;
      }

      const value = selectedObject.get("strokeDashArray") || strokeDashArray;

      return value;
    },
    selectedObjects,
  };
};

export const useEditor = ({
  defaultState,
  defaultHeight,
  defaultWidth,
  clearSelectionCallback,
  saveCallback,
}: EditorHookProps) => {
  // Multi-pagina (#35): normalizza SEMPRE il json del progetto (vecchio
  // formato a canvas singolo o nuovo formato a busta multi-pagina) in un
  // array di pagine + quale sia quella attiva. Nessuna migrazione DB: la
  // retrocompatibilità vive qui, in lettura (vedi utils/pages.ts).
  const initialPages = useRef(normalizeProjectJson(defaultState)).current;
  const pagesRef = useRef<PageState[]>(initialPages.pages);
  const activePageIdRef = useRef<string>(initialPages.activePageId);
  const pageHistoryCacheRef = useRef<
    Map<string, { stack: string[]; index: number }>
  >(new Map());
  // canvas.clear()/loadFromJSON durante uno switchPage scatenano gli stessi
  // eventi object:added/object:removed dell'editing normale (useCanvasEvents
  // li ascolta e chiama save() automaticamente) — ma a quel punto
  // activePageIdRef punta ANCORA alla pagina che si sta lasciando, quindi
  // questi salvataggi spuri finirebbero per sovrascrivere lo snapshot appena
  // catturato con uno stato "a metà transizione". Questo flag sospende
  // wrappedSaveCallback per tutta la durata dello scambio.
  const pageTransitionRef = useRef(false);

  const initialState = useRef(
    initialPages.pages.find((p) => p.id === initialPages.activePageId)
      ?.json ?? "",
  );
  const initialWidth = useRef(defaultWidth);
  const initialHeight = useRef(defaultHeight);

  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<fabric.Object[]>([]);

  const [fontFamily, setFontFamily] = useState(FONT_FAMILY);
  const [fillColor, setFillColor] = useState(FILL_COLOR);
  const [strokeColor, setStrokeColor] = useState(STROKE_COLOR);
  const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTH);
  const [strokeDashArray, setStrokeDashArray] = useState<number[]>(STROKE_DASH_ARRAY);

  // Stato griglia/guide/righelli (#55-#56) — refs: letti dal motore a ogni render
  const gridRef = useRef<GridState>({ mode: "off", size: 50, snap: true });
  // Guide di ancoraggio persistite (bug 7): se le hai spente, restano spente.
  const smartRef = useRef(
    typeof window !== "undefined" &&
      window.localStorage?.getItem("imm-smart-guides") === "0"
      ? false
      : true,
  );
  const rulersRef = useRef(true);
  const guidesLockedRef = useRef(false);
  const cropRef = useRef<CropController | null>(null);
  // Journal V1 in memoria: sopravvive ai re-render del React editor e resta
  // limitato. È la stessa sequenza serializzabile che useranno AI e MCP.
  const commandJournalRef = useRef<EditorCommandReceipt[]>([]);

  // L'avviso di uscita ("modifiche non salvate") ora vive in editor.tsx,
  // accanto al debounce del salvataggio: solo lì si sa se c'è davvero
  // qualcosa di non ancora confermato dal server.

  // Multi-pagina (#35): useHistory continua a salvare SOLO il canvas
  // attivo (non sa nulla di pagine) — qui intercettiamo il suo output e lo
  // avvolgiamo nella busta {v:2, pages, activePageId} prima di mandarlo al
  // vero saveCallback (il PATCH debounced verso l'API). pagesRef/
  // activePageIdRef sono ref: sempre letti "freschi", niente stale closure.
  const wrappedSaveCallback = useCallback(
    (values: { json: string; height: number; width: number }) => {
      if (pageTransitionRef.current) return; // vedi commento su pageTransitionRef
      pagesRef.current = pagesRef.current.map((p) =>
        p.id === activePageIdRef.current ? { ...p, json: values.json } : p,
      );
      saveCallback?.({
        json: serializePages(pagesRef.current, activePageIdRef.current),
        height: values.height,
        width: values.width,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saveCallback],
  );

  const {
    save,
    canRedo,
    canUndo,
    undo,
    redo,
    canvasHistory,
    getHistoryIndex,
    setHistoryIndex,
    skipSave,
  } = useHistory({
    canvas,
    saveCallback: wrappedSaveCallback,
  });

  const { copy, paste } = useClipboard({ canvas });

  const { autoZoom } = useAutoResize({
    canvas,
    container,
  });

  useCanvasEvents({
    save,
    canvas,
    setSelectedObjects,
    clearSelectionCallback,
  });

  useHotkeys({
    undo,
    redo,
    copy,
    paste,
    save,
    canvas,
  });

  useLoadState({
    canvas,
    autoZoom,
    initialState,
    canvasHistory,
    setHistoryIndex,
    fallbackWidth: initialWidth.current || 900,
    fallbackHeight: initialHeight.current || 1200,
  });

  const editor = useMemo(() => {
    if (canvas) {
      return buildEditor({
        save,
        undo,
        redo,
        canUndo,
        canRedo,
        autoZoom,
        copy,
        paste,
        canvas,
        fillColor,
        strokeWidth,
        strokeColor,
        setFillColor,
        setStrokeColor,
        setStrokeWidth,
        strokeDashArray,
        selectedObjects,
        setStrokeDashArray,
        fontFamily,
        setFontFamily,
        gridRef,
        smartRef,
        rulersRef,
        guidesLockedRef,
        cropRef,
        pagesRef,
        activePageIdRef,
        pageHistoryCacheRef,
        pageTransitionRef,
        skipSave,
        canvasHistory,
        getHistoryIndex,
        setHistoryIndex,
        commandJournalRef,
      });
    }

    return undefined;
  },
  [
    canRedo,
    canUndo,
    undo,
    redo,
    save,
    autoZoom,
    copy,
    paste,
    canvas,
    fillColor,
    strokeWidth,
    strokeColor,
    selectedObjects,
    strokeDashArray,
    fontFamily,
    getHistoryIndex,
    canvasHistory,
    setHistoryIndex,
    skipSave,
  ]);

  const init = useCallback(
    ({
      initialCanvas,
      initialContainer,
    }: {
      initialCanvas: fabric.Canvas;
      initialContainer: HTMLDivElement;
    }) => {
      fabric.Object.prototype.set({
        cornerColor: "#FFF",
        cornerStyle: "circle",
        borderColor: "#7C3AED",
        borderScaleFactor: 1.5,
        transparentCorners: false,
        borderOpacityWhenMoving: 1,
        cornerStrokeColor: "#7C3AED",
      });

      // Foto in proporzione da ogni maniglia, Shift libera (9/8, Marco): la
      // regola sta in `utils/scala-proporzionale.ts`, qui si accende una volta.
      attivaScalaProporzionaleSulleFoto();

      // Backend filtri in 2D (CPU): gli Effetti V2 hanno solo applyTo2d —
      // col backend WebGL un filtro senza shader diventa un NO-OP muto.
      // I filtri fabric usati dalle regolazioni hanno tutti il percorso 2d,
      // quindi il comportamento resta identico (solo CPU invece di GPU).
      try {
        (fabric as any).filterBackend = new (fabric as any).Canvas2dFilterBackend();
      } catch {}

      initialCanvas.setWidth(initialContainer.offsetWidth);
      initialCanvas.setHeight(initialContainer.offsetHeight);

      // `|| 900` e NON `?? 900`: un progetto avvelenato nel DB può avere
      // width/height = 0 (bug 18/7) e 0 non è nullish → col ?? passava.
      createWorkspace(
        initialCanvas,
        initialWidth.current || 900,
        initialHeight.current || 1200,
      );
      ensureCanvasObjectIds(initialCanvas);

      // Motore griglia + guide + calamita (#55-#56)
      initGridGuides(initialCanvas, {
        getGrid: () => gridRef.current,
        getSmart: () => smartRef.current,
        getGuidesLocked: () => guidesLockedRef.current,
        getWorkspace: () =>
          initialCanvas.getObjects().find((o) => o.name === "clip"),
      });

      // Testo dentro le forme col doppio click (Marco 19/7)
      //
      // ⚠️ La `transazione` è della voce 43: creare la casella di testo VUOTA
      // non deve essere un passo di cronologia a sé. Senza, «ho scritto dentro
      // una forma» — un gesto solo, per chi lo fa — diventa due Annulla, e il
      // primo lascia sul foglio una casella invisibile che si seleziona per
      // sbaglio. Le parole entrano poi con `object:modified`, che è il passo
      // vero e che porta con sé la forma, la scritta e il loro legame.
      initShapeText(initialCanvas, {
        transazione: (azione) => {
          const precedente = skipSave.current;
          skipSave.current = true;
          try {
            azione();
          } finally {
            skipSave.current = precedente;
          }
        },
      });

      setCanvas(initialCanvas);
      setContainer(initialContainer);

      const currentState = JSON.stringify(
        initialCanvas.toJSON(JSON_KEYS)
      );
      canvasHistory.current = [currentState];
      setHistoryIndex(0);
    },
    [
      canvasHistory, // No need, this is from useRef
      setHistoryIndex, // No need, this is from useState
      skipSave, // idem: è una ref, l'identità non cambia mai
    ]
  );

  return { init, editor };
};
