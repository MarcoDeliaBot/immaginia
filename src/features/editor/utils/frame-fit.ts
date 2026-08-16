// ─────────────────────────────────────────────────────────────────────────────
// CORNICI PORTA-FOTO: dove sta la foto dentro il contenitore (26/7, punto 4).
//
// Una cornice è un contenitore di forma qualunque; dentro ci va una foto che
// quasi mai ha le stesse proporzioni. Questo file decide, e solo questo: con
// che ingrandimento e con che spostamento la foto viene disegnata dentro.
//
// ── LA REGOLA CHE NON SI PUÒ VIOLARE ──
// **La foto copre sempre tutta la cornice.** Un buco bianco in un angolo non è
// un'opzione, è un difetto: chi lo vede pensa che il programma si sia rotto. Da
// qui discende tutto il resto — lo spostamento è limitato, l'ingrandimento ha
// un minimo, e il minimo si ricalcola quando la cornice cambia misura.
//
// ── PERCHÉ «PUNTO A FUOCO» E NON «SPOSTAMENTO» ──
// Si potrebbe salvare direttamente di quanti pixel la foto è spostata. Sarebbe
// sbagliato: al primo ridimensionamento della cornice quei pixel non vogliono
// più dire niente, e la foto scivola. Qui si salva **quale punto della foto sta
// al centro della cornice** (0–1 sui due lati) e l'ingrandimento assoluto. Da
// quei tre numeri lo spostamento si ricalcola sempre, e resta giusto qualunque
// cosa succeda alla cornice.
//
// ── LO STILE ADOBE, DETTO PRECISO ──
// Rimpicciolendo la cornice la foto **non** rimpicciolisce: la cornice taglia.
// È la differenza fra un contenitore e una gomma da tirare, ed è il motivo per
// cui si salva un ingrandimento assoluto invece di ricalcolare il «copri tutto»
// a ogni trascinamento della maniglia. L'unica eccezione è obbligata: se la
// cornice diventa più grande di quanto la foto riesca a coprire, l'ingrandimento
// sale al minimo indispensabile — altrimenti comparirebbe il buco.
// ─────────────────────────────────────────────────────────────────────────────

export interface Box {
  width: number;
  height: number;
}

/** Come sta la foto dentro la cornice. Sono i tre numeri che si salvano. */
export interface FramePlacement {
  /** Ingrandimento assoluto della foto (1 = pixel originali). */
  scale: number;
  /** Punto della foto che sta al centro della cornice, 0–1 in larghezza. */
  focusX: number;
  /** Lo stesso in altezza. */
  focusY: number;
}

/** Come la foto va disegnata: è ciò che finisce nel `patternTransform`. */
export interface FrameTransform {
  scale: number;
  tx: number;
  ty: number;
}

export const DEFAULT_PLACEMENT: FramePlacement = {
  scale: 1,
  focusX: 0.5,
  focusY: 0.5,
};

const clamp = (value: number, min: number, max: number): number =>
  // Se l'intervallo è degenere (min > max per gli arrotondamenti) vince il
  // minimo: meglio un pixel di foto in più fuori che un pixel di buco dentro.
  max <= min ? min : Math.max(min, Math.min(max, value));

const safe = (value: number, fallback: number): number =>
  Number.isFinite(value) && value > 0 ? value : fallback;

/**
 * L'ingrandimento più piccolo con cui la foto copre tutta la cornice.
 *
 * È il **massimo** dei due rapporti, non il minimo: col minimo la foto starebbe
 * tutta dentro lasciando due bande vuote, che è l'opposto di quello che serve.
 */
export const coverScale = (frame: Box, image: Box): number => {
  const iw = safe(image.width, 1);
  const ih = safe(image.height, 1);
  return Math.max(safe(frame.width, 1) / iw, safe(frame.height, 1) / ih);
};

/**
 * Riporta il punto a fuoco dentro i limiti in cui la foto copre la cornice.
 *
 * Con la foto ingrandita al minimo su un lato, l'intervallo si riduce a un
 * punto solo: su quel lato non ci si può spostare, ed è giusto così — ogni
 * spostamento scoprirebbe il bordo.
 */
export const clampFocus = (
  frame: Box,
  image: Box,
  placement: FramePlacement,
): FramePlacement => {
  const scale = Math.max(placement.scale, coverScale(frame, image));
  const shownX = safe(frame.width, 1) / (safe(image.width, 1) * scale);
  const shownY = safe(frame.height, 1) / (safe(image.height, 1) * scale);
  return {
    scale,
    focusX: clamp(placement.focusX, shownX / 2, 1 - shownX / 2),
    focusY: clamp(placement.focusY, shownY / 2, 1 - shownY / 2),
  };
};

