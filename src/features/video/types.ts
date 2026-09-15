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
import type { Inquadratura } from "./inquadratura";
import type { KeyframeInquadratura } from "./keyframe";
import { durataMontaggio, type ClipTempo } from "./transizioni";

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
  /**
   * La transizione che ENTRA in questa clip, venendo dalla precedente (2/8).
   *
   * ⚠️ Sta sulla clip che entra, non sulla giunzione, e non e' arbitrario:
   * spostando una clip la sua transizione la segue, e cancellandola sparisce
   * con lei. Un oggetto "giunzione" separato avrebbe richiesto di tenerlo in
   * sincrono a ogni riordino — cioe' un modo in piu' di sbagliare.
   *
   * Sulla PRIMA clip non ha effetto: non c'e' niente da cui uscire. Il calcolo
   * sta in `transizioni.ts`, che e' anche l'unico posto dove si decide quanto
   * dura davvero.
   *
   * Facoltativa: i progetti salvati prima del 2/8 non ce l'hanno.
   */
  transition?: import("./transizioni").Transizione;
  /**
   * Il ritaglio dell'inquadratura (15/8, voce 6): un rettangolo in frazioni
   * della sorgente. Facoltativo, e il motivo e' lo stesso di `speed` e
   * `transition`: i progetti salvati prima non ce l'hanno, e un progetto
   * vecchio deve riaprirsi, non rifiutarsi.
   *
   * Il fotogramma intero NON si scrive: `documento.ts` lo toglie, cosi' un
   * progetto che non usa il ritaglio non cambia di un byte.
   */
  inquadratura?: Inquadratura;
  /**
   * L'inquadratura che si muove nel tempo. Quando ci sono, vincono sul
   * ritaglio fermo — e ne esce **un solo** `crop`, perche' due di fila
   * ritaglierebbero il risultato del primo.
   *
   * ⚠️ Animano DOVE si guarda, non QUANTO: ffmpeg valuta la dimensione del
   * ritaglio una volta sola. Il limite e' scritto in `keyframe.ts`.
   */
  keyframes?: KeyframeInquadratura[];
}

/**
 * Una corsia video della timeline (voce 91, tranche 1). Le corsie NON si
 * sovrappongono nel filmato: il montaggio è la concatenazione delle corsie
 * nell'ordine dei loro numeri — quindi `project.clips` resta il PIATTO che
 * anteprima, esportazione e durata leggono da sempre, e nessun progetto
 * esistente cambia di un fotogramma.
 */
export interface VideoTrack {
  id: string;
  name: string;
  clips: VideoClip[];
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
  /**
   * ⚠️ LEGACY (voce 160): la musica di una volta sola. Si legge ancora per
   * riaprire i progetti salvati prima del 17/8 — `loadProjectDoc` la migra in
   * `audioTracks` — ma non si scrive più: chi salva nuovo scrive la lista.
   */
  music: { assetId: string; name: string; volume: number } | null;
  /**
   * Le tracce audio del progetto con durata (voce 160). Lista, non traccia
   * sola: l'interfaccia di oggi ne carica una, ma il modello non chiude la
   * porta a quelle che verranno — presentazioni e reel devono entrare qui
   * senza riscritture. Facoltativa per lo stesso motivo di `speed`: un
   * documento vecchio deve riaprirsi, non rifiutarsi.
   */
  audioTracks?: import("../durata/audio").TracciaAudio[];
  /**
   * La struttura delle corsie video (voce 91, tranche 1). Si scrive SOLO
   * quando le corsie sono più di una — con una sola, `clips` è già tutto e il
   * documento resta identico a quello di prima. `clips` è il piatto (la
   * concatenazione nell'ordine delle corsie): la struttura serve alla timeline
   * a rimettere ogni clip nella sua riga alla riapertura, perché dal piatto
   * solo non si ricostruisce chi stava dove. Facoltativa per la stessa legge
   * di `audioTracks`: un documento vecchio deve riaprirsi, non rifiutarsi.
   */
  videoTracks?: VideoTrack[];
  updatedAt: number;
}

export const clipDuration = (c: VideoClip): number =>
  c.kind === "image"
    ? c.imgDur
    : durataConVelocita(Math.max(0.05, c.end - c.start), c.speed);

/**
 * La durata del montaggio.
 *
 * ⚠️ NON è più la somma delle clip (2/8): una transizione fa vivere due clip
 * nello stesso secondo, quindi lo toglie dal totale. Il calcolo sta in
 * `transizioni.ts` insieme a quello che decide dove cade ogni clip — sono la
 * stessa cosa vista da due lati, e tenerli in due posti vorrebbe dire vederli
 * divergere il giorno in cui uno dei due cambia.
 */
export const projectDuration = (p: VideoProject): number =>
  durataMontaggio(tempiDi(p.clips));

/**
 * Le clip ridotte a cio' che serve al calcolo del tempo.
 *
 * L'adattatore sta qui e non in `transizioni.ts` perche' quel modulo non deve
 * conoscere `VideoClip`: la pagina dello Studio Video ha un suo tipo di clip e
 * chiama lo stesso calcolo con il proprio adattatore. Un modulo del tempo che
 * conosce due tipi di clip diventa il posto dove si aggiunge il terzo.
 */
export const tempiDi = (clips: VideoClip[]): ClipTempo[] =>
  clips.map((c) => ({ durata: clipDuration(c), transition: c.transition }));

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
