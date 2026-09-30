import { fabric } from "fabric";

import { FX_APPLY, FxType } from "@/features/editor/utils/fx-core";

// ─────────────────────────────────────────────────────────────────────────────
// Wrapper fabric per gli effetti V2: classi filtro con SOLO applyTo2d.
// Doppia rete di persistenza: (1) la proprietà custom `fx` sull'immagine
// (in JSON_KEYS) fa ricostruire la catena via rebuildImageFilters; (2) le
// classi sono comunque registrate con fromObject, così anche i `filters`
// serializzati da fabric si riagganciano al load senza errori.
// ⚠️ Richiedono il backend filtri 2D (fabric.Canvas2dFilterBackend): con
// il backend WebGL un filtro senza shader diventerebbe un no-op silenzioso.
// Il backend viene forzato a 2D in use-editor all'init del canvas.
// ─────────────────────────────────────────────────────────────────────────────

export const FX_CLASS_NAME = {
  posterize: "ImmPosterize",
  halftone: "ImmHalftone",
  dot: "ImmDotPattern",
  glitch: "ImmGlitch",
  "cross-cut": "ImmCrossCut",
  linocut: "ImmLinocut",
  outliner: "ImmOutliner",
  liquid: "ImmLiquid",
  shifter: "ImmShifter",
  pixelize: "ImmPixelize",
  cartone: "ImmCartone",
} as const satisfies Record<Exclude<FxType, "none">, string>;

const registerFx = (fxKey: Exclude<FxType, "none">) => {
  const type = FX_CLASS_NAME[fxKey];
  const F = fabric.Image.filters;
  if (F[type]) return F[type]; // già registrato (HMR)
  const Klass = fabric.util.createClass(F.BaseFilter, {
    type,
    amount: 5,
    applyTo2d(opzioni: { imageData: ImageData }) {
      try {
        FX_APPLY[fxKey](opzioni.imageData, this.amount);
      } catch {
        // mai far morire il render per un effetto
      }
    },
    toObject() {
      return { type: this.type, amount: this.amount };
    },
  });
  Klass.fromObject = (obj?: { amount?: number }) => new Klass({ amount: obj?.amount ?? 5 });
  F[type] = Klass;
  return Klass;
};

registerFx("posterize");
registerFx("halftone");
registerFx("dot");
registerFx("glitch");
registerFx("cross-cut");
registerFx("linocut");
registerFx("outliner");
registerFx("liquid");
registerFx("shifter");
registerFx("pixelize");
registerFx("cartone"); // voce 112-t1

/** Crea l'istanza del filtro per un tipo fx (null per "none"). */
export const makeFxFilter = (type: FxType, amount: number) => {
  if (type === "none") return null;
  const F = fabric.Image.filters;
  const Klass = F[FX_CLASS_NAME[type]];
  return Klass ? new Klass({ amount }) : null;
};
