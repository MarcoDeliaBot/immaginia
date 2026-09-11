// Helper puri estratti da use-editor.ts (Marco 23/7: "spezzare i moduli
// giganti"). Sono funzioni senza stato di React né closure sull'editor: gestione
// del controllo di rotazione, colore delle linee stilizzate e ricostruzione
// della catena filtri immagine. Tenerle qui alleggerisce il modulo principale
// e le rende testabili in isolamento.
import { fabric } from "fabric";

import { ImageAdjust, DEFAULT_ADJUST } from "@/features/editor/types";
import { createFilter } from "@/features/editor/utils";
import { makeFxFilter } from "@/features/editor/utils/fx-filters";

// ── Rotazione intuitiva: icona a freccine sulla maniglia + scatti "stop and go"
// ogni 15° (così si ferma a 45°, 90°, ecc.). Eseguito una volta sola.
let __rotationReady = false;
export function setupRotationControl() {
  if (__rotationReady || typeof window === "undefined") return;
  __rotationReady = true;

  fabric.Object.prototype.snapAngle = 15;
  fabric.Object.prototype.snapThreshold = 8;

  const mtr = fabric.Object.prototype.controls?.mtr;
  if (!mtr) return;

  // ── ROTELLINA ALL'ANGOLO IN ALTO A DESTRA (29/7, Marco: «non posso ruotare
  // con il mouse, è coperta dalla barretta») ──
  //
  // Il 23/7 l'avevo messa SOTTO l'oggetto, «come Canva», proprio per non
  // accavallarla con la barra fluttuante. Poi la barra ha imparato a mettersi
  // sotto quando sopra non c'è spazio — e si sono ritrovate nello stesso
  // punto. La posizione era giusta rispetto a una barra che stava sempre
  // sopra: sbagliata rispetto a una che si sposta.
  //
  // In Canva la rotazione sta sotto perché lì la barra dei comandi è FISSA in
  // cima allo schermo: non può mai finire lì. Con una barra che segue
  // l'oggetto, il lato inferiore è l'unico posto che non si può usare.
  //
  // L'angolo in alto a destra è libero per costruzione: la barra è centrata
  // sull'oggetto, quindi non arriva mai a un angolo — e l'angolo è anche dove
  // la rotazione la cercano quelli che vengono da Figma o da PowerPoint.
  mtr.x = 0.5;
  mtr.y = -0.5;
  mtr.offsetX = 20;
  mtr.offsetY = -20;

  mtr.render = function (
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
  ) {
    ctx.save();
    ctx.translate(left, top);

    // pastiglia bianca
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(26,21,51,0.22)";
    ctx.shadowBlur = 4;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#E7E2F0";
    ctx.stroke();

    // freccia circolare (icona di rotazione)
    ctx.strokeStyle = "#7C3AED";
    ctx.fillStyle = "#7C3AED";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    const end = Math.PI * 1.95;
    ctx.beginPath();
    ctx.arc(0, 0, 5, Math.PI * 0.55, end);
    ctx.stroke();

    // punta della freccia (tangente alla fine dell'arco)
    const ex = Math.cos(end) * 5;
    const ey = Math.sin(end) * 5;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(end + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -3.2);
    ctx.lineTo(3, 2);
    ctx.lineTo(-3, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };
}

// Le linee con terminali sono gruppi composti da un tratto (stroke),
// eventuali punte/barre (stroke) e marcatori pieni (fill). Per l'utente sono
// però un solo elemento cromatico: il comando Colore deve aggiornarli tutti,
// senza riempire i marcatori outline che devono restare bianchi.
export const isStyledLine = (object: fabric.Object): object is fabric.Group =>
  object.type === "group" && object.name === "styled-line";

export const recolorStyledLine = (group: fabric.Group, value: string) => {
  group.forEachObject((child) => {
    const stroke = child.get("stroke");
    const fill = child.get("fill");
    const hasStroke =
      typeof stroke === "string" &&
      stroke.trim() !== "" &&
      stroke !== "transparent";

    if (hasStroke) {
      child.set({ stroke: value });
    } else if (
      typeof fill === "string" &&
      fill.trim() !== "" &&
      fill !== "transparent"
    ) {
      // Cerchi/quadrati/rombi pieni non hanno stroke: cambia il loro fill.
      child.set({ fill: value });
    }
    child.dirty = true;
  });

  // Il fill del Group non viene disegnato da Fabric, ma conserva il colore
  // corrente per picker, toolbar e serializzazione del progetto.
  group.set({ fill: value });
  group.dirty = true;
};

export const getStyledLineColor = (group: fabric.Group): string | null => {
  for (const child of group.getObjects()) {
    const stroke = child.get("stroke");
    if (typeof stroke === "string" && stroke.trim() && stroke !== "transparent") {
      return stroke;
    }
    const fill = child.get("fill");
    if (typeof fill === "string" && fill.trim() && fill !== "transparent") {
      return fill;
    }
  }
  return null;
};

// Ricostruisce la catena filtri di un'immagine: preset + regolazioni live.
// Persistenza gratis: Fabric serializza `filters` da solo nel JSON.
export const costruisciCatenaFiltri = (image: fabric.Image) => {
  const name = image.filterName;
  const adj: ImageAdjust = {
    ...DEFAULT_ADJUST,
    ...(image.adjust ?? {}),
  };

  const filters: fabric.IBaseFilter[] = [];
  if (name && name !== "none") {
    const preset = createFilter(name);
    if (Array.isArray(preset)) filters.push(...preset);
    else if (preset) filters.push(preset);
  }

  const F = fabric.Image.filters;
  if (adj.brightness) filters.push(new F.Brightness({ brightness: adj.brightness }));
  if (adj.contrast) filters.push(new F.Contrast({ contrast: adj.contrast }));
  if (adj.saturation) filters.push(new F.Saturation({ saturation: adj.saturation }));
  if (adj.hue) filters.push(new F.HueRotation({ rotation: adj.hue }));
  if (adj.blur) filters.push(new F.Blur({ blur: adj.blur }));

  // Effetti V2 (posterize/halftone/dot/glitch, Marco 19/7): in coda alla
  // catena, così lavorano sul risultato di preset+regolazioni
  const fx = image.fx;
  if (fx?.type && fx.type !== "none") {
    const fxFilter = makeFxFilter(fx.type, fx.amount ?? 5);
    if (fxFilter) filters.push(fxFilter);
  }

  image.filters = filters;
  // ⚠️ NIENTE applyFilters qui (voce 95): la matematica dei filtri gira FUORI dal
  // thread. Chi vuole il risultato SINCRONO usa `rebuildImageFilters` qui sotto.
};

// Wrapper SINCRONO storico: costruisce la catena E applica i pixel sul thread.
// Ancora usato da regolazioni/fx (changeImageAdjust/setImageFx); i PRESET invece
// passano dal confine fuori-thread (`applicaFiltriFuoriThread`).
export const rebuildImageFilters = (image: fabric.Image) => {
  costruisciCatenaFiltri(image);
  image.applyFilters();
};

// ── Marcatori nostri sugli oggetti Fabric (26/7, sesto split) ──
// Erano letti con asserzioni alla cieca sparse: tre tipi qui valgono più di venti
// asserzioni là, perché dicono anche *che cosa* significano quei campi.
export type FilterMark = fabric.Object & { filterName?: string };

/**
 * Eventi nostri sul canvas. Fabric tipizza solo i suoi, e ogni `fire` di un
 * evento personalizzato richiedeva un cast: qui l'asserzione è **una**, e
 * ha un nome che spiega perché serve.
 */
export const fireCanvasEvent = (canvas: fabric.Canvas, name: string) => {
  (canvas.fire as (event: string) => void)(name);
};

/**
 * VOCE 213 — l'ascolto degli eventi CUSTOM del canvas, tipizzato una volta
 * sola: i nomi delle rotte del motore ("pages:changed", "gridguides:changed"…
 * ) non stanno nei tipi di fabric, e un cast forzato di on per ogni
 * componente era il punto dove il tipo non protegge.
 * Ritorna la funzione per staccarsi (l'idioma dei useEffect di casa).
 */
export const onCanvasEvent = (
  canvas: fabric.Canvas,
  evento: string,
  gestore: (e: Event) => void,
): (() => void) => {
  canvas.on(evento as never, gestore as never);
  return () => {
    canvas.off(evento as never, gestore as never);
  };
};

// Il setup del controllo di rotazione va eseguito una volta al caricamento
// del modulo (è idempotente): lo fa il modulo stesso, al suo import.
setupRotationControl();
