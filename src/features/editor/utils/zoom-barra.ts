// ─────────────────────────────────────────────────────────────────────────────
// LA MATEMATICA DELLA BARRA DI ZOOM (voce 298 — numero assegnato da ZCode —
// incarico 203): la barra stile Canva con la maniglia trascinabile e la
// percentuale accanto. PURA: niente fabric, niente React — la prova unitaria
// legge qui e la manipolazione del canvas sta nel chiamante.
//
// ── PERCHÉ LOGARITMICA ──
// I limiti sono quelli del pizzico (editor.tsx: 0,2–5). Con la scala
// z = ZOOM_MIN · (ZOOM_MAX/ZOOM_MIN)^t, la maniglia a METÀ (t = 0,5) cade su
// √(0,2·5) = 1: esattamente lo 100 %. Le passate del + e del − (5 % a passo,
// fermate a 1,0 in su) erano asimmetriche per costruzione; qui il centro è il
// centro. Il chiamante manda t ∈ [0, 1000] (il valore dell'input range) e
// legge la percentuale già arrotondata.
// ─────────────────────────────────────────────────────────────────────────────

export const ZOOM_MIN = 0.2;
export const ZOOM_MAX = 5;

// VOCE 309, tranche 2 (incarico 243): una tacca di Ctrl+rotella = ×1,1 come
// Canva (D1). Il trackpad manda delta piccoli con il controllo premuto e la
// curva esponenziale li rende continui.
export const PASSO_ROTELLA = 1.1;

/** t ∈ [0, 1] → zoom. Fuori scala si aggancia ai limiti. */
export const zoomDaPosizione = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return ZOOM_MIN * Math.pow(ZOOM_MAX / ZOOM_MIN, c);
};

/** zoom → t ∈ [0, 1]. Fuori scala si aggancia ai limiti. */
export const posizioneDaZoom = (z: number): number => {
  const c = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  return Math.log(c / ZOOM_MIN) / Math.log(ZOOM_MAX / ZOOM_MIN);
};

/** «20%» · «100%» · «500%» — arrotondata, come la mostra Canva. */
export const percentuale = (z: number): string => `${Math.round(z * 100)}%`;

/**
 * Imposta lo zoom tenendo il CENTRO della tela fermo (l'idioma di
 * `use-editor.ts`: `zoomToPoint` sul centro). Restituisce il valore
 * effettivo, dopo il clamp.
 */
export const zoomAlCentro = (
  canvas: {
    getCenter: () => { left: number; top: number };
    zoomToPoint: (punto: { x: number; y: number }, zoom: number) => void;
  },
  z: number,
): number => zoomAlPunto(canvas, { x: canvas.getCenter().left, y: canvas.getCenter().top }, z);

/**
 * Imposta lo zoom tenendo FERMO il punto dato (voce 309, tranche 2 —
 * incarico 243: la rotella con il controllo zomma attorno al puntatore).
 * Restituisce il valore effettivo, dopo il clamp.
 */
export const zoomAlPunto = (
  canvas: {
    zoomToPoint: (punto: { x: number; y: number }, zoom: number) => void;
  },
  punto: { x: number; y: number },
  z: number,
): number => {
  const valore = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  canvas.zoomToPoint(punto, valore);
  return valore;
};

/**
 * Lo zoom DOPO una tacca di rotella: moltiplica per `PASSO_ROTELLA` una volta
 * per cada centesimo di deltaY (una tacca = 100) e aggancia ai limiti.
 */
export const zoomDopoRotella = (z: number, deltaY: number): number => {
  const grezzo = z * Math.pow(PASSO_ROTELLA, -deltaY / 100);
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, grezzo));
};
