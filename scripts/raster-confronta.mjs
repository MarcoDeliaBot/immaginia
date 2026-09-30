// LETTERA 423 — la funzione di confronto della gate raster, PURA e
// importabile dalle prove (scripts/check-raster-permanente.mjs la usa).
// Due raw RGBA (sharp) affiancati pixel per pixel: il risultato dice QUANTI
// pixel differiscono, la FRAZIONE e il BOUNDING BOX della zona diversa.

export const LEGGIBILE = true;

export const confrontaRaw = (a, b) => {
  if (a.width !== b.width || a.height !== b.height) {
    return { diversi: Infinity, totale: a.width * a.height, bbox: null };
  }
  const A = a.data;
  const B = b.data;
  let diversi = 0;
  let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
  const larghezza = a.width;
  for (let i = 0; i < A.length; i += 4) {
    if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) {
      diversi++;
      const pixel = i / 4;
      const x = pixel % larghezza;
      const y = Math.floor(pixel / larghezza);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const totale = a.width * a.height;
  return {
    diversi,
    totale,
    bbox: diversi ? { x: minX, y: minY, finoAX: maxX, finoAY: maxY } : null,
  };
};
