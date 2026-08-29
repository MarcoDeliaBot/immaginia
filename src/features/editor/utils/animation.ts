// ─────────────────────────────────────────────────────────────────────────────
// ANIMAZIONI — il modello temporale del documento (27/7, A1 in roadmap).
//
// La roadmap era esplicita su cosa NON deve essere: «non è "una dissolvenza"».
// Un'animazione seria è un **modello temporale sul documento**: ogni elemento ha
// un'entrata, un'uscita e un eventuale ciclo; ogni pagina ha una durata; e c'è
// una linea del tempo globale che le mette in fila.
//
// ── PERCHÉ QUESTO FILE NON SA CHE FABRIC ESISTE ──
// Entra «che ora è», esce «come dev'essere disegnato ogni elemento in
// quell'istante»: opacità, spostamento, ingrandimento, rotazione. Tutto il
// resto — applicarlo agli oggetti, riprodurre, registrare — sta altrove. Così le
// regole del tempo si verificano per intero senza aprire un browser, ed è la
// parte che sbaglia più facilmente.
//
// ── LA SCELTA SULL'EXPORT, PRESA QUI E NON DOPO ──
// La roadmap chiedeva di decidere WebCodecs contro ffmpeg.wasm **insieme** al
// modello, non a valle. La decisione è scritta per esteso in
// `editor-animation.ts`, ed è vincolata da questo file in un punto preciso: i
// fotogrammi si chiedono a un **istante**, non a un indice. Un modello a indici
// legherebbe il documento al frame rate del codificatore scelto oggi; a istanti,
// lo stesso documento rende a 12, 25 o 60 fotogrammi al secondo senza cambiare
// una riga. È ciò che rende la scelta del codificatore reversibile.
// ─────────────────────────────────────────────────────────────────────────────

export type AnimKind =
  | "nessuna"
  | "rimbalzo"
  | "dissolvenza"
  | "scorri-su"
  | "scorri-giu"
  | "scorri-sinistra"
  | "scorri-destra"
  | "ingrandisci"
  | "rimpicciolisci";

export type LoopKind = "nessuno" | "pulsa" | "ondeggia" | "ruota";

export interface ObjectAnimation {
  /** L'id dell'oggetto: gli oggetti si spostano e si riordinano, l'id no. */
  objectId: string;
  entry: AnimKind;
  exit: AnimKind;
  loop: LoopKind;
  /** Secondi. L'entrata parte a `delay` dall'inizio della pagina. */
  delay: number;
  /** Durata dell'entrata e dell'uscita, in secondi. */
  duration: number;
}

export interface PageAnimation {
  /** Quanto dura la pagina, in secondi. */
  seconds: number;
  objects: ObjectAnimation[];
}

/**
 * VOCE 239 — chi ha chiesto meno movimento nel sistema (prefers-reduced-motion)
 * riceve solo la dissolvenza: opacità sì, spostamenti e scalature no. Lo stato
 * torna nella stessa forma, così chi lo applica non ha ramificazioni.
 */
export const statoSenzaMovimento = (s: ObjectState): ObjectState => ({
  opacity: s.opacity,
  dx: 0,
  dy: 0,
  scale: 1,
  angle: 0,
});

/** Come dev'essere disegnato un elemento in un dato istante. */
export interface ObjectState {
  opacity: number;
  /** Spostamento in frazione della misura dell'oggetto, non in pixel. */
  dx: number;
  dy: number;
  scale: number;
  /** Gradi. */
  angle: number;
}

export const NEUTRO: ObjectState = { opacity: 1, dx: 0, dy: 0, scale: 1, angle: 0 };

export const DURATA_MIN = 0.5;
export const DURATA_MAX = 30;
export const DEFAULT_PAGE_SECONDS = 4;

const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

/**
 * L'ammorbidimento del movimento.
 *
 * Un'animazione lineare si riconosce subito e sembra fatta male: le cose vere
 * partono in fretta e si posano piano. Questa è la cubica «ease-out», la stessa
 * curva che usano i sistemi operativi per le finestre.
 */
export const easeOut = (t: number): number => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};

/** L'entrata è ease-out, l'uscita è il suo specchio: parte piano e accelera. */
export const easeIn = (t: number): number => {
  const x = clamp01(t);
  return x * x * x;
};

