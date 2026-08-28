// ─────────────────────────────────────────────────────────────────────────────
// IL SEGNAPOSTO «QUI VA UNA FOTO» NELLE CORNICI VUOTE.
//
// Storia: v31 il grigio piatto → 24/8 il pittogramma universale (riquadro,
// sole, collina) su fondo crema, dopo il «NON DEVE ESSERE GRIGIO» di Marco.
// 28/8 (voce 243): il capitolato «Card Elegant» di Marco cambia il disegno —
// fondo azzurrino quasi bianco con luce radiale, pittogramma proprietario
// «foto + plus» (due card sovrapposte, paesaggio, bottone circolare, sparkle),
// tre densità per misura della cornice e testi di invito. I colori sono quelli
// del capitolato (`docs/capitolati/voce-243-cornici-empty-state/`).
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
//
// Lo specchio nei pannelli (`segnaposto-svg.tsx`, voce 187) usa le STESSE
// costanti: se vale in un posto solo è peggio di non averlo.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { frameTransform, initialPlacement, type Box } from "./frame-fit";

// ── LA PALETTE DEL CAPITOLATO (voce 243) — azzurro polveroso, niente grigi ──
/** Fondo in alto alla sfumatura: quasi bianco, freddo. */
export const SEGNAPOSTO_SFONDO_ALTO = "#F7FBFF";
/** Fondo in basso: l'azzurro leggermente più pieno. */
export const SEGNAPOSTO_SFONDO_BASSO = "#EEF5FF";
/** Il fondo «piatto» di ripiego (anteprime e primi istanti): metà sfumatura. */
export const SEGNAPOSTO_SFONDO = "#F3F9FF";
/** Il bordo tratteggiato della cornice vuota. */
export const SEGNAPOSTO_BORDO = "#8CB8F5";
/** L'inchiostro del pittogramma: azzurro medio, leggibile sul quasi-bianco. */
export const SEGNAPOSTO_INCHIOSTRO = "#7DA8EE";
/** Il testo forte dell'invito (titolo): navy profondo, mai nero puro. */
export const SEGNAPOSTO_TESTO_FORTE = "#173A78";
/** Il testo secondario dell'invito. */
export const SEGNAPOSTO_TESTO_MUTO = "#667399";
/** Il riempimento pallido dell'illustrazione. */
export const SEGNAPOSTO_RIPIENO = "#DCEAFE";
/** Il «+» del pulsante circolare: il blu della funzione «aggiungi immagine»
    (il viola resta il colore di selezione, non tocca questa funzione). */
export const SEGNAPOSTO_PIU = "#3972CB";
/** Le stelle filanti attorno al gruppo. */
export const SEGNAPOSTO_STELLA = "#A9C9FA";

type CorniceConSegnaposto = fabric.Object & { framePlaceholder?: boolean };

/** La cornice sta mostrando il segnaposto (e non una foto)? */
export const haSegnaposto = (o: fabric.Object | null | undefined): boolean =>
  Boolean((o as CorniceConSegnaposto | null | undefined)?.framePlaceholder);

/** Sopra questa misura il canvas viene fatto più piccolo e poi ingrandito:
    un pittogramma non perde niente, la memoria sì. */
const MAX_LATO_RASTER = 1200;

/** Le tre densità del capitolato, decise dalla MISURA della cornice
    (non dal viewport): large ≥320×300, medium 180–319 o 160–299, compact il
    resto. La scelta torna dentro il disegno come scala e quantità di testo. */
type Densita = "large" | "medium" | "compact";

const densitaDi = (w: number, h: number): Densita => {
  if (w >= 320 && h >= 300) return "large";
  if (w >= 180 || h >= 160) return "medium";
  return "compact";
};

/** Che cosa scrivere dentro la cornice, nella lingua dell'editor.
    Niente qui: le stringhe arrivano da chi chiama (che ha il dizionario). */
export interface TestiSegnaposto {
  titolo?: string;
  sotto?: string;
  clicca?: string;
}

