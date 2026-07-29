// ─────────────────────────────────────────────────────────────────────────────
// L'IMPORTAZIONE SVG/PSD, CARICATA A RICHIESTA (29/7 — voce 1b).
//
// ── PERCHÉ ORA ──
// Ctrl+K aggiungeva 477 byte al pacchetto iniziale dell'editor, e alzare il
// tetto sarebbe stato il quinto scatto in tre giorni. La regola del progetto è
// l'opposto: una funzione nuova si paga estraendo qualcosa di equivalente.
//
// Portare un SVG da Canva o un PSD da Photoshop dentro il foglio è esattamente
// il genere di cosa che si fa **una volta ogni tanto, se si fa**: chi apre un
// progetto per spostare un testo non ha ragione di scaricare due parser, e
// finora li scaricava. Stesso caso della penna Bézier e degli export.
//
// ── PERCHÉ QUI IL PONTE È BANALE ──
// Le due funzioni tornano già una `Promise`, e chi le chiama la attende: il
// caricamento del modulo si infila davanti senza cambiare niente per il
// chiamante — nessuna firma cambia, nessun `await` da aggiungere.
//
// La `WeakMap` legata al canvas è la solita precauzione: `buildEditor` viene
// ricostruita a ogni salvataggio, e tenere il modulo in una variabile di
// funzione vorrebbe dire ricaricarlo ogni volta.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

type ModuloImport = typeof import("@/features/editor/utils/editor-layer-importers");
type Importers = ReturnType<ModuloImport["createLayerImporters"]>;
type Opzioni = Parameters<ModuloImport["createLayerImporters"]>[0];

const PONTI = new WeakMap<
  fabric.Canvas,
  { strumenti: Importers | null; caricamento: Promise<Importers> | null }
>();

export const createImportBridge = (opts: Opzioni & { canvas: fabric.Canvas }) => {
  const cassetto = PONTI.get(opts.canvas) ?? { strumenti: null, caricamento: null };
  PONTI.set(opts.canvas, cassetto);

  const carica = (): Promise<Importers> => {
    cassetto.caricamento ??= import(
      "@/features/editor/utils/editor-layer-importers"
    ).then((modulo) => {
      cassetto.strumenti = modulo.createLayerImporters(opts);
      return cassetto.strumenti;
    });
    return cassetto.caricamento;
  };

  return {
    importSvgAsLayers: (svgText: string) =>
      carica().then((t) => t.importSvgAsLayers(svgText)),
    importPsdAsLayers: (buffer: ArrayBuffer) =>
      carica().then((t) => t.importPsdAsLayers(buffer)),
  };
};
