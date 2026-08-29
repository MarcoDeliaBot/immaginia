// ─────────────────────────────────────────────────────────────────────────────
// LA GEOMETRIA DEL GRUPPO CORNICI (voce 169, 30/8)
//
// Una foto sotto un gruppo di cornici: la foto copre il bounding box del
// gruppo (cover fit) e si vede attraverso i buchi delle cornici. La funzione
// è PURA e provata senza canvas: prende le misure, torna la posizione.
// ─────────────────────────────────────────────────────────────────────────────

export interface Bordo {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Cover fit: la foto copre tutto il gruppo, mantenendo le proporzioni.
 * Il centro della foto coincide col centro del gruppo.
 * `fotoW`/`fotoH` sono le misure NATURALI dell'immagine (non scalate).
 */
export const copreGruppo = (
  gruppo: { left: number; top: number; width: number; height: number },
  fotoW: number,
  fotoH: number,
): Bordo => {
  if (fotoW <= 0 || fotoH <= 0 || gruppo.width <= 0 || gruppo.height <= 0) {
    return { left: gruppo.left, top: gruppo.top, width: 0, height: 0 };
  }
  const scala = Math.max(gruppo.width / fotoW, gruppo.height / fotoH);
  const w = fotoW * scala;
  const h = fotoH * scala;
  return {
    left: gruppo.left - (w - gruppo.width) / 2,
    top: gruppo.top - (h - gruppo.height) / 2,
    width: w,
    height: h,
  };
};

/**
 * Vincola la posizione di una foto entro i confini del gruppo.
 * La foto può muoversi ma non uscire dal bounding box del gruppo —
 * se la foto è più grande del gruppo, può scorrere; se è più piccola, è centrata.
 */
export const vincolaNelGruppo = (
  foto: Bordo,
  gruppo: Bordo,
): { left: number; top: number } => {
  const minX = gruppo.left - (foto.width - gruppo.width);
  const maxX = gruppo.left;
  const minY = gruppo.top - (foto.height - gruppo.height);
  const maxY = gruppo.top;
  return {
    left: Math.max(minX, Math.min(maxX, foto.left)),
    top: Math.max(minY, Math.min(maxY, foto.top)),
  };
};

/** Quante cornici ci sono in un gruppo (serve a decidere se è un gruppo cornici). */
export const contaCornici = (
  oggetti: Array<{ isFrame?: boolean }>,
): number => oggetti.filter((o) => o.isFrame).length;
