// ─────────────────────────────────────────────────────────────────────────────
// MODELLO DATI DELLO STUDIO VIDEO (28/7).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Prima il montaggio viveva dentro `app/video/page.tsx`, in un componente solo
// da 1.531 righe. Il testo non era un OGGETTO: era un campo della clip
// (`caption`) con una posizione a tre valori — `top | center | bottom`. Da lì
// veniva la segnalazione di Marco: «gli elementi testuali non possono essere
// posizionati liberamente nella parte inferiore del video». Non era un difetto
// di trascinamento: era il modello dati che non aveva un posto dove scrivere
// «questo testo sta a questa coordinata». Nessuna correzione dell'interfaccia
// avrebbe potuto risolverlo.
//
// E i file erano oggetti `File` tenuti in memoria, quindi un progetto non si
// poteva salvare né riaprire: bastava un ricaricamento per perdere tutto.
//
// ── LA SCELTA CHE VIENE DA OpenCut Classic (MIT) ──
// Studiando `opencut-classic` (apps/web/src/timeline/types.ts e
// params/registry.ts) la lezione è che la posizione NON appartiene al tipo
// dell'elemento: vive in un insieme di parametri uniforme, che il pannello
// proprietà, il renderer e l'esportazione leggono TUTTI dallo stesso posto.
// È quella condivisione — non un accorgimento nel codice di export — a
// garantire che l'anteprima e il file finale coincidano.
// Qui il concetto è reimplementato in forma più piccola e adatta a Immaginia:
// nessuna dipendenza importata, nessun registro generico di cui non abbiamo
// ancora bisogno.
//
// ── COORDINATE NORMALIZZATE, E PERCHÉ ──
// `x` e `y` sono FRAZIONI del fotogramma, non pixel: `{x: 0.5, y: 0.5}` è il
// centro, `{x: 0.5, y: 0.9}` è in basso al centro. Il motivo è il requisito
// «la posizione deve rimanere corretta cambiando formato»: un testo messo in
// basso in 16:9 deve restare in basso in 9:16, e con i pixel non potrebbe —
// finirebbe fuori dal fotogramma o a metà altezza. Con le frazioni il cambio
// di formato non richiede alcuna conversione, ed è per costruzione che la
// posizione sopravvive.
// ─────────────────────────────────────────────────────────────────────────────

import { durataConVelocita } from "./clip-speed";

/** Formati supportati. Le proporzioni sono quelle richieste dalle piattaforme. */
export type VideoFormatId = "16:9" | "9:16" | "1:1" | "4:5";

export interface VideoFormat {
  id: VideoFormatId;
  width: number;
  height: number;
}

export const VIDEO_FORMATS: Record<VideoFormatId, VideoFormat> = {
  "16:9": { id: "16:9", width: 1920, height: 1080 },
  "9:16": { id: "9:16", width: 1080, height: 1920 },
  "1:1": { id: "1:1", width: 1080, height: 1080 },
  "4:5": { id: "4:5", width: 1080, height: 1350 },
};

/** Allineamento del testo rispetto al proprio punto di ancoraggio. */
export type TextAlign = "left" | "center" | "right";

/**
 * Un testo sovrimpresso: un OGGETTO con vita propria, non una proprietà della
 * clip. Ha un suo tempo di comparsa, una sua posizione libera e un suo stile.
 */
export interface TextOverlay {
  id: string;
  text: string;

  // ── posizione, in frazioni del fotogramma (0..1) ──
  /** 0 = bordo sinistro, 0.5 = centro, 1 = bordo destro. */
  x: number;
  /** 0 = bordo alto, 0.5 = centro, 1 = bordo basso. */
  y: number;

  // ── tempo, in secondi sul montaggio ──
  start: number;
  end: number;

