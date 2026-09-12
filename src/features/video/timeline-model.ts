// ─────────────────────────────────────────────────────────────────────────────
// LA TIMELINE, IN NUMERI (28/7).
//
// ── PERCHÉ IL CALCOLO STA FUORI DAL COMPONENTE ──
// Una timeline è fatta di conversioni: secondi che diventano pixel, pixel che
// tornano secondi, bordi che si agganciano, barre che non devono uscire dal
// montaggio. Sono esattamente le cose che si sbagliano di mezzo pixel e che
// nessuno nota finché una clip non si sovrappone alla successiva.
//
// Dentro un componente React quel calcolo non è verificabile: servirebbe un
// browser per chiedergli «dove finisce questa barra?». Qui è puro, quindi un
// test può misurarlo — ed è lo stesso motivo per cui `text-layout.ts` è
// separato dal disegno.
//
// ── LO SNAPPING ESISTE PERCHÉ IL MOUSE NON È PRECISO ──
// Allineare a mano l'inizio di un testo alla fine di una clip è impossibile:
// si sbaglia sempre di qualche centesimo di secondo, e nel filmato si vede uno
// sfarfallio. L'aggancio non è un vezzo, è ciò che rende la timeline usabile.
// ─────────────────────────────────────────────────────────────────────────────

import { montaggio } from "./transizioni";
import { clipDuration, type TextOverlay, type VideoClip } from "./types";

/** Zoom: quanti pixel vale un secondo. */
export const PX_PER_SEC_MIN = 8;
export const PX_PER_SEC_MAX = 240;
export const PX_PER_SEC_DEFAULT = 60;

/** Durata minima di un elemento sulla timeline: sotto, non si afferra più. */
export const MIN_ELEMENT_DUR = 0.2;

/** Distanza in PIXEL entro cui un bordo si aggancia. */
export const SNAP_PX = 8;

export const timeToPx = (time: number, pxPerSec: number): number => time * pxPerSec;

export const pxToTime = (px: number, pxPerSec: number): number =>
  pxPerSec > 0 ? px / pxPerSec : 0;

/** Dove comincia e dove finisce ogni clip sul montaggio. */
export interface ClipSpan<T extends VideoClip = VideoClip> {
  clip: T;
  start: number;
  end: number;
}

/**
 * ⚠️ NON è più la somma delle durate (3/8).
 *
 * Con una transizione due clip vivono lo stesso secondo, quindi la seconda
 * comincia PRIMA che la prima finisca e i due intervalli si sovrappongono. È
 * voluto, e si vede: sulla timeline le due barre si accavallano esattamente
 * per la durata della dissolvenza, che è l'unico modo di far capire a occhio
 * che cosa sta succedendo al montaggio.
 *
 * Il calcolo NON è rifatto qui: si delega a `montaggio()`, lo stesso che usano
 * l'anteprima e l'esportazione. Rifarlo — anche solo la sottrazione, che è una
 * riga — vorrebbe dire due tempi che il giorno in cui uno dei due cambia
 * divergono, e a divergere sarebbero la timeline e il filmato.
 */
export const clipSpans = <T extends VideoClip>(clips: T[]): ClipSpan<T>[] =>
  montaggio(clips.map((c) => ({ durata: clipDuration(c), transition: c.transition }))).map(
    (v, i) => ({ clip: clips[i], start: v.start, end: v.end }),
  );

/**
 * VOCE 165, tranche 2 (244): i bordi delle ALTRE tracce audio — inizio e fine
 * di ognuna, tranne quella che si sta trascinando (`escludiId`): una barra che
 * si agganciasse a sé stessa si inchioderebbe al primo movimento.
 *
 * Una traccia di durata zero (il valore che nasce prima che la pagina legga la
 * durata del file) porta solo il proprio inizio: una fine a `start + 0` è lo
 * stesso punto, e un doppione non dice nulla di nuovo.
 */
