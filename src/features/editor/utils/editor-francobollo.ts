// ─────────────────────────────────────────────────────────────────────────────
// IL FRANCOBOLLO SI RICOMPONE A FINE GESTO (voce 311 — incarico 239).
//
// La colla Fabric del generatore puro: a `object:modified`, se l'oggetto è il
// francobollo dentellato e la scala non è 1, i punti si riscrivono con
// `dentiFrancobollo(w·scaleX, h·scaleY)` e la scala torna 1 — durante il
// gesto i denti si stirano e al rilascio tornano giusti, l'idioma degli
// angoli (31/8) e delle cornici.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { dentiFrancobollo } from "./francobollo-dentato";

/** L'identificativo del catalogo sulle clip poligonali del francobollo. */
export const CATALOGO_FRANCOBOLLO = "seal";

/**
 * Se `target` è il francobollo dentellato con scala non uniforme, ne
 * riscrive i punti a misura nuova e riporta la scala a 1. `true` = ha
 * ricomposto (chi chiama salva e basta), `false` = non c'entra.
 */
export const ricomponiFrancobollo = (
  canvas: fabric.Canvas,
  target: fabric.Object | undefined,
): boolean => {
  if (!target || target.type !== "polygon") return false;
  const poligono = target as fabric.Polygon & {
    catalogId?: string;
    dirty?: boolean;
  };
  if (poligono.catalogId !== CATALOGO_FRANCOBOLLO) return false;
  const sx = poligono.scaleX ?? 1;
  const sy = poligono.scaleY ?? 1;
  if (sx === 1 && sy === 1) return false;
  const w = (poligono.width ?? 0) * sx;
  const h = (poligono.height ?? 0) * sy;
  // sotto questa misura i denti non reggono: si lascia com'è
  if (w < 40 || h < 40) return false;
  const centro = poligono.getCenterPoint();

  poligono.set({
    points: dentiFrancobollo(w, h).map(([x, y]) => new fabric.Point(x, y)),
  });
  // ⚠️ Privato di Fabric 5 (stesso patto di `_setPath` in editor-frames.ts):
  // ricalcola larghezza, altezza e pathOffset dalla nuova lista di punti.
  (
    poligono as unknown as {
      _setPositionDimensions: (opzioni: Record<string, unknown>) => void;
    }
  )._setPositionDimensions({});
  poligono.set({ scaleX: 1, scaleY: 1 });
  poligono.setPositionByOrigin(
    new fabric.Point(centro.x, centro.y),
    "center",
    "center",
  );
  poligono.setCoords();
  poligono.dirty = true;
  canvas.requestRenderAll();
  return true;
};
