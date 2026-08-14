// ─────────────────────────────────────────────────────────────────────────────
// BACCHETTA MAGICA — selezione per somiglianza di colore (26/7, punto 4).
//
// Si clicca su un pixel e si prende «tutta quella zona»: il cielo, il fondo
// bianco di un logo, la maglietta rossa. È l'attrezzo che Photopea e Pixlr
// hanno da sempre e a noi mancava del tutto.
//
// ── COME FUNZIONA, E PERCHÉ COSÌ ──
//
// È una **visita in ampiezza** (BFS) a partire dal pixel cliccato: si prende un
// pixel, si guardano i quattro vicini, e chi somiglia abbastanza entra nella
// selezione e viene visitato a sua volta.
//
// **In ampiezza e non in profondità**: una ricorsione su un'immagine 4000×3000
// arriverebbe a dodici milioni di livelli di stack e il browser si chiuderebbe.
// Una coda esplicita non ha quel limite.
//
// **La somiglianza si misura in distanza euclidea al quadrato**, senza radice:
// la radice costa e non cambia l'ordinamento. Su dodici milioni di pixel la
// differenza si sente.
//
// **La tolleranza è sul colore d'origine, non sul vicino.** Confrontare ogni
// pixel col precedente farebbe «scivolare» la selezione lungo un gradiente
// fino a prendere tutta l'immagine: si parte da un cielo azzurro e si finisce
// col prato. Confrontando sempre col pixel cliccato, la zona resta quella.
//
// **L'alfa conta.** Su un PNG con trasparenza, due pixel invisibili sono
// uguali qualunque colore abbiano sotto: senza questo, la bacchetta si
// comporterebbe in modo imprevedibile sui bordi scontornati.
//
// Modulo **puro**: entrano i pixel grezzi, esce una maschera. Nessun canvas,
// nessun DOM, quindi si verifica per intero.
// ─────────────────────────────────────────────────────────────────────────────

export interface WandOptions {
  /** Larghezza in pixel dell'immagine sorgente. */
  width: number;
  height: number;
  /** Il pixel cliccato. */
  x: number;
  y: number;
  /**
   * Quanto «somigliante» basta, da 0 a 100.
   *
   * 0 prende solo il colore identico; 100 prende tutto. Il valore utile sta
   * quasi sempre fra 15 e 40 — sotto si vedono i bordi frastagliati, sopra si
   * mangia mezza immagine.
   */
  tolerance: number;
  /**
   * `true` = prende tutti i pixel simili ovunque siano, anche staccati.
   * `false` (predefinito) = solo la macchia collegata a quella cliccata.
   *
   * Serve davvero: «togli tutto il bianco» e «togli questo fondo bianco» sono
   * due intenzioni diverse, e il secondo è quello che si vuole di solito.
   */
  contiguous?: boolean;
}

/** La selezione: una maschera 0/255 grande quanto l'immagine, più il conteggio. */
export interface WandResult {
  /** `mask[i] === 255` se il pixel i-esimo è selezionato. */
  mask: Uint8Array;
  selected: number;
  /** Il riquadro che contiene la selezione: serve a ritagliare senza cercare. */
  bounds: { x: number; y: number; w: number; h: number } | null;
}

/**
 * La distanza massima possibile fra due pixel: quattro canali a 255.
 * `sqrt(4 × 255²) = 510`.
 */
const MAX_DISTANCE = 510;

/**
 * La soglia in unità di distanza-colore al quadrato.
 *
 * La tolleranza 0–100 si mappa **linearmente su 0–510**, cioè sull'intera
 * distanza possibile. Così l'etichetta dice la verità agli estremi: **0 prende
 * solo il colore identico e 100 prende davvero tutto**.
 *
 * Il primo tentativo si fermava a 255 «perché il cursore fosse più usabile».
 * Era una scelta difendibile e rendeva falsa la promessa scritta due righe
 * sopra: a 100 restava fuori metà dello spazio dei colori. Un cursore comodo
 * che mente vale meno di uno onesto — e in pratica non cambia nulla, perché la
 * zona utile resta in basso (0–30), esattamente come il cursore di Photoshop,
 * che va da 0 a 255 e si usa fra 10 e 50.
 */
export const toleranceToThreshold = (tolerance: number): number => {
  const clamped = Math.max(0, Math.min(100, tolerance));
  const distance = (clamped / 100) * MAX_DISTANCE;
  return distance * distance;
};