export const puntiAudio = (
  tracce: readonly { id: string; start: number; durata: number }[],
  escludiId: string,
): number[] => {
  const punti: number[] = [];
  for (const t of tracce) {
    if (t.id === escludiId) continue;
    punti.push(t.start);
    if (t.durata > 0) punti.push(t.start + t.durata);
  }
  return punti;
};

/**
 * I punti a cui vale la pena agganciarsi: inizio e fine di ogni clip, la testina
 * di riproduzione, lo zero e la fine del montaggio.
 *
 * `extra` (voce 165 tranche 2) sono i bordi delle altre tracce audio, che il
 * chiamante passa solo mentre trascina una barra: le clip e i testi NON
 * cambiano punti — non si aggancia agli altri testi di proposito, e l'audio
 * non deve rubare l'aggancio a chi non lo chiede.
 *
 * Non si aggancia agli altri testi di proposito: due titoli che si toccano non
 * sono un allineamento che qualcuno cerca, mentre un titolo che parte esatto
 * con una clip lo è quasi sempre.
 */
export const snapPoints = (
  clips: VideoClip[],
  playhead: number,
  total: number,
  extra: number[] = [],
): number[] => {
  const punti = [0, total, playhead];
  for (const s of clipSpans(clips)) {
    punti.push(s.start, s.end);
  }
  punti.push(...extra);
  return [...new Set(punti.filter((p) => Number.isFinite(p) && p >= 0))].sort(
    (a, b) => a - b,
  );
};

/**
 * Aggancia un istante al punto notevole più vicino, se è abbastanza vicino.
 * La soglia è in PIXEL, non in secondi: a zoom alto un decimo di secondo è
 * lontano sullo schermo, a zoom basso è attaccato — e ciò che conta è cosa
 * vede chi trascina.
 */
export const snapTime = (
  time: number,
  points: number[],
  pxPerSec: number,
  thresholdPx = SNAP_PX,
): { time: number; snapped: number | null } => {
  let migliore: number | null = null;
  let distanza = Infinity;
  for (const p of points) {
    const d = Math.abs(timeToPx(time, pxPerSec) - timeToPx(p, pxPerSec));
    if (d < distanza) {
      distanza = d;
      migliore = p;
    }
  }
  if (migliore !== null && distanza <= thresholdPx) {
    return { time: migliore, snapped: migliore };
  }
  return { time, snapped: null };
};

/**
 * VOCE 165, tranche 2 (244): `m:ss.d` — il tempo che la barra audio mostra
 * mentre la si trascina. È la logica di `fmtT` della pagina dello Studio
 * Video, spostata qui identica (stesso `toFixed`, stessa sporcatura): due
 * formattazioni dello stesso istante che divergono sono due lingue, e la
 * timeline e il pannello devono parlare quella giusta.
 */
export const formattaIstante = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const ss = (sec - m * 60).toFixed(1);
  return `${m}:${ss.padStart(4, "0")}`;
};

/**
 * Sposta un testo nel tempo mantenendone la durata.
 * Non può uscire dal montaggio: da lì non si recupera col mouse.
 */
export const moveOverlay = (
  overlay: TextOverlay,
  deltaSec: number,
  total: number,
): { start: number; end: number } => {
  const durata = overlay.end - overlay.start;
  // Il tetto è `total`, non `total - durata`: un montaggio può ancora crescere,
  // e impedire di portare un titolo fino in fondo sarebbe più fastidioso che
  // utile. Ma sotto zero no: un tempo negativo non esiste.
  let start = Math.max(0, overlay.start + deltaSec);
  if (total > 0 && start > total) start = total;
  return { start, end: start + durata };
};

/**
 * Accorcia o allunga un testo da un bordo. L'altro bordo resta fermo — è quello
 * che ci si aspetta afferrando un'estremità.
 */
export const resizeOverlay = (
  overlay: TextOverlay,
  edge: "start" | "end",
  nuovoIstante: number,
): { start: number; end: number } => {
  if (edge === "start") {
    const start = Math.min(
      Math.max(0, nuovoIstante),
      overlay.end - MIN_ELEMENT_DUR,
    );
    return { start, end: overlay.end };
  }
  const end = Math.max(nuovoIstante, overlay.start + MIN_ELEMENT_DUR);
  return { start: overlay.start, end };
};

