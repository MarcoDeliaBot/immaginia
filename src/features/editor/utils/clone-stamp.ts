// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE — copiare una zona dell'immagine su un'altra (26/7, punto 4).
//
// Si sceglie un punto **sorgente**, poi si dipinge altrove: sotto il pennello
// compaiono i pixel presi da lì. È il modo con cui si toglie un lampione da una
// foto, si allunga un muro, si copre una data su un manifesto.
//
// ── LA COSA CHE LO FA FUNZIONARE ──
// La sorgente **si muove insieme al pennello**, mantenendo lo stesso scarto.
// Fissato l'ancoraggio, ogni pennellata copia da `punto − scarto`. Se la
// sorgente restasse ferma si otterrebbe un francobollo ripetuto; muovendosi,
// si copia una *porzione coerente* dell'immagine, e un muro continua a
// sembrare un muro.
//
// ── PERCHÉ I BORDI SONO SFUMATI ──
// Un pennello a bordo netto lascia un contorno visibile a ogni passata: si
// vede il cerchio, e il ritocco urla «qui è stato toccato». La copia sfuma
// verso l'esterno (`hardness`), così le passate si fondono.
//
// Modulo **puro**: entrano pixel e coordinate, escono pixel. Niente canvas,
// niente DOM — si verifica per intero.
// ─────────────────────────────────────────────────────────────────────────────

export interface StampOptions {
  width: number;
  height: number;
  /** Dove prendere: centro della zona sorgente, in pixel dell'immagine. */
  from: { x: number; y: number };
  /** Dove mettere. */
  to: { x: number; y: number };
  /** Raggio del pennello in pixel. */
  radius: number;
  /**
   * Durezza 0–1: la frazione del raggio che resta piena prima di sfumare.
   * 1 = bordo netto (si vede il cerchio), 0 = tutto sfumato.
   */
  hardness?: number;
  /** Opacità del colpo, 0–1: più passate leggere si sommano meglio di una piena. */
  flow?: number;
}

/**
 * Il peso di un pixel a distanza `d` dal centro.
 *
 * Dentro il nucleo pieno vale 1; oltre scende a zero in modo lineare. Non è una
 * gaussiana: costa di più e a occhio non si distingue su un pennello piccolo.
 */
export const brushWeight = (
  distance: number,
  radius: number,
  hardness: number,
): number => {
  if (radius <= 0) return 0;
  if (distance >= radius) return 0;
  const core = radius * Math.max(0, Math.min(1, hardness));
  if (distance <= core) return 1;
  if (radius === core) return 1;
  return 1 - (distance - core) / (radius - core);
};

/**
 * Applica una pennellata. Torna una **copia**: la sorgente resta intatta, così
 * l'annulla può tornare indietro senza rileggere l'immagine.
 *
 * I pixel presi da fuori dell'immagine vengono **saltati**, non ripiegati sul
 * bordo: copiare il bordo creerebbe strisce che sembrano un difetto del file.
 */
export const stampOnce = (
  data: Uint8ClampedArray,
  { width, height, from, to, radius, hardness = 0.6, flow = 1 }: StampOptions,
): Uint8ClampedArray => {
  const out = new Uint8ClampedArray(data);
  if (radius <= 0 || width <= 0 || height <= 0) return out;

  const r = Math.ceil(radius);
  const alpha = Math.max(0, Math.min(1, flow));

  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const distance = Math.hypot(dx, dy);
      const weight = brushWeight(distance, radius, hardness) * alpha;
      if (weight <= 0) continue;

      const tx = Math.round(to.x + dx);
      const ty = Math.round(to.y + dy);
      if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;

      const sx = Math.round(from.x + dx);
      const sy = Math.round(from.y + dy);
      // Fuori dalla sorgente: si salta. Vedi la nota qui sopra.
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;

      const t = (ty * width + tx) * 4;
      const s = (sy * width + sx) * 4;
      for (let c = 0; c < 4; c++) {
        // Miscela sul risultato progressivo, non sull'originale: due passate
        // sullo stesso punto devono sommarsi come fa un pennello vero.
        out[t + c] = out[t + c] * (1 - weight) + data[s + c] * weight;
      }
    }
  }

  return out;
};

/**
 * Lo scarto fra sorgente e pennello, fissato al primo colpo.
 *
 * È tutto quello che serve a far «seguire» la sorgente: da lì in poi ogni
 * punto toccato copia da `punto − scarto`.
 */
export const stampOffset = (
  anchor: { x: number; y: number },
  first: { x: number; y: number },
): { dx: number; dy: number } => ({
  dx: first.x - anchor.x,
  dy: first.y - anchor.y,
});

export const sourceFor = (
  point: { x: number; y: number },
  offset: { dx: number; dy: number },
): { x: number; y: number } => ({
  x: point.x - offset.dx,
  y: point.y - offset.dy,
});

/**
 * I punti da timbrare fra il colpo precedente e quello nuovo.
 *
 * Fra un evento del mouse e il successivo il puntatore salta di parecchi pixel:
 * chi muove veloce salta anche cinquanta. Timbrare solo dove arriva l'evento
 * lascerebbe una **fila di pallini** invece di una linea, ed è il difetto che
 * si vede per primo in un timbro fatto male.
 *
 * Il passo è un quarto del raggio: abbastanza fitto perché i cerchi si
 * sovrappongano sempre, abbastanza rado da non timbrare cento volte lo stesso
 * pixel. Il punto di partenza è escluso — è già stato timbrato al giro prima —
 * e quello di arrivo è sempre incluso, o il tratto resterebbe corto.
 */
export const strokePoints = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  radius: number,
): { x: number; y: number }[] => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const step = Math.max(1, radius / 4);
  const steps = Math.max(1, Math.ceil(distance / step));
  const points: { x: number; y: number }[] = [];
  for (let i = 1; i <= steps; i++) {
    points.push({ x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps });
  }
  return points;
};
