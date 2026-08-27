// ─────────────────────────────────────────────────────────────────────────────
// GRADIENTE LINEARE — estratto da use-editor (26/8, settimo split).
//
// La stessa matematica viveva DUE volte nel hook: `applyGradientFill` (sulla
// selezione) e `setBackgroundGradient` (sul workspace) costruivano lo stesso
// fabric.Gradient riga per riga. Qui il costruttore è uno solo; il hook tiene
// le due righe di aggancio.
//
// Lineare a N colori, angolo in gradi; coords in percentuale così la
// sfumatura segue l'oggetto a qualsiasi dimensione. fabric la serializza
// nativamente nel JSON (round-trip gratis).
//
// Riceve le dipendenze in modo esplicito (canvas, save) invece di leggerle
// dalla chiusura del hook: è ciò che lo rende leggibile senza avere in testa
// duemila righe di contesto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

/** Il fabric.Gradient lineare condiviso: centro 0.5,0.5, semiasse lungo l'angolo. */
export const gradienteLineare = (colors: string[], angleDeg: number) => {
  const rad = ((angleDeg % 360) * Math.PI) / 180;
  const dx = Math.cos(rad) / 2;
  const dy = Math.sin(rad) / 2;
  return new fabric.Gradient({
    type: "linear",
    gradientUnits: "percentage",
    coords: { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy },
    colorStops: colors.map((color, i) => ({
      offset: colors.length === 1 ? 0 : i / (colors.length - 1),
      color,
    })),
  });
};

/** GRADIENTI (richiesta Marco 18/7): riempimento sfumato per testi, forme e simboli. */
export const applicaGradienteSelezione = (
  canvas: fabric.Canvas,
  save: () => void,
  colors: string[],
  angleDeg: number,
) => {
  const objs = canvas.getActiveObjects();
  if (!objs.length || colors.length < 2) return;
  objs.forEach((o) => {
    o.set({ fill: gradienteLineare(colors, angleDeg) });
  });
  canvas.requestRenderAll();
  save();
};


// ── GLI STOP ESPLICITI (voce 230, 26/8) ─────────────────────────────────────
// Fino a oggi i colori erano equidistanti per costruzione (`i / (n - 1)`):
// la posizione di ogni tappa non si poteva decidere. E il gradiente appena
// applicato non si poteva RILEGGERE: la scheda del pannello lo rispecchiava
// ma il tocco apriva il selettore di tinta unita — il difetto fotografato da
// Marco. Qui sotto: il costruttore da stop espliciti, la lettura inversa e
// il radiale.
export type StopGradiente = { offset: number; color: string };

export const gradienteDaStops = (
  stops: StopGradiente[],
  angleDeg: number,
): fabric.Gradient => {
  const ord = [...stops].sort((a, b) => a.offset - b.offset);
  const rad = ((angleDeg % 360) * Math.PI) / 180;
  const dx = Math.cos(rad) / 2;
  const dy = Math.sin(rad) / 2;
  return new fabric.Gradient({
    type: "linear",
    gradientUnits: "percentage",
    coords: { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy },
    colorStops: ord.map((s) => ({ offset: s.offset, color: s.color })),
  });
};

export const gradienteRadiale = (stops: StopGradiente[]): fabric.Gradient => {
  const ord = [...stops].sort((a, b) => a.offset - b.offset);
  return new fabric.Gradient({
    type: "radial",
    gradientUnits: "percentage",
    coords: { x1: 0.5, y1: 0.5, r1: 0, x2: 0.5, y2: 0.5, r2: 0.5 },
    colorStops: ord.map((s) => ({ offset: s.offset, color: s.color })),
  });
};

/** Il gradiente LETTO dall'oggetto, pronto per essere rieditato: stops,
    angolo (solo lineare) e tipo. Null se il fill non e' un gradiente. */
export const leggiGradiente = (
  fill: unknown,
): { stops: StopGradiente[]; angleDeg: number; radiale: boolean } | null => {
  const f = fill as { colorStops?: { offset: number; color: string }[]; type?: string; coords?: Record<string, number> } | null;
  if (!f || !Array.isArray(f.colorStops) || f.colorStops.length < 2) return null;
  const stops = [...f.colorStops]
    .sort((a, b) => a.offset - b.offset)
    .map((s) => ({ offset: s.offset, color: s.color }));
  const radiale = f.type === "radial";
  let angleDeg = 90;
  if (!radiale) {
    const c = f.coords ?? {};
    const dx = (c.x2 ?? 1) - (c.x1 ?? 0);
    const dy = (c.y2 ?? 0) - (c.y1 ?? 0);
    // ⚠️ LA STESSA CONVENZIONE DELLO SCRITTORE (gradienteDaStops): seno e
    // coseno usano l'angolo direttamente, quindi la lettura e' atan2 nudo.
    // Il +90 e' la convenzione del CSS (0deg su) e vive solo nell'anteprima
    // di getActiveFillDisplay — mescolare le due faceva 45 -> 135 al rientro.
    angleDeg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  }
  return { stops, angleDeg, radiale };
};

/** Applica il gradiente costruito dagli stop alla selezione. Il numero magico
    dei gradi segue la stessa convenzione della lettura (+90), cosi' cio' che
    si rilegge e cio' che si applica usano la stessa matematica. */
export const applicaGradienteStops = (
  canvas: fabric.Canvas,
  save: () => void,
  stops: StopGradiente[],
  angleDeg: number,
  radiale = false,
) => {
  const objs = canvas.getActiveObjects();
  if (!objs.length || stops.length < 2) return;
  objs.forEach((o) => {
    o.set({
      fill: radiale ? gradienteRadiale(stops) : gradienteDaStops(stops, angleDeg),
    });
  });
  canvas.requestRenderAll();
  save();
};

/** ── L'AGGANCIO PER IL HOOK (voce 230) ──
    Le due voci dell'API dell'editor come factory: il hook le tiene in due
    righe invece di dieci — il tetto del file non si alza. */
export const creaStrumentiGradiente = (
  canvas: fabric.Canvas,
  save: () => void,
  attivo: () => fabric.Object | undefined,
) => ({
  applyGradientStops: (
    stops: { offset: number; color: string }[],
    angleDeg: number,
    radiale = false,
  ) => applicaGradienteStops(canvas, save, stops, angleDeg, radiale),
  getActiveGradient: () => leggiGradiente(attivo()?.get('fill')),
});
