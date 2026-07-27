// ─────────────────────────────────────────────────────────────────────────────
// NUMERI E STATISTICHE (27/7, voce C4).
//
// Un grafico **confronta**, una statistica **dichiara**. Sono due cose diverse
// e noi avevamo solo la prima: per scrivere «l'87% dei clienti torna» bisognava
// mettere a mano un testo grande, un testo piccolo sotto, e allinearli.
//
// Sono l'elemento più copiato dalle infografiche, e in Visme hanno un pannello
// tutto loro («Stats & Figures»). Qui ce ne sono tre, che coprono quasi tutto
// quello che si vede in giro:
//
// · **anello** — una percentuale disegnata come corona circolare;
// · **barra** — la stessa cosa, quando lo spazio è largo e basso;
// · **pittogramma** — dieci sagome di cui alcune piene: il modo più immediato
//   di dire «sette su dieci» a chi le percentuali non le legge.
//
// Modulo puro: entra un numero, esce la geometria. Niente Fabric, niente DOM.
//
// ── LA COSA CHE SI SBAGLIA SEMPRE ──
// L'arco di una corona circolare parte da **ore dodici** e gira in senso
// orario. È come lo legge chiunque, ed è l'opposto di come lo disegna la
// matematica: l'angolo zero, nel piano cartesiano, è a ore tre e si gira in
// senso antiorario. Sbagliarlo non dà errore — dà un anello che parte da destra
// e sembra semplicemente «storto».
// ─────────────────────────────────────────────────────────────────────────────

/** Percentuale riportata sempre fra 0 e 100, anche se arriva sporca. */
export const clampPercent = (valore: number): number => {
  if (!Number.isFinite(valore)) return 0;
  return Math.max(0, Math.min(100, valore));
};

export interface RingGeometry {
  /** Tracciato SVG della corona piena, pronto per `fabric.Path`. */
  path: string;
  /** Tracciato dell'anello di sfondo, sempre completo. */
  track: string;
  size: number;
}

const punto = (cx: number, cy: number, r: number, gradi: number) => {
  // −90 porta lo zero a ore dodici; il segno positivo tiene il senso orario.
  const rad = ((gradi - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

/**
 * La corona circolare che rappresenta una percentuale.
 *
 * Il cerchio completo non si può disegnare con un arco solo: a 360 gradi il
 * punto di partenza e quello di arrivo coincidono, e il comando `A` dell'SVG
 * non disegna niente. Al 100% si usano **due semiarchi**, che è il rimedio
 * classico e l'unico che non lascia una tacca visibile.
 */
export const ringPath = (
  percent: number,
  { size = 200, thickness = 24 }: { size?: number; thickness?: number } = {},
): RingGeometry => {
  const p = clampPercent(percent);
  const spessore = Math.max(1, Math.min(size / 2 - 1, thickness));
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - spessore / 2;

  const corona = (da: number, a: number) => {
    const inizio = punto(cx, cy, r, da);
    const fine = punto(cx, cy, r, a);
    const grande = a - da > 180 ? 1 : 0;
    return `M ${inizio.x} ${inizio.y} A ${r} ${r} 0 ${grande} 1 ${fine.x} ${fine.y}`;
  };

  const track = `${corona(0, 180)} ${corona(180, 360)}`;
  let path: string;
  if (p <= 0) {
    path = "";
  } else if (p >= 100) {
    path = track;
  } else {
    path = corona(0, (p / 100) * 360);
  }
  return { path, track, size };
};

export interface BarGeometry {
  width: number;
  height: number;
  /** Larghezza della parte piena. */
  filled: number;
}

/**
 * La barra: la stessa percentuale dove lo spazio è largo e basso.
 *
 * A percentuali molto piccole la parte piena resta comunque visibile: una barra
 * all'1% disegnata a un pixel sembra vuota, e «vuota» e «quasi vuota» sono due
 * informazioni diverse.
 */
export const barGeometry = (
  percent: number,
  { width = 400, height = 40, minimo = 4 }: { width?: number; height?: number; minimo?: number } = {},
): BarGeometry => {
  const p = clampPercent(percent);
  const w = Math.max(1, width);
  const pieno = (p / 100) * w;
  return {
    width: w,
    height: Math.max(1, height),
    filled: p <= 0 ? 0 : Math.max(Math.min(minimo, w), pieno),
  };
};

/**
 * Il pittogramma: quante sagome accendere su quante.
 *
 * Si arrotonda al più vicino, non per difetto: al 96% su dieci sagome, per
 * difetto se ne accenderebbero nove — e nove su dieci non è novantasei per
 * cento, è novanta. L'arrotondamento al più vicino dice la cosa più giusta che
 * dieci sagome possano dire.
 *
 * Ma non si arriva mai a «tutte» se la percentuale non è cento: «dieci su
 * dieci» significa *tutti*, e dirlo al 96% è una bugia piccola ma è una bugia.
 */
export const pictogramFilled = (percent: number, totale = 10): number => {
  const p = clampPercent(percent);
  const n = Math.max(1, Math.round(totale));
  if (p >= 100) return n;
  if (p <= 0) return 0;
  return Math.min(n - 1, Math.max(1, Math.round((p / 100) * n)));
};

/** Il testo grande al centro, scritto come lo si legge. */
export const formatPercent = (percent: number, decimali = 0): string => {
  const p = clampPercent(percent);
  const n = Math.max(0, Math.min(2, Math.round(decimali)));
  return `${p.toFixed(n)}%`;
};