/** Il pittogramma «foto + plus»: due card sovrapposte, paesaggio, più, sparkle. */
const disegnaSegnaposto = (w: number, h: number, testi?: TestiSegnaposto): HTMLCanvasElement => {
  const tela = fabric.util.createCanvasElement();
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d");
  if (!ctx) return tela;

  // ── IL FONDO: azzurrino quasi bianco, con la luce radiale in alto — aria,
  //    non un gradiente che si noti (capitolato §3).
  const sfondo = ctx.createLinearGradient(0, 0, 0, h);
  sfondo.addColorStop(0, SEGNAPOSTO_SFONDO_ALTO);
  sfondo.addColorStop(1, SEGNAPOSTO_SFONDO_BASSO);
  ctx.fillStyle = sfondo;
  ctx.fillRect(0, 0, w, h);
  const luce = ctx.createRadialGradient(
    w / 2, h * 0.38, 0, w / 2, h * 0.38, Math.max(w, h) * 0.5,
  );
  luce.addColorStop(0, "rgba(255,255,255,.72)");
  luce.addColorStop(0.46, "rgba(255,255,255,0)");
  ctx.fillStyle = luce;
  ctx.fillRect(0, 0, w, h);

  const densita = densitaDi(w, h);

  // ── IL PITTOGRAMMA, scalato sulla cornice ─────────────────────────────────
  // Large: metà del lato corto. Medium: l'80%. Compact: riempie di più e resta
  // solo — il capitolato toglie il testo dove non c'è spazio per leggerlo.
  const base =
    densita === "large"
      ? Math.min(w, h) * 0.42
      : densita === "medium"
        ? Math.min(w, h) * 0.34
        : Math.min(w, h) * 0.55;
  const lato = Math.max(56, Math.min(base, w * 0.72, h * 0.62));
  const gruppoW = lato;
  const gruppoH = lato * 0.875; // il rapporto del pittogramma (160×140)
  const centroX = w / 2;
  const centroY =
    testi && densita !== "compact"
      ? h * (densita === "large" ? 0.44 : 0.46)
      : h * 0.5;
  const x0 = centroX - gruppoW / 2;
  const y0 = centroY - gruppoH / 2;

  ctx.save();
  ctx.translate(x0, y0);

  // La card dietro: ruotata, più pallida, un segno grafico e non un foglio.
  ctx.save();
  ctx.translate(gruppoW * 0.46, gruppoH * 0.34);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.strokeStyle = "#B7D2FA";
  ctx.lineWidth = Math.max(1.5, lato / 60);
  const dW = gruppoW * 0.52;
  const dH = gruppoH * 0.62;
  arrotondato(ctx, -dW / 2, -dH / 2, dW, dH, dW * 0.16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // La card davanti: bianca, con il paesaggio dentro.
  ctx.save();
  ctx.translate(gruppoW * 0.44, gruppoH * 0.46);
  ctx.rotate((1 * Math.PI) / 180);
  const fW = gruppoW * 0.58;
  const fH = gruppoH * 0.7;
  ctx.shadowColor = "rgba(53,92,150,.10)";
  ctx.shadowBlur = lato / 14;
  ctx.shadowOffsetY = lato / 40;
  ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.strokeStyle = "#7EA9EF";
  ctx.lineWidth = Math.max(1.5, lato / 55);
  arrotondato(ctx, -fW / 2, -fH / 2, fW, fH, fW * 0.14);
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = "transparent";
  // Il paesaggio: sole e due colline morbide, azzurro-lilla, senza dettagli.
  const paesaggio = ctx.createLinearGradient(0, -fH * 0.28, 0, fH * 0.3);
  paesaggio.addColorStop(0, "#E4EEFF");
  paesaggio.addColorStop(1, "#DCEAFE");
  ctx.fillStyle = paesaggio;
  arrotondato(ctx, -fW * 0.36, -fH * 0.3, fW * 0.72, fH * 0.6, fW * 0.08);
  ctx.fill();
  ctx.fillStyle = SEGNAPOSTO_STELLA;
  ctx.beginPath();
  ctx.arc(-fW * 0.16, -fH * 0.14, fW * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#B9D4FC";
  ctx.beginPath();
  ctx.moveTo(-fW * 0.34, fH * 0.26);
  ctx.quadraticCurveTo(-fW * 0.1, -fH * 0.02, fW * 0.06, fH * 0.16);
  ctx.lineTo(fW * 0.34, fH * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Il bottone «+»: il punto esatto in cui l'occhio capisce che si aggiunge.
  ctx.save();
  ctx.translate(gruppoW * 0.72, gruppoH * 0.72);
  const piu = lato * 0.16;
  ctx.fillStyle = "#F7FBFF";
  ctx.strokeStyle = "#B7D2FA";
  ctx.lineWidth = Math.max(1.5, lato / 60);
  ctx.shadowColor = "rgba(57,114,203,.18)";
  ctx.shadowBlur = lato / 10;
  ctx.beginPath();
  ctx.arc(0, 0, piu, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = SEGNAPOSTO_PIU;
  ctx.lineWidth = Math.max(2, lato / 34);
  ctx.beginPath();
  ctx.moveTo(-piu * 0.45, 0);
  ctx.lineTo(piu * 0.45, 0);
  ctx.moveTo(0, -piu * 0.45);
  ctx.lineTo(0, piu * 0.45);
  ctx.stroke();
  ctx.restore();

  // Le sparkle: tre, asimmetriche, discrete.
  ctx.fillStyle = SEGNAPOSTO_STELLA;
  stellaQuattroPunti(ctx, x0 + gruppoW * 1.02, y0 + gruppoH * 0.12, lato * 0.05, 0.8);
  stellaQuattroPunti(ctx, x0 - lato * 0.02, y0 + gruppoH * 0.52, lato * 0.035, 0.65);
  stellaQuattroPunti(ctx, x0 + gruppoW * 0.9, y0 - gruppoH * 0.02, lato * 0.03, 0.55);
  ctx.restore();

  // ── I TESTI DELL'INVITO, dove c'è spazio per leggerli ────────────────────
  const famiglia = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  if (testi && densita !== "compact") {
    ctx.textAlign = "center";
    if (densita === "large" && testi.titolo) {
      const corpo = Math.max(13, Math.min(lato * 0.115, 40));
      ctx.fillStyle = SEGNAPOSTO_TESTO_FORTE;
      ctx.font = `600 ${corpo}px ${famiglia}`;
      ctx.fillText(testi.titolo, w / 2, y0 + gruppoH + corpo * 1.9);
      if (testi.sotto) {
        ctx.fillStyle = SEGNAPOSTO_TESTO_MUTO;
        ctx.font = `400 ${corpo * 0.78}px ${famiglia}`;
        ctx.fillText(testi.sotto, w / 2, y0 + gruppoH + corpo * 3.4);
      }
    } else if (testi.clicca) {
      const corpo = Math.max(12, Math.min(lato * 0.09, 30));
      ctx.fillStyle = SEGNAPOSTO_TESTO_MUTO;
      ctx.font = `500 ${corpo}px ${famiglia}`;
      ctx.fillText(testi.clicca, w / 2, y0 + gruppoH + corpo * 2.2);
    }
  }

  return tela;
};

/** Rettangolo arrotondato con arcTo: senza dipendere da roundRect (vecchi browser). */
const arrotondato = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** La stella a quattro punti dei capitolati: rombi morbidi, mai pixel. */
const stellaQuattroPunti = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  opacita: number,
): void => {
  ctx.save();
  ctx.globalAlpha = opacita;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

/**
 * Mette il segnaposto nella cornice (vuota) — e il bordo tratteggiato con lui.
 * Il disegno è sincrono: `done` scatta subito, e resta nella firma perché chi
 * chiama ci appoggia il ridisegno e il salvataggio, come per le foto.
 */
export const mettiSegnapostoFoto = (
  frame: fabric.Object,
  done?: () => void,
  testi?: TestiSegnaposto,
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
      source: disegnaSegnaposto(size.width, size.height, testi) as unknown as HTMLImageElement,
      repeat: "no-repeat",
      patternTransform: [scale, 0, 0, scale, tx, ty],
    }) as unknown as string,
    // VOCE 243: il bordo tratteggiato dice «cornice vuota» seguendo la sagoma
    // (stella, cuore, cerchio: qualunque forma) e sparisce con la foto.
    stroke: SEGNAPOSTO_BORDO,
    strokeDashArray: [7, 6],
    strokeLineCap: "round",
    strokeWidth: 1.5,
    strokeUniform: true,
    dirty: true,
  });
  (frame as CorniceConSegnaposto).framePlaceholder = true;
  done?.();
};

/** La foto è arrivata: il segnaposto — disegno e bordo — non ha più ragione. */
export const togliSegnaposto = (frame: fabric.Object): void => {
  frame.set({ stroke: undefined, strokeDashArray: undefined });
  delete (frame as CorniceConSegnaposto).framePlaceholder;
};
