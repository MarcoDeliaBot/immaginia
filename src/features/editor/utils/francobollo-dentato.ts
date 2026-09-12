// ─────────────────────────────────────────────────────────────────────────────
// IL FRANCOBOLLO DENTELLATO SI RIDISEGNA (voce 311 — incarico 239).
//
// Il `seal` di Elementi è un poligono generato su un CERCHIO: lo allunghi e
// Fabric scala i punti — i denti del lato lungo diventano tre volte quelli
// del lato corto. Qui il contorno si RIDISEGNA: denti con profondità e passo
// legati al LATO CORTO, su un'ellisse che riempie il rettangolo.
//
// ⚠️ IL VINCOLO DI FACCIA: `dentiFrancobollo(400, 400)` riproduce i punti di
// `starPts(20, 196, 0.84)` (+4 di margine) entro 1 unità per indice — il
// francobollo che c'è oggi non cambia faccia, la prova lo misur
// (tests/francobollo-dentato-311.test.ts).
//
// Puro: zero import da Fabric — una misura in, una lista di punti fuori.
// ─────────────────────────────────────────────────────────────────────────────

/** Il margine fra il bordo del rettangolo e il contorno esterno. */
export const MARGINE_FRANCOBOLLO = 4;

/** Quanto il dente entra verso il centro: frazione del semi-lato corto. */
export const PROFONDITA_RATIO = 0.16;

/** I denti del francobollo base (400×400): 20. */
export const DENTI_BASE = 20;

/** Il lato del francobollo base. */
export const LATO_BASE = 400;

/** Perimetro dell'ellisse con la formula di Ramanujan (bastano i cm). */
const perimetroEllisse = (a: number, b: number): number =>
  Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

/**
 * I punti del francobollo dentellato per un rettangolo w×h.
 *
 * Il contorno è un'ellisse con semiassi (w/2 − margine, h/2 − margine),
 * campionata a PASSO D'ARCO uniforme: ogni dente ha la punta sull'ellisse e
 * la valle a metà cammino, rientrata verso il centro lungo la normale di
 * `profondità = 0,16 · min(w,h)/2`. Il numero dei denti cresce col perimetro
 * (il passo è quello del francobollo base, riscalato al lato corto).
 */
export const dentiFrancobollo = (w: number, h: number): [number, number][] => {
  const a = Math.max(10, w / 2 - MARGINE_FRANCOBOLLO);
  const b = Math.max(10, h / 2 - MARGINE_FRANCOBOLLO);
  const profondita = PROFONDITA_RATIO * (Math.min(w, h) / 2);
  const passo = ((2 * Math.PI * 196) / DENTI_BASE) * (Math.min(w, h) / LATO_BASE);
  const denti = Math.max(
    8,
    Math.round(perimetroEllisse(a, b) / passo),
  );

  // La tabella arco → angolo dell'ellisse: a passo d'arco uniforme le punte
  // stanno equidistanti SUL CONTORNO (angoli uniformi le avrebbero stipate
  // dove la curva è più stretta).
  const N = 4096;
  const da = -Math.PI / 2;
  const archi: number[] = [0];
  const angoli: number[] = [da];
  let px = a * Math.cos(da);
  let py = b * Math.sin(da);
  for (let i = 1; i <= N; i++) {
    const t = da + (i / N) * 2 * Math.PI;
    const qx = a * Math.cos(t);
    const qy = b * Math.sin(t);
    archi.push(archi[i - 1] + Math.hypot(qx - px, qy - py));
    angoli.push(t);
    px = qx;
    py = qy;
  }
  const totale = archi[N];
  const angoloAdArco = (s: number): number => {
    let lo = 0;
    let hi = N;
    while (lo < hi) {
      const mezzo = (lo + hi) >> 1;
      if (archi[mezzo] < s) lo = mezzo + 1;
      else hi = mezzo;
    }
    return angoli[lo];
  };

  const cx = w / 2;
  const cy = h / 2;
  const punti: [number, number][] = [];
  for (let k = 0; k < denti; k++) {
    // la punta, sull'ellisse al passo d'arco k
    const tPunta = angoloAdArco((k / denti) * totale);
    const puntaX = cx + a * Math.cos(tPunta);
    const puntaY = cy + b * Math.sin(tPunta);
    punti.push([puntaX, puntaY]);
    // la valle, a metà cammino: rientra verso il centro lungo la NORMALE
    // dell'ellisse (unitaria), della profondità del lato corto
    const tValle = angoloAdArco(((k + 0.5) / denti) * totale);
    const vx = cx + a * Math.cos(tValle);
    const vy = cy + b * Math.sin(tValle);
    const norma = Math.hypot(b * Math.cos(tValle), a * Math.sin(tValle)) || 1;
    const nx = (b * Math.cos(tValle)) / norma;
    const ny = (a * Math.sin(tValle)) / norma;
    punti.push([vx - nx * profondita, vy - ny * profondita]);
  }
  return punti;
};
