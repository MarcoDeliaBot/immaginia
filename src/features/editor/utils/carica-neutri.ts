// ─────────────────────────────────────────────────────────────────────────────
// LA VIA DEI FILTRI SOLO-NEUTRI (voce 95) — LEGGERA, senza worker ne' kernel.
//
// Filtri tutti neutri: non cambiano i pixel, quindi non serve calcolare niente.
// Ma NON si puo' dare il JSON non strippato a Fabric (applyFilters sincrono):
// si strippa lo stesso, si carica il JSON PULITO, e si rivivificano le istanze
// (ordine/parametri esatti) su `image.filters` per la fedelta' di
// serializzazione. `_element` resta l'originale — che e' esattamente cio' che
// Fabric mostrerebbe, dato che i filtri sono neutri.
// ─────────────────────────────────────────────────────────────────────────────
import { estraiFiltri } from "@/features/editor/utils/carica-filtri-strip";
import { enliven, raccogliInPreordine, raccogliInPreordineDaRadici, rivivifica } from "@/features/editor/utils/carica-riviva";

export interface DipendenzeNeutri {
  loadFromJSON: (canvas: any, json: any) => Promise<void>;
  raccogliInPreordine: (canvas: any) => any[];
  rivivifica: (filters: any[]) => any[];
}

export const caricaNeutri = async (canvas: any, json: any, deps: DipendenzeNeutri): Promise<void> => {
  const { pulito, catene } = estraiFiltri(json);
  await deps.loadFromJSON(canvas, pulito); // strippato → nessun applyFilters sincrono
  if (catene.length === 0) return;
  const oggetti = deps.raccogliInPreordine(canvas);
  for (const c of catene) {
    const image = oggetti[c.indice];
    if (!image) throw new Error("oggetto (neutro) non ritrovato dopo il load");
    image.filters = deps.rivivifica(c.filters); // istanze, NO applyFilters, NO worker
    image._element = image._originalElement;     // neutro: nessun calcolo pixel
    image._filteredEl = null;
    if (typeof image.set === "function") image.set("dirty", true);
  }
};

export const dipendenzeNeutri = (): DipendenzeNeutri => ({
  loadFromJSON: (canvas, json) => new Promise<void>((r) => canvas.loadFromJSON(json, () => r())),
  raccogliInPreordine,
  rivivifica,
});


// ── VARIANTE ENLIVEN neutra (incolla/blocchi con soli filtri neutri): LEGGERA. ──
export interface DipendenzeEnlivenNeutri {
  enliven: (payload: any[]) => Promise<any[]>;
  raccogliInPreordine: (radici: any[]) => any[];
  rivivifica: (filters: any[]) => any[];
}

export const enliveniNeutri = async (payload: any[], deps: DipendenzeEnlivenNeutri): Promise<any[]> => {
  const { pulito, catene } = estraiFiltri({ objects: payload });
  const vivi = await deps.enliven(pulito.objects); // strippato → nessun applyFilters sincrono
  if (catene.length === 0) return vivi;
  const oggetti = deps.raccogliInPreordine(vivi);
  for (const c of catene) {
    const image = oggetti[c.indice];
    if (!image) throw new Error("oggetto (neutro) non ritrovato dopo l'enliven");
    image.filters = deps.rivivifica(c.filters); // istanze, NO applyFilters, NO worker
    image._element = image._originalElement;     // neutro: nessun calcolo pixel
    image._filteredEl = null;
    if (typeof image.set === "function") image.set("dirty", true);
  }
  return vivi;
};

export const dipendenzeEnlivenNeutri = (): DipendenzeEnlivenNeutri => ({
  enliven,
  raccogliInPreordine: raccogliInPreordineDaRadici,
  rivivifica,
});