/** Le tracce che la timeline disegna, nell'ordine in cui appaiono. */
export type TrackKind = "video" | "text" | "audio";

export interface TrackDescriptor {
  kind: TrackKind;
  labelKey: string;
  /** Quante barre contiene: una traccia vuota si mostra comunque, spiegata. */
  count: number;
}

export const describeTracks = (
  clips: VideoClip[],
  overlays: TextOverlay[],
  audioTracks: number,
): TrackDescriptor[] => [
  { kind: "video", labelKey: "video.trackVideo", count: clips.length },
  { kind: "text", labelKey: "video.trackText", count: overlays.length },
  // VOCE 160: la corsia audio conta le TRACCE che ci sono. Era un booleano
  // «c'è musica sì/no» — il modello di quando l'audio era uno e senza tempo.
  // Adesso la traccia è un oggetto con il suo posto sulla timeline, e chi
  // guardava il conteggio per capire che cosa si poteva fare ci vede la
  // verità: quante ne stanno.
  { kind: "audio", labelKey: "video.trackAudio", count: audioTracks },
];

/**
 * Larghezza del righello, in pixel.
 *
 * Almeno un fotogramma di margine oltre la fine: senza, l'ultimo elemento
 * finisce incollato al bordo e non si riesce a trascinarlo.
 */
export const timelineWidth = (total: number, pxPerSec: number): number =>
  Math.max(240, timeToPx(total, pxPerSec) + 80);

/**
 * Ogni quanti secondi mettere una tacca, perché restino leggibili a ogni zoom.
 * Sotto i ~60 px fra due tacche i numeri si sovrappongono e il righello smette
 * di dire qualcosa.
 */
export const rulerStep = (pxPerSec: number): number => {
  const passi = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];
  for (const p of passi) {
    if (timeToPx(p, pxPerSec) >= 60) return p;
  }
  return passi[passi.length - 1];
};

/** `mm:ss` per il righello; `m:ss.d` quando lo zoom mostra i decimi. */
export const formatRuler = (sec: number, pxPerSec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  if (rulerStep(pxPerSec) < 1) {
    return `${m}:${s.toFixed(1).padStart(4, "0")}`;
  }
  return `${m}:${String(Math.round(s)).padStart(2, "0")}`;
};

/**
 * Distribuisce i testi su CORSIE, perché due che si sovrappongono nel tempo non
 * possono stare sulla stessa riga.
 *
 * ── PERCHÉ SERVE ──
 * Con una riga sola, tre titoli che si accavallano si disegnano uno sopra
 * l'altro: si vede l'ultimo, gli altri spariscono sotto, e non si capisce più
 * quale barra si sta afferrando. Era il difetto visibile nella prima schermata
 * della timeline — «multi-traccia» con tutti i testi impilati su una traccia
 * sola non è multi-traccia.
 *
 * L'assegnazione è quella classica dei calendari: si ordinano per istante di
 * inizio e si mette ognuno nella prima corsia libera. Deterministica, quindi le
 * barre non saltano di riga a ogni ridisegno — che sarebbe peggio della
 * sovrapposizione.
 */
export const assignLanes = <T extends { id: string; start: number; end: number }>(
  elementi: T[],
): Map<string, number> => {
  const corsie: number[] = []; // per ogni corsia, l'istante in cui si libera
  const out = new Map<string, number>();
  const ordinati = [...elementi].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  );
  for (const el of ordinati) {
    let scelta = corsie.findIndex((libera) => libera <= el.start + 1e-9);
    if (scelta === -1) {
      corsie.push(el.end);
      scelta = corsie.length - 1;
    } else {
      corsie[scelta] = el.end;
    }
    out.set(el.id, scelta);
  }
  return out;
};

/** Quante corsie servono: almeno una, così la traccia vuota resta visibile. */
export const laneCount = (lanes: Map<string, number>): number =>
  Math.max(1, ...[...lanes.values()].map((l) => l + 1), 1);
