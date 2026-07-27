// ─────────────────────────────────────────────────────────────────────────────
// DOVE FINISCE UN TESTO, IN NUMERI (28/7).
//
// ── PERCHÉ È UN FILE A PARTE ──
// Il requisito di Marco è che la posizione di un testo «corrisponda ESATTAMENTE
// nell'anteprima e nell'esportazione». Finché il calcolo di quella posizione
// vive dentro una funzione che disegna su `<canvas>`, non esiste modo di
// provarlo: il canvas non c'è in un test unitario, e l'unica verifica possibile
// diventa guardare due immagini e dire che sembrano uguali.
//
// Qui il calcolo è puro: entra la geometria del fotogramma e l'oggetto testo,
// esce dove va ogni riga. Anteprima ed esportazione chiamano QUESTA funzione —
// non due copie che col tempo divergono — e un test può misurare i pixel.
//
// È lo stesso principio del renderer di OpenCut Classic (MIT), dove
// `scene-builder` costruisce la scena una volta sola e preview ed export la
// disegnano entrambi: la parità non è una promessa scritta nei commenti, è una
// conseguenza di avere un solo posto che decide.
// ─────────────────────────────────────────────────────────────────────────────

import { TEXT_ANIM_DUR, type TextOverlay } from "./types";

/** Misura la larghezza di una riga. Iniettata: in test non c'è il canvas. */
export type MeasureText = (text: string, fontPx: number, weight: number, family: string) => number;

export interface TextLine {
  text: string;
  /** Coordinate in PIXEL del fotogramma, già pronte per `fillText`. */
  x: number;
  y: number;
  width: number;
}

export interface TextLayout {
  lines: TextLine[];
  fontPx: number;
  /** Riquadro complessivo in pixel: serve per lo sfondo e per il riquadro di selezione. */
  box: { x: number; y: number; width: number; height: number };
  /** Opacità effettiva a questo istante (comprende l'animazione). */
  alpha: number;
  /** Scostamento verticale dell'animazione, in pixel. */
  offsetY: number;
  /** Fattore di scala dell'animazione. */
  scale: number;
}

/** Va a capo rispettando la larghezza massima, come farebbe un editor vero. */
export const wrapLines = (
  text: string,
  maxWidthPx: number,
  fontPx: number,
  weight: number,
  family: string,
  measure: MeasureText,
): string[] => {
  const out: string[] = [];
  // Gli a-capo scritti dall'utente si rispettano: se ha premuto invio, voleva
  // una riga nuova, e riflowarla sarebbe ignorare quello che ha chiesto.
  for (const paragrafo of text.split("\n")) {
    const parole = paragrafo.split(/\s+/).filter(Boolean);
    if (!parole.length) {
      out.push("");
      continue;
    }
    let riga = "";
    for (const parola of parole) {
      const prova = riga ? riga + " " + parola : parola;
      if (riga && measure(prova, fontPx, weight, family) > maxWidthPx) {
        out.push(riga);
        riga = parola;
      } else {
        riga = prova;
      }
    }
    if (riga) out.push(riga);
  }
  return out.length ? out : [""];
};

/**
 * Quanto è "presente" un testo in questo istante: 0 prima di comparire, 1 a
 * regime, e le rampe di ingresso e uscita.
 *
 * Torna anche scostamento e scala, perché un'animazione che agisce solo
 * sull'opacità si vede poco: «rise» fa salire il testo, «pop» lo fa crescere.
 */
export const animationAt = (
  overlay: TextOverlay,
  time: number,
  frameHeight: number,
): { alpha: number; offsetY: number; scale: number } => {
  const fermo = { alpha: overlay.opacity, offsetY: 0, scale: 1 };
  if (overlay.animation === "none") return fermo;

  const durata = Math.max(0.001, overlay.end - overlay.start);
  // Su una comparsa brevissima l'animazione non può durare più di metà della
  // vita del testo, o entrata e uscita si accavallerebbero.
  const rampa = Math.min(TEXT_ANIM_DUR, durata / 2);
  const dallInizio = time - overlay.start;
  const allaFine = overlay.end - time;

  let t = 1;
  let inIngresso = false;
  if (dallInizio < rampa) {
    t = Math.max(0, dallInizio / rampa);
    inIngresso = true;
  } else if (allaFine < rampa) {
    t = Math.max(0, allaFine / rampa);
  }
  if (t >= 1) return fermo;

  // Attenuazione: un'animazione lineare si riconosce come "fatta col computer".
  const morbido = 1 - Math.pow(1 - t, 3);
  if (overlay.animation === "fade") {
    return { alpha: overlay.opacity * morbido, offsetY: 0, scale: 1 };
  }
  if (overlay.animation === "rise") {
    // Sale entrando, scende uscendo: il movimento segue la direzione del tempo.
    const verso = inIngresso ? 1 : -1;
    return {
      alpha: overlay.opacity * morbido,
      offsetY: verso * (1 - morbido) * frameHeight * 0.05,
      scale: 1,
    };
  }
  // pop
  return {
    alpha: overlay.opacity * morbido,
    offsetY: 0,
    scale: 0.86 + 0.14 * morbido,
  };
};

