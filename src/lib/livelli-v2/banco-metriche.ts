// ─────────────────────────────────────────────────────────────────────────────
// LE METRICHE DEL BANCO (voce 250 — F0, 29/8)
//
// Prima di scegliere l'architettura dei Livelli Magici V2 si MISURA: quante
// istanze trova la pipeline, quanto le maschere combaciano con la verità a
// terra, quanto si sovrappongono fra loro (è il segnale che il grafo di
// occlusione userà per decidere chi è davanti). Qui c'è la matematica, PURA:
// nessun modello, nessun browser — le prove girano in node con numeri a mano.
//
// Convenzione box: [x1, y1, x2, y2] con x2/y2 ESCLUSIVI, come le maschere.
// Convenzione maschere: Uint8Array binario (0/1), stessa larghezza/altezza.
// ─────────────────────────────────────────────────────────────────────────────

export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Rilevazione {
  etichetta: string;
  punteggio: number;
  box: Box;
}

export const areaBox = (b: Box): number =>
  Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);

export const iouBox = (a: Box, b: Box): number => {
  const x1 = Math.max(a.x1, b.x1);
  const y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2);
  const y2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const unione = areaBox(a) + areaBox(b) - inter;
  return unione > 0 ? inter / unione : 0;
};

export interface VeritaTerra {
  etichetta: string;
  box: Box;
}

export interface CoppiaTrovata {
  gt: VeritaTerra;
  rilevata: Rilevazione;
  iou: number;
}

export interface EsitoConfronto {
  /** Le verità a terra trovate (IoU ≥ soglia), con chi le ha trovate. */
  trovate: CoppiaTrovata[];
  /** Le verità a terra che nessuna rilevazione ha coperto. */
  mancate: VeritaTerra[];
  /** Le rilevazioni che non corrispondono a nessuna verità a terra. */
  falsoPositivi: Rilevazione[];
  /** IoU medio delle coppie trovate (0 se nessuna). */
  iouMedio: number;
}

/**
 * Il confronto con la verità a terra: una rilevazione «trova» un GT se la box
 * combacia (IoU ≥ soglia, di default 0.5). Un GT si accoppia AL PIÙ una volta:
 * la migliore IoU vince, le altre restano falsi positivi.
 */
export const abbinaConGt = (
  rilevate: Rilevazione[],
  gt: VeritaTerra[],
  soglia = 0.5,
): EsitoConfronto => {
  const trovatagus = new Set<number>();
  const usate = new Set<number>();
  const coppie: { gt: number; rilevata: number; iou: number }[] = [];
  rilevate.forEach((r, ir) => {
    gt.forEach((g, ig) => {
      if (trovatagus.has(ig)) return;
      const iou = iouBox(r.box, g.box);
      if (iou >= soglia) coppie.push({ gt: ig, rilevata: ir, iou });
    });
  });
  // le migliori IoU prime: l'accoppiamento divora-greedy è abbastanza per F0
  coppie.sort((a, b) => b.iou - a.iou);
  const trovate: CoppiaTrovata[] = [];
  for (const c of coppie) {
    if (trovatagus.has(c.gt) || usate.has(c.rilevata)) continue;
    trovatagus.add(c.gt);
    usate.add(c.rilevata);
    trovate.push({ gt: gt[c.gt], rilevata: rilevate[c.rilevata], iou: c.iou });
  }
  const mancate = gt.filter((_, i) => !trovatagus.has(i));
  const falsoPositivi = rilevate.filter((_, i) => !usate.has(i));
  const iouMedio =
    trovate.length > 0
      ? trovate.reduce((s, t) => s + t.iou, 0) / trovate.length
      : 0;
  return { trovate, mancate, falsoPositivi, iouMedio };
};

/** Due maschere binarie della stessa misura: IoU pixel per pixel. */
export const iouMaschere = (
  a: Uint8Array,
  b: Uint8Array,
): number => {
  if (a.length !== b.length || a.length === 0) return 0;
  let inter = 0;
  let unione = 0;
  for (let i = 0; i < a.length; i += 1) {
    const av = a[i] > 0 ? 1 : 0;
    const bv = b[i] > 0 ? 1 : 0;
    if (av | bv) unione += 1;
    if (av & bv) inter += 1;
  }
  return unione > 0 ? inter / unione : 0;
};

export interface Sovrapposizione {
  i: number;
  j: number;
  /** Quanto della maschera i sta sotto la j (frazione, 0..1). */
  coperta: number;
}

/**
 * Ridimensiona una maschera binaria con nearest neighbor: SAM esce alla sua
 * risoluzione di lavoro (es. 1024×1024 o 256×256) e le metriche vogliono tutte
 * le maschere ALLA MISURA DELL'IMMAGINE — confronti e sovrapposizioni altrimenti
 * confrontano mele con pere.
 */
export const ridimensionaMaschera = (
  maschera: Uint8Array,
  larghezza: number,
  altezza: number,
  nuovaLarghezza: number,
  nuovaAltezza: number,
): Uint8Array => {
  if (larghezza === nuovaLarghezza && altezza === nuovaAltezza) return maschera;
  if (larghezza <= 0 || altezza <= 0 || nuovaLarghezza <= 0 || nuovaAltezza <= 0) {
    return new Uint8Array(nuovaLarghezza * nuovaAltezza);
  }
  const out = new Uint8Array(nuovaLarghezza * nuovaAltezza);
  for (let y = 0; y < nuovaAltezza; y += 1) {
    const sy = Math.min(altezza - 1, Math.floor((y * altezza) / nuovaAltezza));
    for (let x = 0; x < nuovaLarghezza; x += 1) {
      const sx = Math.min(larghezza - 1, Math.floor((x * larghezza) / nuovaLarghezza));
      out[y * nuovaLarghezza + x] = maschera[sy * larghezza + sx];
    }
  }
  return out;
};

/**
 * Le sovrapposizioni FRA maschere: per ogni coppia, la frazione della maschera
 * minore coperta dalla maggiore. È l'input del futuro grafo di occlusione:
 * chi copre qualcuno è (probabilmente) davanti.
 */
export const sovrapposizioni = (
  maschere: Uint8Array[],
  soglia = 0.05,
): Sovrapposizione[] => {
  const esito: Sovrapposizione[] = [];
  for (let i = 0; i < maschere.length; i += 1) {
    for (let j = 0; j < maschere.length; j += 1) {
      if (i === j) continue;
      const a = maschere[i];
      const b = maschere[j];
      if (a.length !== b.length || a.length === 0) continue;
      let areaA = 0;
      let inter = 0;
      for (let k = 0; k < a.length; k += 1) {
        if (a[k] > 0) {
          areaA += 1;
          if (b[k] > 0) inter += 1;
        }
      }
      if (areaA === 0) continue;
      const coperta = inter / areaA;
      if (coperta >= soglia) esito.push({ i, j, coperta });
    }
  }
  return esito;
};