/**
 * Lo stato di un effetto a un avanzamento `p` (0 = inizio, 1 = finito).
 *
 * `verso` distingue entrata da uscita: la stessa animazione percorsa al
 * contrario. Scrivere due tabelle separate vorrebbe dire poterle far divergere,
 * e prima o poi qualcuno aggiungerebbe un effetto solo a una delle due.
 */
export const effectState = (kind: AnimKind, p: number, verso: "entra" | "esce"): ObjectState => {
  if (kind === "nessuna") return { ...NEUTRO };
  // In entrata l'oggetto va da «assente» a «a posto»; in uscita il contrario.
  const t = verso === "entra" ? easeOut(clamp01(p)) : 1 - easeIn(clamp01(p));
  const mancante = 1 - t;
  switch (kind) {
    case "dissolvenza":
      return { ...NEUTRO, opacity: t };
    case "scorri-su":
      return { ...NEUTRO, opacity: t, dy: mancante };
    case "scorri-giu":
      return { ...NEUTRO, opacity: t, dy: -mancante };
    case "scorri-sinistra":
      return { ...NEUTRO, opacity: t, dx: mancante };
    case "scorri-destra":
      return { ...NEUTRO, opacity: t, dx: -mancante };
    case "rimbalzo":
      // VOCE 239: il rimbalzo supera il punto d'arrivo e ci torna — la curva
      // easeOutBack supera 1 e rientra. Parte da 0,6 come l'ingrandisci.
      {
        const rimbalzo = 1 + 1.70158 * Math.pow(t - 1, 3) + 2.70158 * Math.pow(t - 1, 2);
        return { ...NEUTRO, opacity: t, scale: Math.max(0.05, 0.6 + 0.4 * rimbalzo) };
      }
    case "ingrandisci":
      // Da 0,6 e non da 0: un oggetto che nasce da un punto sembra un difetto
      // di disegno, non un'entrata.
      return { ...NEUTRO, opacity: t, scale: 0.6 + 0.4 * t };
    case "rimpicciolisci":
      return { ...NEUTRO, opacity: t, scale: 1.4 - 0.4 * t };
    default:
      return { ...NEUTRO };
  }
};

/**
 * Il contributo del ciclo, che si somma allo stato di base.
 *
 * Il ciclo NON si ferma durante entrata e uscita: un elemento che pulsa e
 * smette di pulsare mentre esce sembra essersi bloccato. Si somma, e basta.
 */
export const loopState = (kind: LoopKind, tempo: number): Partial<ObjectState> => {
  if (kind === "nessuno" || !Number.isFinite(tempo)) return {};
  const giro = Math.sin((tempo / 1.6) * Math.PI * 2);
  switch (kind) {
    case "pulsa":
      return { scale: 1 + giro * 0.04 };
    case "ondeggia":
      return { dy: giro * 0.03 };
    case "ruota":
      return { angle: giro * 3 };
    default:
      return {};
  }
};

const fondi = (base: ObjectState, extra: Partial<ObjectState>): ObjectState => ({
  opacity: base.opacity,
  dx: base.dx + (extra.dx ?? 0),
  dy: base.dy + (extra.dy ?? 0),
  scale: base.scale * (extra.scale ?? 1),
  angle: base.angle + (extra.angle ?? 0),
});

/**
 * Come dev'essere disegnato l'elemento all'istante `t` della pagina.
 *
 * ── I TRE CASI, E IL QUARTO CHE SI DIMENTICA ──
 * prima dell'entrata · durante l'entrata · a regime · durante l'uscita. Il caso
 * dimenticato è **prima dell'entrata**: senza, un elemento con ritardo di due
 * secondi sarebbe già visibile dal fotogramma zero, e il ritardo non servirebbe
 * a niente. Qui è opacità zero, che è la sola risposta giusta.
 *
 * ── E IL CASO CHE ROMPE TUTTO ──
 * Entrata e uscita che si accavallano, perché la pagina è più corta della somma
 * delle due. Non è un caso di laboratorio: basta accorciare la pagina dopo aver
 * impostato le animazioni. Vince l'uscita — un elemento deve sparire quando la
 * pagina finisce, sempre, o resterebbe impresso sulla pagina dopo.
 */
