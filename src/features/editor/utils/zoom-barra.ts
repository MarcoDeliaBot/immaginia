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
): number => {
  const valore = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  const centro = canvas.getCenter();
  canvas.zoomToPoint({ x: centro.left, y: centro.top }, valore);
  return valore;
};
