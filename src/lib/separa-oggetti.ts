// ─────────────────────────────────────────────────────────────────────────────
// UNA MATTE, PIÙ OGGETTI (29/7 — Marco: «non deve trovare solo i testi ma anche
// gli oggetti»).
//
// ── LA MISURA CHE VIENE PRIMA, COME CHIEDEVA LA ROADMAP ──
// La voce 2i diceva: «da valutare prima il costo in byte — un modello di
// segmentazione nel pacchetto sarebbe pesante quanto mezzo editor». Misurato:
// MobileSAM in ONNX sta fra i 25 e i 40 MB, contro i **395 kB** dell'intero
// pacchetto iniziale dell'editor dopo il lavoro del 29/7. Sarebbero **cento
// volte** l'editor. Non è «pesante»: è fuori discussione.
//
// E soprattutto non serve, per il primo passo. BiRefNet — che c'è già e che il
// suo peso lo paghiamo comunque — non produce «un soggetto»: produce una
// **matte**, cioè una mappa di quanto ogni pixel appartiene al primo piano.
// Quella mappa può contenere **macchie separate**: due persone, un cane e una
// bicicletta, tre barche. Oggi le si incolla tutte in un livello solo, e non
// perché sia giusto — perché nessuno le ha mai separate.
//
// Questo modulo le separa. Costo in byte nuovi: **zero**.
//
// ── PERCHÉ NON RISOLVE TUTTO, DETTO SUBITO ──
// Resta fuori il caso che ha fatto arrabbiare Marco: il paesaggio con l'isola,
// dove BiRefNet non trova NIENTE perché non c'è un primo piano saliente. Lì
// serve che sia la persona a indicare l'oggetto — e la primitiva per farlo
// esiste già (`magicWandSelect`, la bacchetta magica), sempre a costo zero.
// Sono due passi, e questo è il primo: qui non si finge che sia tutto.
// ─────────────────────────────────────────────────────────────────────────────

export interface OggettoTrovato {
  /** Maschera 0/255 grande quanto l'immagine: solo QUESTO oggetto. */
  mask: Uint8Array;
  /** Il riquadro che lo contiene, per ritagliare senza doverlo cercare. */
  bounds: { x: number; y: number; w: number; h: number };
  /** Quanti pixel occupa. Serve per ordinarli dal più grande. */
  area: number;
}

export interface SeparaOpzioni {
  width: number;
  height: number;
  /**
   * Sotto questa frazione dell'immagine una macchia non è un oggetto: è
   * sporcizia della matte — un bordo sfrangiato, un riflesso, un pezzo di
   * antenna. Consegnarla come livello significherebbe riempire il pannello di
   * ritagli da tre pixel che nessuno ha chiesto.
   *
   * 0,4% di un 1000×1000 sono 4000 pixel, cioè un quadrato di 63 lati: piccolo
   * ma ancora riconoscibile.
   */
  areaMinima?: number;
  /**
   * Oltre questo numero si smette di separare e si torna un oggetto solo.
   *
   * Non è un limite tecnico, è una scelta: una foto che produce quaranta
   * macchie non ha quaranta oggetti — ha una matte rumorosa, e consegnare
   * quaranta livelli sarebbe peggio di consegnarne uno. Meglio un risultato
   * onesto che uno spettacolare e inservibile.
   */
  massimo?: number;
}

const AREA_MINIMA = 0.004;
const MASSIMO = 8;

/**
 * Separa una maschera in oggetti distinti (macchie collegate).
 *
 * Collegamento a **4 direzioni**, non a 8: in diagonale due macchie che si
 * sfiorano in un angolo verrebbero fuse, e sulle matte sfumate capita spesso —
 * due persone vicine si toccherebbero per un pixel e tornerebbero un blocco
 * solo, cioè il difetto che stiamo togliendo.
 *
 * L'esplorazione è **iterativa con una pila**, non ricorsiva: su un'immagine da
 * dodici megapixel la ricorsione esaurisce lo stack del browser, e il modo in
 * cui lo fa è una scheda che si chiude senza dire niente.
 */
export const separaOggetti = (
  mask: Uint8Array | Uint8ClampedArray,
  { width, height, areaMinima = AREA_MINIMA, massimo = MASSIMO }: SeparaOpzioni,
): OggettoTrovato[] => {
  const totale = width * height;
  if (!totale || mask.length < totale) return [];

  const visitato = new Uint8Array(totale);
  const trovati: OggettoTrovato[] = [];
  const sogliaArea = Math.max(1, Math.floor(totale * areaMinima));
  const pila = new Int32Array(totale);

  for (let inizio = 0; inizio < totale; inizio += 1) {
    if (visitato[inizio] || !mask[inizio]) continue;

    let cima = 0;
    pila[cima++] = inizio;
    visitato[inizio] = 1;

    const pixel: number[] = [];
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    while (cima > 0) {
      const i = pila[--cima];
      pixel.push(i);
      const x = i % width;
      const y = (i - x) / width;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      // sinistra, destra, sopra, sotto — mai in diagonale (vedi sopra)
      if (x > 0 && !visitato[i - 1] && mask[i - 1]) {
        visitato[i - 1] = 1;
        pila[cima++] = i - 1;
      }
      if (x + 1 < width && !visitato[i + 1] && mask[i + 1]) {
        visitato[i + 1] = 1;
        pila[cima++] = i + 1;
      }
      if (y > 0 && !visitato[i - width] && mask[i - width]) {
        visitato[i - width] = 1;
        pila[cima++] = i - width;
      }
      if (y + 1 < height && !visitato[i + width] && mask[i + width]) {
        visitato[i + width] = 1;
        pila[cima++] = i + width;
      }
    }

    if (pixel.length < sogliaArea) continue;

    const propria = new Uint8Array(totale);
    for (const i of pixel) propria[i] = 255;
    trovati.push({
      mask: propria,
      bounds: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
      area: pixel.length,
    });
  }

  // Dal più grande: se si deve tagliare a `massimo`, si tengono quelli che
  // contano. Ed è anche l'ordine in cui una persona li nominerebbe.
  trovati.sort((a, b) => b.area - a.area);
  return trovati.length > massimo ? trovati.slice(0, 1) : trovati;
};

/**
 * Vale la pena separare?
 *
 * No, se ne esce uno solo: sarebbe lo stesso risultato di oggi con un giro di
 * calcolo in più. La domanda esiste perché il chiamante deve poter restare
 * sulla strada vecchia senza dover confrontare gli array.
 */
export const valeLaPenaSeparare = (oggetti: OggettoTrovato[]): boolean => oggetti.length > 1;
