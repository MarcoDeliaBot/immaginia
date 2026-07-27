// ─────────────────────────────────────────────────────────────────────────────
// IL RENDERER CONDIVISO (28/7).
//
// Un solo posto che sa disegnare un fotogramma. L'anteprima lo chiama a ogni
// `requestAnimationFrame`; l'esportazione lo chiama per cuocere i testi nel
// filmato finale. Non ci sono due percorsi di disegno da tenere allineati a
// mano — che è il modo in cui anteprima ed export finiscono per divergere senza
// che nessuno se ne accorga finché non si guarda il file esportato.
//
// La misura del testo passa per il contesto vero (`ctx.measureText`), ma il
// CALCOLO di dove finisce ogni riga sta in `text-layout.ts`, che è puro e
// misurabile. Qui resta soltanto il disegno.
// ─────────────────────────────────────────────────────────────────────────────

import {
  layoutText,
  overlayVisibleAt,
  type MeasureText,
} from "./text-layout";
import type { TextOverlay } from "./types";

/** Costruisce la funzione di misura a partire da un contesto canvas vero. */
export const measureWith = (ctx: CanvasRenderingContext2D): MeasureText => {
  return (text, fontPx, weight, family) => {
    ctx.save();
    ctx.font = `${weight} ${fontPx}px ${family}`;
    const w = ctx.measureText(text).width;
    ctx.restore();
    return w;
  };
};

/**
 * Disegna UN testo sovrimpresso sul contesto, alle dimensioni del fotogramma
 * indicate. Non tocca lo stato del contesto oltre il proprio `save`/`restore`.
 */
export const drawTextOverlay = (
  ctx: CanvasRenderingContext2D,
  overlay: TextOverlay,
  frameWidth: number,
  frameHeight: number,
  time: number,
  animate = true,
): void => {
  if (!overlay.text.trim()) return;
  if (!overlayVisibleAt(overlay, time)) return;

  // ── PERCHÉ SI PUÒ SPEGNERE L'ANIMAZIONE (28/7) ──
  // Con una dissolvenza in ingresso, all'istante ESATTO di comparsa l'opacità
  // vale zero: matematicamente giusto, e in montaggio insopportabile — si
  // aggiunge un titolo sotto il playhead e non si vede niente, quindi non lo si
  // può nemmeno afferrare per spostarlo. Trovato dalla prova in browser, che
  // contava zero pixel chiari su un testo che c'era.
  //
  // A pausa ferma si disegna il testo A REGIME: si sta posizionando, non si sta
  // guardando il filmato. L'animazione torna durante la riproduzione e
  // nell'esportazione, che sono i momenti in cui deve vedersi.
  const tAnim = animate ? time : (overlay.start + overlay.end) / 2;
  const layout = layoutText(overlay, frameWidth, frameHeight, tAnim, measureWith(ctx));
  if (layout.alpha <= 0.001) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layout.alpha));

  // Rotazione e scala dell'animazione avvengono attorno al punto di ancoraggio:
  // ruotare attorno all'origine del canvas farebbe volare via il testo.
  const cx = overlay.x * frameWidth;
  const cy = overlay.y * frameHeight;
  ctx.translate(cx, cy);
  if (overlay.rotation) ctx.rotate((overlay.rotation * Math.PI) / 180);
  if (layout.scale !== 1) ctx.scale(layout.scale, layout.scale);
  ctx.translate(-cx, -cy);

  ctx.font = `${overlay.fontWeight} ${layout.fontPx}px ${overlay.fontFamily}`;
  ctx.textBaseline = "middle";
  ctx.textAlign =
    overlay.align === "left" ? "left" : overlay.align === "right" ? "right" : "center";

  // Riquadro di sfondo: disegnato prima, con un margine proporzionale al corpo
  // — un riquadro attaccato alle lettere si legge peggio del testo nudo.
  if (overlay.background) {
    const pad = layout.fontPx * 0.28;
    ctx.save();
    ctx.fillStyle = overlay.background;
    const r = Math.min(pad, layout.fontPx * 0.35);
    const x = layout.box.x - pad;
    const y = layout.box.y - pad * 0.6;
    const w = layout.box.width + pad * 2;
    const h = layout.box.height + pad * 1.2;
    ctx.beginPath();
    // `roundRect` non c'è ovunque: se manca, un rettangolo netto è meglio di
    // un'eccezione che interrompe il disegno di tutto il fotogramma.
    if (typeof (ctx as unknown as { roundRect?: unknown }).roundRect === "function") {
      (ctx as CanvasRenderingContext2D & {
        roundRect: (x: number, y: number, w: number, h: number, r: number) => void;
      }).roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.fill();
    ctx.restore();
  }

  for (const line of layout.lines) {
    if (!line.text) continue;
    if (overlay.outline) {
      // Il contorno rende il testo leggibile su qualunque immagine ci finisca
      // sotto: senza, un titolo bianco su cielo bianco sparisce.
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;
      ctx.lineWidth = Math.max(2, layout.fontPx / 7);
      ctx.strokeStyle = "rgba(0,0,0,0.82)";
      ctx.strokeText(line.text, line.x, line.y);
    }
    ctx.fillStyle = overlay.color;
    ctx.fillText(line.text, line.x, line.y);
  }

  ctx.restore();
};

/** Disegna tutti i testi visibili a questo istante, in ordine di lista. */
export const drawOverlays = (
  ctx: CanvasRenderingContext2D,
  overlays: TextOverlay[],
  frameWidth: number,
  frameHeight: number,
  time: number,
  animate = true,
): void => {
  for (const o of overlays) {
    drawTextOverlay(ctx, o, frameWidth, frameHeight, time, animate);
  }
};

/**
 * Cuoce i testi visibili in un istante su un PNG trasparente delle dimensioni
 * del fotogramma finale. È quello che l'esportazione sovrappone al video.
 *
 * Usa lo STESSO `drawOverlays` dell'anteprima: se un giorno cambiasse il modo
 * di disegnare un contorno, cambierebbe in tutti e due i posti insieme.
 */
export const bakeOverlaysPng = async (
  overlays: TextOverlay[],
  frameWidth: number,
  frameHeight: number,
  time: number,
): Promise<Uint8Array | null> => {
  if (typeof document === "undefined") return null;
  const visibili = overlays.filter(
    (o) => o.text.trim() && overlayVisibleAt(o, time),
  );
  if (!visibili.length) return null;

  const canvas = document.createElement("canvas");
  canvas.width = frameWidth;
  canvas.height = frameHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawOverlays(ctx, visibili, frameWidth, frameHeight, time);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png"),
  );
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
};
