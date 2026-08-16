// ─────────────────────────────────────────────────────────────────────────────
// STRIP E CLASSIFICAZIONE DEI FILTRI, PURO (voce 95).
//
// Fabric ri-esegue applyFilters() SINCRONO a ogni loadFromJSON. Per non
// congelare, i filtri si tolgono dal JSON PRIMA di darlo a Fabric e si tengono
// da parte — ordine e parametri esatti, built-in e V2 uguali — per ricostruirli
// dopo il load. Puro e ricorsivo: oggetti, gruppi annidati e clipPath.
//
// La CLASSIFICAZIONE decide la strada con una whitelist CONSERVATIVA, senza
// indovinare: nessun filtro (via nativa), tutti neutri (via leggera: strip +
// rivivifica, niente worker), oppure almeno un effettivo/ignoto (via pesante).
// Un tipo IGNOTO non e' MAI neutro: finisce sull'effettivo, che fallisce
// visibilmente invece di far sparire un filtro.
// ─────────────────────────────────────────────────────────────────────────────

export interface CatenaFiltri {
  /** Posizione in pre-ordine fra TUTTI gli oggetti (per riappaiare al load). */
  indice: number;
  /** I filtri serializzati, esatti (ordine e parametri). */
  filters: any[];
}

const clona = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const visita = (obj: any, ctx: { contatore: number; catene: CatenaFiltri[] }) => {
  const idx = ctx.contatore++;
  if (Array.isArray(obj?.filters) && obj.filters.length) {
    ctx.catene.push({ indice: idx, filters: obj.filters });
    delete obj.filters;
  }
  if (Array.isArray(obj?.objects)) obj.objects.forEach((o: any) => visita(o, ctx));
  if (obj?.clipPath) visita(obj.clipPath, ctx);
};

export const estraiFiltri = (json: any): { pulito: any; catene: CatenaFiltri[] } => {
  const pulito = clona(json);
  const ctx = { contatore: 0, catene: [] as CatenaFiltri[] };
  (pulito.objects || []).forEach((o: any) => visita(o, ctx));
  return { pulito, catene: ctx.catene };
};

const cerca = (obj: any): boolean => {
  if (Array.isArray(obj?.filters) && obj.filters.length) return true;
  if (Array.isArray(obj?.objects) && obj.objects.some(cerca)) return true;
  if (obj?.clipPath && cerca(obj.clipPath)) return true;
  return false;
};

/** C'e' almeno un filtro (a qualsiasi profondita')? */
export const contieneFiltri = (json: any): boolean => (json?.objects || []).some(cerca);

// ── IL PREDICATO NEUTRO, CONSERVATIVO ────────────────────────────────────────
// Vero SOLO per un tipo che sappiamo e con parametri che sappiamo essere l'
// identita'. Tutto il resto — sottoclassi ColorMatrix (Sepia…), BlendColor,
// RemoveColor, gli fx (Imm*), e qualunque tipo IGNOTO — non e' neutro.
const identita3x3 = (m: any): boolean =>
  Array.isArray(m) && m.length === 9 && m.every((v, i) => v === (i === 4 ? 1 : 0));

export const eNeutroSerializzato = (f: any): boolean => {
  switch (f?.type) {
    case "Brightness": return f.brightness === 0;
    case "Contrast": return f.contrast === 0;
    case "Saturation": return f.saturation === 0;
    case "Vibrance": return f.vibrance === 0;
    case "Blur": return f.blur === 0;
    case "Pixelate": return f.blocksize === 1;
    case "Gamma": return Array.isArray(f.gamma) && f.gamma.length === 3 && f.gamma.every((x: number) => x === 1);
    case "HueRotation": return f.rotation === 0;
    case "Convolute": return identita3x3(f.matrix);
    case "Invert": return f.invert === false;
    default: return false; // ignoto o sempre-effettivo → NON neutro
  }
};

export type ClasseFiltri = "nessuno" | "solo-neutri" | "effettivi";

/**
 * Come trattare il caricamento di questo JSON:
 *  · `nessuno`    — nessun filtro: via nativa;
 *  · `solo-neutri`— filtri presenti, TUTTI neutri: via leggera (strip + rivivifica);
 *  · `effettivi`  — almeno un filtro effettivo O IGNOTO: via pesante (worker).
 */
export const classificaFiltri = (json: any): ClasseFiltri => {
  let trovati = 0;
  let effettivo = false;
  const scandisci = (o: any) => {
    if (Array.isArray(o?.filters)) {
      for (const f of o.filters) {
        trovati++;
        if (!eNeutroSerializzato(f)) effettivo = true;
      }
    }
    if (Array.isArray(o?.objects)) o.objects.forEach(scandisci);
    if (o?.clipPath) scandisci(o.clipPath);
  };
  (json?.objects || []).forEach(scandisci);
  if (trovati === 0) return "nessuno";
  return effettivo ? "effettivi" : "solo-neutri";
};
