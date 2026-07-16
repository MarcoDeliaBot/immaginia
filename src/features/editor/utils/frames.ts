import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Cornici mascheranti (#61) — stile Canva Frames.
// La cornice è un clipPath applicato all'immagine: non distruttiva,
// serializzata da Fabric nel JSON, rimovibile con "Nessuna".
// Il nome della cornice vive in `frameName` (JSON_KEYS) per la UI.
// ─────────────────────────────────────────────────────────────────────────────

export type FrameName =
  | "none"
  | "cerchio"
  | "arrotondata"
  | "rombo"
  | "esagono"
  | "stella"
  | "cuore";

export const FRAMES: { value: FrameName; label: string }[] = [
  { value: "none", label: "Nessuna" },
  { value: "cerchio", label: "Cerchio" },
  { value: "arrotondata", label: "Arrotondata" },
  { value: "rombo", label: "Rombo" },
  { value: "esagono", label: "Esagono" },
  { value: "stella", label: "Stella" },
  { value: "cuore", label: "Cuore" },
];

const polygonPoints = (sides: number, r: number, rot = -Math.PI / 2) =>
  Array.from({ length: sides }, (_, i) => {
    const a = rot + (i * 2 * Math.PI) / sides;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });

const starPoints = (r: number) => {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push({ x: rad * Math.cos(a), y: rad * Math.sin(a) });
  }
  return pts;
};

/** Crea la forma di clip centrata sull'origine, per un'immagine w×h. */
export const makeFrameClip = (
  name: FrameName,
  w: number,
  h: number,
): fabric.Object | null => {
  const r = Math.min(w, h) / 2;

  switch (name) {
    case "cerchio":
      return new fabric.Circle({
        radius: r,
        originX: "center",
        originY: "center",
      });
    case "arrotondata": {
      const rad = Math.min(w, h) / 6;
      return new fabric.Rect({
        width: w,
        height: h,
        rx: rad,
        ry: rad,
        originX: "center",
        originY: "center",
      });
    }
    case "rombo":
      return new fabric.Polygon(polygonPoints(4, r), {
        originX: "center",
        originY: "center",
      });
    case "esagono":
      return new fabric.Polygon(polygonPoints(6, r), {
        originX: "center",
        originY: "center",
      });
    case "stella":
      return new fabric.Polygon(starPoints(r), {
        originX: "center",
        originY: "center",
      });
    case "cuore": {
      // cuore parametrico, scalato al raggio
      const s = r / 16;
      const path = new fabric.Path(
        "M 0 6 C 0 -2 -16 -2 -16 6 C -16 12 -6 18 0 24 C 6 18 16 12 16 6 C 16 -2 0 -2 0 6 Z",
        { originX: "center", originY: "center" },
      );
      path.scaleX = s;
      path.scaleY = s;
      return path;
    }
    case "none":
    default:
      return null;
  }
};

export const getFrameName = (o?: fabric.Object | null): FrameName =>
  (((o as any)?.frameName as FrameName) ?? "none");

export const applyFrame = (img: fabric.Image, name: FrameName) => {
  (img as any).frameName = name === "none" ? undefined : name;
  const clip = makeFrameClip(name, img.width ?? 100, img.height ?? 100);
  img.clipPath = clip ?? undefined;
  img.dirty = true;
};
