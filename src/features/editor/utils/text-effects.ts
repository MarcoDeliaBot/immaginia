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
  | "gradiente"
  | "eco"
  | "glitch";

export const TEXT_EFFECTS: { value: TextEffect; label: string }[] = [
  { value: "none", label: "Nessuno" },
  { value: "ombra", label: "Ombra" },
  { value: "lift", label: "Lift" },
  { value: "contorno", label: "Contorno" },
  { value: "neon", label: "Neon" },
  { value: "splice", label: "Splice" },
  { value: "sfondo", label: "Sfondo" },
  { value: "gradiente", label: "Gradiente" },
  { value: "eco", label: "Eco" },
  { value: "glitch", label: "Glitch" },
];

// ── Eco / Glitch (#67): Fabric ha UNA sola shadow per oggetto, non basta per
// ripetizioni multiple. Qui si sovrascrive `_render` sul PROTOTIPO di
// Textbox una volta sola (stesso principio della maniglia di rotazione qui
// sopra): ogni istanza continua a disegnarsi da sola, ma se ha
// `textEffect` "eco"/"glitch" disegna prima le copie sfalsate e poi
// l'originale nitido sopra. Attivo per QUALSIASI Textbox, anche dopo un
// caricamento da JSON, perché legge `textEffect` (già serializzato) invece
// di dipendere da un hook per-istanza che si perderebbe al reload.
let __textFxReady = false;
function setupTextFxRender() {
  if (__textFxReady || typeof window === "undefined") return;
  __textFxReady = true;

  const proto = fabric.Textbox.prototype as any;
  const orig = proto._render as (ctx: CanvasRenderingContext2D) => void;
  if (typeof orig !== "function") return;

  proto._render = function (this: fabric.Textbox, ctx: CanvasRenderingContext2D) {
    const effect = (this as any).textEffect as TextEffect | undefined;
    const fontSize = this.fontSize ?? 32;
    const baseAlpha = ctx.globalAlpha;

    if (effect === "eco") {
      const steps = 4;
      const dx = fontSize * 0.085;
      const dy = fontSize * 0.085;
      for (let i = steps; i >= 1; i--) {
        ctx.save();
        ctx.globalAlpha = baseAlpha * 0.14;
        ctx.translate(dx * i, dy * i);
        orig.call(this, ctx);
        ctx.restore();
      }
      orig.call(this, ctx);
      return;
    }

    if (effect === "glitch") {
      // ombra colorata disegnata a mano sul contesto (ctx.shadowColor/…)
      // invece di passare da `this.shadow`: Fabric legge `this.shadow` UNA
      // volta nel wrapper esterno `render()`, PRIMA di arrivare qui dentro,
      // quindi assegnarlo a runtime dentro `_render` arriva troppo tardi e
      // non produce nessun effetto visibile. Impostare le proprietà native
      // del canvas invece funziona sempre, indipendentemente da quando
      // Fabric stesso guarda `this.shadow`.
      const off = Math.max(3, fontSize * 0.065);

      ctx.save();
      ctx.globalAlpha = baseAlpha;
      ctx.shadowColor = "#FF2D6B";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = -off;
      ctx.shadowOffsetY = off * 0.3;
      orig.call(this, ctx);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = baseAlpha;
      ctx.shadowColor = "#26E0FF";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = off;
      ctx.shadowOffsetY = -off * 0.3;
      orig.call(this, ctx);
      ctx.restore();

      return;
    }

    orig.call(this, ctx);
  };
}
setupTextFxRender();

// gli effetti eco/glitch disegnano copie sfalsate FUORI dal riquadro che
// Fabric usa per la cache offscreen: senza disattivarla verrebbero tagliate.
// Stessa necessità della curva qui sotto — le due condizioni si combinano.
const needsUncachedRender = (o: fabric.Object): boolean => {
  const effect = (o as any).textEffect as TextEffect | undefined;
  const curve = (o as any).curve as number | undefined;
  return effect === "eco" || effect === "glitch" || !!curve;
};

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
    case "eco":
    case "glitch":
      // il disegno vero e proprio (copie sfalsate) lo fa _render, patchato
      // una volta sola sul prototipo in setupTextFxRender(); qui basta aver
      // salvato textEffect e aver azzerato shadow/stroke/fill sopra.
      break;
    case "none":
    default:
      break;
  }

  t.set({ objectCaching: !needsUncachedRender(t) });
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
    t.set({ objectCaching: !needsUncachedRender(t) });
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
