// ─────────────────────────────────────────────────────────────────────────────
// ORCHESTRAZIONE DEL CARICAMENTO SENZA CONGELARE (voce 95) — CHUNK PESANTE, LAZY.
//
// Fabric ri-esegue applyFilters() SINCRONO a ogni loadFromJSON: qui si evita
// togliendo i filtri PRIMA di darlo a Fabric, poi rivivificando le istanze e
// ricalcolando FUORI dal thread. La promise risolve SOLO a tutte le immagini
// installate, cosi' callback/render/export/save proseguono dopo — mai prima.
//
// ⚠️ Questo modulo tira dentro il worker: si carica con import() dal confine
// leggero (`carica-async.ts`), MAI nell'apertura dell'editor.
// ─────────────────────────────────────────────────────────────────────────────
import { descrittoriDa } from "@/features/editor/utils/filtri-descrittori";
import { dipendenzeReali } from "@/features/editor/utils/filtri-fuori-thread";
import { estraiFiltri } from "@/features/editor/utils/carica-filtri-strip";
import { enliven, raccogliInPreordine, raccogliInPreordineDaRadici, rivivifica } from "@/features/editor/utils/carica-riviva";

export interface DipendenzeCaricamento {
  /** Carica il JSON (gia' strippato) in Fabric. Risolve a load finito. */
  loadFromJSON: (canvas: any, json: any) => Promise<void>;
  /** Gli oggetti vivi in PRE-ORDINE (oggetto, poi objects, poi clipPath). */
  raccogliInPreordine: (canvas: any) => any[];
  /** Ricrea le istanze filtro dai JSON, SENZA applyFilters. */
  rivivifica: (filters: any[]) => any[];
  /** Calcola+installa i filtri di UNA immagine fuori dal thread. Solleva su ignoto. */
  applicaImmagine: (canvas: any, image: any) => Promise<void>;
}

export const caricaConFiltri = async (
  canvas: any,
  json: any,
  deps: DipendenzeCaricamento,
): Promise<void> => {
  const { pulito, catene } = estraiFiltri(json);
  await deps.loadFromJSON(canvas, pulito); // strippato → nessun applyFilters sincrono
  if (catene.length === 0) return;
  const oggetti = deps.raccogliInPreordine(canvas);
  for (const c of catene) {
    const image = oggetti[c.indice];
    if (!image) throw new Error("oggetto filtrato non ritrovato dopo il load");
    image.filters = deps.rivivifica(c.filters); // rivivifica, NO applyFilters
    await deps.applicaImmagine(canvas, image); // fuori dal thread; solleva su ignoto
  }
  // callback/render/export/save proseguono SOLO ora (tutto atteso qui sopra).
};

// ── DIPENDENZE REALI ─────────────────────────────────────────────────────────



// Applica i filtri di UNA immagine fuori dal thread, senza la macchina a stati
// della corsa interattiva: il caricamento non e' un'operazione con salvataggio,
// e' la ricostruzione di uno stato gia' salvato.
const applicaImmagineReale = async (canvas: any, image: any): Promise<void> => {
  const reali = dipendenzeReali();
  const descrittori = descrittoriDa(image); // SOLLEVA sui filtri ignoti (fail visibile)
  if (descrittori.length === 0) {
    image._element = image._originalElement;
    image._filteredEl = null;
    if (typeof image.set === "function") image.set("dirty", true);
    return;
  }
  const bitmap = await reali.ottieniBitmap(image._originalElement);
  const ris = await reali.calcola(bitmap, descrittori);
  try {
    if (!reali.installa(image, ris)) throw new Error("installazione del filtrato non riuscita");
  } finally {
    reali.chiudiBitmap(ris.bitmap); // il chiamante possiede il risultato: lo chiude, una volta
  }
};

export const dipendenzeCaricamento = (): DipendenzeCaricamento => ({
  loadFromJSON: (canvas, json) => new Promise<void>((r) => canvas.loadFromJSON(json, () => r())),
  raccogliInPreordine,
  rivivifica,
  applicaImmagine: applicaImmagineReale,
});


// ── VARIANTE ENLIVEN (incolla, blocchi): stesso principio, ma il payload e' una
//    LISTA di oggetti (non un JSON di canvas) e li reidrata `enlivenObjects`. ──
export interface DipendenzeEnliven {
  /** Reidrata la lista (gia' strippata) e torna gli oggetti vivi. */
  enliven: (payload: any[]) => Promise<any[]>;
  raccogliInPreordine: (radici: any[]) => any[];
  rivivifica: (filters: any[]) => any[];
  applicaImmagine: (image: any) => Promise<void>;
}

export const enliveniConFiltri = async (
  payload: any[],
  deps: DipendenzeEnliven,
): Promise<any[]> => {
  const { pulito, catene } = estraiFiltri({ objects: payload });
  const vivi = await deps.enliven(pulito.objects); // strippato → nessun applyFilters sincrono
  if (catene.length === 0) return vivi;
  const oggetti = deps.raccogliInPreordine(vivi);
  for (const c of catene) {
    const image = oggetti[c.indice];
    if (!image) throw new Error("oggetto filtrato non ritrovato dopo l'enliven");
    image.filters = deps.rivivifica(c.filters);
    await deps.applicaImmagine(image); // fuori dal thread; solleva su ignoto
  }
  return vivi;
};

export const dipendenzeEnliven = (): DipendenzeEnliven => ({
  enliven,
  raccogliInPreordine: raccogliInPreordineDaRadici,
  rivivifica,
  applicaImmagine: (image) => applicaImmagineReale(null, image),
});
