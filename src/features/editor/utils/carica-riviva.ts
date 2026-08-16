// ─────────────────────────────────────────────────────────────────────────────
// RIVIVIFICARE I FILTRI DOPO IL LOAD, LEGGERO (voce 95) — solo Fabric, NO worker.
//
// Condiviso fra la via NEUTRA (leggera) e quella EFFETTIVA (pesante): raccoglie
// gli oggetti vivi in pre-ordine (per riappaiarli alle catene strippate) e
// ricostruisce le istanze filtro dal JSON serializzato, SENZA applyFilters e
// senza calcolo pixel. Un tipo IGNOTO resta il JSON grezzo: chi calcola i
// descrittori lo trattera' come non-neutro sconosciuto e sollevera' → errore
// VISIBILE, mai un filtro che sparisce.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

export const raccogliInPreordineDaRadici = (radici: any[]): any[] => {
  const fuori: any[] = [];
  const visita = (o: any) => {
    fuori.push(o);
    const figli = typeof o?.getObjects === "function" ? o.getObjects() : o?._objects;
    if (Array.isArray(figli)) figli.forEach(visita);
    if (o?.clipPath) visita(o.clipPath);
  };
  radici.forEach(visita);
  return fuori;
};

export const raccogliInPreordine = (canvas: any): any[] =>
  raccogliInPreordineDaRadici(canvas.getObjects());

type CostruttoreFiltro = new (o: unknown) => fabric.IBaseFilter;

export const rivivifica = (filters: any[]): any[] =>
  filters.map((f) => {
    const registro = fabric.Image.filters as unknown as Record<string, CostruttoreFiltro | undefined>;
    const K = registro[f?.type];
    if (!K) return f; // ignoto → grezzo (fallira' a valle, visibilmente)
    try {
      return new K(f);
    } catch {
      return f;
    }
  });

// enlivenObjects tipizzato in un punto solo (Fabric non ne espone il tipo qui):
// niente `as any` sparsi nei moduli del confine.
type EnlivenObjectsFn = (o: unknown[], cb: (v: fabric.Object[]) => void, ns: string) => void;
export const enliven = (payload: unknown[]): Promise<fabric.Object[]> =>
  new Promise((r) =>
    (fabric.util.enlivenObjects as unknown as EnlivenObjectsFn)(payload, (v) => r(v || []), "fabric"),
  );