  // ── aspetto ──
  /** Frazione dell'ALTEZZA del fotogramma: così il corpo scala col formato. */
  fontSize: number;
  color: string;
  fontWeight: number;
  fontFamily: string;
  align: TextAlign;
  /** 0..1 */
  opacity: number;
  /** Gradi. */
  rotation: number;
  /** Contorno scuro dietro le lettere: rende leggibile su qualsiasi immagine. */
  outline: boolean;
  /** Riquadro pieno dietro il testo (`null` = nessuno). */
  background: string | null;
  /** Larghezza massima come frazione della larghezza del fotogramma. */
  maxWidth: number;
  /** Animazione di ingresso e uscita. */
  animation: TextAnimation;
}

export type TextAnimation = "none" | "fade" | "rise" | "pop";

/** Quanto dura l'animazione di ingresso/uscita di un testo, in secondi. */
export const TEXT_ANIM_DUR = 0.35;

/** Un pezzo di montaggio: un video o un'immagine. */
export interface VideoClip {
  id: string;
  kind: "video" | "image";
  /** Chiave dell'asset nel deposito locale: il `File` non è serializzabile. */
  assetId: string;
  name: string;
  /** Durata della sorgente (video). */
  mediaDur: number;
  /** Taglio, in secondi sulla sorgente (video). */
  start: number;
  end: number;
  /** Durata scelta per le immagini. */
  imgDur: number;
  filter: string;
  muted: boolean;
  fade: boolean;
  rotate: number;
  /** Volume della clip, 0..1. */
  volume: number;
  /**
   * Velocita' di riproduzione (30/7): 0.25 = rallentatore, 4 = accelerato.
   * Facoltativa perche' i progetti salvati prima non ce l'hanno — e un
   * progetto vecchio deve riaprirsi, non rifiutarsi.
   */
  speed?: number;
}

/** Il documento del progetto: tutto ciò che serve per ricostruirlo. */
export interface VideoProject {
  /** Versione dello schema: serve per migrare senza perdere i progetti. */
  version: 1;
  id: string;
  name: string;
  format: VideoFormatId;
  clips: VideoClip[];
  overlays: TextOverlay[];
  music: { assetId: string; name: string; volume: number } | null;
  updatedAt: number;
}

export const clipDuration = (c: VideoClip): number =>
  c.kind === "image"
    ? c.imgDur
    : durataConVelocita(Math.max(0.05, c.end - c.start), c.speed);

export const projectDuration = (p: VideoProject): number =>
  p.clips.reduce((s, c) => s + clipDuration(c), 0);

/** Il fotogramma del progetto, in pixel. */
export const projectFrame = (p: VideoProject): VideoFormat =>
  VIDEO_FORMATS[p.format] ?? VIDEO_FORMATS["16:9"];

const uid = (p: string) => p + Math.random().toString(36).slice(2, 9);

export const newTextOverlay = (partial: Partial<TextOverlay> = {}): TextOverlay => ({
  id: uid("t"),
  text: "Testo",
  // Nasce al centro-basso: è dove un titolo va a finire nove volte su dieci, e
  // dove il modello di prima NON permetteva di metterlo liberamente.
  x: 0.5,
  y: 0.82,
  start: 0,
  end: 3,
  fontSize: 0.075,
  color: "#ffffff",
  fontWeight: 700,
  fontFamily: "Inter, system-ui, sans-serif",
  align: "center",
  opacity: 1,
  rotation: 0,
  outline: true,
  background: null,
  maxWidth: 0.86,
  animation: "fade",
  ...partial,
});

export const newProject = (name: string): VideoProject => ({
  version: 1,
  id: uid("v"),
  name,
  format: "16:9",
  clips: [],
  overlays: [],
  music: null,
  updatedAt: 0,
});

/**
 * Riporta un valore dentro [0,1].
 *
 * Il trascinamento non deve poter spingere un testo FUORI dal fotogramma: da
 * lì non si recupera più se non a mano, e l'utente non capisce dove sia finito.
 * Restare sul bordo è sempre una posizione raggiungibile.
 */
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
