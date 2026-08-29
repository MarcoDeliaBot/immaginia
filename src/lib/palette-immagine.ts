// ─────────────────────────────────────────────────────────────────────────────
// PALETTE DALL'IMMAGINE (censimento bucket 1 — 29/8/2026).
//
// I colori dominanti di una foto diventano la tavolozza del documento: in un
// clic la marca segue l'immagine, invece di dirle dietro a occhio. Zero
// dipendenze: la quantizzazione e` fatta qui, in un paio di schermate di
// codice (il censimento stesso dava «canvas nativo» come via).
//
// ── COME SI SCEGLIONO I COLORI ──
// Si campionano al piu` ~6000 pixel (una foto da 12MP non ha 12MILIONI di
// opinioni: il campione grande descrive la stessa distribuzione), si contano
// in secchi da 16 tonalita` per canale, e si prendono i secchi piu` pieni —
// scartando chi e` troppo vicino a un colore gia` scelto, che altrimenti
// restituirebbe cinque sfumature dello stesso blu. I pixel trasparenti non
// votano: non sono colore, sono buchi.
// ─────────────────────────────────────────────────────────────────────────────

export interface DatiPixel {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export const PALETTE_QUANTE = 5;

/** Distanza minima (euclidea RGB) fra due colori della tavolozza risultante. */
const SOGLIA_DISTINTI = 48;

const inSecchio = (r: number, g: number, b: number) =>
  ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);

const inHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");

export const estraiColoriDominanti = (
  dati: DatiPixel,
  quante: number = PALETTE_QUANTE,
): string[] => {
  const { data } = dati;
  const totale = dati.width * dati.height;
  if (totale === 0) return [];
  const passo = Math.max(1, Math.floor(Math.sqrt(totale / 6000)));

  const secchi = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let p = 0; p < totale; p += passo) {
    const i = p * 4;
    const a = data[i + 3];
    if (a < 128) continue; // i buchi non votano
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const chiave = inSecchio(r, g, b);
    const secchio = secchi.get(chiave);
    if (secchio) {
      secchio.n += 1;
      secchio.r += r;
      secchio.g += g;
      secchio.b += b;
    } else {
      secchi.set(chiave, { n: 1, r, g, b });
    }
  }

  const candidati = [...secchi.values()]
    .sort((a, b) => b.n - a.n)
    .map((s) => ({
      n: s.n,
      r: Math.round(s.r / s.n),
      g: Math.round(s.g / s.n),
      b: Math.round(s.b / s.n),
    }));

  const distanza = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) =>
    Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);

  const scelte: { r: number; g: number; b: number }[] = [];
  for (const c of candidati) {
    if (scelte.length >= quante) break;
    if (scelte.every((s) => distanza(s, c) >= SOGLIA_DISTINTI)) scelte.push(c);
  }
  return scelte.map((c) => inHex(c.r, c.g, c.b));
};