/** Il primo inserimento: la foto copre la cornice ed è centrata. */
export const initialPlacement = (frame: Box, image: Box): FramePlacement =>
  clampFocus(frame, image, {
    scale: coverScale(frame, image),
    focusX: 0.5,
    focusY: 0.5,
  });

/** Dai tre numeri salvati allo spostamento in pixel da dare a Fabric. */
export const frameTransform = (
  frame: Box,
  image: Box,
  placement: FramePlacement,
): FrameTransform => {
  const fixed = clampFocus(frame, image, placement);
  const iw = safe(image.width, 1) * fixed.scale;
  const ih = safe(image.height, 1) * fixed.scale;
  return {
    scale: fixed.scale,
    tx: safe(frame.width, 1) / 2 - fixed.focusX * iw,
    ty: safe(frame.height, 1) / 2 - fixed.focusY * ih,
  };
};

/**
 * Trascinare la foto dentro la cornice.
 *
 * Gli spostamenti arrivano in pixel del foglio e vanno convertiti in frazioni
 * della foto, o un trascinamento su una foto enorme muoverebbe di niente e su
 * una piccola la farebbe schizzare via.
 */
export const panPlacement = (
  frame: Box,
  image: Box,
  placement: FramePlacement,
  dx: number,
  dy: number,
): FramePlacement => {
  const scale = Math.max(placement.scale, coverScale(frame, image));
  return clampFocus(frame, image, {
    scale,
    focusX: placement.focusX - dx / (safe(image.width, 1) * scale),
    focusY: placement.focusY - dy / (safe(image.height, 1) * scale),
  });
};

/**
 * Ingrandire o rimpicciolire la foto **dentro** la cornice.
 *
 * Il fattore è relativo al «copri tutto»: 1 significa esattamente coperta, 1.5
 * significa una volta e mezza. Così il cursore parte sempre da 1 e vuol dire la
 * stessa cosa su ogni foto, invece di essere un numero di pixel che dipende
 * dall'immagine.
 */
export const zoomPlacement = (
  frame: Box,
  image: Box,
  placement: FramePlacement,
  factor: number,
): FramePlacement =>
  clampFocus(frame, image, {
    ...placement,
    scale: coverScale(frame, image) * Math.max(1, factor),
  });

/** Il fattore da mostrare nel cursore: 1 = coperta esatta. */
export const zoomOf = (frame: Box, image: Box, placement: FramePlacement): number =>
  placement.scale / coverScale(frame, image);

/**
 * La cornice ha cambiato misura.
 *
 * L'ingrandimento resta **quello di prima**: rimpicciolendo la cornice la foto
 * non rimpicciolisce, viene tagliata. `clampFocus` alza il valore da sé nel
 * solo caso obbligato — cornice cresciuta oltre quanto la foto copre — e
 * riporta dentro il punto a fuoco, che dopo un taglio può essere finito fuori.
 */
export const refitPlacement = (
  frame: Box,
  image: Box,
  placement: FramePlacement,
): FramePlacement => clampFocus(frame, image, placement);

/** Che cosa e' successo a una foto appena caricata dentro una cornice. */
export type EsitoFotoNellaCornice =
  | { entra: false }
  | { entra: true; misura: Box; placement: FramePlacement };

/**
 * La foto appena caricata entra nella cornice, e con che posa?
 *
 * ⚠️ E' LA DECISIONE CHE `fillFrameWithImage` PRENDEVA E NON DICEVA A NESSUNO
 * (voce 95). Quella funzione tornava `true` subito dopo aver messo in coda il
 * caricamento, e davanti a un caricamento fallito il suo callback faceva un
 * `return` nudo: la cornice restava vuota e chi aveva cliccato leggeva «fatto».
 *
 * Sta qui, nel file puro, perche' e' l'unico pezzo di quella strada che si puo'
 * provare senza un browser: `fabric` non entra in questo file.
 *
 * ⚠️ SI GUARDANO ENTRAMBI I LATI. Il callback controllava solo `width`, ma
 * `paint()` rifiutava anche altezza zero e quel rifiuto non lo leggeva
 * nessuno: le guardie erano due e la risposta era una sola, il silenzio.
 */
export const fotoNellaCornice = (
  immagine: { width?: number | null; height?: number | null } | null | undefined,
  cornice: Box,
): EsitoFotoNellaCornice => {
  const width = immagine?.width ?? 0;
  const height = immagine?.height ?? 0;
  if (!width || !height) return { entra: false };
  const misura: Box = { width, height };
  return { entra: true, misura, placement: initialPlacement(cornice, misura) };
};
