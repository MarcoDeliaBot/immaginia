// ─────────────────────────────────────────────────────────────────────────────
// IL SEGNAPOSTO «QUI VA UNA FOTO» NELLE CORNICI VUOTE (voce 187, rifatta 24/8).
//
// La prima versione riempiva la cornice vuota di grigio piatto. Marco: «deve
// esserci una specie di onda come da foto e come da convenzione mondiale di
// questo servizio. NON DEVE ESSERE GRIGIO». La convenzione è il pittogramma
// universale dell'immagine: un riquadro, un sole, un profilo di collina.
//
// Si disegna come SVG alla misura ESATTA della cornice e si applica con lo
// stesso meccanismo delle foto vere (Pattern no-repeat + patternTransform), così
// il segnaposto eredita gratis tutto quello che le foto già sanno fare: viene
// sostituito dalla foto quando arriva, e si ridisegna alla misura giusta quando
// la cornice viene ridimensionata (`bakeFrameResize` lo chiama di nuovo).
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { frameTransform, initialPlacement, type Box } from "./frame-fit";

/** Il fondo del segnaposto: caldissimo, non grigio — dichiara «contenitore». */
export const SEGNAPOSTO_SFONDO = "#f7f6f3";
/** Le linee del pittogramma: grigio-talpa, leggibile su qualunque foglio. */
export const SEGNAPOSTO_INCHIOSTRO = "#b8b1a8";

type CorniceConSegnaposto = fabric.Object & { framePlaceholder?: boolean };

/** La cornice sta mostrando il segnaposto (e non una foto)? */
export const haSegnaposto = (o: fabric.Object | null | undefined): boolean =>
  Boolean((o as CorniceConSegnaposto | null | undefined)?.framePlaceholder);

/** Sopra questa misura l'SVG viene rasterizzato più piccolo e poi ingrandito:
    un pittogramma vettoriale non perde niente, la memoria sì. */
const MAX_LATO_RASTER = 1200;

const svgSegnaposto = (w: number, h: number): string => {
  // Il pittogramma occupa metà del lato corto, centrato: la convenzione.
  const lato = Math.max(24, Math.round(Math.min(w, h) * 0.5));
  const x0 = Math.round((w - lato) / 2);
  const y0 = Math.round((h - lato) / 2);
  const spessore = Math.max(2, lato / 24);
  const raggio = Math.max(2, lato / 12);
  const rSole = lato * 0.10;
  const soleX = x0 + lato * 0.30;
  const soleY = y0 + lato * 0.30;
  // La collina: un'onda che sale, ha il picco a destra e scende — come da foto.
  const collina =
    `M ${x0 + lato * 0.12} ${y0 + lato * 0.74} ` +
    `L ${x0 + lato * 0.40} ${y0 + lato * 0.44} ` +
    `L ${x0 + lato * 0.58} ${y0 + lato * 0.60} ` +
    `L ${x0 + lato * 0.76} ${y0 + lato * 0.40} ` +
    `L ${lato * 0.88 + x0} ${y0 + lato * 0.60}`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<rect width="${w}" height="${h}" fill="${SEGNAPOSTO_SFONDO}"/>` +
    `<rect x="${x0}" y="${y0}" width="${lato}" height="${lato}" rx="${raggio}" ` +
    `fill="none" stroke="${SEGNAPOSTO_INCHIOSTRO}" stroke-width="${spessore}"/>` +
    `<circle cx="${soleX}" cy="${soleY}" r="${rSole}" fill="${SEGNAPOSTO_INCHIOSTRO}"/>` +
    `<path d="${collina}" fill="none" stroke="${SEGNAPOSTO_INCHIOSTRO}" ` +
    `stroke-width="${spessore}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

/**
 * Mette il segnaposto nella cornice (vuota). Asincrono come il caricamento di
 * una foto: `done` scatta quando il motivo è dipinto, così chi deve salvare o
 * ridisegnare lo fa DOPO, con il fill giusto nel progetto.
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
  const w = Math.max(1, Math.round(box.width * scalaRaster));
  const h = Math.max(1, Math.round(box.height * scalaRaster));
  fabric.util.loadImage(
    svgSegnaposto(w, h),
    (image: HTMLImageElement | null) => {
      if (image?.width && image.height) {
        const size: Box = { width: image.width, height: image.height };
        const { scale, tx, ty } = frameTransform(box, size, initialPlacement(box, size));
        frame.set({
          fill: new fabric.Pattern({
            source: image,
            repeat: "no-repeat",
            patternTransform: [scale, 0, 0, scale, tx, ty],
          }) as unknown as string,
          dirty: true,
        });
        (frame as CorniceConSegnaposto).framePlaceholder = true;
      }
      done?.();
    },
    null,
    "anonymous",
  );
};

/** La foto è arrivata: il segnaposto non ha più ragione di tornare. */
export const togliSegnaposto = (frame: fabric.Object): void => {
  delete (frame as CorniceConSegnaposto).framePlaceholder;
};
