// ─────────────────────────────────────────────────────────────────────────────
// VOCE 250/306, incarico 274 — «SEGMENTA COL PUNTO», LA PARTE CHE SI PROVA.
//
// La persona clicca un oggetto sul foglio; il SAM 2 della rotta segmenta
// vuole il punto nelle coordinate della SORGENTE. Fra i due mondi ci sono la
// matrice dell'oggetto sul foglio (posizione, scala, rotazione) e il rapporto
// fra dimensione disegnata e dimensione naturale del file.
//
// Puro: nessun Fabric, nessun DOM — la matrice arriva come sei numeri (il
// risultato di calcTransformMatrix()) e le dimensioni come coppie. Il
// contratto con la rotta (Gemello 2, incarico 273) sta qui sotto: la richiesta
// mirata porta `image` + `punto` in frazione della sorgente.
// ─────────────────────────────────────────────────────────────────────────────

export interface PuntoCanvas {
  x: number;
  y: number;
}

/**
 * Il corpo della richiesta MIRATA per `POST /api/segmenta` (contratto
 * rotte↔vista incarico 274, da adottare nella 273). `punto` è la frazione
 * della SORGENTE (0..1 su larghezza e altezza naturali del file): è il
 * «col punto» di SAM 2 — dov'è l'oggetto che la persona ha indicato.
 */
export interface RichiestaSegmentaPunto {
  image: string;
  punto: PuntoCanvas;
}

/** L'inversa di una matrice affine 2×3 di Fabric ([a,b,c,d,e,f]). */
const inversaDi = (m: readonly number[]): number[] => {
  const [a, b, c, d, e, f] = m;
  const determinante = a * d - b * c;
  if (determinante === 0) return [];
  return [
    d / determinante,
    -b / determinante,
    -c / determinante,
    a / determinante,
    (c * f - d * e) / determinante,
    (b * e - a * f) / determinante,
  ];
};

/**
 * Il punto cliccato sul FOGLIO, portato nelle coordinate della sorgente
 * (pixel del file originale). L'oggetto si assume con l'origine
 * all'angolo (originX/originY «left»/«top»: il default di Fabric per le
 * immagini). Fuori dai bordi → null: un clic che non tocca la foto non è un
 * punto di segmentazione.
 */
export const puntoImmagine = (
  punto: PuntoCanvas,
  matrice: readonly number[],
  misura: { larghezza: number; altezza: number },
  sorgente: { larghezza: number; altezza: number },
  /** ⚠️ L'offset del CENTRO: la calcTransformMatrix di Fabric è SEMPRE
   *  centrata sull'oggetto (il vettore di traslazione punta al centro, non
   *  all'angolo — misurato: left/top «left» e matrice a e=524 con rect a
   *  -376 = 524 − 900). Il chiamante passa {larghezza/2, altezza/2}. */
  origine?: PuntoCanvas,
): PuntoCanvas | null => {
  const inversa = inversaDi(matrice);
  if (inversa.length < 6 || inversa.some((n) => !Number.isFinite(n))) return null;
  const locale = {
    x: inversa[0] * punto.x + inversa[2] * punto.y + inversa[4] + (origine?.x ?? 0),
    y: inversa[1] * punto.x + inversa[3] * punto.y + inversa[5] + (origine?.y ?? 0),
  };
  if (!(misura.larghezza > 0 && misura.altezza > 0)) return null;
  if (!(sorgente.larghezza > 0 && sorgente.altezza > 0)) return null;
  const frazioneX = locale.x / misura.larghezza;
  const frazioneY = locale.y / misura.altezza;
  if (!Number.isFinite(frazioneX) || !Number.isFinite(frazioneY)) return null;
  if (frazioneX < 0 || frazioneX > 1 || frazioneY < 0 || frazioneY > 1) return null;
  return { x: frazioneX * sorgente.larghezza, y: frazioneY * sorgente.altezza };
};