/**
 * Calcola dove va disegnato ogni pezzo del testo, in pixel del fotogramma.
 *
 * `frameWidth`/`frameHeight` sono le dimensioni VERE del fotogramma finale, non
 * quelle del riquadro di anteprima sullo schermo: l'anteprima disegna su un
 * canvas della stessa proporzione e poi scala. È il motivo per cui lo stesso
 * calcolo vale per l'export a 1920×1080 e per l'anteprima a 640×360.
 */
export const layoutText = (
  overlay: TextOverlay,
  frameWidth: number,
  frameHeight: number,
  time: number,
  measure: MeasureText,
): TextLayout => {
  const fontPx = Math.max(1, overlay.fontSize * frameHeight);
  const maxWidthPx = Math.max(1, overlay.maxWidth * frameWidth);
  const righe = wrapLines(
    overlay.text,
    maxWidthPx,
    fontPx,
    overlay.fontWeight,
    overlay.fontFamily,
    measure,
  );

  const interlinea = fontPx * 1.22;
  const altezzaTotale = righe.length * interlinea;
  const larghezze = righe.map((r) =>
    measure(r, fontPx, overlay.fontWeight, overlay.fontFamily),
  );
  const larghezzaMax = Math.max(0, ...larghezze);

  const anim = animationAt(overlay, time, frameHeight);

  // Il punto di ancoraggio è la posizione normalizzata. Il blocco di testo è
  // centrato VERTICALMENTE su quel punto: così un testo con due righe non
  // scivola verso il basso rispetto a uno con una riga sola, che è il difetto
  // che si nota subito quando si cambia la scritta.
  const ancoraX = overlay.x * frameWidth;
  const ancoraY = overlay.y * frameHeight + anim.offsetY;

  const lines: TextLine[] = righe.map((testo, i) => {
    const larghezza = larghezze[i];
    let x = ancoraX;
    if (overlay.align === "left") x = ancoraX - larghezzaMax / 2;
    else if (overlay.align === "right") x = ancoraX + larghezzaMax / 2;
    return {
      text: testo,
      x,
      // baseline della riga i-esima
      y: ancoraY - altezzaTotale / 2 + interlinea * (i + 0.5),
      width: larghezza,
    };
  });

  return {
    lines,
    fontPx,
    box: {
      x: ancoraX - larghezzaMax / 2,
      y: ancoraY - altezzaTotale / 2,
      width: larghezzaMax,
      height: altezzaTotale,
    },
    alpha: anim.alpha,
    offsetY: anim.offsetY,
    scale: anim.scale,
  };
};

/** Il testo è visibile in questo istante del montaggio? */
export const overlayVisibleAt = (overlay: TextOverlay, time: number): boolean =>
  time >= overlay.start && time <= overlay.end;

/**
 * Il punto (in frazioni) è dentro il riquadro del testo?
 * Serve per capire quale testo si sta afferrando col mouse.
 */
export const hitTest = (
  layout: TextLayout,
  frameWidth: number,
  frameHeight: number,
  px: number,
  py: number,
): boolean => {
  // Un margine di tolleranza: afferrare un testo sottile richiederebbe
  // altrimenti una precisione che col mouse non si ha.
  const margine = Math.max(8, layout.fontPx * 0.3);
  const { box } = layout;
  return (
    px >= box.x - margine &&
    px <= box.x + Math.max(box.width, layout.fontPx) + margine &&
    py >= box.y - margine &&
    py <= box.y + box.height + margine &&
    px <= frameWidth + margine &&
    py <= frameHeight + margine
  );
};