export const magicWandSelect = (
  data: Uint8ClampedArray | Uint8Array,
  { width, height, x, y, tolerance, contiguous = true }: WandOptions,
): WandResult => {
  const total = width * height;
  const empty: WandResult = { mask: new Uint8Array(0), selected: 0, bounds: null };

  if (width <= 0 || height <= 0 || data.length < total * 4) return empty;
  const sx = Math.floor(x);
  const sy = Math.floor(y);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return empty;

  const start = (sy * width + sx) * 4;
  const r0 = data[start];
  const g0 = data[start + 1];
  const b0 = data[start + 2];
  const a0 = data[start + 3];
  const threshold = toleranceToThreshold(tolerance);

  const mask = new Uint8Array(total);
  let selected = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  const somiglia = (index: number): boolean => {
    const p = index * 4;
    const da = data[p + 3] - a0;
    // Due pixel completamente trasparenti sono uguali, qualunque colore
    // abbiano sotto: l'RGB di un pixel invisibile non vuol dire niente.
    if (data[p + 3] === 0 && a0 === 0) return true;
    const dr = data[p] - r0;
    const dg = data[p + 1] - g0;
    const db = data[p + 2] - b0;
    return dr * dr + dg * dg + db * db + da * da <= threshold;
  };

  const prendi = (index: number) => {
    mask[index] = 255;
    selected += 1;
    const px = index % width;
    const py = (index - px) / width;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  };

  if (!contiguous) {
    // «Tutto il bianco, ovunque»: nessuna visita, una passata sola.
    for (let i = 0; i < total; i++) if (somiglia(i)) prendi(i);
  } else {
    // Coda esplicita: vedi la nota in testa al file sul perché non ricorsione.
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;
    const seen = new Uint8Array(total);

    const startIndex = sy * width + sx;
    seen[startIndex] = 1;
    queue[tail++] = startIndex;

    while (head < tail) {
      const index = queue[head++];
      if (!somiglia(index)) continue;
      prendi(index);

      const px = index % width;
      const py = (index - px) / width;
      // Quattro vicini e non otto: con otto la selezione «passa» attraverso i
      // contatti diagonali di un pixel e cola in zone che l'occhio vede
      // separate.
      if (px > 0 && !seen[index - 1]) {
        seen[index - 1] = 1;
        queue[tail++] = index - 1;
      }
      if (px < width - 1 && !seen[index + 1]) {
        seen[index + 1] = 1;
        queue[tail++] = index + 1;
      }
      if (py > 0 && !seen[index - width]) {
        seen[index - width] = 1;
        queue[tail++] = index - width;
      }
      if (py < height - 1 && !seen[index + width]) {
        seen[index + width] = 1;
        queue[tail++] = index + width;
      }
    }
  }

  return {
    mask,
    selected,
    bounds:
      maxX < 0
        ? null
        : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
  };
};

/**
 * Applica la selezione rendendo trasparenti i pixel scelti.
 *
 * Lavora su una **copia**: la sorgente resta intatta, così l'operazione si può
 * annullare senza rileggere l'immagine dal disco.
 */
// ── ⚠️ `<ArrayBuffer>` NON È DECORAZIONE (prerequisito, 14/8) ─────────────
// Da TypeScript 5.7 `Uint8Array` è generico sul tipo di buffer e il suo
// default è `ArrayBufferLike`, che comprende anche `SharedArrayBuffer`. Le
// firme del DOM — `Blob`, `ImageData`, `crypto.subtle.digest` — vogliono un
// `ArrayBuffer` vero, quindi il tipo di default non ci passa e `next build`
// si ferma sul controllo dei tipi.
// ⚠️ La correzione NON è un cast: è dire la verità. Questa funzione alloca
// il suo buffer con `new`, quindi restituisce **sempre** un `ArrayBuffer`
// normale — l'annotazione larga prometteva una genericità che il codice non
// ha mai avuto. Nessuna copia in più, nessun `any`, nessun comportamento
// cambiato: cambia solo cosa il tipo dichiara.
export const eraseSelection = (
  data: Uint8ClampedArray,
  mask: Uint8Array,
): Uint8ClampedArray<ArrayBuffer> => {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 255) out[i * 4 + 3] = 0;
  }
  return out;
};

/**
 * Il contrario: tiene la selezione e cancella il resto.
 *
 * È il gesto «prendi solo questo», che è metà dei casi d'uso reali della
 * bacchetta e che senza questa funzione richiederebbe due clic e un'inversione
 * mentale.
 */
// Stessa ragione della gemella qui sopra: `new Uint8ClampedArray(...)`
// alloca un `ArrayBuffer` normale, e `ImageData` vuole esattamente quello.
export const keepSelection = (
  data: Uint8ClampedArray,
  mask: Uint8Array,
): Uint8ClampedArray<ArrayBuffer> => {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 255) out[i * 4 + 3] = 0;
  }
  return out;
};
