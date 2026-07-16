import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Effetti testo (#57) — come il pannello "Effetti" di Canva.
// L'effetto attivo vive nella prop custom `textEffect` (in JSON_KEYS);
// il risultato visivo usa proprietà native di Fabric (shadow, stroke, fill,
// backgroundColor) che si serializzano da sole. La curva usa text-on-path
// e viene ri-applicata al load da applyCurve (prop custom `curve`).
// ─────────────────────────────────────────────────────────────────────────────

export type TextEffect =
  | "none"
  | "ombra"
  | "lift"
  | "contorno"
  | "neon"
  | "splice"
  | "sfondo"
  | "gradiente";

export const TEXT_EFFECTS: { value: TextEffect; label: string }[] = [
  { value: "none", label: "Nessuno" },
  { value: "ombra", label: "Ombra" },
  { value: "lift", label: "Lift" },
  { value: "contorno", label: "Contorno" },
  { value: "neon", label: "Neon" },
  { value: "splice", label: "Splice" },
  { value: "sfondo", label: "Sfondo" },
  { value: "gradiente", label: "Gradiente" },
];

const baseFill = (o: fabric.Object): string => {
  const saved = (o as any).effectBaseFill;
  if (saved) return saved;
  const f = o.fill;
  return typeof f === "string" ? f : "#1A1533";
};

export const applyTextEffect = (o: fabric.Object, effect: TextEffect) => {
  const t = o as fabric.Textbox;
  const fill = baseFill(t);
  (t as any).effectBaseFill = fill; // ricordiamo il colore "vero"
  (t as any).textEffect = effect;

  const fontSize = t.fontSize ?? 32;

  // reset totale, poi si applica il singolo effetto
  t.set({
    shadow: undefined,
    stroke: undefined,
    strokeWidth: 0,
    fill,
    backgroundColor: undefined,
  } as Partial<fabric.Textbox>);

  switch (effect) {
    case "ombra":
      t.set({
        shadow: new fabric.Shadow({
          color: "rgba(26,21,51,0.5)",
          blur: 6,
          offsetX: fontSize * 0.06,
          offsetY: fontSize * 0.1,
        }),
      });
      break;
    case "lift":
      t.set({
        shadow: new fabric.Shadow({
          color: "rgba(26,21,51,0.38)",
          blur: fontSize * 0.35,
          offsetX: 0,
          offsetY: fontSize * 0.12,
        }),
      });
      break;
    case "contorno":
      t.set({
        fill: "transparent",
        stroke: fill,
        strokeWidth: Math.max(1, fontSize / 24),
      });
      break;
    case "neon":
      t.set({
        fill: "#F4E9FF",
        stroke: "#C026D3",
        strokeWidth: Math.max(1, fontSize / 40),
        shadow: new fabric.Shadow({
          color: "#C026D3",
          blur: fontSize * 0.55,
          offsetX: 0,
          offsetY: 0,
        }),
      });
      break;
    case "splice":
      t.set({
        fill: "transparent",
        stroke: fill,
        strokeWidth: Math.max(1, fontSize / 26),
        shadow: new fabric.Shadow({
          color: "rgba(124,58,237,0.55)",
          blur: 0,
          offsetX: fontSize * 0.1,
          offsetY: fontSize * 0.1,
        }),
      });
      break;
    case "sfondo":
      t.set({ backgroundColor: "rgba(124,58,237,0.16)" });
      break;
    case "gradiente":
      t.set({
        fill: new fabric.Gradient({
          type: "linear",
          gradientUnits: "percentage",
          coords: { x1: 0, y1: 0, x2: 1, y2: 0 },
          colorStops: [
            { offset: 0, color: "#7C3AED" },
            { offset: 0.5, color: "#C026D3" },
            { offset: 1, color: "#FFB13D" },
          ],
        }) as unknown as string,
      });
      break;
    case "none":
    default:
      break;
  }

  t.dirty = true;
};

export const getTextEffect = (o?: fabric.Object | null): TextEffect =>
  ((o as any)?.textEffect as TextEffect) ?? "none";

// ── Curva (text-on-path) ────────────────────────────────────────────────────
// amount: -100..100 · 0 = dritto · positivo = arco verso l'alto

export const applyCurve = (o: fabric.Object, amount: number) => {
  const t = o as fabric.Textbox;
  (t as any).curve = amount;

  if (!amount) {
    t.set({ path: undefined } as any);
    t.set({ objectCaching: true });
    t.dirty = true;
    return;
  }

  // larghezza "naturale" del testo (senza path attivo)
  const calc = (t as any).calcTextWidth;
  const w = Math.max(
    40,
    typeof calc === "function" ? calc.call(t) : t.width ?? 200,
  );
  const theta = (Math.abs(amount) / 100) * Math.PI; // fino a mezzo giro
  const r = w / (2 * Math.sin(theta / 2));
  const sweep = amount > 0 ? 1 : 0;

  const path = new fabric.Path(
    `M 0 0 A ${r} ${r} 0 0 ${sweep} ${w} 0`,
    { visible: false },
  );

  t.set({
    path,
    pathAlign: "center",
    pathSide: "left",
    pathStartOffset: 0,
    objectCaching: false,
  } as any);
  t.dirty = true;
};

export const getCurve = (o?: fabric.Object | null): number =>
  Number((o as any)?.curve ?? 0);
