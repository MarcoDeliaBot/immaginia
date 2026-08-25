// ─────────────────────────────────────────────────────────────────────────────
// IL RIQUADRO CHE SI ACCENDE MENTRE TRASCINI (voce 224, 25/8).
//
// Marco: trascinando una foto nel collage non si vede in quale riquadro
// andra'. Il segnale e' un velo DOM sopra la cella di destinazione — non uno
// stato sugli oggetti Fabric, e la ragione va detta: il sondaggio della
// collaborazione fotografa il canvas a ogni giro (voce 134), quindi un bordo
// «temporaneo» scritto sull'oggetto viaggerebbe come gesto vero verso i
// collaboratori, e finirebbe pure nella cronologia di Annulla.
//
// Qui c'e' solo la GEOMETRIA, pura: dal riquadro assoluto della cella
// (`getBoundingRect(true, true)`, che ignora lo zoom) alle coordinate CSS
// dell'elemento canvas, passando per la viewportTransform. Si prova senza un
// browser; gli offset del DOM li aggiunge il componente, che il DOM ce l'ha.
// ─────────────────────────────────────────────────────────────────────────────

export interface RettangoloSchermo {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Porta un riquadro dal piano del foglio a quello dello schermo applicando la
 * viewportTransform di Fabric (`[zoomX, 0, 0, zoomY, panX, panY]`). Una
 * trasformazione assente vale identita': e' il canvas appena nato.
 */
export const rettangoloSulloSchermo = (
  riquadro: RettangoloSchermo,
  vt: readonly number[] | null | undefined,
): RettangoloSchermo => {
  const zx = vt?.[0] ?? 1;
  const zy = vt?.[3] ?? 1;
  return {
    left: riquadro.left * zx + (vt?.[4] ?? 0),
    top: riquadro.top * zy + (vt?.[5] ?? 0),
    width: riquadro.width * zx,
    height: riquadro.height * zy,
  };
};

/** Due riquadri uguali al pixel: evita di ridipingere il velo per niente. */
export const stessoRettangolo = (
  a: RettangoloSchermo | null,
  b: RettangoloSchermo | null,
): boolean => {
  if (!a || !b) return a === b;
  return (
    Math.round(a.left) === Math.round(b.left) &&
    Math.round(a.top) === Math.round(b.top) &&
    Math.round(a.width) === Math.round(b.width) &&
    Math.round(a.height) === Math.round(b.height)
  );
};
