// ─────────────────────────────────────────────────────────────────────────────
// IL SEGNAPOSTO «QUI VA UNA FOTO» NELLE CORNICI VUOTE (voce 187, rifatta 24/8).
//
// La prima versione riempiva la cornice vuota di grigio piatto. Marco: «deve
// esserci una specie di onda come da foto e come da convenzione mondiale di
// questo servizio. NON DEVE ESSERE GRIGIO». La convenzione è il pittogramma
// universale dell'immagine: un riquadro, un sole, un profilo di collina.
//
// Si disegna su un CANVAS (non su un'immagine SVG caricata): fabric, per gli
// SVG via data-URL, appende l'immagine a un contenitore da 1px e con il
// max-width del CSS la si ritrova larga 1 pixel — il motivo nasceva rotto e
// copriva un angolo della cornice. Il canvas invece ha le misure vere, è
// sincrono e non passa dal DOM. Il motivo si applica con lo stesso meccanismo
// delle foto vere (Pattern no-repeat + patternTransform), così il segnaposto
// eredita gratis tutto quello che le foto già sanno fare: viene sostituito
// dalla foto quando arriva, e si ridisegna alla misura giusta quando la
// cornice viene ridimensionata (`bakeFrameResize` lo chiama di nuovo).
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { frameTransform, initialPlacement, type Box } from "./frame-fit";

/** Il fondo del segnaposto: crema caldo, non grigio — dichiara «contenitore»
    e sta lontano dai grigi neutri del canvas (le prove e2e lo contano). */
export const SEGNAPOSTO_SFONDO = "#f5efe6";
/** Le linee del pittogramma: grigio-talpa, leggibile su qualunque foglio. */
export const SEGNAPOSTO_INCHIOSTRO = "#b8b1a8";

type CorniceConSegnaposto = fabric.Object & { framePlaceholder?: boolean };

/** La cornice sta mostrando il segnaposto (e non una foto)? */
export const haSegnaposto = (o: fabric.Object | null | undefined): boolean =>
  Boolean((o as CorniceConSegnaposto | null | undefined)?.framePlaceholder);

/** Sopra questa misura il canvas viene fatto più piccolo e poi ingrandito:
    un pittogramma non perde niente, la memoria sì. */
const MAX_LATO_RASTER = 1200;

/** Il pittogramma universale: riquadro, sole, collina — come da foto. */
const disegnaSegnaposto = (w: number, h: number): HTMLCanvasElement => {
  const tela = fabric.util.createCanvasElement();
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d");
  if (!ctx) return tela;

  ctx.fillStyle = SEGNAPOSTO_SFONDO;
  ctx.fillRect(0, 0, w, h);

  // Il pittogramma occupa metà del lato corto, centrato: la convenzione.
  const lato = Math.max(24, Math.round(Math.min(w, h) * 0.5));
  const x0 = Math.round((w - lato) / 2);
  const y0 = Math.round((h - lato) / 2);
  const spessore = Math.max(2, lato / 24);
  const raggio = Math.max(2, lato / 12);

  ctx.strokeStyle = SEGNAPOSTO_INCHIOSTRO;
  ctx.fillStyle = SEGNAPOSTO_INCHIOSTRO;
  ctx.lineWidth = spessore;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Il riquadro, arrotondato a mano: arcTo, che non chiede la versione del browser.
  ctx.beginPath();
  ctx.moveTo(x0 + raggio, y0);
  ctx.arcTo(x0 + lato, y0, x0 + lato, y0 + lato, raggio);
  ctx.arcTo(x0 + lato, y0 + lato, x0, y0 + lato, raggio);
  ctx.arcTo(x0, y0 + lato, x0, y0, raggio);
  ctx.arcTo(x0, y0, x0 + lato, y0, raggio);
  ctx.closePath();
  ctx.stroke();

  // Il sole, in alto a sinistra.
  ctx.beginPath();
  ctx.arc(x0 + lato * 0.3, y0 + lato * 0.3, lato * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // L'onda di collina: sale, ha il picco a destra e scende — come da foto.
  ctx.beginPath();
  ctx.moveTo(x0 + lato * 0.12, y0 + lato * 0.74);
  ctx.lineTo(x0 + lato * 0.4, y0 + lato * 0.44);
  ctx.lineTo(x0 + lato * 0.58, y0 + lato * 0.6);
  ctx.lineTo(x0 + lato * 0.76, y0 + lato * 0.4);
  ctx.lineTo(x0 + lato * 0.88, y0 + lato * 0.6);
  ctx.stroke();

  return tela;
};

/**
 * Mette il segnaposto nella cornice (vuota). Il disegno è sincrono: `done`
 * scatta subito, e resta nella firma perché chi chiama ci appoggia il
 * ridisegno e il salvataggio, come per le foto.
 */
export const mettiSegnapostoFoto = (
  frame: fabric.Object,
  done?: () => void,
): void => {
  const box: Box = { width: frame.width ?? 1, height: frame.height ?? 1 };
  const scalaRaster = Math.min(
    1,
    MAX_LATO_RASTER / Math.max(box.width, box.height),
  );
  const size: Box = {
    width: Math.max(1, Math.round(box.width * scalaRaster)),
    height: Math.max(1, Math.round(box.height * scalaRaster)),
  };
  const { scale, tx, ty } = frameTransform(box, size, initialPlacement(box, size));
  frame.set({
    fill: new fabric.Pattern({
      // i tipi di fabric 5 non dichiarano il canvas come sorgente, ma il
      // disegno lo accetta: e' la via sincrona, senza il DOM di mezzo.
      source: disegnaSegnaposto(size.width, size.height) as unknown as HTMLImageElement,
      repeat: "no-repeat",
      patternTransform: [scale, 0, 0, scale, tx, ty],
    }) as unknown as string,
    dirty: true,
  });
  (frame as CorniceConSegnaposto).framePlaceholder = true;
  done?.();
};

/** La foto è arrivata: il segnaposto non ha più ragione di tornare. */
export const togliSegnaposto = (frame: fabric.Object): void => {
  delete (frame as CorniceConSegnaposto).framePlaceholder;
};
