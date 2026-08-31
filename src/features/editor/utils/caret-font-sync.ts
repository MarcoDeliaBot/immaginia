import { fabric } from "fabric";

import { isTextType } from "@/features/editor/utils";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 144-C — QUANDO IL FONT VERO ARRIVA, LE MISURE VANNO RIFATTE.
//
// Il difetto, misurato (`e2e/test-caret-grafema.mjs`): il caret non sta dove
// l'utente vede il carattere. Fino a 63 px di scarto sullo schermo a zoom 200%,
// 18 px a corpo 48 in grassetto, 2 px riaprendo un progetto.
//
// La causa non e' nel nostro calcolo del punto — noi non ne abbiamo uno: la
// geometria del caret e' tutta dentro Fabric. E' che i due lati leggono
// grandezze DIVERSE:
//
//   · IL GRAFEMA lo posiziona il BROWSER. Il testo normale (nessuno stile per
//     carattere, nessun charSpacing, nessun tracciato) passa dalla scorciatoia
//     di `_renderChars`, che disegna **tutta la riga con una sola `fillText`**:
//     l'avanzamento fra un carattere e l'altro lo decide il font VERO, quello
//     che nel frattempo e' sceso.
//   · IL CARET lo posiziona `__charBounds[riga][n].left`, che viene dalla cache
//     GLOBALE `fabric.charWidthsCache[famiglia][stile_peso]`.
//
// E quella cache si riempie UNA VOLTA SOLA, nell'istante in cui il testo viene
// misurato. I font di design di Immaginia sono self-hosted e pigri
// (`src/app/fonts-design.css`): nel momento in cui l'utente sceglie la famiglia
// dalla barra — o riapre un progetto che la usa — il file non e' ancora sceso,
// quindi Fabric misura il RIPIEGO DI SISTEMA e archivia quelle larghezze
// **sotto il nome della famiglia vera**. Poi il font arriva, il disegno cambia,
// e la cache resta bugiarda per tutta la sessione.
//
// Non e' una nostra scoperta: e' scritto nella documentazione di Fabric stessa,
// sopra `clearFabricFontCache` (`fabric/dist/fabric.js`):
//   «If a text object is added when its own font is not loaded yet, you will
//    get wrong measurement and so wrong bounding boxes. After the font cache is
//    cleared, either change the textObject text content or call
//    initDimensions() to trigger a recalculation».
// `clearFabricFontCache` non era chiamata da nessuna parte in tutto `src/`.
//
// Questa e' quella riparazione, agganciata all'unico istante in cui serve:
// `loadingdone`, cioe' «le facce che hai chiesto sono arrivate». L'evento porta
// con se' QUALI, quindi si ripulisce solo per quelle e si rimisura solo il
// testo che le usa: chi scrive con un font gia' caldo non paga niente e non
// vede muoversi niente. Con i font gia' caricati la prova misura 0,000 px di
// scarto sia prima sia dopo questa cura — la strada normale della scrittura
// non viene toccata.
//
// ⚠️ SOLO GLI OGGETTI DI PRIMO LIVELLO. Il caret esiste dove si scrive, e si
// scrive negli oggetti di testo della tela. Non si scende dentro i gruppi
// (tabelle, diagrammi, icone): rimisurare un Textbox dentro un gruppo puo'
// cambiare l'andare a capo e quindi la forma di una tabella, che e' un rischio
// di regressione che questa voce non ha motivo di correre.
// ─────────────────────────────────────────────────────────────────────────────

type FacciaArrivata = { family?: string };

/** Il nome della famiglia come lo indicizza Fabric: senza virgolette, minuscolo. */
const chiave = (famiglia: unknown): string =>
  String(famiglia ?? "")
    .replace(/["']/g, "")
    .trim()
    .toLowerCase();

export const sincronizzaMisureQuandoArrivanoIFont = (
  canvas: fabric.Canvas,
): (() => void) => {
  if (typeof document === "undefined" || !document.fonts?.addEventListener) {
    return () => {};
  }

  const quandoArrivano = (evento: Event) => {
    const facce =
      ((evento as unknown as { fontfaces?: FacciaArrivata[] }).fontfaces ?? []);
    const arrivate = new Set(facce.map((f) => chiave(f.family)).filter(Boolean));
    // Nessuna faccia dichiarata nell'evento: non c'e' niente da invalidare, e
    // svuotare tutto «per sicurezza» costerebbe una rimisura a ogni giro.
    if (arrivate.size === 0) return;

    for (const famiglia of arrivate) {
      fabric.util.clearFabricFontCache(famiglia);
    }

    let rimisurato = false;
    for (const oggetto of canvas.getObjects()) {
      if (!isTextType(oggetto.type)) continue;
      const testo = oggetto as fabric.Textbox;
      if (!arrivate.has(chiave(testo.fontFamily))) continue;
      // Le larghezze in cache erano del ripiego: `initDimensions` le rifa'
      // (e con loro `__charBounds`, da cui il caret legge la sua posizione).
      testo.initDimensions?.();
      // La posizione del caret e' memorizzata a parte: senza questa riga
      // continuerebbe a rispondere col punto calcolato prima.
      (testo as unknown as { cursorOffsetCache: unknown }).cursorOffsetCache = {};
      testo.dirty = true;
      rimisurato = true;
    }

    if (rimisurato) canvas.requestRenderAll();
  };

  document.fonts.addEventListener("loadingdone", quandoArrivano);
  return () => document.fonts.removeEventListener("loadingdone", quandoArrivano);
};