export const objectStateAt = (anim: ObjectAnimation, t: number, pageSeconds: number): ObjectState => {
  const durata = Math.max(0.01, anim.duration);
  const ritardo = Math.max(0, anim.delay);
  const fine = Math.max(durata, pageSeconds);
  const tempo = Number.isFinite(t) ? Math.max(0, t) : 0;

  const inizioUscita = fine - durata;
  const ciclo = loopState(anim.loop, tempo);

  if (anim.exit !== "nessuna" && tempo >= inizioUscita) {
    const p = (tempo - inizioUscita) / durata;
    return fondi(effectState(anim.exit, p, "esce"), ciclo);
  }
  if (tempo < ritardo) {
    // Non ancora entrato. Se non ha un'entrata, però, dev'essere già lì: un
    // ritardo su «nessuna animazione» non deve far sparire l'elemento.
    if (anim.entry === "nessuna") return fondi({ ...NEUTRO }, ciclo);
    return { ...NEUTRO, opacity: 0 };
  }
  if (tempo < ritardo + durata) {
    const p = (tempo - ritardo) / durata;
    return fondi(effectState(anim.entry, p, "entra"), ciclo);
  }
  return fondi({ ...NEUTRO }, ciclo);
};

/** L'animazione di partenza di un elemento: nessuna, e non invisibile. */
export const defaultAnimation = (objectId: string): ObjectAnimation => ({
  objectId,
  entry: "nessuna",
  exit: "nessuna",
  loop: "nessuno",
  delay: 0,
  duration: 0.6,
});

/**
 * La durata totale del filmato: la somma delle pagine.
 *
 * Una pagina senza durata dichiarata vale il valore predefinito invece di zero:
 * zero significherebbe una pagina che non compare, e chi ha aggiunto una pagina
 * si aspetta di vederla.
 */
export const totalSeconds = (pagine: readonly PageAnimation[]): number =>
  pagine.reduce(
    (somma, p) => somma + (p.seconds > 0 ? Math.min(DURATA_MAX, p.seconds) : DEFAULT_PAGE_SECONDS),
    0,
  );

/** Quale pagina, e a che punto di quella pagina, all'istante `t` del filmato. */
export const locate = (
  pagine: readonly PageAnimation[],
  t: number,
): { index: number; local: number } | null => {
  if (!pagine.length) return null;
  const tempo = Number.isFinite(t) ? Math.max(0, t) : 0;
  let scorso = 0;
  for (let i = 0; i < pagine.length; i += 1) {
    const durata = pagine[i].seconds > 0 ? Math.min(DURATA_MAX, pagine[i].seconds) : DEFAULT_PAGE_SECONDS;
    if (tempo < scorso + durata) return { index: i, local: tempo - scorso };
    scorso += durata;
  }
  // Oltre la fine si resta sull'ultimo fotogramma dell'ultima pagina, invece di
  // tornare `null`: chi chiede l'istante finale esatto vuole l'ultimo
  // fotogramma, non il vuoto.
  const ultima = pagine[pagine.length - 1];
  const durata = ultima.seconds > 0 ? Math.min(DURATA_MAX, ultima.seconds) : DEFAULT_PAGE_SECONDS;
  return { index: pagine.length - 1, local: durata };
};

/**
 * Gli istanti da rendere, dato un frame rate.
 *
 * Istanti e non indici: è la riga che rende reversibile la scelta del
 * codificatore. E l'ULTIMO fotogramma è incluso — con un ciclo `t < totale` un
 * filmato da due secondi a 25 fps ne produrrebbe 50 e finirebbe a 1,96 s,
 * tagliando la fine dell'ultima dissolvenza.
 */
export const frameTimes = (totale: number, fps: number): number[] => {
  const durata = Number.isFinite(totale) && totale > 0 ? totale : 0;
  const rate = Number.isFinite(fps) && fps > 0 ? Math.min(60, fps) : 25;
  if (!durata) return [];
  const quanti = Math.max(1, Math.round(durata * rate));
  const out: number[] = [];
  for (let i = 0; i <= quanti; i += 1) out.push((i / quanti) * durata);
  return out;
};
