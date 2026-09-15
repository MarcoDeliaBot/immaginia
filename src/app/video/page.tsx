"use client";

/* Attenzione: il guscio di questa pagina e' scritto a mano ed e' CHIARO.
 * Finche' resta cosi', i colori qui dentro non possono passare dai token: se il
 * testo prendesse il tema, di notte si schiarirebbe sopra un fondo che resta
 * chiaro. Prima va deciso il fondo della pagina, poi si converte tutto insieme. */


// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO V2 — TIMELINE (Marco 19/7: "non è affatto uguale a CapCut…
// e devo poter mettere delle immagini"). Rotta verso CapCut/OpenCut:
// · TIMELINE multi-clip: VIDEO e IMMAGINI mescolati in sequenza
// · immagini con durata regolabile, video con taglio per-clip (da…a)
// · riordino, rimozione, anteprima con playhead e scrubber
// · EXPORT MP4 UNICO: ogni clip viene resa uniforme (scale+pad alla
//   risoluzione scelta, 30fps, H.264 + audio AAC — i video muti ricevono
//   una traccia silenziosa) e poi concatenata. Tutto NEL BROWSER con
//   ffmpeg.wasm self-hostato: nessun file lascia il computer.
// Prossime tappe (ROADMAP): sottotitoli, transizioni, musica, filtri.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { Briciole } from "@/components/briciole";
// ⚠️ IMPORT PER EFFETTO (4/8, voce 32): registra le stringhe dello Studio Video,
// che non stanno in `en.ts` per non pesare sul pacchetto di ogni pagina.
import { enVideo } from "@/lib/i18n/en-video";

import {
  comandiConversioneAudio,
  conversioneRiuscita,
  mimeAudio,
  nomeUscitaAudio,
} from "@/lib/video/audio-export";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enStudio } from "@/lib/i18n/en-studio";

registraDizionarioExtra(enVideo);
registraDizionarioExtra(enStudio);
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Download,
  FileAudio,
  ImagePlus,
  Loader2,
  Copy,
  Crop,
  Diamond,
  Pause,
  Play,
  Plus,
  RotateCw,
  Redo2,
  Save,
  Scissors,
  Share2,
  Type,
  Undo2,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";

import { useI18n, type TranslationKey } from "@/lib/i18n";
import { messaggioMuro } from "@/features/ai/quota";
import { Wordmark } from "@/components/brand/wordmark";

// ── REEL AUTOMATICO (voce 4, incarico 339) ──
import { animaFotoClip, clipReelDa, overlayReelDa, ritaglioPer, RAPPORTO_REEL } from "@/features/video/generatore-reel";
import {
  dipingiFondoReel,
  miniaturaDa,
  misureImmagine,
  ReelDialog,
} from "@/features/video/reel-dialog";
import type { StoryboardReel } from "@/features/video/regole-ritmo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { cueAt, normalizeCues, type SubtitleCue } from "@/lib/subtitles";
import { SubtitlesPanel } from "./subtitles-panel";
import { useScorciatoieVideo } from "@/features/video/use-scorciatoie-video";
import {
  clamp01,
  newTextOverlay,
  type TextOverlay,
} from "@/features/video/types";
import {
  durataEffettiva,
  durataMontaggio,
  montaggio,
  passiXfade,
  posizioneA,
  TIPI_TRANSIZIONE,
  TRANSIZIONE_PREDEFINITA,
  DURATA_MAX,
  DURATA_MIN,
  type TipoTransizione,
} from "@/features/video/transizioni";
import { bakeOverlaysPng, drawOverlays, measureWith } from "@/features/video/renderer";
import { GeneraMusica } from "@/features/musica/genera-musica";
import { MusicaLibera } from "@/features/musica/musica-libera-pannello";
import { segmentiOverlay } from "@/features/video/overlay-segments";
import { hitTest, layoutText, overlayVisibleAt } from "@/features/video/text-layout";
import {
  canRedo as histCanRedo,
  canUndo as histCanUndo,
  initHistory,
  pushHistory,
  redo as histRedo,
  undo as histUndo,
  type HistoryState,
} from "@/features/video/history";
import { VideoTextPanel } from "@/features/video/text-panel";
import { VideoTimeline } from "@/features/video/timeline";
import { condividiVideo, puoCondividere } from "@/features/video/share";
import { ridimensionaClip } from "@/features/video/clip-edit";
import {
  aCorsiaPrecedente,
  aNuovaCorsia,
  assegnaCorsie,
  compatta,
  riordinaNelPiatto,
  spostaInCorsia,
  tracceDa,
  ultimaCorsia,
} from "@/features/video/corsie-video";
import { formattaIstante, PX_PER_SEC_DEFAULT } from "@/features/video/timeline-model";
import { creaCestinoAudio } from "@/features/video/cestino-audio";
import {
  VELOCITA,
  durataConVelocita,
  espressioneAtempo,
  etichettaVelocita,
  normalizzaVelocita,
  sorgenteDaLocale,
  velocitaAlterata,
} from "@/features/video/clip-speed";
import {
  cancellaCestinoAudio,
  getAsset,
  leggiCestinoAudio,
  loadProjectDoc,
  pruneAssets,
  putAsset,
  salvaCestinoAudio,
  saveProjectDoc,
} from "@/features/video/project-storage";
import { riidrataCestino } from "@/features/video/cestino-audio-deposito";
import {
  INQUADRATURA_PIENA,
  normalizzaInquadratura,
  rettangoloDisegno,
  riquadroFotogramma,
  type Inquadratura,
} from "@/features/video/inquadratura";
import {
  EASING,
  inquadraturaResaA,
  spostaKeyframe,
  type Easing,
  type KeyframeInquadratura,
} from "@/features/video/keyframe";
import { avvisiEsportazione, bloccaEsportazione } from "@/features/video/avvisi";
import {
  catenaVideo,
  catenaVideoSemplice,
  ritaglioDi,
  type ClipFiltrabile,
} from "@/features/video/catena-filtri";
import { documentoDa, type ClipSalvabile } from "@/features/video/documento";
import {
  argomentiMix,
  dividiTraccia,
  fineTraccia,
  filtroUscita,
  nuovaTraccia,
  riattaccaAudio,
  serveAvvisoFormato,
  spostaTraccia,
  tagliaBordo,
  volumeA,
  type FormatoUscitaDurata,
  type TracciaAudio,
} from "@/features/durata/audio";
import { inviaAi } from "@/features/ai/ingresso";

type FF = any;

interface Clip {
  id: string;
  kind: "video" | "image";
  file: File;
  url: string;
  mediaDur: number; // durata sorgente (video)
  start: number; // trim-in (video)
  end: number; // trim-out (video)
  imgDur: number; // durata immagine
  thumb: string | null;
  /**
   * La chiave dei byte in IndexedDB (15/8, voce 6). Il documento salva questa,
   * non il `File`: un `File` non si serializza, e `JSON.stringify` lo riduce a
   * `{}` — cioe' un progetto che SEMBRA salvato e non lo e'.
   */
  assetId: string;
  /** Dimensioni del file sorgente in pixel, PRIMA della rotazione. */
  sorgW: number;
  sorgH: number;
  /**
   * Riaprendo, i byte non si sono ritrovati. La clip resta con tutti i suoi
   * dati — chi ha montato non perde il lavoro — ma non si disegna e non si
   * esporta, e la pagina lo DICE invece di far sparire una riga in silenzio.
   */
  mancante?: boolean;
  /** Il ritaglio fermo, nelle coordinate della cornice RUOTATA. */
  inquadratura?: Inquadratura;
  /** Il ritaglio che si muove: quando c'e', vince su quello fermo. */
  keyframes?: KeyframeInquadratura[];
  filter: string; // filtro colore per-clip (id in FILTERS)
  muted: boolean; // silenzia l'audio originale della clip (video)
  fade: boolean; // dissolvenza in entrata/uscita (dal nero)
  caption: string; // testo/titolo sovrimpresso (vuoto = nessuno)
  captionPos: CaptionPos; // posizione verticale del testo
  rotate: number; // rotazione in gradi: 0 / 90 / 180 / 270
  speed: number; // velocita' di riproduzione: 0.25 = rallentatore, 4 = veloce
  /**
   * La transizione che ENTRA in questa clip, venendo dalla precedente (3/8).
   * Sulla prima non ha effetto: non c'e' niente da cui uscire. Il perche' stia
   * sulla clip e non sulla giunzione e' scritto in `types.ts`.
   */
  transition?: import("@/features/video/transizioni").Transizione;
  /**
   * VOCE 91, tranche 1 — la corsia video (0 = principale, assente = 0).
   * Non si salva sulla singola clip: il documento porta il piatto com'è da
   * sempre più la struttura `videoTracks`, e le corsie tornano sulle clip
   * all'apertura con `assegnaCorsie`. L'invariante (corsie = segmenti
   * contigui, montaggio = loro concatenazione) sta in `corsie-video.ts`.
   */
  corsia?: number;
}
type CaptionPos = "top" | "center" | "bottom";
// ⚠️ `rotFF` sta in `features/video/catena-filtri.ts` dal 15/8, insieme al
// resto della catena `-vf`: era l'unico pezzo dell'esportazione che vivesse
// fuori da una prova.
const FADE_DUR = 0.5; // durata dissolvenza (s), limitata a metà clip

// disegna il testo/titolo (stile CapCut: bianco con bordo scuro, a capo automatico)
// usato sia per l'anteprima sul canvas sia per generare il PNG del baking in export
const drawCaption = (
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  text: string,
  pos: CaptionPos,
) => {
  const t = text.trim();
  if (!t) return;
  const fontSize = Math.round(H / 16);
  ctx.save();
  ctx.font = `bold ${fontSize}px system-ui, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, fontSize / 6);
  const maxW = W * 0.9;
  const words = t.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  const lineH = fontSize * 1.25;
  const totalH = lines.length * lineH;
  let cy =
    pos === "top"
      ? H * 0.09 + lineH / 2
      : pos === "center"
        ? H / 2 - totalH / 2 + lineH / 2
        : H * 0.93 - totalH + lineH / 2;
  for (const ln of lines) {
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.strokeText(ln, W / 2, cy);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(ln, W / 2, cy);
    cy += lineH;
  }
  ctx.restore();
};

// genera un PNG trasparente WxH col solo testo → per il baking in export via overlay
// (così il testo si esporta anche senza font/freetype nel core ffmpeg.wasm)
const captionPng = async (
  W: number,
  H: number,
  text: string,
  pos: CaptionPos,
): Promise<Uint8Array | null> => {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  drawCaption(ctx, W, H, text, pos);
  const blob: Blob | null = await new Promise((r) => cv.toBlob((b) => r(b), "image/png"));
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
};

// ── FILTRI COLORE per-clip (stile CapCut) ──
// css = anteprima in tempo reale via ctx.filter · ff = espressione ffmpeg -vf
// per il baking in export (con fallback automatico se il filtro non è supportato).
const FILTERS: { id: string; key: TranslationKey; css: string; ff: string }[] = [
  { id: "none", key: "video.fx.none", css: "none", ff: "" },
  { id: "bw", key: "video.fx.bw", css: "grayscale(1)", ff: "hue=s=0" },
  {
    id: "sepia",
    key: "video.fx.sepia",
    css: "sepia(0.85)",
    ff: "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131",
  },
  {
    id: "vintage",
    key: "video.fx.vintage",
    css: "sepia(0.4) saturate(1.3) contrast(1.05)",
    ff: "curves=preset=vintage",
  },
  { id: "vivid", key: "video.fx.vivid", css: "saturate(1.6) contrast(1.1)", ff: "eq=saturation=1.6:contrast=1.12" },
  {
    id: "warm",
    key: "video.fx.warm",
    css: "saturate(1.15) sepia(0.15) hue-rotate(-8deg)",
    ff: "colorbalance=rm=0.12:bm=-0.10",
  },
  {
    id: "cool",
    key: "video.fx.cool",
    css: "saturate(1.1) hue-rotate(12deg) brightness(1.03)",
    ff: "colorbalance=rm=-0.10:bm=0.12",
  },
  { id: "blur", key: "video.fx.blur", css: "blur(3px)", ff: "boxblur=6:1" },
];
const cssFilter = (id: string) => FILTERS.find((f) => f.id === id)?.css ?? "none";

const uid = () => "c" + Math.random().toString(36).slice(2, 9);

/** Quanto dura davvero un file audio: i metadati, con un tetto d'attesa. */
const leggiDurataAudio = (url: string): Promise<number> =>
  new Promise((resolve) => {
    const el = document.createElement("audio");
    el.preload = "metadata";
    el.onloadedmetadata = () => resolve(Number.isFinite(el.duration) ? el.duration : 0);
    el.onerror = () => resolve(0);
    el.src = url;
    window.setTimeout(() => resolve(0), 4000);
  });
// La velocita' entra QUI, e da qui si propaga a tutto: righello, testina,
// posizione dei sottotitoli, durata totale. E' il punto in cui una clip a 2×
// smette di occupare dieci secondi di montaggio e ne occupa cinque.
const clipDur = (c: Clip) =>
  c.kind === "image" ? c.imgDur : durataConVelocita(Math.max(0.1, c.end - c.start), c.speed);

/**
 * Le clip ridotte a cio' che serve al calcolo del tempo.
 *
 * ⚠️ Questo adattatore e' il motivo per cui `transizioni.ts` non importa
 * niente dal progetto: la pagina ha il suo `Clip` (col `File` dentro), il
 * modello dati ha `VideoClip`, e il modulo del tempo non conosce nessuno dei
 * due. Senza, sarebbe nato un SECONDO calcolo del montaggio qui dentro — e due
 * calcoli dello stesso tempo sono due tempi che divergono.
 */
const tempiClip = (clips: Clip[]) =>
  clips.map((c) => ({ durata: clipDur(c), transition: c.transition }));

const RES: { id: string; w: number; h: number; label: string }[] = [
  { id: "landscape", w: 1280, h: 720, label: "720p · 16:9" },
  { id: "fullhd", w: 1920, h: 1080, label: "1080p · 16:9" },
  { id: "vertical", w: 1080, h: 1920, label: "1080×1920 · 9:16" },
  { id: "square", w: 1080, h: 1080, label: "1080×1080 · 1:1" },
];

/** La traccia audio con i suoi byte vivi: quello che la pagina maneggia. */
type AudioVivo = {
  traccia: TracciaAudio;
  file: File;
  url: string;
  /** Durata del file sorgente, letta dai metadati: chiude il taglio. */
  durataSorgente: number;
};

/** Voce 238 — la ricevuta della musica libera che entra nel documento. */
type MetaMusica = { crediti: string; licenza: string };

/** L'uscita di oggi è una sola; il controllo del formato sta nel modello. */
const FORMATO_USCITA: FormatoUscitaDurata = "mp4";

export default function VideoStudioPage() {
  const { t, lang } = useI18n();
  const [hydrated, setHydrated] = useState(false);
  const [clips, setClips] = useState<Clip[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [resId, setResId] = useState("landscape");
  const [playing, setPlaying] = useState(false);
  // voce 158: il formato della conversione audio (MP3 o WAV), scelto dal pannello
  const [formatoAudio, setFormatoAudio] = useState<"mp3" | "wav">("mp3");
  const [curTime, setCurTime] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  /** Avvisi che NON sono guasti: un tetto che ha morso, una fluidita' ridotta. */
  const [nota, setNota] = useState<string | null>(null);
  const [out, setOut] = useState<{ name: string; url: string; size: number } | null>(null);
  // Il FILE, non solo la sua URL: `navigator.share` va chiamata dentro il
  // gestore del clic, e ricostruire il file da un blob URL richiede un `await`
  // che farebbe perdere il diritto concesso dal gesto dell'utente.
  const outFileRef = useRef<File | null>(null);
  const [condivisibile, setCondivisibile] = useState(false);
  const [esitoShare, setEsitoShare] = useState<string | null>(null);
  // VOCE 160 — la traccia audio del progetto con durata. Il documento ne
  // porta la LISTA (il modello accetta più corsie senza riscritture);
  // l'interfaccia di oggi ne carica una e qui la tiene con i suoi byte vivi
  // per l'anteprima e l'esportazione.
  const [audio, setAudio] = useState<AudioVivo[]>([]);
  const audioStatoRef = useRef<AudioVivo[]>([]);
  // ── VOCE 165, tranche 3 (277): IL CESTINO DELL'AUDIO ──
  // I vivi rimossi ci sopravvivono IN SESSIONE (traccia + file + url): è il
  // pool dei candidati da cui «Annulla» riattacca le tracce. Muore con la
  // pagina — la scadenza a fine sessione decisa nella D1.
  const cestinoAudio = useRef(creaCestinoAudio()).current;
  audioStatoRef.current = audio;
  const [selAudioId, setSelAudioId] = useState<string | null>(null);
  // Difetto a: il file che aspetta il SÌ della persona prima di sostituire
  // quello che c'è già. Fino al 17/8 ogni caricamento cancellava il precedente
  // senza chiedere. Voce 238: vi può viaggiare insieme la ricevuta della
  // licenza, quando il file viene dalle musiche libere.
  const [audioInAttesa, setAudioInAttesa] = useState<{
    file: File;
    meta?: MetaMusica;
  } | null>(null);
  // VOCE 165 — il pannello mostra UNA traccia: la selezionata, oppure la
  // prima. La verità resta la lista; questa è solo la finestra.
  const audioSel = audio.find((a) => a.traccia.id === selAudioId) ?? audio[0] ?? null;
  // SOTTOTITOLI TEMPORIZZATI (25/7): vivono sul montaggio intero, non sulla
  // singola clip. `burnSubs` decide se finiscono impressi nel file esportato.
  const [subs, setSubs] = useState<SubtitleCue[]>([]);
  const [burnSubs, setBurnSubs] = useState(true);
  const [asrBusy, setAsrBusy] = useState(false);
  const [asrStatus, setAsrStatus] = useState<string | null>(null);
  // VOCE 256, decisione 1: i segmenti del servizio restano in QUESTA finestra
  // finché l'utente non li conferma — mai sottotitoli sparati in tela.
  const [revisione, setRevisione] = useState<SubtitleCue[] | null>(null);

  // ── TESTI SOVRIMPRESSI (28/7) ──
  // Non sono piu' un campo della clip con tre posizioni: sono OGGETTI con una
  // coordinata libera, un tempo proprio e uno stile proprio. Vedi
  // `features/video/types.ts` per il perche' del cambio di modello.
  const [overlays, setOverlays] = useState<TextOverlay[]>([]);
  // VOCE 4 (incarico 339): il dialog del reel automatico
  const [reelAperto, setReelAperto] = useState(false);
  const [selTextId, setSelTextId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryState | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [pxPerSec, setPxPerSec] = useState(PX_PER_SEC_DEFAULT);
  const overlaysRef = useRef<TextOverlay[]>([]);
  overlaysRef.current = overlays;
  const selTextRef = useRef<string | null>(null);
  selTextRef.current = selTextId;
  /** Trascinamento in corso: scostamento fra il punto preso e l'ancora. */
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  // ── RITAGLIO DELL'INQUADRATURA (15/8, voce 6) ───────────────────────────────
  // Un solo ingresso nel pannello, e il lavoro avviene sul CANVAS: e' li' che
  // si guarda. Il pannello della clip ha gia' undici controlli; un dodicesimo
  // blocco lo avrebbe reso illeggibile invece che piu' capace.
  const [modoInq, setModoInq] = useState(false);
  const modoInqRef = useRef(false);
  modoInqRef.current = modoInq;
  const selIdRef = useRef<string | null>(null);
  /**
   * Le clip riaperte senza i loro byte.
   *
   * Restano nel montaggio con tutti i dati: il taglio, il filtro, il ritaglio e
   * i keyframe sono lavoro di chi ha montato, e buttarli via perche' manca un
   * file sarebbe la perdita piu' cara. Si dice a voce alta e si va avanti.
   */
  const [clipPerse, setClipPerse] = useState<string[]>([]);
  const latoRef = useRef<string | null>(null);
  const contenitoreRef = useRef<HTMLDivElement>(null);
  /**
   * I media vivi, per `assetId`.
   *
   * Serve ad «Annulla»: se una clip e' stata tolta, la cronologia la riporta
   * indietro come DATI, e i byte devono poter tornare senza un giro asincrono
   * in mezzo a un gesto sincrono.
   */
  const mediaVivi = useRef<Map<string, { file: File; url: string; thumb: string | null }>>(
    new Map(),
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const musicRefs = useRef<Map<string, HTMLAudioElement>>(new Map());
  const ffRef = useRef<FF | null>(null);
  const rafRef = useRef<number>(0);
  const lastTsRef = useRef<number>(0);
  const curRef = useRef(0);
  const playingRef = useRef(false);
  const clipsRef = useRef<Clip[]>([]);
  const mediaRef = useRef<Map<string, HTMLVideoElement | HTMLImageElement>>(new Map());
  clipsRef.current = clips;
  const subsRef = useRef<SubtitleCue[]>([]);
  subsRef.current = subs;

  // ⚠️ NON è più la somma delle clip (3/8): due clip unite da una dissolvenza
  // da 1 s vivono quel secondo insieme, quindi il montaggio è più corto della
  // somma. Il calcolo sta in `transizioni.ts`, dove lo leggono anche la
  // timeline e l'esportazione.
  // 338: voce e musica hanno un tempo PROPRIO — senza clip video il montaggio
  // non è vuoto se c'è una traccia, o un voice-over di soli testi e voce non
  // si può nemmeno ascoltare.
  const totalDur = Math.max(
    durataMontaggio(tempiClip(clips)),
    0,
    ...audio.map((a) => fineTraccia(a.traccia)),
  );
  // ── FIN DOVE ARRIVA LA TIMELINE (28/7) ──
  // Non piu' solo la somma delle clip: i testi hanno un tempo PROPRIO e possono
  // esistere senza alcun filmato. Con il vecchio limite, un progetto fatto di
  // soli testi aveva durata zero e la testina non si poteva muovere — si
  // aggiungeva un titolo, lo si vedeva sulla traccia, e non c'era modo di
  // scorrere per vederlo comparire. Trovato dalla prova in browser.
  const timelineEnd = Math.max(
    totalDur,
    ...overlays.map((o) => o.end),
    0,
  );
  const res = RES.find((r) => r.id === resId) ?? RES[0];
  const sel = clips.find((c) => c.id === selId) ?? null;
  selIdRef.current = selId;
  const selText = overlays.find((o) => o.id === selTextId) ?? null;
  const timelineEndRef = useRef(0);
  timelineEndRef.current = timelineEnd;

  useEffect(() => {
    setHydrated(true);
  }, []);

  /**
   * La clip come finisce nel documento.
   *
   * ⚠️ I campi si copiano a UNO A UNO: uno spread porterebbe dentro `file`,
   * `url` e `thumb`, cioe' un `File` non serializzabile, un `blob:` che domani
   * punta al nulla e una miniatura in base64 dentro `localStorage`.
   */
  const salvabile = (c: Clip): ClipSalvabile => ({
    id: c.id,
    kind: c.kind,
    assetId: c.assetId,
    name: c.file?.name ?? "",
    mediaDur: c.mediaDur,
    start: c.start,
    end: c.end,
    imgDur: c.imgDur,
    filter: c.filter,
    muted: c.muted,
    fade: c.fade,
    rotate: c.rotate,
    volume: 1,
    speed: c.speed,
    transition: c.transition,
    inquadratura: c.inquadratura,
    keyframes: c.keyframes,
  });

  /** La clip ridotta a cio' che la catena `-vf` guarda. */
  const filtrabile = (c: Clip): ClipFiltrabile => ({
    kind: c.kind,
    rotate: c.rotate,
    speed: c.speed,
    filter: c.filter,
    fade: c.fade,
    durata: clipDur(c),
    sorgente: { larghezza: c.sorgW, altezza: c.sorgH },
    inquadratura: c.inquadratura,
    keyframes: c.keyframes,
  });

  /**
   * L'inquadratura di una clip a un certo istante LOCALE.
   *
   * Un solo posto: l'anteprima la chiama a ogni fotogramma e il pannello per
   * disegnare le maniglie. L'esportazione legge lo stesso modello attraverso
   * `catena-filtri.ts`.
   */
  /** Le dimensioni su cui il ritaglio si misura: quelle DOPO la rotazione. */
  const corniceDi = (c: Clip) =>
    c.rotate === 90 || c.rotate === 270
      ? { larghezza: c.sorgH, altezza: c.sorgW }
      : { larghezza: c.sorgW, altezza: c.sorgH };

  const inqDi = (c: Clip, locale: number): Inquadratura => {
    if (c.keyframes?.length) {
      const { larghezza, altezza } = corniceDi(c);
      // ⚠️ inquadraturaResaA e non inquadraturaA: se i keyframe cambiassero
      // MISURA — cosa che crop non sa fare, perche' valuta larghezza e altezza
      // una volta sola — l'anteprima mostrerebbe uno zoom che il file non
      // conterra'. Si disegna quello che si consegna.
      return inquadraturaResaA(c.keyframes, locale, larghezza, altezza) ?? INQUADRATURA_PIENA;
    }
    return c.inquadratura ? normalizzaInquadratura(c.inquadratura) : INQUADRATURA_PIENA;
  };

  /** Il fotogramma intero della clip selezionata, dentro la cornice. */
  const riquadroSel = () =>
    sel
      ? riquadroFotogramma({ larghezza: sel.sorgW, altezza: sel.sorgH }, sel.rotate, {
          w: res.w,
          h: res.h,
        })
      : null;

  // ── media element per clip (video nascosti / immagini precaricate) ──
  const getMedia = (c: Clip): HTMLVideoElement | HTMLImageElement => {
    let el = mediaRef.current.get(c.id);
    if (el) return el;
    if (c.kind === "video") {
      const v = document.createElement("video");
      v.src = c.url;
      v.muted = false;
      v.preload = "auto";
      v.playsInline = true;
      el = v;
    } else {
      const img = new Image();
      img.src = c.url;
      el = img;
    }
    mediaRef.current.set(c.id, el);
    return el;
  };

  // tempo globale → clip attiva + tempo locale
  /**
   * Che cosa si vede a un dato istante del montaggio.
   *
   * ⚠️ Può restituire DUE clip (3/8): dentro una transizione la clip che esce e
   * quella che entra sono visibili insieme, con `mix` a dire quanto è avanzato
   * il passaggio. Prima tornava sempre una sola clip — e finché è stato così,
   * accendere una dissolvenza avrebbe mostrato un taglio netto nell'anteprima e
   * una dissolvenza nel file.
   *
   * Il calcolo non è qui: è `posizioneA` in `transizioni.ts`, lo stesso che
   * decide gli offset di `xfade` per l'esportazione.
   */
  const locate = (time: number) => {
    const clips = clipsRef.current;
    const at = posizioneA(
      clips.map((c) => ({ durata: clipDur(c), transition: c.transition, ref: c })),
      time,
    );
    if (!at) return null;
    return {
      clip: at.clip.ref,
      local: at.local,
      uscente: at.uscente?.ref,
      localUscente: at.localUscente ?? 0,
      mix: at.mix,
    };
  };

  // ── SELEZIONE E TRASCINAMENTO DEI TESTI (28/7) ──────────────────────────────
  // Il riquadro si disegna sul canvas invece che con un livello HTML sopra:
  // l'anteprima e' scalata (`object-contain`) e un riquadro in HTML andrebbe
  // riallineato a ogni cambio di formato o di dimensione della finestra — cioe'
  // due geometrie da tenere d'accordo, che e' il modo in cui si diventa
  // imprecisi. Disegnandolo nelle stesse coordinate del testo, per costruzione
  // sta dove sta il testo.
  const drawSelectionBox = (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    time: number,
  ) => {
    const id = selTextRef.current;
    if (!id) return;
    const o = overlaysRef.current.find((x) => x.id === id);
    if (!o || !overlayVisibleAt(o, time)) return;
    const l = layoutText(o, W, H, time, measureWith(ctx));
    const pad = Math.max(6, l.fontPx * 0.25);
    ctx.save();
    ctx.setLineDash([Math.max(6, W / 160), Math.max(5, W / 200)]);
    ctx.lineWidth = Math.max(2, W / 480);
    ctx.strokeStyle = "rgba(124,58,237,0.95)";
    ctx.strokeRect(
      l.box.x - pad,
      l.box.y - pad,
      Math.max(l.box.width, l.fontPx) + pad * 2,
      l.box.height + pad * 2,
    );
    ctx.restore();
  };

  /** Dal punto del mouse alle coordinate del FOTOGRAMMA (non del riquadro). */
  const pointerToFrame = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    // `object-contain`: il canvas puo' avere bande ai lati o sopra/sotto. Senza
    // tenerne conto, il testo "salterebbe" appena si prende col mouse.
    const scala = Math.min(r.width / canvas.width, r.height / canvas.height);
    const dispW = canvas.width * scala;
    const dispH = canvas.height * scala;
    const offX = (r.width - dispW) / 2;
    const offY = (r.height - dispH) / 2;
    const px = (e.clientX - r.left - offX) / scala;
    const py = (e.clientY - r.top - offY) / scala;
    return { px, py, W: canvas.width, H: canvas.height };
  };

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerToFrame(e);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!p || !ctx) return;
    const measure = measureWith(ctx);
    // Dal testo piu' in alto nella pila verso il basso: se due si sovrappongono
    // si prende quello che si vede, non quello nascosto sotto.
    const visibili = overlaysRef.current.filter((o) => overlayVisibleAt(o, curRef.current));
    for (let i = visibili.length - 1; i >= 0; i--) {
      const o = visibili[i];
      const l = layoutText(o, p.W, p.H, curRef.current, measure);
      if (hitTest(l, p.W, p.H, p.px, p.py)) {
        setSelTextId(o.id);
        selTextRef.current = o.id;
        dragRef.current = {
          id: o.id,
          dx: o.x - p.px / p.W,
          dy: o.y - p.py / p.H,
        };
        canvas?.setPointerCapture(e.pointerId);
        drawFrame(curRef.current);
        return;
      }
    }
    // Clic nel vuoto: deseleziona. Un riquadro che resta acceso su un testo che
    // non si sta piu' modificando confonde su cosa faranno i comandi.
    setSelTextId(null);
    selTextRef.current = null;
    drawFrame(curRef.current);
  };

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const p = pointerToFrame(e);
    if (!p) return;
    const x = clamp01(p.px / p.W + d.dx);
    const y = clamp01(p.py / p.H + d.dy);
    // `coalesce`: tutto il gesto resta UN solo annulla (vedi history.ts).
    patchText(d.id, { x, y }, true);
  };

  const onCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    canvasRef.current?.releasePointerCapture?.(e.pointerId);
  };

  const drawFrame = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const at = locate(time);
    if (!at) {
      // Senza clip si usciva subito, e i testi non venivano disegnati: si
      // poteva aggiungere un titolo e non vederlo finche' non si importava un
      // filmato. Un testo su fondo nero e' un fotogramma legittimo — ed e'
      // anche il modo piu' rapido di provare la posizione prima di montare.
      drawOverlays(ctx, overlaysRef.current, canvas.width, canvas.height, time, playingRef.current);
      drawSelectionBox(ctx, canvas.width, canvas.height, time);
      return;
    }
    // ── LA DISSOLVENZA DAL NERO, per clip (diversa dalla transizione) ──
    // Questa vive dentro la singola clip; la transizione vive fra due. Possono
    // coesistere, e non si annullano: sono due opacità che si moltiplicano.
    const alphaDalNero = (c: Clip, local: number) => {
      if (!c.fade) return 1;
      const d = clipDur(c);
      const fd = Math.min(FADE_DUR, d / 2);
      if (fd <= 0) return 1;
      if (local < fd) return Math.max(0, local / fd);
      if (local > d - fd) return Math.max(0, (d - local) / fd);
      return 1;
    };

    // ── COME LE DUE CLIP SI DIVIDONO IL FOTOGRAMMA (3/8) ──────────────────────
    // `mix` va da 0 (si vede solo l'uscente) a 1 (solo l'entrante). Ogni tipo di
    // transizione lo traduce a modo suo, e la traduzione deve corrispondere a
    // quello che `xfade` fa nel file — altrimenti torna il difetto che questo
    // progetto chiama «l'anteprima promette una cosa e il file ne consegna
    // un'altra».
    const tipo: TipoTransizione | null = at.uscente
      ? at.clip.transition?.tipo ?? "dissolvenza"
      : null;
    const mix = at.mix;
    let aUsc = 1;
    let aEnt = 1;
    let dxUsc = 0;
    let dxEnt = 0;
    if (tipo === "dissolvenza") {
      // Sovrapposte: l'entrante emerge sopra quella che esce.
      aEnt = mix;
    } else if (tipo === "nero" || tipo === "bianco") {
      // Passaggio PER il colore: nella prima metà sparisce l'uscente, nella
      // seconda nasce l'entrante. A metà non si vede nessuna delle due — è
      // esattamente `fadeblack`/`fadewhite`, e per questo il fondo del
      // fotogramma diventa quel colore per tutta la transizione.
      aUsc = Math.max(0, 1 - mix * 2);
      aEnt = Math.max(0, mix * 2 - 1);
      ctx.fillStyle = tipo === "bianco" ? "#fff" : "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (tipo === "scorri") {
      // `slideleft`: l'entrante entra da destra e spinge fuori l'uscente.
      dxEnt = (1 - mix) * canvas.width;
      dxUsc = -mix * canvas.width;
    }

    const cue = cueAt(subsRef.current, time);

    const disegnaClip = (c: Clip, local: number, alpha: number, dx: number) => {
      if (alpha <= 0.001) return;
      const el = getMedia(c);
      const media = (w: number, h: number) => {
        if (!w || !h) return;
        const rot = c.rotate || 0;
        const swap = rot === 90 || rot === 270;
        // ── IL RITAGLIO (15/8, voce 6) ──
        // ⚠️ Mentre si sta INQUADRANDO si disegna il fotogramma INTERO: il
        // rettangolo con le maniglie sta sopra, e mostrare gia' il ritagliato
        // renderebbe il gesto impossibile — si trascinerebbe un bordo su
        // un'immagine che lo ha gia' tagliato via.
        const inquadrando = modoInqRef.current && c.id === selIdRef.current;
        const inq = inquadrando ? INQUADRATURA_PIENA : inqDi(c, local);
        const r = rettangoloDisegno(inq, rot, w, h);
        const cw = swap ? r.sh : r.sw; // dimensioni "in cornice" dopo la rotazione
        const ch = swap ? r.sw : r.sh;
        const s = Math.min(canvas.width / cw, canvas.height / ch);
        const dw = r.sw * s;
        const dh = r.sh * s;
        // ⚠️ QUI NON SI RICORDA PIU' NIENTE (15/8). Prima la geometria del
        // fotogramma finiva in un riferimento, scritto solo per la clip
        // DISEGNATA: selezionando una seconda clip senza muovere la testina,
        // quella non veniva disegnata e le maniglie del ritaglio restavano
        // sulla geometria della prima — sulle bande nere, se le due avevano
        // proporzioni diverse. Adesso chi ne ha bisogno chiama
        // riquadroFotogramma, che dipende solo dalla sorgente.
        ctx.save();
        ctx.filter = cssFilter(c.filter);
        ctx.globalAlpha = alpha;
        ctx.translate(canvas.width / 2 + dx, canvas.height / 2);
        if (rot) ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(el as any, r.sx, r.sy, r.sw, r.sh, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        // testo/titolo sovrimpresso: sempre dritto, sopra il frame. Segue la
        // sua clip anche nella transizione: è un testo DI quella clip.
        if (c.caption.trim()) {
          const capPos: CaptionPos = cue && c.captionPos === "bottom" ? "top" : c.captionPos;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(dx, 0);
          drawCaption(ctx, canvas.width, canvas.height, c.caption, capPos);
          ctx.restore();
        }
      };
      if (c.kind === "image") {
        const img = el as HTMLImageElement;
        if (img.complete) media(img.naturalWidth, img.naturalHeight);
        // Non ancora caricata: si ridisegna l'INTERO fotogramma quando arriva,
        // non solo questa clip — durante una transizione le due si sovrappongono
        // e ridisegnarne una sopra l'altra lascerebbe la vecchia sotto.
        else img.onload = () => drawRef.current(curRef.current);
      } else {
        const v = el as HTMLVideoElement;
        // Al secondo 3 di una clip a 2× si deve vedere il secondo 6 del file: il
        // tempo locale sul montaggio NON e' il tempo nella sorgente.
        const want = sorgenteDaLocale(c.start, local, c.speed);
        if (!playingRef.current && Math.abs(v.currentTime - want) > 0.08) {
          v.currentTime = want;
          v.onseeked = () => {
            v.onseeked = null;
            drawRef.current(curRef.current);
          };
        }
        media(v.videoWidth, v.videoHeight);
      }
    };

    // ⚠️ L'USCENTE PER PRIMA, e l'ordine non è indifferente: l'entrante deve
    // finire SOPRA, perché è quella che sta prendendo il posto dell'altra.
    if (at.uscente) {
      disegnaClip(
        at.uscente,
        at.localUscente,
        aUsc * alphaDalNero(at.uscente, at.localUscente),
        dxUsc,
      );
    }
    disegnaClip(at.clip, at.local, aEnt * alphaDalNero(at.clip, at.local), dxEnt);

    // SOTTOTITOLO temporizzato: segue il tempo del montaggio, non la clip, e
    // quindi NON dissolve con la transizione — sta scritto sul filmato, non
    // sulla clip. Sta in basso; se lì c'è già un titolo di clip, il titolo sale.
    if (cue) {
      ctx.globalAlpha = 1;
      drawCaption(ctx, canvas.width, canvas.height, cue.text, "bottom");
    }
    // TESTI LIBERI: disegnati dal renderer CONDIVISO, lo stesso che
    // l'esportazione usa per cuocerli nel file. Hanno un tempo proprio, che può
    // attraversare più clip — è il senso di averli tolti dalla clip.
    ctx.globalAlpha = 1;
    drawOverlays(ctx, overlaysRef.current, canvas.width, canvas.height, time, playingRef.current);
    drawSelectionBox(ctx, canvas.width, canvas.height, time);

  };

  // ── motore di riproduzione (rAF) ──
  const tick = (ts: number) => {
    if (!playingRef.current) return;
    const dt = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0;
    lastTsRef.current = ts;
    let next = curRef.current + dt;
    // La riproduzione si ferma alla fine del MONTAGGIO, non della somma: con le
    // transizioni accese continuerebbe a scorrere su un nero dopo l'ultimo
    // fotogramma, per tanti secondi quanti ne hanno risparmiati le dissolvenze.
    const total = Math.max(
      durataMontaggio(tempiClip(clipsRef.current)),
      0,
      ...audioStatoRef.current.map((a) => fineTraccia(a.traccia)),
    );
    if (next >= total) {
      next = total;
      stop(true);
    }
    const before = locate(curRef.current);
    const after = locate(next);
    // cambio clip: pausa il video precedente, avvia il successivo
    if (before && after && before.clip.id !== after.clip.id) {
      const prev = mediaRef.current.get(before.clip.id);
      if (prev instanceof HTMLVideoElement) prev.pause();
      if (after.clip.kind === "video") {
        const v = getMedia(after.clip) as HTMLVideoElement;
        v.currentTime = after.clip.start;
        v.muted = after.clip.muted;
        // `playbackRate` si rimette a ogni cambio: e' una proprieta'
        // dell'ELEMENTO, e l'elemento sopravvive alla clip che l'ha creato.
        v.playbackRate = normalizzaVelocita(after.clip.speed);
        v.play().catch(() => {});
      }
    }
    curRef.current = next;
    setCurTime(next);
    // per i video in play il tempo vero è quello dell'elemento
    if (after && after.clip.kind === "video" && playingRef.current) {
      const v = getMedia(after.clip) as HTMLVideoElement;
      if (v.currentTime > after.clip.end) {
        curRef.current = Math.min(total, curRef.current + 0.001);
      }
    }
    drawFrame(curRef.current);
    sincronizzaAudio(curRef.current, true);
    if (playingRef.current) rafRef.current = requestAnimationFrame(tick);
  };

  // VOCE 160 — l'audio dell'anteprima segue la traccia: punto d'inizio,
  // taglio e dissolvenze sono gli stessi calcoli che cuoce l'esportazione,
  // letti dallo stesso modulo. Prima la sorgente partiva sempre dall'inizio e
  // al volume fisso: l'anteprima prometteva una cosa, il file ne consegnava
  // un'altra. Il drift si corregge solo oltre i 300ms, così il gesto di chi
  // sposta la testina non fa scattare la sorgente a ogni fotogramma.
  const sincronizzaAudio = (istante: number, riproduci: boolean) => {
    const lista = audioStatoRef.current;
    if (!lista.length) {
      for (const el of musicRefs.current.values()) el.pause();
      return;
    }
    for (const a of lista) {
      const el = musicRefs.current.get(a.traccia.id);
      if (!el) continue;
      el.volume = volumeA(a.traccia, istante);
      const inTraccia = istante >= a.traccia.start && istante <= fineTraccia(a.traccia);
      if (!inTraccia || !riproduci) {
        el.pause();
        continue;
      }
      const locale = a.traccia.trimIn + (istante - a.traccia.start);
      try {
        if (Math.abs(el.currentTime - locale) > 0.3) el.currentTime = locale;
      } catch {}
      if (el.paused) el.play().catch(() => {});
    }
  };

  const play = () => {
    if (!clipsRef.current.length && !audioStatoRef.current.length) return;
    if (curRef.current >= totalDur - 0.02) curRef.current = 0;
    playingRef.current = true;
    setPlaying(true);
    lastTsRef.current = 0;
    const at = locate(curRef.current);
    if (at?.clip.kind === "video") {
      const v = getMedia(at.clip) as HTMLVideoElement;
      v.currentTime = sorgenteDaLocale(at.clip.start, at.local, at.clip.speed);
      v.muted = at.clip.muted;
      v.playbackRate = normalizzaVelocita(at.clip.speed);
      v.play().catch(() => {});
    }
    sincronizzaAudio(curRef.current, true);
    rafRef.current = requestAnimationFrame(tick);
  };

  const stop = (ended = false) => {
    playingRef.current = false;
    setPlaying(false);
    cancelAnimationFrame(rafRef.current);
    mediaRef.current.forEach((el) => {
      if (el instanceof HTMLVideoElement) el.pause();
    });
    for (const el of musicRefs.current.values()) el.pause();
    if (ended) setCurTime(curRef.current);
  };

  const seek = (time: number) => {
    stop();
    curRef.current = Math.max(0, Math.min(timelineEndRef.current, time));
    setCurTime(curRef.current);
    drawFrame(curRef.current);
    sincronizzaAudio(curRef.current, false);
  };

  // ⚠️ `modoInq` e `selId` sono fra le dipendenze, e non e' pignoleria (15/8).
  // Mentre si inquadra il fotogramma si disegna INTERO, apposta; uscendo dalla
  // modalita' cambia solo `modoInq` — `clips` no, il ritaglio e' stato scritto
  // durante il trascinamento — quindi senza queste due il canvas NON si
  // ridisegnava: si premeva «Fatto» e l'anteprima continuava a mostrare il
  // fotogramma intero, mentre il file esportato usciva ritagliato. Cioe'
  // esattamente il difetto che questa voce e' nata per chiudere, «l'anteprima
  // promette una cosa e il file ne consegna un'altra», ma al contrario.
  // Misurato in browser: 3 secondi dopo «Fatto», zero pixel cambiati.
  // `selId` per la stessa ragione: cambiando clip selezionata cambia QUALE
  // clip va disegnata intera.
  useEffect(() => {
    drawFrame(curRef.current);
// eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clips, resId, modoInq, selId]);

  useEffect(() => () => stop(), []);

  // ── aggiunta file (video e immagini, anche multipli) ──
  const addFiles = async (files: FileList | File[] | null) => {
    if (!files) return;
    setError(null);
    setNota(null);
    for (const f of Array.from(files)) {
      const isImage = f.type.startsWith("image/");
      const isVideo = f.type.startsWith("video/");
      if (!isImage && !isVideo) continue;
      const url = URL.createObjectURL(f);
      const assetId = uid();
      const clip: Clip = {
        id: uid(),
        kind: isImage ? "image" : "video",
        file: f,
        url,
        assetId,
        sorgW: 0,
        sorgH: 0,
        mediaDur: 0,
        start: 0,
        end: 0,
        imgDur: 3,
        thumb: null,
        filter: "none",
        muted: false,
        fade: false,
        caption: "",
        captionPos: "bottom",
        rotate: 0,
        speed: 1,
      };
      if (isVideo) {
        await new Promise<void>((resolve) => {
          const v = document.createElement("video");
          v.preload = "metadata";
          v.src = url;
          // ── DURATA «INFINITY» (30/7) ──
          // I filmati REGISTRATI — MediaRecorder, OBS, la maggior parte dei
          // .webm che escono da uno screen recorder — dichiarano durata
          // infinita finche' non si cerca oltre la fine: e' una particolarita'
          // nota di Chromium, non un file rotto. Senza questo controllo `end`
          // diventava `Infinity`, la barra sulla timeline larga `NaN`, e la
          // clip non si poteva ne' tagliare ne' accelerare. Cercare oltre la
          // fine costringe il browser a calcolare la durata vera.
          const conDurata = (durata: number) => {
            clip.mediaDur = durata;
            clip.end = durata;
            // Le dimensioni servono al ritaglio: senza, `crop` non sa su che
            // cornice misurare e il rettangolo cadrebbe altrove.
            clip.sorgW = v.videoWidth;
            clip.sorgH = v.videoHeight;
            // miniatura dal primo frame (se il codec è decodificabile)
            v.currentTime = Math.min(0.1, durata / 2);
          };
          const durataValida = () => Number.isFinite(v.duration) && v.duration > 0;
          v.onloadedmetadata = () => {
            if (durataValida()) conDurata(v.duration);
            else {
              v.ondurationchange = () => {
                if (!durataValida()) return;
                v.ondurationchange = null;
                conDurata(v.duration);
              };
              v.currentTime = 1e6;
            }
            v.onseeked = () => {
              // La cerca «oltre la fine» non e' quella della miniatura: si
              // aspetta che la durata sia nota prima di disegnare.
              if (!durataValida() || v.currentTime > clip.mediaDur) return;
              if (v.videoWidth && v.videoHeight) {
                clip.sorgW = v.videoWidth;
                clip.sorgH = v.videoHeight;
              }
              try {
                const cv = document.createElement("canvas");
                cv.width = 120;
                cv.height = Math.max(1, Math.round((120 * v.videoHeight) / (v.videoWidth || 1)));
                cv.getContext("2d")?.drawImage(v, 0, 0, cv.width, cv.height);
                clip.thumb = cv.toDataURL("image/jpeg", 0.6);
              } catch {}
              resolve();
            };
            v.onerror = () => resolve();
            // Piu' tempo quando la durata va cercata: la ricerca oltre la fine
            // di un file lungo prende qualche secondo, e arrendersi a un secondo
            // e mezzo vorrebbe dire aggiungere una clip di durata zero — che poi
            // sembra un difetto del montaggio, non dell'attesa.
            setTimeout(() => resolve(), durataValida() ? 1500 : 6000);
          };
          v.onerror = () => resolve();
        });
      } else {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            clip.sorgW = img.naturalWidth;
            clip.sorgH = img.naturalHeight;
            const cv = document.createElement("canvas");
            cv.width = 120;
            cv.height = Math.max(1, Math.round((120 * img.naturalHeight) / (img.naturalWidth || 1)));
            cv.getContext("2d")?.drawImage(img, 0, 0, cv.width, cv.height);
            clip.thumb = cv.toDataURL("image/jpeg", 0.7);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        });
      }
      // ⚠️ I BYTE VANNO IN IndexedDB SUBITO (15/8, voce 6). Il documento porta
      // solo `assetId`: senza i byte depositati qui, «Salva» scriverebbe un
      // montaggio che, riaperto, non trova nessun filmato — e sarebbe peggio di
      // non salvare, perche' sembrerebbe riuscito.
      await putAsset(assetId, f);
      mediaVivi.current.set(assetId, { file: f, url, thumb: clip.thumb });
      // VOCE 91-t1: una clip aggiunta atterra nella corsia più in basso — è
      // lì che l'«aggiungi» della timeline guarda, e il piatto resta valido.
      commitClip([...clipsRef.current, { ...clip, corsia: ultimaCorsia(clipsRef.current) }], undefined, clip.id);
    }
  };

  // ── AZIONI SUL DOCUMENTO + CRONOLOGIA ───────────────────────────────────────
  // La cronologia lavora sul DOCUMENTO serializzabile, non sull'interfaccia: uno
  // stato e' una fotografia completa, quindi ripristinarlo non puo' lasciare
  // l'editor a meta'.
  //
  // ⚠️ 15/8 — LE CLIP CI SONO ENTRATE. Prima qui c'era `clips: []` scritto a
  // mano, e la conseguenza non era solo che «Salva» salvava meta': era che
  // NESSUNA proprieta' di clip fosse annullabile — ne' filtro, ne' rotazione,
  // ne' velocita', ne' taglio, ne' transizione. Due stati diversi producevano
  // lo stesso documento, quindi `pushHistory` non registrava niente. Durava da
  // luglio e non se n'era accorto nessuno perche' non c'era una prova che lo
  // guardasse: adesso c'e', in `tests/video-documento.test.ts`.
  const docOf = (ov: TextOverlay[], cl: Clip[] = clipsRef.current) =>
    documentoDa("video", "16:9", cl.map(salvabile), ov, null, "corrente",
      audioStatoRef.current.map((a) => a.traccia),
      // VOCE 91-t1: la struttura delle corsie accompagna il piatto. Dentro
      // `documentoDa` si scrive solo se le corsie sono più di una.
      tracceDa(cl).map((t) => ({ ...t, clips: t.clips.map(salvabile) })));

  /**
   * Registra una modifica alle CLIP.
   *
   * `coalesceKey` identifica il GESTO: trascinando una maniglia arrivano
   * decine di stati al secondo, e ognuno come passo separato renderebbe
   * «Annulla» inutile. Due gesti diversi devono restare due passi — e' la
   * lezione gia' pagata sui testi, dove il primo movimento di un trascinamento
   * inghiottiva il passo precedente.
   */
  const commitClip = (next: Clip[], coalesceKey?: string, selezionaId?: string) => {
    const prima = clipsRef.current;
    clipsRef.current = next;
    setClips(next);
    if (selezionaId) setSelId(selezionaId);
    setHistory((h) =>
      pushHistory(
        h ?? initHistory(docOf(overlaysRef.current, prima)),
        docOf(overlaysRef.current, next),
        coalesceKey,
      ),
    );
    drawRef.current(curRef.current);
  };

  /**
   * Registra una modifica alle TRACCE AUDIO (voce 165, tranche 2 — 244).
   *
   * Stessa disciplina delle clip: `coalesceKey` identifica il GESTO — il
   * trascinamento spara stati a raffica, e senza chiave «Annulla» tornerebbe
   * indietro di un pixel alla volta. E il documento PRECEDENTE si costruisce
   * PRIMA di toccare il riferimento: `docOf` legge `audioStatoRef`, e letto
   * dopo la cronologia nasceva già uguale al nuovo stato — la lezione pagata
   * sui testi (`commit`, qui sopra).
   */
  const commitAudio = (next: AudioVivo[], coalesceKey?: string) => {
    const prima = docOf(overlaysRef.current, clipsRef.current);
    audioStatoRef.current = next;
    setAudio(next);
    setHistory((h) =>
      pushHistory(
        h ?? initHistory(prima),
        docOf(overlaysRef.current, clipsRef.current),
        coalesceKey,
      ),
    );
  };

  /**
   * Le clip che tornano dalla cronologia, riattaccate ai loro byte.
   *
   * Il documento non porta i `File`: li ritrova per `assetId` fra i media
   * ancora vivi in questa sessione. Una clip tolta e poi riportata indietro da
   * «Annulla» deve rivedere il proprio filmato, non un buco.
   */
  const clipDaDocumento = (salvate: ClipSalvabile[]): Clip[] =>
    salvate.map((s) => {
      const vivo = mediaVivi.current.get(s.assetId);
      const esistente = clipsRef.current.find((c) => c.id === s.id);
      return {
        id: s.id,
        kind: s.kind,
        file: vivo?.file ?? esistente?.file ?? (null as unknown as File),
        url: vivo?.url ?? esistente?.url ?? "",
        assetId: s.assetId,
        sorgW: esistente?.sorgW ?? 0,
        sorgH: esistente?.sorgH ?? 0,
        mediaDur: s.mediaDur,
        start: s.start,
        end: s.end,
        imgDur: s.imgDur,
        thumb: vivo?.thumb ?? esistente?.thumb ?? null,
        filter: s.filter,
        muted: s.muted,
        fade: s.fade,
        caption: esistente?.caption ?? "",
        captionPos: esistente?.captionPos ?? "bottom",
        rotate: s.rotate,
        speed: s.speed ?? 1,
        transition: s.transition,
        mancante: !(vivo || esistente?.file),
        inquadratura: s.inquadratura,
        keyframes: s.keyframes,
      };
    });

  const commit = (next: TextOverlay[], coalesceKey?: string) => {
    // Lo stato PRECEDENTE va letto prima di toccare il riferimento: leggendolo
    // dopo, la cronologia nasceva gia' uguale al nuovo stato e il primo passo
    // spariva — «Annulla» restava spento dopo la prima azione. Trovato dalla
    // prova in browser, non dal typecheck: e' esattamente la classe di difetto
    // per cui CLAUDE.md pretende una verifica che prema il pulsante.
    const prima = overlaysRef.current;
    setOverlays(next);
    overlaysRef.current = next;
    setHistory((h) => pushHistory(h ?? initHistory(docOf(prima)), docOf(next), coalesceKey));
    drawFrame(curRef.current);
  };

  const patchText = (id: string, patch: Partial<TextOverlay>, coalesce = false) => {
    // La chiave identifica il GESTO: trascinare (x,y) e muovere lo slider del
    // corpo sono due gesti diversi e non devono fondersi fra loro.
    const chiave = coalesce ? `${id}:${Object.keys(patch).sort().join(",")}` : undefined;
    commit(
      overlaysRef.current.map((o) => (o.id === id ? { ...o, ...patch } : o)),
      chiave,
    );
  };

  const addText = () => {
    // Nasce dove si sta guardando, e dura tre secondi da li': un testo che
    // compare a tempo zero mentre il playhead e' a meta' sembrerebbe non
    // essere stato creato affatto.
    const start = Math.max(0, curRef.current);
    const o = newTextOverlay({
      text: t("video.textDefault"),
      start,
      end: start + 3,
    });
    commit([...overlaysRef.current, o]);
    setSelTextId(o.id);
    selTextRef.current = o.id;
  };

  // ── REEL AUTOMATICO (voce 4, incarico 339): dallo storyboard al montaggio.
  // Il formato va sul verticale; i fondi delle scene di testo nascono già
  // 9:16 e vengono dipinti QUI (chi li crea li possiede in IndexedDB); le foto
  // passano con le misure vere, che il movimento del generatore legge per
  // ritagliare col rapporto del fotogramma. Le clip e i testi entrano dai
  // canali di casa (commitClip / commit): la cronologia li vede come un gesto.
  const applicaReel = async (sb: StoryboardReel, foto: File[]) => {
    setReelAperto(false);
    setResId("vertical");
    const rapporti: number[] = [];
    const fotoScelte: { file: File; w: number; h: number }[] = [];
    for (const scena of sb.scene) {
      if (scena.fondo === null) {
        const file = foto[scena.indice] ?? foto[foto.length - 1];
        if (!file) return;
        const misure2 = await misureImmagine(file);
        rapporti.push(misure2.w / misure2.h);
        fotoScelte.push({ file, w: misure2.w, h: misure2.h });
      } else {
        rapporti.push(RAPPORTO_REEL);
      }
    }
    const reel = clipReelDa(sb, rapporti);
    const nuove: Clip[] = [];
    let iFoto = 0;
    for (let i = 0; i < reel.length; i += 1) {
      const rc = reel[i];
      let file: File;
      let sorgW: number;
      let sorgH: number;
      let thumb: string | null;
      if (rc.fondo) {
        const dipinto = await dipingiFondoReel(rc.fondo, `reel-scena-${i + 1}`);
        file = dipinto.file;
        sorgW = 1080;
        sorgH = 1920;
        thumb = dipinto.thumb;
      } else {
        const usata = fotoScelte[iFoto];
        iFoto += 1;
        if (!usata) continue;
        file = usata.file;
        sorgW = Math.round(usata.w);
        sorgH = Math.round(usata.h);
        thumb = await miniaturaDa(file);
      }
      const assetId = uid();
      const url = URL.createObjectURL(file);
      mediaVivi.current.set(assetId, { file, url, thumb });
      nuove.push({
        id: uid(),
        kind: "image",
        file,
        url,
        assetId,
        sorgW,
        sorgH,
        mediaDur: 0,
        start: 0,
        end: 0,
        imgDur: rc.durata,
        thumb,
        filter: "none",
        muted: false,
        fade: false,
        caption: "",
        captionPos: "bottom",
        rotate: 0,
        speed: 1,
        transition: rc.transition,
        keyframes: rc.keyframes,
      });
    }
    if (!nuove.length) return;
    // VOCE 91-t1: le clip del reel atterrano nella corsia più in basso.
    const corsia = ultimaCorsia(clipsRef.current);
    commitClip([...clipsRef.current, ...nuove.map((c) => ({ ...c, corsia }))]);
    const testi = overlayReelDa(sb).map((o) =>
      newTextOverlay({ text: o.testo, start: o.start, end: o.end }),
    );
    commit([...overlaysRef.current, ...testi]);
  };

  const deleteText = (id: string) => {
    commit(overlaysRef.current.filter((o) => o.id !== id));
    setSelTextId(null);
    selTextRef.current = null;
  };

  // ── SALVATAGGIO E RIAPERTURA ────────────────────────────────────────────────
  // 15/8: adesso si salvano anche le CLIP. Il documento (piccolo: metadati,
  // testi, ritagli, keyframe) sta in `localStorage`; i BYTE dei filmati stanno
  // in IndexedDB per `assetId`, depositati quando la clip entra. Il documento
  // porta solo il gancio.
  //
  // ⚠️ Il limite che resta, e va detto: un progetto salvato cosi' vive su
  // QUEL browser. Non segue chi lavora su un altro computer — per quello
  // servono R2 e il database, che sono un lavoro a se'.
  const saveProject = () => {
    const ok = saveProjectDoc({
      ...docOf(overlaysRef.current),
      name: "video",
    });
    setSaveState(ok ? "saved" : "error");
    if (ok) window.setTimeout(() => setSaveState("idle"), 2500);
  };

  // Il fotogramma si ridisegna quando cambiano i testi o la selezione: senza,
  // spostare uno slider aggiornerebbe il modello e non l'immagine, che e'
  // esattamente il tipo di controllo «decorativo» da evitare.
  // `drawFrame` viene ricostruita a ogni render, quindi metterla fra le
  // dipendenze farebbe ridisegnare a ogni render, e ometterla richiederebbe di
  // zittire il controllo. Nessuna delle due va bene: il budget di qualita' del
  // progetto conta le soppressioni ESLint e le blocca — «una funzione nuova non
  // alza il limite, paga il suo posto». Un riferimento e' STABILE, quindi
  // l'effetto dipende solo da cio' che deve davvero farlo ripartire, e non c'e'
  // niente da sopprimere.
  const drawRef = useRef<(time: number) => void>(() => {});
  drawRef.current = drawFrame;

  useEffect(() => {
    if (!canvasRef.current) return;
    if (playingRef.current) return; // in riproduzione ci pensa il rAF
    drawRef.current(curRef.current);
    // ⚠️ `clips` sta fra le dipendenze dal 3/8: accendere una transizione, o
    // cambiarne tipo e durata, cambia CHE COSA si vede in quell'istante. Senza,
    // il cursore si muoveva e l'immagine no — un controllo decorativo, che è
    // proprio quello che questa lista di dipendenze esiste per impedire.
  }, [overlays, selTextId, resId, clips]);

  useEffect(() => {
    const doc = loadProjectDoc();
    if (!doc) return;
    let vivo = true;
    void (async () => {
      const salvate = (doc.clips ?? []) as unknown as ClipSalvabile[];
      const perse: string[] = [];
      for (const s of salvate) {
        // ⚠️ Un asset che non si ritrova NON fa sparire la clip. I metadati —
        // taglio, filtro, transizione, ritaglio, keyframe — sono lavoro di chi
        // ha montato, e buttarli via perche' mancano dei byte sarebbe la
        // perdita piu' cara di tutte. La clip resta, marcata `mancante`, e la
        // pagina lo dice a voce alta.
        const blob = await getAsset(s.assetId).catch(() => null);
        if (!blob || !blob.size) {
          perse.push(s.name || s.id);
          continue;
        }
        try {
          const file = new File([blob], s.name || "clip", {
            type: blob.type || (s.kind === "image" ? "image/png" : "video/mp4"),
          });
          mediaVivi.current.set(s.assetId, {
            file,
            url: URL.createObjectURL(file),
            thumb: null,
          });
        } catch {
          // Byte illeggibili: stesso trattamento di quelli assenti.
          perse.push(s.name || s.id);
        }
      }
      if (!vivo) return;
      // VOCE 91-t1: le corsie tornano dalla struttura del documento, prima che
      // le dimensioni vengano rilegge sui media (che mutano questi stessi
      // oggetti: il tag va scritto PRIMA, non dopo).
      const riaperte = assegnaCorsie(clipDaDocumento(salvate), doc.videoTracks);
      // Le dimensioni della sorgente non stanno nel documento: si rileggono
      // dal media, perche' un numero salvato e un file cambiato sotto sarebbero
      // due verita' diverse.
      await Promise.all(
        riaperte.map(
          (c) =>
            new Promise<void>((res) => {
              if (c.mancante || !c.url) return res();
              if (c.kind === "image") {
                const img = new Image();
                img.onload = () => {
                  c.sorgW = img.naturalWidth;
                  c.sorgH = img.naturalHeight;
                  c.thumb = c.url;
                  res();
                };
                img.onerror = () => res();
                img.src = c.url;
              } else {
                const v = document.createElement("video");
                v.preload = "metadata";
                v.onloadedmetadata = () => {
                  c.sorgW = v.videoWidth;
                  c.sorgH = v.videoHeight;
                  res();
                };
                v.onerror = () => res();
                v.src = c.url;
                window.setTimeout(res, 4000);
              }
            }),
        ),
      );
      if (!vivo) return;
      const ov = doc.overlays ?? [];
      setOverlays(ov);
      overlaysRef.current = ov;
      setClips(riaperte);
      clipsRef.current = riaperte;
      setClipPerse(perse);
      // VOCE 160, difetto b — LA TRACCIA AUDIO RIAPRE. I byte stavano nel
      // deposito da quando il file era entrato; il documento porta taglio,
      // punto d'inizio, volume e dissolvenze. Fino al 17/8 chiudevi la pagina
      // e la musica spariva: era il difetto più grave dei tre, e chiudeva la
      // voce. La durata vera si sa solo adesso che il file è in mano: i
      // documenti di ieri, che non avevano il taglio, vengono guariti.
      const riaperteAudio: AudioVivo[] = [];
      const assetLetti = new Set<string>();
      for (const salvata of doc.audioTracks ?? []) {
        if (assetLetti.has(salvata.assetId)) {
          // Le metà di un taglio condividono i byte (voce 165): una sola
          // lettura dal deposito, e le due barre puntano allo stesso file.
          const gia = riaperteAudio.find((a) => a.traccia.assetId === salvata.assetId);
          if (gia) {
            riaperteAudio.push({
              traccia:
                salvata.trimOut > salvata.trimIn
                  ? salvata
                  : { ...salvata, trimOut: gia.durataSorgente },
              file: gia.file,
              url: gia.url,
              durataSorgente: gia.durataSorgente,
            });
          }
          continue;
        }
        assetLetti.add(salvata.assetId);
        const blob = await getAsset(salvata.assetId).catch(() => null);
        if (!blob || !blob.size) continue;
        try {
          const file = new File([blob], salvata.name || "audio", {
            type: blob.type || "audio/mpeg",
          });
          const url = URL.createObjectURL(file);
          const durataSorgente = await leggiDurataAudio(url);
          riaperteAudio.push({
            traccia:
              salvata.trimOut > salvata.trimIn
                ? salvata
                : { ...salvata, trimOut: durataSorgente },
            file,
            url,
            durataSorgente,
          });
        } catch {}
      }
      setAudio(riaperteAudio);
      setHistory(initHistory(docOf(ov, riaperte)));
      // ── VOCE 165, tranche 4 (396): IL CESTINO SOPRAVVIVE ALLA SESSIONE ──
      // Le tracce cestinate in sessioni precedenti si ri-idratano dal
      // deposito: i byte tornano per assetId, con un URL fresco. Quelle
      // scadute (sette giorni) e quelle senza byte si cancellano e si dicono.
      const cestinoRiaprato = await riidrataCestino(await leggiCestinoAudio(), (assetId) =>
        getAsset(assetId),
      );
      for (const persa of [...cestinoRiaprato.scadute, ...cestinoRiaprato.perse]) {
        void cancellaCestinoAudio(persa.traccia.id);
      }
      for (const vivo of cestinoRiaprato.vivi) cestinoAudio.metti(vivo);
      // E l'«Annulla» della sessione NUOVA ha il suo passo: se il documento
      // caricato non nomina una traccia cestinata, quella rimozione è l'unico
      // passo ricostruibile — lo semino, così «Annulla» riattacca i byte.
      const rimosseDaRitrovare = cestinoRiaprato.vivi.filter(
        (v) => !(doc.audioTracks ?? []).some((t) => t.id === v.traccia.id),
      );
      if (rimosseDaRitrovare.length) {
        const docConLeCestinate = documentoDa(
          "video", "16:9", riaperte.map(salvabile), ov, null, "corrente",
          [
            ...riaperteAudio.map((a) => a.traccia),
            ...rimosseDaRitrovare.map((v) => v.traccia),
          ],
          // VOCE 91-t1: il passo seminato deve conoscere le corsie, o
          // «Annulla» riporterebbe le clip tutte in corsia principale.
          tracceDa(riaperte).map((t) => ({ ...t, clips: t.clips.map(salvabile) })),
        );
        setHistory(pushHistory(initHistory(docConLeCestinate), docOf(ov, riaperte)));
      }
      // La pulizia degli asset orfani si fa SOLO qui, all'apertura: farla a
      // ogni salvataggio cancellerebbe i byte di una clip appena tolta, e
      // «Annulla» la riporterebbe indietro senza filmato. La traccia appena
      // riaperta conta come USATA: lo stato React non è ancora arrivato al
      // riferimento, quindi qui si dice esplicitamente chi si tiene.
      // 396: anche i byte DEL CESTINO si tengono — sono il punto di «Annulla»
      // delle sessioni che verranno.
      void pruneAssets({
        ...docOf(ov, riaperte),
        audioTracks: [
          ...riaperteAudio.map((a) => a.traccia),
          ...cestinoRiaprato.vivi.map((v) => v.traccia),
        ],
      });
    })();
    return () => {
      vivo = false;
    };
    // Il disegno avviene dopo: al montaggio il canvas c'e' ma i media no.
// eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── CONDIVIDI (28/7) ──
  // Apre il foglio di condivisione del sistema, che su un telefono contiene
  // gia' Instagram, TikTok e YouTube. Non e' la pubblicazione diretta chiesta
  // da Marco — quella richiede la revisione delle app di Meta e Google — ma e'
  // cio' che si puo' avere subito, senza chiavi e senza canoni.
  const condividi = async () => {
    const file = outFileRef.current;
    if (!file) return;
    const esito = await condividiVideo(file, t("video.h1"));
    // «annullato» e' una scelta dell'utente, non un guasto: non si segnala.
    if (esito === "condiviso") setEsitoShare(t("video.shareDone"));
    else if (esito === "errore") setEsitoShare(t("video.shareFailed"));
    else setEsitoShare(null);
    if (esito === "condiviso") window.setTimeout(() => setEsitoShare(null), 2500);
  };

  // ── TAGLIO DELLA CLIP COL MOUSE (28/7) ──
  // La matematica sta in `clip-edit.ts`, pura e misurata: qui resta solo il
  // montaggio. L'invariante che conta e' che la durata piu' i due tagli
  // ricomponga sempre la sorgente, e si ottiene arrotondando il delta al
  // fotogramma UNA VOLTA SOLA — non i due estremi separatamente.
  const tagliaClip = (id: string, lato: "inizio" | "fine", deltaSec: number) => {
    const c = clipsRef.current.find((x) => x.id === id);
    if (!c) return;
    const r = ridimensionaClip({
      clip: { kind: c.kind, mediaDur: c.mediaDur, start: c.start, end: c.end, imgDur: c.imgDur },
      lato,
      // Il mouse si muove sul MONTAGGIO, i tagli vivono nella SORGENTE: su una
      // clip a 2× un centimetro di trascinamento vale due secondi di filmato.
      // Senza questa conversione il bordo seguirebbe il puntatore a meta'
      // velocita' e sembrerebbe che la timeline sia impastata.
      deltaSec: c.kind === "video" ? deltaSec * normalizzaVelocita(c.speed) : deltaSec,
      fps: 30,
    });
    // Un trascinamento del bordo e' UN gesto: senza la chiave servirebbero
    // quaranta «Annulla» per disfare un taglio solo.
    updateClip(id, { start: r.start, end: r.end, imgDur: r.imgDur }, `clip:${id}:taglio-${lato}`);
  };

  /** Riordino per trascinamento: la clip va nella posizione indicata del
   *  piatto e ADOPTA la corsia della clip accanto a cui si posa (voce 91-t1):
   *  posarsi accanto a una barra significa entrare nella sua riga. È questa
   *  regola che tiene l'invariante del piatto per qualunque bersaglio. */
  const riordinaClip = (id: string, indice: number) => {
    const next = riordinaNelPiatto(clipsRef.current, id, indice);
    if (next) commitClip(next);
  };

  /**
   * Le tracce audio che tornano dalla cronologia (voce 165, tranche 2 — 244).
   *
   * Il documento porta le tracce senza i byte: `riattaccaAudio` li ritrova
   * per `assetId` fra i vivi di questa sessione (le metà di un taglio
   * condividono i byte, la destra ha un id nuovo — per id la perderebbe).
   * Una traccia senza vivi cade: silenzio, non un `<audio>` morto. E se la
   * selezione del pannello non è più fra le tracce, torna a null.
   */
  const audioDalDocumento = (progetto: { audioTracks?: readonly TracciaAudio[] }) => {
    // VOCE 165, tranche 3 (277): i candidati sono i vivi attuali PIÙ le
    // cestinate — una traccia rimossa può tornare con «Annulla», e i suoi
    // byte stanno nel cestino (il documento comanda: senza di lui non torna
    // da solo).
    const au = riattaccaAudio(progetto.audioTracks ?? [], [
      ...audioStatoRef.current,
      ...cestinoAudio.lista<AudioVivo>(),
    ]);
    audioStatoRef.current = au;
    setAudio(au);
    if (!au.some((a) => a.traccia.id === selAudioId)) setSelAudioId(null);
  };

  const doUndo = () => {
    if (!history) return;
    const r = histUndo(history);
    if (!r) return;
    setHistory(r.state);
    const ov = r.project.overlays ?? [];
    setOverlays(ov);
    overlaysRef.current = ov;
    // VOCE 91-t1: le corsie tornano dal documento con le clip.
    const cl = assegnaCorsie(
      clipDaDocumento((r.project.clips ?? []) as unknown as ClipSalvabile[]),
      r.project.videoTracks,
    );
    setClips(cl);
    clipsRef.current = cl;
    audioDalDocumento(r.project);
    if (!ov.some((o) => o.id === selTextRef.current)) {
      setSelTextId(null);
      selTextRef.current = null;
    }
    drawFrame(curRef.current);
  };

  const doRedo = () => {
    if (!history) return;
    const r = histRedo(history);
    if (!r) return;
    setHistory(r.state);
    const ov = r.project.overlays ?? [];
    setOverlays(ov);
    overlaysRef.current = ov;
    const cl = assegnaCorsie(
      clipDaDocumento((r.project.clips ?? []) as unknown as ClipSalvabile[]),
      r.project.videoTracks,
    );
    setClips(cl);
    clipsRef.current = cl;
    audioDalDocumento(r.project);
    drawFrame(curRef.current);
  };

  // ── 131: LE SCORCIATOIE (voce 6) — ogni tasto chiama una funzione che esiste
  // già qui sopra: niente comportamento nuovo, solo tasti. Il passo dei
  // fotogrammi usa seek con 1/30 s, la risoluzione con cui lo Studio esporta.
  useScorciatoieVideo({
    canUndo: Boolean(history && histCanUndo(history)),
    doUndo,
    canRedo: Boolean(history && histCanRedo(history)),
    doRedo,
    riproduciOPausa: () => {
      if (playingRef.current) stop();
      else play();
    },
    passo: (secondi) => seek(curRef.current + secondi),
  });

  // ── I QUATTRO LATI DEL RETTANGOLO ───────────────────────────────────────────
  // Quattro maniglie sui lati, non otto agli angoli: due gesti (sposta un
  // bordo, sposta il rettangolo) coprono tutto, e su un telefono otto bersagli
  // da 44 px su un fotogramma non ci stanno.
  const LATI = [
    { id: "sx", asseX: true },
    { id: "dx", asseX: true },
    { id: "su", asseX: false },
    { id: "giu", asseX: false },
  ];

  /** L'inquadratura della clip selezionata, all'istante in cui sta la testina. */
  const inqSel = (): Inquadratura =>
    sel ? inqDi(sel, localeSel()) : INQUADRATURA_PIENA;

  /** Il tempo LOCALE della clip selezionata, che e' quello dei keyframe. */
  const localeSel = (): number => {
    if (!sel) return 0;
    const i = clips.findIndex((c) => c.id === sel.id);
    if (i < 0) return 0;
    const voce = montaggio(tempiClip(clips))[i];
    return Math.max(0, Math.min(clipDur(sel), curTime - (voce?.start ?? 0)));
  };

  /**
   * Sposta un lato del rettangolo.
   *
   * ⚠️ Scrive sul KEYFRAME quando ce ne sono: altrimenti si muoverebbe il
   * ritaglio fermo mentre l'anteprima mostra quello animato, e i due
   * divergerebbero sotto le mani.
   */
  const muoviLato = (lato: string, fx: number, fy: number, coalesce = true) => {
    if (!sel) return;
    const i = normalizzaInquadratura(inqSel());
    const prossima = { ...i };
    if (lato === "sx") {
      const nx = Math.min(Math.max(0, fx), i.x + i.w - 0.05);
      prossima.w = i.x + i.w - nx;
      prossima.x = nx;
    } else if (lato === "dx") {
      prossima.w = Math.max(0.05, Math.min(1 - i.x, fx - i.x));
    } else if (lato === "su") {
      const ny = Math.min(Math.max(0, fy), i.y + i.h - 0.05);
      prossima.h = i.y + i.h - ny;
      prossima.y = ny;
    } else if (lato === "giu") {
      prossima.h = Math.max(0.05, Math.min(1 - i.y, fy - i.y));
    }
    scriviInquadratura(normalizzaInquadratura(prossima), coalesce ? `clip:${sel.id}:inq-${lato}` : undefined);
  };

  /** Dove finisce il valore: sul keyframe all'istante corrente, o sul fermo. */
  const scriviInquadratura = (valore: Inquadratura, coalesceKey?: string) => {
    if (!sel) return;
    if (sel.keyframes?.length) {
      // ⚠️ Tutto passa da spostaKeyframe, che BLOCCA la misura. Comporre
      // l'elenco qui vorrebbe dire poter scrivere una larghezza diversa, cioe'
      // autorizzare un movimento che l'esportazione non sa consegnare.
      updateClip(
        sel.id,
        { keyframes: spostaKeyframe(sel.keyframes, localeSel(), valore) },
        coalesceKey,
      );
      return;
    }
    updateClip(sel.id, { inquadratura: valore }, coalesceKey);
  };

  /** Accende i keyframe posando il primo dov'e' la testina. */
  const accendiKeyframe = () => {
    if (!sel) return;
    updateClip(sel.id, {
      keyframes: [{ t: localeSel(), v: normalizzaInquadratura(inqSel()), easing: "lineare" }],
    });
    setModoInq(true);
  };

  const aggiungiKeyframe = () => {
    if (!sel?.keyframes?.length) return;
    updateClip(sel.id, {
      keyframes: spostaKeyframe(sel.keyframes, localeSel(), normalizzaInquadratura(inqSel())),
    });
  };

  const togliKeyframe = (istante: number) => {
    if (!sel?.keyframes?.length) return;
    const rimasti = sel.keyframes.filter((k) => Math.abs(k.t - istante) >= 1e-3);
    updateClip(sel.id, { keyframes: rimasti.length ? rimasti : undefined });
  };

  // ── VOCE 22-t1 (LETTERA-408): ANIMA UNA FOTO ──
  // Il Ken Burns del reel applicato alla clip immagine selezionata: i
  // keyframe nascono da `animaFotoClip` (le STESSE funzioni del reel — nessun
  // secondo motore che possa divergere), il ritaglio segue la cornice
  // d'uscita `res` col lato limitante che comanda (niente stirature), e
  // l'aggiunta è UN passo di «Annulla» (updateClip senza chiave di fusione:
  // un gesto discreto). Ripremere ricalcola i keyframe sulla durata attuale.
  // Zero modelli, zero rete, zero crediti: a muoversi è l'inquadratura.
  const animaFoto = (movimento: "zoom-in" | "pan") => {
    if (!sel || sel.kind !== "image") return;
    const keyframes = animaFotoClip(
      movimento,
      clipDur(sel),
      (sel.sorgW > 0 ? sel.sorgW : 16) / (sel.sorgH > 0 ? sel.sorgH : 9),
      res.w / res.h,
    );
    updateClip(sel.id, { keyframes });
  };

  // VOCE 22, collaudo: il pan del reel è ORIZZONTALE — se la foto riempie già
  // la larghezza della cornice (ritaglio w = 1) non c'è strada da percorrere:
  // i keyframe uscirebbero fermi e l'esportatore li lascerebbe fermi. Il
  // bottone si disabilita e lo dice, invece di fingere un movimento che né
  // anteprima né file conterrebbero.
  const spazioPan =
    sel && sel.kind === "image"
      ? ritaglioPer(
          (sel.sorgW > 0 ? sel.sorgW : 16) / (sel.sorgH > 0 ? sel.sorgH : 9),
          res.w / res.h,
        ).w
      : 1;

  const updateClip = (id: string, patch: Partial<Clip>, coalesceKey?: string) => {
    commitClip(
      clipsRef.current.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      coalesceKey,
    );
  };
  // applica un filtro colore a TUTTE le clip (comodità stile CapCut)
  const applyFilterToAll = (filterId: string) => {
    commitClip(clipsRef.current.map((c) => ({ ...c, filter: filterId })));
  };
  const removeClip = (id: string) => {
    // VOCE 91-t1: una corsia che resta vuota si ritira — i numeri scivolano
    // giù e la timeline non mostra righe morte. `compatta` torna l'elenco
    // stesso quando non c'è niente da limare.
    commitClip(compatta(clipsRef.current.filter((c) => c.id !== id)));
    mediaRef.current.delete(id);
    if (selId === id) setSelId(null);
    seek(0);
  };

  // ── LA TRACCIA AUDIO (voce 160) ──
  // VOCE 165, tranche 2 (244): ogni patch è un passo (o parte di un gesto
  // coalescato): tutta l'audio passa da commitAudio, niente setAudio grezzi.
  const patchTraccia = (id: string, patch: Partial<TracciaAudio>, coalesceKey?: string) => {
    commitAudio(
      audioStatoRef.current.map((a) =>
        a.traccia.id === id ? { ...a, traccia: { ...a.traccia, ...patch } } : a,
      ),
      coalesceKey,
    );
  };
  /** La traccia che i cursori del pannello stanno mostrando (voce 165: la
      selezionata, oppure la prima). */
  const bersaglioAudio = () =>
    audioStatoRef.current.find((a) => a.traccia.id === selAudioId) ??
    audioStatoRef.current[0] ??
    null;
  const patchSelAudio = (patch: Partial<TracciaAudio>) => {
    const b = bersaglioAudio();
    if (b)
      patchTraccia(
        b.traccia.id,
        patch,
        // volume e dissolvenze: un passo per GESTO sul cursore (voce 165 t2)
        `audio:${b.traccia.id}:${Object.keys(patch).join("+")}`,
      );
  };

  const addMusic = (files: FileList | File[] | null) => {
    const f = files && Array.from(files)[0];
    if (!f || !f.type.startsWith("audio/")) return;
    // Difetto a: se c'è già una traccia, la sostituzione SI CONFERMA. Il file
    // nuovo aspetta: chi rifiuta non perde quello che aveva.
    if (audioStatoRef.current.length) {
      setAudioInAttesa({ file: f });
      return;
    }
    void applicaAudio(f);
  };

  /** Voce 238 — come `addMusic`, ma il brano porta la ricevuta della licenza:
   *  crediti e licenza entrano nel documento insieme ai byte. */
  const addMusicaLibera = (file: File, meta: MetaMusica) => {
    if (audioStatoRef.current.length) {
      setAudioInAttesa({ file, meta });
      return;
    }
    void applicaAudio(file, meta);
  };

  const applicaAudio = async (f: File, meta?: MetaMusica) => {
    setAudioInAttesa(null);
    const assetId = uid();
    // Difetto b, prima metà: i byte partono SUBITO per il deposito. Il
    // documento porta solo il gancio — senza i byte, un progetto salvato si
    // riaprirebbe muto, e sembrerebbe riuscito.
    try {
      await putAsset(assetId, f);
    } catch {}
    const url = URL.createObjectURL(f);
    const durataSorgente = await leggiDurataAudio(url);
    // VOCE 165, tranche 2 (244): anche l'ingresso di una traccia è un passo.
    // I byte delle tracce sostituite muoiono qui (URL revocati): la traccia
    // che «Annulla» riporterebbe dal documento non trova più i vivi e cade —
    // la stessa natura di removeMusic (D3, in ricevuta).
    for (const a of audioStatoRef.current) URL.revokeObjectURL(a.url);
    commitAudio([
      {
        traccia: {
          ...nuovaTraccia(assetId, f.name),
          trimOut: durataSorgente,
          ...(meta ?? {}),
        },
        file: f,
        url,
        durataSorgente,
      },
    ]);
    setSelAudioId(null);
  };

  const removeMusic = () => {
    setAudioInAttesa(null);
    const bersaglio =
      audioStatoRef.current.find((a) => a.traccia.id === selAudioId) ??
      audioStatoRef.current[audioStatoRef.current.length - 1] ??
      null;
    if (!bersaglio) return;
    // ── VOCE 165, tranche 3 (277): LA D3 DIVENTA CURA ──
    // I byte NON muoiono più: niente revokeObjectURL né deleteAsset — il vivo
    // intero va nel cestino di sessione e la rimozione è un PASSO di
    // cronologia (commitAudio, senza chiave: una rimozione è una rimozione).
    // «Annulla» riporta il documento con la traccia e audioDalDocumento la
    // riattacca dal cestino. La pulizia vera del deposito (i byte cestinati
    // sopravvivono alla sessione in IndexedDB) resta tranche futura.
    cestinoAudio.metti(bersaglio);
    // VOCE 165, tranche 4 (396): la traccia cestinata si DEPOSITA — il
    // richiamo sopravvive alla sessione (i byte ci sono già, per assetId).
    // Il deposito che fallisce non blocca la rimozione: il cestino di
    // sessione resta la prima rete.
    void salvaCestinoAudio(bersaglio.traccia, bersaglio.durataSorgente).catch(() => {});
    commitAudio(
      audioStatoRef.current.filter((a) => a.traccia.id !== bersaglio.traccia.id),
    );
    if (selAudioId === bersaglio.traccia.id) setSelAudioId(null);
    musicRefs.current.get(bersaglio.traccia.id)?.pause();
  };

  const setMusicVolume = (v: number) => {
    const a = bersaglioAudio();
    if (!a) return;
    patchTraccia(a.traccia.id, { volume: v });
    const el = musicRefs.current.get(a.traccia.id);
    if (el) el.volume = volumeA({ ...a.traccia, volume: v }, curRef.current);
  };

  /** Punto d'inizio sulla timeline: il gesto della barra, dalla voce 160. */
  const spostaAudio = (id: string, deltaSec: number, coalesce = false) => {
    const a = audioStatoRef.current.find((x) => x.traccia.id === id);
    if (!a) return;
    // VOCE 165, tranche 2 (244): il trascinamento coalesce su una chiave sola
    // (un gesto = un passo); le frecce da tastiera arrivano senza `coalesce`
    // e restano un passo a pressione.
    patchTraccia(
      id,
      spostaTraccia(a.traccia, deltaSec, totalDur),
      coalesce ? `audio:${id}:start` : undefined,
    );
  };

  /** Taglio delle estremità, trascinando i bordi della barra. */
  const tagliaAudio = (id: string, bordo: "inizio" | "fine", deltaSec: number) => {
    const a = audioStatoRef.current.find((x) => x.traccia.id === id);
    if (!a) return;
    patchTraccia(
      id,
      tagliaBordo(a.traccia, bordo, deltaSec, a.durataSorgente),
      `audio:${id}:${bordo}`,
    );
  };
  const duplicateClip = (id: string) => {
    const prev = clipsRef.current;
    const i = prev.findIndex((c) => c.id === id);
    if (i === -1) return;
    // La copia condivide l'`assetId`: i byte sono gli stessi, e duplicarli in
    // IndexedDB raddoppierebbe lo spazio per niente.
    const copy: Clip = { ...prev[i], id: uid() };
    const next = [...prev];
    next.splice(i + 1, 0, copy);
    commitClip(next);
  };
  const moveClip = (id: string, dir: -1 | 1) => {
    // VOCE 91-t1: lo scambio avviene DENTRO la corsia — attraverso il bordo
    // non è un movimento, è un cambio di riga, e quello ha le sue voci di menu.
    // `null` = bordo raggiunto (o corsia a una clip sola): niente da fare.
    const next = spostaInCorsia(clipsRef.current, id, dir);
    if (next) commitClip(next);
  };

  // ── LE CORSIE VIDEO (voce 91, tranche 1) ──
  // Due gesti, entrambi passi di cronologia (discreti: niente da coalescare).
  // Una riga nuova si apre SEMPRE con una clip dentro; una che resta vuota si
  // richiude da sola — le corsie si inseguono, non si accumulano.
  const aNuovaTraccia = (id: string) => {
    const next = aNuovaCorsia(clipsRef.current, id);
    if (next) commitClip(next);
  };
  const aTracciaPrecedente = (id: string) => {
    const next = aCorsiaPrecedente(clipsRef.current, id);
    if (next) commitClip(next);
  };

  // ── SPLIT AL PLAYHEAD (stile CapCut): divide la clip corrente in due ──
  const SPLIT_MIN = 0.2; // non dividere troppo vicino ai bordi
  const splitInfo = (): { clip: Clip; local: number; idx: number } | null => {
    const at = locate(curRef.current);
    if (!at) return null;
    const d = clipDur(at.clip);
    if (at.local < SPLIT_MIN || at.local > d - SPLIT_MIN) return null;
    const idx = clipsRef.current.findIndex((c) => c.id === at.clip.id);
    if (idx === -1) return null;
    return { clip: at.clip, local: at.local, idx };
  };
  const splitAtPlayhead = () => {
    if (audioBersaglio && audioTagliabile) {
      // VOCE 165 — le forbici sull'audio: due tracce che suonano, che
      // condividono i byte (file, url, assetId: come duplicateClip per le
      // clip). La selezione passa alla metà sinistra, che conserva l'id.
      const metà = dividiTraccia(
        audioBersaglio.traccia,
        curTime,
        audioBersaglio.durataSorgente,
      )!;
      const [sx, dx] = metà;
      // VOCE 165, tranche 2 (244): anche il taglio è un passo, senza chiave —
      // un taglio è un taglio, non c'è niente da coalescare.
      const prev = audioStatoRef.current;
      const at = prev.findIndex((a) => a.traccia.id === audioBersaglio.traccia.id);
      if (at !== -1) {
        const next = [...prev];
        next.splice(
          at,
          1,
          { ...audioBersaglio, traccia: sx },
          { ...audioBersaglio, traccia: dx },
        );
        commitAudio(next);
      }
      setSelAudioId(sx.id);
      return;
    }
    const info = splitInfo();
    if (!info) return;
    const { clip: c, local, idx } = info;
    const left: Clip = { ...c };
    const right: Clip = { ...c, id: uid() };
    if (c.kind === "image") {
      left.imgDur = local;
      right.imgDur = c.imgDur - local;
    } else {
      // `local` e' un istante sul MONTAGGIO, `start`/`end` sono istanti nel
      // FILE: a velocita' diversa da 1 sono due scale diverse, e tagliare col
      // numero sbagliato dividerebbe la clip in un punto che non e' quello
      // dove sta la testina.
      const taglio = sorgenteDaLocale(c.start, local, c.speed);
      left.end = taglio;
      right.start = taglio;
    }
    // VOCE 165-t1: il taglio è UN gesto, e un gesto è UN passo di «Annulla» —
    // per l'audio lo era da subito (commitAudio), per la clip no: passava da
    // `setClips` grezzo e la cronologia non lo vedeva. Stesso bottone, stessa
    // legge: tutto passa da commitClip, che fotografa il documento e ridisegna.
    const next = [...clipsRef.current];
    const at = next.findIndex((x) => x.id === c.id);
    if (at === -1) return;
    next.splice(at, 1, left, right);
    commitClip(next, undefined, left.id);
  };
  // ricalcolato ad ogni render (curTime cambia lo stato → re-render).
  // VOCE 165: con una traccia audio selezionata le forbici dividono L'AUDIO
  // al cursore (se il taglio c'entra); altrimenti vale la clip.
  const audioBersaglio =
    audio.find((a) => a.traccia.id === selAudioId) ?? null;
  const audioTagliabile =
    !!audioBersaglio &&
    dividiTraccia(audioBersaglio.traccia, curTime, audioBersaglio.durataSorgente) !== null;
  const canSplit =
    audioTagliabile || (clips.length > 0 && splitInfo() !== null);

  // ── ffmpeg ──
  const getFF = async (): Promise<FF> => {
    if (ffRef.current) return ffRef.current;
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const ff = new FFmpeg();
    ff.on("progress", ({ progress: p }: any) => {
      setProgress(Math.max(0, Math.min(100, Math.round((p || 0) * 100))));
    });
    await ff.load({
      classWorkerURL: `${window.location.origin}/ffmpeg/worker.js`,
      coreURL: `${window.location.origin}/ffmpeg/ffmpeg-core.js`,
      wasmURL: `${window.location.origin}/ffmpeg/ffmpeg-core.wasm`,
    });
    ffRef.current = ff;
    return ff;
  };

  const segExists = async (ff: FF, name: string) => {
    try {
      const d = await ff.readFile(name);
      return (d as Uint8Array).length > 0;
    } catch {
      return false;
    }
  };

  // ── EXPORT MP4 UNICO (concat con ricodifica uniforme) ──
  const exportMovie = async () => {
    // VOCE 160, difetto c: un formato di uscita che non suona, con dell'audio
    // nel progetto, si dice PRIMA di esportare — non dopo, guardando un file
    // muto. Oggi l'uscita è una sola e suona; il controllo sta qui perché il
    // giorno in cui se ne aggiunge una muta, l'avviso c'è già.
    if (serveAvvisoFormato(FORMATO_USCITA, audioStatoRef.current.length)) {
      setError(t("video.exportMuteFormat"));
      return;
    }
    if (!clips.length || busy) return;
    // ⚠️ Una clip riaperta senza i suoi byte non ha niente da codificare.
    // Fermarsi PRIMA e dirlo e' l'unica strada onesta: partire e morire a meta'
    // lascerebbe l'utente con un errore che parla di ffmpeg e non del file che
    // manca, e consegnare il montaggio saltandola sarebbe peggio ancora.
    const senzaByte = clips.filter((c) => c.mancante || !c.file).map((c) => c.file?.name || c.id);
    if (bloccaEsportazione(senzaByte)) {
      const [a] = avvisiEsportazione({
        transizioniFallite: false,
        ritagliPersi: [],
        clipSenzaFile: senzaByte,
      });
      setError(`${t(a.chiave as TranslationKey)} ${a.clip.join(", ")}`);
      return;
    }
    stop();
    setBusy(t("video.exporting"));
    setProgress(0);
    setError(null);
    setNota(null);
    setOut(null);
    try {
      const ff = await getFF();
      const { fetchFile } = await import("@ffmpeg/util");
      const W = res.w;
      const H = res.h;
      // ⚠️ LA CATENA `-vf` NON SI COSTRUISCE PIU' QUI (15/8, voce 6).
      // Viveva in questa chiusura, dentro un componente da 2.490 righe: non
      // importabile, quindi non provata. Adesso sta in
      // `features/video/catena-filtri.ts`, dove `tests/video-catena-filtri.test.ts`
      // la fissa BYTE PER BYTE — ordine della rotazione, `setpts`, filtro
      // colore, dissolvenza e ripiego compresi. Il ritaglio entra la' dentro, e
      // un progetto che non lo usa esporta la riga identica a prima.
      const afFor = (c: Clip) => (c.kind === "video" ? espressioneAtempo(c.speed) : null);
      const espressioneFiltro = (id: string) => FILTERS.find((f) => f.id === id)?.ff || null;
      const vfFor = (c: Clip) => catenaVideo(filtrabile(c), { w: W, h: H }, espressioneFiltro);
      const vfPlainFor = (c: Clip) => catenaVideoSemplice(filtrabile(c), { w: W, h: H });
      // Cio' che non si e' potuto mettere nel file. Si dice, non si tace: un
      // ritaglio perso in silenzio e' il difetto che questa voce sta chiudendo.
      const ritagliPersi: string[] = [];
      let transizioniFallite = false;
      for (const c of clips) {
        if (ritaglioDi(filtrabile(c)).esito === "animazione-non-esprimibile")
          ritagliPersi.push(c.file?.name ?? c.id);
      }
      const names: string[] = [];
      // ⚠️ DOVE CADE OGNI CLIP LO DECIDE IL MONTAGGIO, non un accumulatore.
      // Prima qui c'era `offset += dur`: con le transizioni accese ogni clip
      // dopo la prima risulterebbe più avanti di quanto è davvero, e il
      // titolo di clip finirebbe a chiedersi se c'è un sottotitolo nel tratto
      // sbagliato. È lo stesso calcolo dell'anteprima, letto dallo stesso posto.
      const voci = montaggio(tempiClip(clips));

      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        setBusy(`${t("video.clipOf", { n: i + 1, tot: clips.length })}`);
        setProgress(0);
        const ext = c.file.name.match(/\.\w+$/)?.[0] ?? (c.kind === "image" ? ".png" : ".mp4");
        const inName = `in${i}${ext}`;
        const seg = `seg${i}.mp4`;
        await ff.writeFile(inName, await fetchFile(c.file));
        const dur = clipDur(c);

        // encode con un dato filtro-video; true se il segmento è stato creato
        const encode = async (vfStr: string): Promise<boolean> => {
          await ff.deleteFile(seg).catch(() => {});
          if (c.kind === "image") {
            await ff.exec([
              "-loop", "1", "-t", String(c.imgDur), "-i", inName,
              "-f", "lavfi", "-t", String(c.imgDur), "-i", "anullsrc=r=44100:cl=stereo",
              "-vf", vfStr,
              "-c:v", "libx264", "-preset", "ultrafast",
              "-c:a", "aac", "-ar", "44100", "-ac", "2",
              "-shortest", seg,
            ]).catch(() => {});
          } else {
            // 1° tentativo: con l'audio della sorgente (saltato se la clip è mutata)
            if (!c.muted) {
              const af = afFor(c);
              await ff.exec([
                "-ss", String(c.start), "-to", String(c.end), "-i", inName,
                "-vf", vfStr, "-r", "30",
                // Senza `atempo` la traccia audio resterebbe lunga quanto il
                // taglio originale: la voce continuerebbe sopra la clip dopo.
                ...(af ? ["-filter:a", af] : []),
                "-c:v", "libx264", "-preset", "ultrafast",
                "-c:a", "aac", "-ar", "44100", "-ac", "2",
                seg,
              ]).catch(() => {});
            }
            if (!(await segExists(ff, seg))) {
              // clip mutata o audio non decodificabile → traccia silenziosa
              await ff.exec([
                "-ss", String(c.start), "-to", String(c.end), "-i", inName,
                "-f", "lavfi", "-t", String(dur), "-i", "anullsrc=r=44100:cl=stereo",
                "-map", "0:v", "-map", "1:a",
                "-vf", vfStr, "-r", "30",
                "-c:v", "libx264", "-preset", "ultrafast",
                "-c:a", "aac", "-ar", "44100", "-ac", "2",
                "-shortest", seg,
              ]).catch(() => {});
            }
          }
          return segExists(ff, seg);
        };

        // prima col filtro scelto; se fallisce (filtro non supportato) → senza
        let ok = await encode(vfFor(c));
        if (!ok && (c.filter !== "none" || c.fade || ritaglioDi(filtrabile(c)).filtro)) {
          ok = await encode(vfPlainFor(c));
          // Il ripiego lascia cadere filtri e ritaglio: se c'era un'inquadratura,
          // il file consegnato non e' quello dell'anteprima e va detto.
          if (ok && ritaglioDi(filtrabile(c)).filtro) ritagliPersi.push(c.file?.name ?? c.id);
        }
        if (!ok) {
          throw new Error(`clip ${i + 1}: conversione fallita`);
        }

        // TESTO/TITOLO: bruciato via overlay di un PNG (niente font nel core wasm)
        let finalSeg = seg;
        if (c.caption.trim()) {
          try {
            // se in questo tratto c'è un sottotitolo, il titolo di clip sale:
            // stessa regola dell'anteprima, così l'export non sorprende
            const inizio = voci[i]?.start ?? 0;
            const subHere =
              burnSubs &&
              normalizeCues(subs).some((cue) => cue.start < inizio + dur && cue.end > inizio);
            const capPos: CaptionPos =
              subHere && c.captionPos === "bottom" ? "top" : c.captionPos;
            const png = await captionPng(res.w, res.h, c.caption, capPos);
            if (png) {
              const capName = `cap${i}.png`;
              const segC = `segc${i}.mp4`;
              await ff.writeFile(capName, png);
              await ff
                .exec([
                  "-i", seg, "-i", capName,
                  "-filter_complex", "[0:v][1:v]overlay=0:0[v]",
                  "-map", "[v]", "-map", "0:a?",
                  "-c:v", "libx264", "-preset", "ultrafast", "-c:a", "copy", "-shortest",
                  segC,
                ])
                .catch(() => {});
              await ff.deleteFile(capName).catch(() => {});
              if (await segExists(ff, segC)) {
                await ff.deleteFile(seg).catch(() => {});
                finalSeg = segC;
              }
            }
          } catch {}
        }

        await ff.deleteFile(inName).catch(() => {});
        names.push(finalSeg);
      }

      setBusy(t("video.joining"));
      setProgress(0);

      // ── L'UNIONE CON LE TRANSIZIONI (3/8) ────────────────────────────────
      // Senza transizioni resta il `concat` di sempre: **niente ricodifica**,
      // qualche secondo invece di qualche minuto. Non è un'ottimizzazione da
      // aggiungere dopo — è il percorso che il 99% dei montaggi continua a
      // fare, e sostituirlo con `xfade` per tutti avrebbe reso ogni
      // esportazione più lenta per una funzione che quasi nessuno accende.
      //
      // Con le transizioni si costruisce UN solo grafo: le giunzioni con
      // dissolvenza usano `xfade` (video) e `acrossfade` (audio), le altre
      // `concat`. Gli offset NON si ricalcolano qui: arrivano da
      // `passiXfade`, cioè dallo stesso montaggio che disegna l'anteprima.
      const passi = passiXfade(tempiClip(clips));
      let unito = false;
      if (passi.length) {
        try {
          const args: string[] = [];
          for (const n of names) args.push("-i", n);
          const fc: string[] = [];
          let vLab = "[0:v]";
          let aLab = "[0:a]";
          for (let i = 1; i < names.length; i++) {
            const passo = passi.find((p) => p.indice === i);
            const outV = `[v${i}]`;
            const outA = `[a${i}]`;
            if (passo) {
              fc.push(
                `${vLab}[${i}:v]xfade=transition=${passo.transition}` +
                  `:duration=${passo.durata}:offset=${passo.offset}${outV}`,
              );
              fc.push(`${aLab}[${i}:a]acrossfade=d=${passo.durata}${outA}`);
            } else {
              fc.push(`${vLab}[${i}:v]concat=n=2:v=1:a=0${outV}`);
              fc.push(`${aLab}[${i}:a]concat=n=2:v=0:a=1${outA}`);
            }
            vLab = outV;
            aLab = outA;
          }
          await ff
            .exec([
              ...args,
              "-filter_complex", fc.join(";"),
              "-map", vLab, "-map", aLab,
              "-c:v", "libx264", "-preset", "ultrafast",
              "-c:a", "aac", "-ar", "44100", "-ac", "2",
              "movie.mp4",
            ])
            .catch(() => {});
          unito = await segExists(ff, "movie.mp4");
        } catch {
          unito = false;
        }
        // ⚠️ SE NON RIESCE SI DICE. Un filmato unito con tagli netti mentre
        // l'anteprima mostrava le dissolvenze è il difetto che questo progetto
        // chiama «l'anteprima promette una cosa e il file ne consegna
        // un'altra»: senza avviso, chi esporta lo scopre guardando il file.
        transizioniFallite = !unito;
      }
      // ⚠️ QUALE FRASE ESCE LO DECIDE avvisi.ts, non questa pagina. Prima un
      // ritaglio caduto mostrava la frase delle TRANSIZIONI: non generica,
      // FALSA — chi perdeva l'inquadratura andava a cercare il guasto dalla
      // parte sbagliata. E se capitavano insieme, la stessa frase usciva due
      // volte attaccata a se stessa.
      const avvisi = avvisiEsportazione({ transizioniFallite, ritagliPersi, clipSenzaFile: [] });
      if (avvisi.length)
        setNota(
          avvisi
            .map(
              (a) =>
                `${t(a.chiave as TranslationKey)}${a.clip.length ? ` ${a.clip.join(", ")}` : ""}`,
            )
            .join(" · "),
        );
      if (!unito) {
        await ff.deleteFile("movie.mp4").catch(() => {});
        const listTxt = names.map((n) => `file '${n}'`).join("\n");
        await ff.writeFile("list.txt", new TextEncoder().encode(listTxt));
        await ff.exec(["-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "movie.mp4"]);
      }

      // ── SOTTOTITOLI IMPRESSI NELL'IMMAGINE ──
      // Un PNG trasparente per sottotitolo, sovrapposto solo nel suo
      // intervallo (`enable=between`). Niente `drawtext`/`subtitles`: il core
      // ffmpeg.wasm non porta né i font né libass, e un filtro che non c'è
      // fallirebbe in silenzio lasciando il video senza sottotitoli.
      let baseName = "movie.mp4";
      const subPngs: string[] = [];
      const burnCues = normalizeCues(subs).slice(0, 80);
      if (burnSubs && burnCues.length) {
        try {
          setBusy(t("video.subs"));
          setProgress(0);
          const args: string[] = ["-i", "movie.mp4"];
          const filters: string[] = [];
          let label = "[0:v]";
          for (let i = 0; i < burnCues.length; i++) {
            const png = await captionPng(res.w, res.h, burnCues[i].text, "bottom");
            if (!png) continue;
            const pngName = `sub${i}.png`;
            await ff.writeFile(pngName, png);
            subPngs.push(pngName);
            args.push("-i", pngName);
            const out = `[s${i}]`;
            filters.push(
              `${label}[${subPngs.length}:v]overlay=0:0:enable='between(t,` +
                `${burnCues[i].start.toFixed(2)},${burnCues[i].end.toFixed(2)})'${out}`,
            );
            label = out;
          }
          if (filters.length) {
            await ff
              .exec([
                ...args,
                "-filter_complex", filters.join(";"),
                "-map", label, "-map", "0:a?",
                "-c:v", "libx264", "-preset", "ultrafast", "-c:a", "copy", "-shortest",
                "movie_s.mp4",
              ])
              .catch(() => {});
            if (await segExists(ff, "movie_s.mp4")) baseName = "movie_s.mp4";
            // se non è riuscito si dice: un video esportato senza i sottotitoli
            // che hai scritto, e senza avviso, è peggio di un errore
            else setError(t("video.subsBurnFailed"));
          }
        } catch {
          setError(t("video.subsBurnFailed"));
        }
      }

      // ── TESTI LIBERI IMPRESSI NELL'IMMAGINE (28/7) ──
      // Il PNG e' generato da `bakeOverlaysPng`, che chiama lo STESSO
      // `drawOverlays` dell'anteprima: la posizione, il corpo, il contorno e
      // l'allineamento non possono divergere, perche' non c'e' un secondo
      // codice di disegno da tenere allineato a mano.
      //
      // Il PNG e' a piena risoluzione e il testo e' gia' al suo posto dentro
      // l'immagine: a ffmpeg resta un `overlay=0:0`, senza calcoli di
      // coordinate che sarebbero l'occasione per sbagliare.
      //
      // ── ⚠️ IL LIMITE DEL 28/7 E' CHIUSO (2/8) ──
      // Qui c'era scritto: «la cottura avviene a meta' della vita del testo,
      // cioe' a regime. L'animazione di ingresso/uscita si vede in anteprima ma
      // NON nel file esportato». Dichiarare un difetto e' meglio che
      // nasconderlo, ma restava il difetto peggiore possibile: **l'anteprima
      // prometteva una cosa e il file ne consegnava un'altra**.
      //
      // Adesso il tempo si taglia in SEGMENTI (`overlay-segments.ts`, puro e con
      // 12 prove): dentro le rampe si campiona, fuori si cuoce una volta sola,
      // e ogni fotogramma porta **tutti** i testi visibili insieme. Il numero di
      // immagini dipende da quanta animazione c'e', non da quanti testi ci sono
      // — che e' la ragione per cui la cosa entra in `filter_complex`.
      //
      // La parita' resta per costruzione: `bakeOverlaysPng` chiama lo STESSO
      // `drawOverlays` dell'anteprima, solo a piu' istanti invece che a uno.
      const textPngs: string[] = [];
      const piano = segmentiOverlay(overlaysRef.current);
      // Quello che il tetto ha lasciato fuori si DICE, sempre. Un troncamento
      // silenzioso si legge come «e' andato tutto bene».
      if (piano.esclusi > 0) {
        setNota(t("video.textAnimSkipped", { n: String(piano.esclusi) }));
      }
      if (piano.segmenti.length) {
        try {
          // Se la cadenza e' stata abbassata per stare sotto il tetto, lo si
          // DICE: un'esportazione che riduce di nascosto la fluidita' produce
          // di nuovo un file diverso dall'anteprima, solo piu' difficile da
          // scoprire.
          setBusy(
            piano.ridotto
              ? t("video.textAnimReduced", { fps: String(piano.fps) })
              : t("video.textAnim", { n: String(piano.segmenti.length) }),
          );
          setProgress(0);
          const args: string[] = ["-i", baseName];
          const filters: string[] = [];
          let label = "[0:v]";
          for (let i = 0; i < piano.segmenti.length; i++) {
            const s = piano.segmenti[i];
            const png = await bakeOverlaysPng(
              overlaysRef.current,
              res.w,
              res.h,
              s.istante,
            );
            if (!png) continue;
            const pngName = `txt${i}.png`;
            await ff.writeFile(pngName, png);
            textPngs.push(pngName);
            args.push("-i", pngName);
            const out = `[x${i}]`;
            filters.push(
              `${label}[${textPngs.length}:v]overlay=0:0:enable='between(t,` +
                `${s.start.toFixed(3)},${s.end.toFixed(3)})'${out}`,
            );
            label = out;
          }
          if (filters.length) {
            await ff
              .exec([
                ...args,
                "-filter_complex", filters.join(";"),
                "-map", label, "-map", "0:a?",
                "-c:v", "libx264", "-preset", "ultrafast", "-c:a", "copy", "-shortest",
                "movie_t.mp4",
              ])
              .catch(() => {});
            if (await segExists(ff, "movie_t.mp4")) baseName = "movie_t.mp4";
            else setError(t("video.subsBurnFailed"));
          }
        } catch {
          setError(t("video.subsBurnFailed"));
        }
      }

      // VOCE 160 — la traccia audio entra nel file con TUTTO il suo stato:
      // taglio, punto d'inizio, volume e dissolvenze, cotti dallo stesso
      // filtro che le prove verificano (`filtroUscita`). Prima qui c'era un
      // volume solo: l'anteprima prometteva una cosa, il file ne consegnava
      // un'altra. Fallback: senza traccia, il montaggio esce com'è.
      let finalName = baseName;
      const nomiMusica: string[] = [];
      const lista = audioStatoRef.current;
      if (lista.length) {
        try {
          setBusy(t("video.addingMusic"));
          setProgress(0);
          // Voce 165 — le metà di un taglio CONDIVIDONO i byte: un writeFile
          // per assetId distinto, e ogni traccia punta al nome del suo file.
          const nomeDiAsset = new Map<string, string>();
          const nomiFile: string[] = [];
          for (const a of lista) {
            let nome = nomeDiAsset.get(a.traccia.assetId);
            if (!nome) {
              nome = `music${nomeDiAsset.size}` + (a.file.name.match(/\.\w+$/)?.[0] ?? ".mp3");
              nomeDiAsset.set(a.traccia.assetId, nome);
              nomiMusica.push(nome);
              await ff.writeFile(nome, await fetchFile(a.file));
            }
            nomiFile.push(nome);
          }
          // Voce 238 — la CC-BY si usa citando: i crediti del file esportato
          // sono quelli della prima traccia che ne ha.
          const creditata = lista.find((a) => a.traccia.crediti)?.traccia;
          const metaArg = creditata?.crediti
            ? ["-metadata", `comment=${creditata.crediti}`]
            : [];
          await ff
            .exec([
              "-i", baseName,
              ...argomentiMix(lista.map((a) => a.traccia), nomiFile),
              "-c:v", "copy", "-c:a", "aac", "-shortest",
              ...metaArg,
              "movie_m.mp4",
            ])
            .catch(() => {});
          if (await segExists(ff, "movie_m.mp4")) finalName = "movie_m.mp4";
        } catch {}
      }

      const data = await ff.readFile(finalName);
      const blob = new Blob([data], { type: "video/mp4" });
      if (!blob.size) throw new Error("output vuoto / empty output");
      const fileEsportato = new File([blob], "movie.mp4", { type: "video/mp4" });
      outFileRef.current = fileEsportato;
      setCondivisibile(puoCondividere(fileEsportato));
      setOut({ name: "movie.mp4", url: URL.createObjectURL(blob), size: blob.size });
      for (const n of names) await ff.deleteFile(n).catch(() => {});
      await ff.deleteFile("list.txt").catch(() => {});
      await ff.deleteFile("movie.mp4").catch(() => {});
      await ff.deleteFile("movie_s.mp4").catch(() => {});
      await ff.deleteFile("movie_m.mp4").catch(() => {});
      for (const n of subPngs) await ff.deleteFile(n).catch(() => {});
      for (const n of nomiMusica) await ff.deleteFile(n).catch(() => {});
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setBusy(null);
    }
  };

  // ── TRASCRIZIONE AUTOMATICA (26/7) ──
  // L'audio non esce dal browser: ffmpeg (già qui) estrae una traccia WAV
  // mono a 16 kHz — l'unico formato che il modello vuole — e il modello gira
  // in locale. È il motivo per cui questa funzione esiste così invece di
  // chiamare un servizio: una traccia audio è fra le cose più personali che si
  // possano caricare.
  const transcribe = async () => {
    if (asrBusy || !clips.length) return;
    const withAudio = clips.filter((c) => c.kind === "video" && !c.muted);
    if (!withAudio.length) {
      setAsrStatus(t("video.subsAutoNoAudio"));
      return;
    }
    setAsrBusy(true);
    setAsrStatus(t("video.subsAutoWorking"));
    try {
      const ff = await getFF();
      const { fetchFile } = await import("@ffmpeg/util");

      // Un solo WAV per l'intero montaggio: i tempi dei sottotitoli devono
      // riferirsi al video finale, non alla singola clip. (Invariato dalla
      // strada di prima: è questo WAV che va al servizio, voce 256.)
      const parts: string[] = [];
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        const name = `asr${i}.wav`;
        if (c.kind === "image" || c.muted) {
          // Un'immagine non ha audio: si mette silenzio della sua durata, così
          // i tempi non scivolano.
          await ff.exec([
            "-f", "lavfi", "-t", String(clipDur(c)),
            "-i", "anullsrc=r=16000:cl=mono",
            "-ar", "16000", "-ac", "1", name,
          ]).catch(() => {});
        } else {
          const ext = c.file.name.match(/\.\w+$/)?.[0] ?? ".mp4";
          const src = `asrin${i}${ext}`;
          await ff.writeFile(src, await fetchFile(c.file));
          // Anche qui la velocita' conta: i tempi dei sottotitoli si riferiscono
          // al montaggio finale, e un'estrazione a velocita' naturale li
          // sposterebbero tutti in avanti a partire dalla prima clip accelerata.
          const af = c.kind === "video" ? espressioneAtempo(c.speed) : null;
          await ff.exec([
            "-ss", String(c.start), "-to", String(c.end), "-i", src,
            "-vn", ...(af ? ["-filter:a", af] : []),
            "-ar", "16000", "-ac", "1", name,
          ]).catch(() => {});
          await ff.deleteFile(src).catch(() => {});
        }
        if (await segExists(ff, name)) parts.push(name);
      }
      if (!parts.length) {
        setAsrStatus(t("video.subsAutoNoAudio"));
        return;
      }
      await ff.writeFile(
        "asrlist.txt",
        new TextEncoder().encode(parts.map((n) => `file '${n}'`).join("\n")),
      );
      await ff.exec([
        "-f", "concat", "-safe", "0", "-i", "asrlist.txt",
        "-ar", "16000", "-ac", "1", "asr.wav",
      ]).catch(() => {});
      const wav = await ff.readFile("asr.wav");
      for (const n of [...parts, "asrlist.txt", "asr.wav"]) {
        await ff.deleteFile(n).catch(() => {});
      }

      // ── VOCE 256: l'audio va al SERVIZIO self-hosted (faster-whisper), non
      // più al modello del browser. La rotta conta i crediti SOLO se i
      // segmenti arrivano: un servizio assente o muto costa zero.
      const forma = new FormData();
      forma.append(
        "audio",
        new Blob([new Uint8Array(wav as Uint8Array)], { type: "audio/wav" }),
        "montaggio.wav",
      );
      forma.append("lingua", (lang ?? "it").slice(0, 2));
      // VOCE 61-t1: la chiamata passa dal condotto (l'unica rotta in multipart);
      // il corpo arriva a casa anche sui rifiuti, così i muri di quota restano
      // leggibili come prima.
      const esito = await inviaAi<{
        ok?: boolean;
        segmenti?: Array<{ inizio: number; fine: number | null; testo: string }>;
        error?: string;
      }>("/api/video-trascrivi", forma);
      const corpo =
        esito.stato === "ok" || esito.stato === "guasto" ? esito.corpo : null;
      if (esito.stato !== "ok" || !corpo?.ok || !Array.isArray(corpo.segmenti)) {
        // Il muro quota parla la lingua di chi guarda (voce 162 tranche 2):
        // sia il tetto del mese sia quello del giorno dicono quando si sblocca.
        const muro = messaggioMuro((corpo ?? {}) as Record<string, unknown>);
        if (muro) {
          const istante = Date.parse(String(muro.params.quando ?? ""));
          const quando = Number.isNaN(istante)
            ? String(muro.params.quando ?? "")
            : new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(istante));
          setAsrStatus(t(muro.chiave as TranslationKey, { usate: Number(muro.params.usate), quota: Number(muro.params.quota), quando }));
          return;
        }
        setAsrStatus(
          corpo?.error === "servizio-assente"
            ? t("video.subsAutoAssente")
            : esito.stato === "quota" ||
                esito.stato === "freno" ||
                corpo?.error === "quota-ai"
              ? t("video.subsAutoQuota")
              : t("video.subsAutoFailed"),
        );
        return;
      }

      // Dai segmenti ai sottotitoli: la traduzione è la stessa di prima
      // (chunksToCues, pura) — cambiano i tempi, non le regole di lettura.
      const { chunksToCues } = await import("@/lib/subtitles-transcribe");
      const proposte = chunksToCues({
        chunks: corpo.segmenti.map((s) => ({ timestamp: [s.inizio, s.fine], text: s.testo })),
        totalDuration: totalDur,
      });
      if (!proposte.length) {
        setAsrStatus(t("video.subsAutoNoAudio"));
        return;
      }

      // DECISIONE 1 (voce 256): si apre la finestra di revisione. Niente
      // setSubs qui — i sottotitoli entrano solo dopo «Applica».
      setRevisione(proposte);
      setAsrStatus(null);
    } catch {
      // I sottotitoli già scritti restano dove sono: una funzione che fallisce
      // non deve portarsi via il lavoro fatto a mano.
      setAsrStatus(t("video.subsAutoFailed"));
    } finally {
      setAsrBusy(false);
    }
  };

  // estrai audio dalla clip video selezionata (V1 conservata, per-clip)
  const extractAudio = async (sorgente: "clip" | "montaggio" = "clip") => {
    if (busy) return;
    // voce 158: la sorgente è la clip selezionata OPPURE il montaggio già
    // esportato (movie.mp4): «estrarre dal montaggio intero» parte dal file
    // finito, non dalla clip singola.
    const file =
      sorgente === "montaggio"
        ? outFileRef.current
        : sel?.kind === "video"
          ? sel.file
          : null;
    if (sorgente === "montaggio" && !file) {
      setError(t("video.esportaPrima"));
      return;
    }
    if (!file) return;
    setBusy(t("video.audio"));
    setProgress(0);
    setError(null);
    setOut(null);
    try {
      const ff = await getFF();
      const { fetchFile } = await import("@ffmpeg/util");
      const ext = (file.name.match(/\.(\w+)$/)?.[1] || "mp4").toLowerCase();
      const inName = `a.${ext}`;
      await ff.writeFile(inName, await fetchFile(file));
      // voce 158: RICODIFICA per davvero. Fino al 17/8 c'era `-acodec copy`,
      // che cambiava solo il contenitore (da mp4 un .m4a, dal resto un .ogg)
      // e non era una conversione. Adesso MP3 (libmp3lame 192k) o WAV
      // (pcm_s16le), e i byte prodotti vengono riconosciuti prima di dirlo.
      let formatoOttenuto: "mp3" | "wav" | null = formatoAudio;
      let blob: Blob | null = null;
      const ordine: ("mp3" | "wav")[] =
        formatoAudio === "mp3" ? ["mp3", "wav"] : ["wav"];
      for (const formato of ordine) {
        const outName = nomeUscitaAudio(formato);
        await ff.exec(comandiConversioneAudio(formato, inName, outName)).catch(() => {});
        const data = await ff.readFile(outName).catch(() => null);
        await ff.deleteFile(outName).catch(() => {});
        if (data && conversioneRiuscita(formato, data as Uint8Array)) {
          blob = new Blob([data], { type: mimeAudio(formato) });
          formatoOttenuto = formato;
          break;
        }
        formatoOttenuto = null;
      }
      if (!blob) {
        // nessun formato è uscito: quasi sempre il video non ha una traccia
        // audio. La stringa grezza di ffmpeg non è un messaggio (voce 158c).
        setError(t("video.noAudio"));
        return;
      }
      // L'audio non si condivide col foglio di sistema: è un file di lavoro.
      outFileRef.current = null;
      setCondivisibile(false);
      setOut({
        name: nomeUscitaAudio(formatoOttenuto!),
        url: URL.createObjectURL(blob),
        size: blob.size,
      });
      await ff.deleteFile(inName).catch(() => {});
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setBusy(null);
    }
  };

  // fotogramma dall'anteprima corrente
  const snapFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawFrame(curRef.current);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "frame.png";
    a.click();
  };

  // VOCE 165, tranche 2 (244): la stessa stampa della timeline — una sola
  // logica, in timeline-model, provata lì (`formattaIstante`).
  const fmtT = formattaIstante;

  const canvasAspect = `${res.w} / ${res.h}`;

  // Il guscio era il solo viola chiarissimo F6F4FF scritto a mano, che il tema
  // non tocca. Di notte il testo dentro passa ai token (`--foreground` diventa
  // quasi bianco, F4F3F7) e finiva bianco su bianco — 1,02 misurato
  // sul titolone e sui pulsanti, cioe' invisibile. Il fondo della notte e' il
  // token, non un viola nuovo: cosi' `text-foreground` (16,76) e
  // `text-muted-foreground` (7,22) atterrano al contrasto per cui sono stati
  // scelti, e le schede `bg-card` restano piu' CHIARE del fondo, che di notte
  // e' il verso giusto del gradino.
  return (
    <div
      data-testid="video-root"
      data-hydrated={hydrated ? "true" : "false"}
      className="min-h-[100dvh] overflow-x-clip bg-[#F6F4FF] dark:bg-background"
    >
      {reelAperto && (
        <ReelDialog
          aperto={reelAperto}
          onChiudi={() => setReelAperto(false)}
          onApplica={(sb, foto) => void applicaReel(sb, foto)}
        />
      )}

      {/* header */}
      <div className="bg-card border-b">
        <div className="mx-auto flex h-16 max-w-6xl min-w-0 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="hidden sm:inline-flex"><Wordmark beta /></span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[13px] font-semibold text-marchio-testo">
              {t("video.title")}
            </span>
          </div>
          <button
            type="button"
            data-testid="reel-apri"
            onClick={() => setReelAperto(true)}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-[13px] font-medium text-primary-foreground"
          >
            <Clapperboard className="size-4" />
            <span>{t("video.reel.titolo")}</span>
          </button>
          <Link
            href="/dashboard"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 text-[13px] text-muted-foreground hover:bg-card hover:text-marchio-testo sm:px-0 sm:text-[14px]"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden min-[380px]:inline">{t("video.backToDashboard")}</span>
          </Link>
        </div>
      </div>

      <main className="mx-auto max-w-6xl min-w-0 px-3 py-5 sm:px-4 sm:py-8">
        <Briciole percorso="/video" className="mb-3 flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" />
        <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">{t("video.h1")}</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">{t("video.sub2")}</p>

        {/* ── ANTEPRIMA ── */}
        <div className="mt-5 grid min-w-0 gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div
              className="relative w-full overflow-hidden rounded-2xl bg-palcoscenico shadow-lg"
              style={{ aspectRatio: canvasAspect, maxHeight: 480 }}
              ref={contenitoreRef}
            >
              <canvas
                ref={canvasRef}
                width={res.w}
                height={res.h}
                data-testid="video-canvas"
                onPointerDown={onCanvasPointerDown}
                onPointerMove={onCanvasPointerMove}
                onPointerUp={onCanvasPointerUp}
                onPointerCancel={onCanvasPointerUp}
                // `touch-none`: senza, su un telefono il trascinamento del testo
                // farebbe scorrere la pagina invece di spostare il testo.
                className="h-full w-full touch-none object-contain"
                style={{ cursor: overlays.length ? "grab" : "default" }}
              />
              {modoInq && sel && (() => {
                // Il rettangolo si posiziona sul FOTOGRAMMA, non sul canvas: fra
                // i due ci sono le bande nere, e ancorarlo al canvas metterebbe
                // le maniglie sul nero invece che sull'immagine.
                const q = riquadroSel();
                if (!q || !q.w || !q.h) return null;
                const i = inqSel();
                const pct = (v: number) => `${v * 100}%`;
                const sx = (q.x + i.x * q.w) / res.w;
                const sy = (q.y + i.y * q.h) / res.h;
                const sw = (i.w * q.w) / res.w;
                const sh = (i.h * q.h) / res.h;
                const posizione = {
                  sx: [sx, sy + sh / 2],
                  dx: [sx + sw, sy + sh / 2],
                  su: [sx + sw / 2, sy],
                  giu: [sx + sw / 2, sy + sh],
                } as Record<string, number[]>;
                return (
                  <div className="pointer-events-none absolute inset-0">
                    <div
                      data-testid="inquadratura-rettangolo"
                      data-inq={`${i.x.toFixed(4)},${i.y.toFixed(4)},${i.w.toFixed(4)},${i.h.toFixed(4)}`}
                      className="absolute border-2 border-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.5)]"
                      style={{ left: pct(sx), top: pct(sy), width: pct(sw), height: pct(sh) }}
                    />
                    {LATI.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        data-testid={`inquadratura-maniglia-${l.id}`}
                        aria-label={t("video.inquadraturaManiglia")}
                        // `size-11` sono 44 px: la misura sotto la quale un
                        // bersaglio non si prende col dito.
                        className="pointer-events-auto absolute size-11 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-white bg-primary/80 outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-primary"
                        style={{ left: pct(posizione[l.id][0]), top: pct(posizione[l.id][1]) }}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          latoRef.current = l.id;
                        }}
                        onPointerMove={(e) => {
                          if (latoRef.current !== l.id) return;
                          const box = contenitoreRef.current?.getBoundingClientRect();
                          const r = riquadroSel();
                          if (!box || !r || !r.w || !r.h) return;
                          // Dal pixel sullo schermo alla frazione del fotogramma:
                          // passando per il riquadro, non per il canvas.
                          const cx = ((e.clientX - box.left) / box.width) * res.w;
                          const cy = ((e.clientY - box.top) / box.height) * res.h;
                          muoviLato(l.id, (cx - r.x) / r.w, (cy - r.y) / r.h);
                        }}
                        onPointerUp={(e) => {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                          latoRef.current = null;
                        }}
                        onKeyDown={(e) => {
                          // La tastiera fa le stesse cose del mouse: una maniglia
                          // che si muove solo trascinando esclude chi non lo usa.
                          const passo = e.shiftKey ? 0.05 : 0.01;
                          const i2 = inqSel();
                          const mappa: Record<string, number> = {
                            ArrowLeft: -passo,
                            ArrowRight: passo,
                            ArrowUp: -passo,
                            ArrowDown: passo,
                          };
                          const d = mappa[e.key];
                          if (d === undefined) return;
                          e.preventDefault();
                          const orizzontale = e.key === "ArrowLeft" || e.key === "ArrowRight";
                          if (l.asseX !== orizzontale) return;
                          const base = l.id === "sx" ? i2.x : l.id === "dx" ? i2.x + i2.w : l.id === "su" ? i2.y : i2.y + i2.h;
                          muoviLato(l.id, l.asseX ? base + d : 0, l.asseX ? 0 : base + d, false);
                        }}
                      />
                    ))}
                  </div>
                );
              })()}
              {!clips.length && !overlays.length && (
                // `pointer-events-none`: questo strato copre il canvas, e senza
                // lasciava passare i clic soltanto dove non c'era. Un testo
                // aggiunto prima di importare un filmato non si poteva
                // afferrare — il difetto sembrava del trascinamento, era di un
                // <div> invisibile davanti.
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-su-palcoscenico">
                  <Clapperboard className="size-10" />
                  <p className="text-[14px]">{t("video.empty")}</p>
                </div>
              )}
            </div>

            {/* ── Testi, cronologia e salvataggio (28/7) ── */}
            <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
              <Button
                variant="outline"
                data-testid="video-add-text"
                onClick={addText}
                className="h-11 gap-2 text-[14px]"
              >
                <Type className="size-4" />
                {t("video.addText")}
              </Button>
              <Button
                size="icon"
                variant="outline"
                data-testid="video-undo"
                aria-label={t("video.undo")}
                title={`${t("video.undo")} (Ctrl+Z)`}
                disabled={!history || !histCanUndo(history)}
                onClick={doUndo}
                className="h-11 w-11"
              >
                <Undo2 className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                data-testid="video-redo"
                aria-label={t("video.redo")}
                title={`${t("video.redo")} (Ctrl+Shift+Z)`}
                disabled={!history || !histCanRedo(history)}
                onClick={doRedo}
                className="h-11 w-11"
              >
                <Redo2 className="size-4" />
              </Button>
              <Button
                variant="outline"
                data-testid="video-save"
                onClick={saveProject}
                className="h-11 gap-2 text-[14px]"
              >
                <Save className="size-4" />
                {t("video.saveProject")}
              </Button>
              {saveState === "saved" && (
                <span
                  data-testid="video-save-state"
                  className="text-[13px] font-medium text-emerald-600"
                >
                  {t("video.saved")}
                </span>
              )}
              {saveState === "error" && (
                <span
                  data-testid="video-save-state"
                  className="text-[13px] font-medium text-destructive"
                >
                  {t("video.saveFailed")}
                </span>
              )}
            </div>

            {/* controlli */}
            <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <Button
                size="icon"
                variant="outline"
                data-testid="video-play"
                aria-label={playing ? t("a11y.video.pause") : t("a11y.video.play")}
                disabled={!clips.length && !audio}
                onClick={() => (playing ? stop() : play())}
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </Button>
              <input
                type="range"
                min={0}
                max={Math.max(0.1, timelineEnd)}
                step={0.05}
                value={Math.min(curTime, timelineEnd)}
                data-testid="video-scrub"
                onChange={(e) => seek(parseFloat(e.target.value))}
                className="order-last h-11 w-full flex-none accent-[#7C3AED] sm:order-none sm:w-auto sm:min-w-0 sm:flex-1"
              />
              <span className="ml-auto shrink-0 text-right text-min tabular-nums text-muted-foreground sm:ml-0 sm:w-28 sm:text-min">
                {fmtT(curTime)} / {fmtT(timelineEnd)}
              </span>
              <Button
                size="icon"
                variant="outline"
                aria-label={t(audioBersaglio ? "video.splitAudioTip" : "video.splitTip")}
                title={t(audioBersaglio ? "video.splitAudioTip" : "video.splitTip")}
                data-testid="video-split"
                onClick={splitAtPlayhead}
                disabled={!canSplit}
              >
                <Scissors className="size-4" />
              </Button>
              <Button size="icon" variant="outline" aria-label={t("video.frame")} title={t("video.frame")} onClick={snapFrame} disabled={!clips.length}>
                <Camera className="size-4" />
              </Button>
            </div>

            {/* ── TIMELINE MULTI-TRACCIA (28/7) ──
                Il tempo diventa spazio: si vede quale titolo sta sopra quale
                clip. Prima i testi avevano un tempo che si poteva solo
                digitare in due caselle, senza vedere dove cadesse. */}
            <VideoTimeline
              clips={clips.map((c) => ({
                id: c.id,
                kind: c.kind,
                assetId: c.id,
                name: c.file?.name ?? c.kind,
                mediaDur: c.mediaDur,
                start: c.start,
                end: c.end,
                imgDur: c.imgDur,
                filter: c.filter,
                muted: c.muted,
                fade: c.fade,
                rotate: c.rotate,
                volume: 1,
                // Senza questo la barra resterebbe lunga quanto il taglio
                // intero mentre il righello conta la clip accorciata: la
                // timeline direbbe una cosa e il filmato ne farebbe un'altra.
                speed: c.speed,
                // Senza, le barre resterebbero incatenate mentre il montaggio
                // le sovrappone: la timeline mostrerebbe un filmato più lungo
                // di quello che esce dall'esportazione.
                transition: c.transition,
                hasCaption: Boolean(c.caption.trim()),
                thumb: c.thumb,
                cssFilter: cssFilter(c.filter),
                corsia: c.corsia,
              }))}
              overlays={overlays}
              audioTracks={audio.map((a) => ({
                id: a.traccia.id,
                name: a.traccia.name,
                start: a.traccia.start,
                durata:
                  a.traccia.trimOut > a.traccia.trimIn
                    ? a.traccia.trimOut - a.traccia.trimIn
                    : 0,
              }))}
              selectedAudioId={selAudioId}
              onSelectAudio={setSelAudioId}
              onMoveAudio={spostaAudio}
              onTrimAudio={tagliaAudio}
              total={timelineEnd}
              playhead={curTime}
              pxPerSec={pxPerSec}
              selectedClipId={selId}
              selectedTextId={selTextId}
              onSeek={seek}
              onZoom={setPxPerSec}
              onSelectClip={(id) => {
                setSelId(id);
                setSelTextId(null);
                selTextRef.current = null;
                setSelAudioId(null);
              }}
              onSelectText={(id) => {
                setSelTextId(id);
                selTextRef.current = id;
                setSelId(null);
              }}
              onPatchText={patchText}
              onAddFiles={(files) => void addFiles(files)}
              onMoveClip={moveClip}
              onDuplicateClip={duplicateClip}
              onRemoveClip={removeClip}
              onTrimClip={tagliaClip}
              onReorderClip={riordinaClip}
              onClipANuovaTraccia={aNuovaTraccia}
              onClipATracciaPrecedente={aTracciaPrecedente}
              addLabel={t("video.addMedia")}
            />
            {/* ── LA TRACCIA DEI KEYFRAME (15/8, voce 6) ──
                Sta QUI, sotto la timeline, perche' qui vive il tempo: metterla
                nel pannello avrebbe chiesto di leggere un istante in un posto e
                vederlo in un altro. Compare solo quando i keyframe esistono. */}
            {sel?.keyframes?.length ? (
              <div
                data-testid="keyframe-traccia"
                className="mt-2 rounded-xl border bg-card p-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-muted-foreground">
                    {t("video.keyframe")}
                  </span>
                  <button
                    type="button"
                    data-testid="keyframe-aggiungi"
                    onClick={aggiungiKeyframe}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-primary/50"
                  >
                    <Plus className="size-4" />
                    {t("video.keyframeAggiungi")}
                  </button>
                  <label className="ml-auto flex items-center gap-1 text-[13px] text-muted-foreground">
                    {t("video.keyframeCurva")}
                    <select
                      data-testid="keyframe-curva"
                      className="rounded-md border px-2 py-1.5 text-[13px]"
                      value={
                        sel.keyframes.find((k) => Math.abs(k.t - localeSel()) < 1e-3)?.easing ??
                        "lineare"
                      }
                      onChange={(e) => {
                        const scelta = e.target.value as Easing;
                        const t0 = localeSel();
                        updateClip(sel.id, {
                          keyframes: (sel.keyframes ?? []).map((k) =>
                            Math.abs(k.t - t0) < 1e-3 ? { ...k, easing: scelta } : k,
                          ),
                        });
                      }}
                    >
                      {EASING.map((e2) => (
                        <option key={e2} value={e2}>
                          {t(`video.curva.${e2}` as TranslationKey)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="relative mt-1.5 h-11 rounded-lg bg-muted">
                  {sel.keyframes.map((k) => (
                    <button
                      key={k.t}
                      type="button"
                      data-testid={`keyframe-punto-${k.t.toFixed(2)}`}
                      aria-label={`${t("video.keyframe")} ${k.t.toFixed(2)}s · ${t("video.keyframeTogli")}`}
                      onClick={() => togliKeyframe(k.t)}
                      className="absolute top-1/2 size-11 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      style={{
                        left: `${Math.min(100, (k.t / Math.max(0.001, clipDur(sel))) * 100)}%`,
                      }}
                    >
                      <span className="mx-auto block size-3 rotate-45 bg-primary" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {clipPerse.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[13px] leading-5 text-amber-900"
            >
              {t("video.clipSenzaFile")} {clipPerse.join(", ")}
            </div>
          )}

          {/* ── pannello clip selezionata + export ── */}
          <div className="min-w-0 space-y-4">
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-[14px] font-semibold text-foreground">
                {t("video.res")}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {RES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setResId(r.id)}
                    className={cn(
                      "min-h-10 rounded-lg border px-2 py-1.5 text-[13px] transition",
                      resId === r.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:border-primary/50",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <Button
                className="mt-3 w-full"
                data-testid="video-export"
                disabled={!clips.length || !!busy}
                onClick={exportMovie}
              >
                {busy ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    {busy}… {progress}%
                  </>
                ) : (
                  <>
                    <Download className="mr-2 size-4" />
                    {t("video.exportMp4")}
                  </>
                )}
              </Button>
              <p className="mt-2 text-min text-muted-foreground">{t("video.privacy")}</p>
              {error && (
                <p className="mt-2 break-all text-[13px] text-rose-600">{error}</p>
              )}
              {/* ⚠️ UN CANALE A PARTE, e non e' pignoleria di colori: «ho lasciato
                  fuori tre testi» NON e' un errore, e scriverlo in rosso
                  accanto ai guasti veri insegna a ignorare il rosso. Un tetto
                  che morde va detto — in silenzio sarebbe peggio — ma va detto
                  per quello che e'. */}
              {nota && (
                <p
                  data-testid="video-nota"
                  className="mt-2 text-[13px] leading-6 text-amber-700"
                >
                  {nota}
                </p>
              )}
              {out && (
                <a
                  href={out.url}
                  download={out.name}
                  data-testid="video-out"
                  className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[14px] font-medium text-emerald-700"
                >
                  <Download className="size-4" />
                  {out.name} · {(out.size / 1024 / 1024).toFixed(2)} MB
                </a>
              )}
              {out && audio.find((a) => a.traccia.crediti)?.traccia.crediti && (
                // Voce 238 — il credito esce TOSTO con il file: chi scarica
                // vede da chi è la musica, senza aprire i metadati.
                <p
                  data-testid="video-out-crediti"
                  className="mt-1.5 text-min leading-4 text-muted-foreground"
                >
                  🎵 {audio.find((a) => a.traccia.crediti)!.traccia.crediti}
                </p>
              )}
              {out && condivisibile && (
                <Button
                  variant="outline"
                  data-testid="video-share"
                  onClick={() => void condividi()}
                  className="mt-2 h-11 w-full gap-2 text-[14px]"
                >
                  <Share2 className="size-4" />
                  {t("video.share")}
                </Button>
              )}
              {out && !condivisibile && (
                // Dirlo invece di nascondere il pulsante: chi ha appena
                // esportato si chiede dove sia la condivisione, e «non c'e'» e'
                // una risposta migliore del silenzio.
                <p
                  data-testid="video-share-unavailable"
                  className="mt-2 text-min leading-4 text-muted-foreground"
                >
                  {t("video.shareOnlyMobile")}
                </p>
              )}
              {esitoShare && (
                <p data-testid="video-share-state" className="mt-1.5 text-[13px] text-muted-foreground">
                  {esitoShare}
                </p>
              )}
            </div>

            {/* ── MUSICA DI SOTTOFONDO ── */}
            <div className="rounded-2xl border bg-card p-4" data-testid="music-panel">
              <p className="text-[14px] font-semibold text-foreground">{t("video.music")}</p>
              {audioInAttesa ? (
                /* Difetto a: la sostituzione chiede PRIMA. Chi dice «no» non
                   perde la traccia che aveva; chi dice «sì» sa cosa sostituisce. */
                <div className="mt-2 space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3" data-testid="music-replace">
                  <p className="text-[13px] leading-snug text-amber-900">
                    {t("video.musicReplaceAsk", {
                      nuova: audioInAttesa.file.name.slice(0, 24),
                      vecchia: audioSel?.traccia.name.slice(0, 24) ?? "",
                    })}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      data-testid="music-replace-yes"
                      onClick={() =>
                        void applicaAudio(audioInAttesa.file, audioInAttesa.meta)
                      }
                    >
                      {t("video.musicReplaceYes")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      data-testid="music-replace-no"
                      onClick={() => setAudioInAttesa(null)}
                    >
                      {t("video.musicReplaceNo")}
                    </Button>
                  </div>
                </div>
              ) : audioSel ? (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-min text-muted-foreground" data-testid="music-name">
                      🎵 {audioSel.traccia.name.slice(0, 24)}
                    </span>
                    <button
                      type="button"
                      data-testid="music-remove"
                      title={t("video.musicRemove")}
                      onClick={removeMusic}
                      className="grid size-7 shrink-0 place-items-center rounded-full border text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  {audioSel.traccia.licenza && (
                    // Voce 238 — la licenza si VEDE, non sta in un file a parte:
                    // CC-BY si usa liberamente citando, e qui la citazione resta
                    // davanti agli occhi di chi la sta usando.
                    <div className="space-y-0.5 rounded-lg border bg-muted/40 p-2" data-testid="music-crediti">
                      <span className="inline-block rounded bg-primary px-1 text-min font-semibold leading-4 text-primary-foreground">
                        {audioSel.traccia.licenza}
                      </span>
                      <p className="text-min leading-4 text-muted-foreground">
                        {audioSel.traccia.crediti}
                      </p>
                    </div>
                  )}
                  <label
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-min text-muted-foreground transition hover:border-primary/60 hover:text-marchio-testo"
                    data-testid="music-add"
                    title={t("video.musicAdd")}
                  >
                    <FileAudio className="size-3.5" />
                    <span className="truncate">{t("video.musicChange")}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        addMusic(e.target.files);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <label className="block">
                    <span className="text-min text-muted-foreground">{t("video.musicVolume")}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={audioSel.traccia.volume}
                      data-testid="music-volume"
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      className="mt-1 w-full accent-[#7C3AED]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-min text-muted-foreground">{t("video.musicFadeIn")}</span>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.5}
                      value={audioSel.traccia.fadeIn}
                      data-testid="music-fadein"
                      onChange={(e) => patchSelAudio({ fadeIn: parseFloat(e.target.value) })}
                      className="mt-1 w-full accent-[#7C3AED]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-min text-muted-foreground">{t("video.musicFadeOut")}</span>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.5}
                      value={audioSel.traccia.fadeOut}
                      data-testid="music-fadeout"
                      onChange={(e) => patchSelAudio({ fadeOut: parseFloat(e.target.value) })}
                      className="mt-1 w-full accent-[#7C3AED]"
                    />
                  </label>
                </div>
              ) : (
                <label
                  className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-min text-muted-foreground transition hover:border-primary/60 hover:text-marchio-testo"
                  data-testid="music-add"
                >
                  <FileAudio className="size-4" />
                  {t("video.musicAdd")}
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      addMusic(e.target.files);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              )}
              {/* ── «GENERALA CON L'AI» (voce 65 / L10, 9/8) ──────────────────
                  Accanto al caricamento, non al posto suo: la canzone generata
                  diventa lo STESSO oggetto di una caricata, quindi la traccia,
                  il volume e la mescolata in esportazione funzionano senza
                  sapere da dove arriva. Il piano Ultra la vendeva da settimane
                  con il motore nemmeno scelto. */}
              <GeneraMusica onCanzone={(file) => addMusic([file])} />
              <MusicaLibera onBrano={addMusicaLibera} />
            </div>

            {/* ── TESTO SELEZIONATO (28/7) ──
                Il pannello compare solo quando c'e' un testo selezionato: un
                pannello sempre presente ma disabilitato occupa spazio per non
                dire niente. */}
            {selText && (
              <VideoTextPanel
                overlay={selText}
                duration={totalDur}
                onChange={(patch, coalesce) => patchText(selText.id, patch, coalesce)}
                onDelete={() => deleteText(selText.id)}
                onVoceFile={(f) => addMusic([f])}
              />
            )}

            {/* ── SOTTOTITOLI TEMPORIZZATI ── */}
            <SubtitlesPanel
              cues={subs}
              setCues={setSubs}
              totalDur={totalDur}
              curTime={curTime}
              onSeek={seek}
              burn={burnSubs}
              setBurn={setBurnSubs}
              onTranscribe={() => void transcribe()}
              transcribing={asrBusy}
              transcribeStatus={asrStatus}
            />

            {/* ── VOCE 256: la REVISIONE prima dell'applicazione (decisione 1).
                I segmenti arrivano con i loro tempi, il testo si corregge qui,
                e «Applica» è l'unico posto che tocca i sottotitoli veri. */}
            {revisione !== null && (
              <div
                className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
                data-testid="subs-review"
              >
                <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-card p-4">
                  <p className="text-[16px] font-semibold text-foreground">
                    {t("video.subsReviewTitolo")}
                  </p>
                  <p className="mt-1 text-min leading-6 text-muted-foreground">
                    {t("video.subsReviewHint", { n: revisione.length })}
                  </p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {revisione.map((cue, indice) => (
                      <li
                        key={cue.id}
                        data-testid={`review-${indice}`}
                        className="rounded-xl border border-border p-2.5"
                      >
                        <p className="text-[13px] text-muted-foreground">
                          {cue.start.toFixed(1)}s → {cue.end.toFixed(1)}s
                        </p>
                        <textarea
                          value={cue.text}
                          rows={2}
                          data-testid={`review-text-${indice}`}
                          onChange={(event) =>
                            setRevisione(
                              revisione.map((c2, j) =>
                                j === indice ? { ...c2, text: event.target.value } : c2,
                              ),
                            )
                          }
                          className="mt-1 w-full resize-y rounded-lg border px-2.5 py-1.5 text-[14px] leading-6"
                        />
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      data-testid="subs-review-cancel"
                      onClick={() => setRevisione(null)}
                      className="rounded-lg border px-3 py-2 text-[14px] font-medium text-muted-foreground transition hover:border-primary/60"
                    >
                      {t("video.subsReviewAnnulla")}
                    </button>
                    <button
                      type="button"
                      data-testid="subs-review-apply"
                      onClick={() => {
                        setSubs(
                          revisione.map((cue) => ({
                            ...cue,
                            id: "s" + Math.random().toString(36).slice(2, 9),
                          })),
                        );
                        setAsrStatus(t("video.subsAutoDone", { n: revisione.length }));
                        setRevisione(null);
                      }}
                      className="rounded-lg bg-foreground px-3 py-2 text-[14px] font-medium text-background"
                    >
                      {t("video.subsReviewConferma")}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {sel && (
              <div className="rounded-2xl border bg-card p-4" data-testid="clip-panel">
                <p className="text-[14px] font-semibold text-foreground">
                  {sel.kind === "image" ? t("video.image") : t("video.clip")} ·{" "}
                  {sel.file.name.slice(0, 26)}
                </p>

                {/* ── FILTRI COLORE (stile CapCut) ── */}
                <div className="mt-3">
                  <p className="text-[13px] font-medium text-muted-foreground">{t("video.filter")}</p>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5" data-testid="clip-filters">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`fx-${f.id}`}
                        aria-pressed={sel.filter === f.id}
                        onClick={() => updateClip(sel.id, { filter: f.id })}
                        className={cn(
                          "min-h-10 rounded-lg border px-1.5 py-1 text-[12px] font-medium transition",
                          sel.filter === f.id
                            ? "border-primary bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:border-primary/50",
                        )}
                      >
                        {t(f.key)}
                      </button>
                    ))}
                  </div>
                  {clips.length > 1 && (
                    <button
                      type="button"
                      data-testid="fx-apply-all"
                      onClick={() => applyFilterToAll(sel.filter)}
                      className="mt-1.5 text-[12px] font-medium text-marchio-testo hover:underline"
                    >
                      {t("video.applyAll")}
                    </button>
                  )}
                </div>

                {/* ── DISSOLVENZA (fade in/out) ── */}
                <label className="mt-3 flex cursor-pointer items-center justify-between">
                  <span className="text-[13px] font-medium text-muted-foreground" title={t("video.fadeTip")}>
                    {t("video.fade")}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sel.fade}
                    data-testid="clip-fade"
                    title={t("video.fadeTip")}
                    onClick={() => updateClip(sel.id, { fade: !sel.fade })}
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full transition",
                      sel.fade ? "bg-primary" : "bg-muted-foreground/30",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-primary-foreground shadow transition-all",
                        sel.fade ? "left-[22px]" : "left-0.5",
                      )}
                    />
                  </button>
                </label>

                {/* ── TRANSIZIONE DALLA CLIP PRECEDENTE (3/8) ──
                    ⚠️ Non compare sulla PRIMA clip, e non è una svista: non c'è
                    niente da cui uscire. Un controllo che non fa niente è
                    peggio di un controllo assente — chi lo prova pensa che sia
                    rotto. */}
                {clips.findIndex((c) => c.id === sel.id) > 0 && (
                  <div className="mt-3 rounded-lg border p-2.5">
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="text-[13px] font-medium text-muted-foreground">
                        {t("video.transition")}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(sel.transition)}
                        data-testid="clip-trans"
                        onClick={() =>
                          updateClip(sel.id, {
                            transition: sel.transition ? undefined : { ...TRANSIZIONE_PREDEFINITA },
                          })
                        }
                        className={cn(
                          "relative h-6 w-11 shrink-0 rounded-full transition",
                          sel.transition ? "bg-primary" : "bg-muted-foreground/30",
                        )}
                      >
                        <span
                          className={cn(
                            "absolute top-0.5 size-5 rounded-full bg-primary-foreground shadow transition-all",
                            sel.transition ? "left-[22px]" : "left-0.5",
                          )}
                        />
                      </button>
                    </label>
                    {sel.transition && (
                      <>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          {TIPI_TRANSIZIONE.map((tipo) => (
                            <button
                              key={tipo}
                              type="button"
                              data-testid={`clip-trans-${tipo}`}
                              aria-pressed={sel.transition?.tipo === tipo}
                              onClick={() =>
                                updateClip(sel.id, {
                                  transition: {
                                    ...(sel.transition ?? TRANSIZIONE_PREDEFINITA),
                                    tipo,
                                  },
                                })
                              }
                              className={cn(
                                "rounded-lg border px-2 py-1.5 text-[13px] transition",
                                sel.transition?.tipo === tipo
                                  ? "border-primary bg-primary/10 font-bold text-marchio-testo"
                                  : "text-muted-foreground hover:border-primary/50",
                              )}
                            >
                              {t(`video.trans.${tipo}` as TranslationKey)}
                            </button>
                          ))}
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="range"
                            data-testid="clip-trans-durata"
                            min={DURATA_MIN}
                            max={DURATA_MAX}
                            step={0.1}
                            value={sel.transition.durata}
                            onChange={(e) =>
                              updateClip(sel.id, {
                                transition: {
                                  ...(sel.transition ?? TRANSIZIONE_PREDEFINITA),
                                  durata: Number(e.target.value),
                                },
                              })
                            }
                            className="h-2 flex-1 cursor-pointer"
                          />
                          {/* ⚠️ IL NUMERO MOSTRATO È QUELLO VERO, non quello
                              chiesto: fra due clip corte la transizione si
                              stringe da sola (metà della più corta). Mostrare il
                              valore del cursore direbbe 2,0 s mentre il filmato
                              ne fa 0,4 — e nessuno capirebbe perché. */}
                          <span
                            data-testid="clip-trans-effettiva"
                            className="w-16 shrink-0 text-right text-[13px] tabular-nums text-muted-foreground"
                          >
                            {durataEffettiva(
                              { durata: clipDur(sel), transition: sel.transition },
                              (() => {
                                const i = clips.findIndex((c) => c.id === sel.id);
                                const p = clips[i - 1];
                                return p ? { durata: clipDur(p) } : undefined;
                              })(),
                            ).toFixed(1)}{" "}
                            s
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">
                          {t("video.transHint")}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* ── INQUADRATURA E KEYFRAME (15/8, voce 6) ── */}
                {/* Un solo ingresso: il lavoro avviene sul fotogramma, dove si
                    guarda. Il rombo dei keyframe compare accanto, e la traccia
                    del tempo solo dopo che qualcuno l'ha chiesta. */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="clip-inquadratura"
                    aria-pressed={modoInq}
                    onClick={() => setModoInq((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition",
                      modoInq
                        ? "border-primary bg-primary/10 text-marchio-testo"
                        : "text-muted-foreground hover:border-primary/50",
                    )}
                  >
                    <Crop className="size-4" />
                    {modoInq ? t("video.inquadraturaFatto") : t("video.inquadratura")}
                  </button>
                  {!sel.keyframes?.length && (
                    <button
                      type="button"
                      data-testid="keyframe-attiva"
                      onClick={accendiKeyframe}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-primary/50"
                    >
                      <Diamond className="size-4" />
                      {t("video.keyframe")}
                    </button>
                  )}
                  {(sel.inquadratura || sel.keyframes?.length) && (
                    <button
                      type="button"
                      data-testid="clip-inquadratura-intera"
                      onClick={() =>
                        updateClip(sel.id, { inquadratura: undefined, keyframes: undefined })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-primary/50"
                    >
                      {t("video.inquadraturaIntera")}
                    </button>
                  )}
                </div>
                {modoInq && (
                  <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">
                    {t("video.inquadraturaAiuto")}
                  </p>
                )}

                {/* ── ROTAZIONE 90° ── */}
                <button
                  type="button"
                  data-testid="clip-rotate"
                  onClick={() => updateClip(sel.id, { rotate: (sel.rotate + 90) % 360 })}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-primary/50"
                >
                  <RotateCw className="size-4" />
                  {t("video.rotate")}
                  {sel.rotate ? ` · ${sel.rotate}°` : ""}
                </button>

                {/* ── TESTO / TITOLO sovrimpresso ── */}
                <div className="mt-3">
                  <p className="text-[13px] font-medium text-muted-foreground">{t("video.caption")}</p>
                  <Input
                    type="text"
                    value={sel.caption}
                    data-testid="clip-caption"
                    placeholder={t("video.captionPh")}
                    onChange={(e) => updateClip(sel.id, { caption: e.target.value })}
                    className="mt-1.5 text-[14px]"
                  />
                  {sel.caption.trim() && (
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5" data-testid="clip-caption-pos">
                      {(["top", "center", "bottom"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          data-testid={`cap-${p}`}
                          aria-pressed={sel.captionPos === p}
                          onClick={() => updateClip(sel.id, { captionPos: p })}
                          className={cn(
                            "min-h-10 rounded-lg border px-1.5 py-1 text-[12px] font-medium transition",
                            sel.captionPos === p
                              ? "border-primary bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:border-primary/50",
                          )}
                        >
                          {t(p === "top" ? "video.capTop" : p === "center" ? "video.capCenter" : "video.capBottom")}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {sel.kind === "image" ? (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-min text-muted-foreground">{t("video.imgDur")}</span>
                      <Input
                        type="number"
                        min={0.5}
                        max={60}
                        step={0.5}
                        value={sel.imgDur}
                        data-testid="clip-imgdur"
                        onChange={(e) =>
                          updateClip(sel.id, {
                            imgDur: Math.max(0.5, Math.min(60, parseFloat(e.target.value) || 3)),
                          })
                        }
                        className="w-24 text-[14px]"
                      />
                      <span className="text-min text-muted-foreground">s</span>
                    </div>
                    {/* ── VOCE 22-t1: ANIMA UNA FOTO ──
                        Il Ken Burns del reel (keyframesReel, easing morbido)
                        applicato alla clip, col ritaglio che segue la cornice
                        d'uscita (il lato limitante comanda: niente stirature).
                        Zero modelli, zero rete, zero crediti: a muoversi è
                        l'inquadratura, i pixel restano quelli della foto — e
                        la NOTA sotto i bottoni lo dice, perché l'etichetta
                        da sola poteva far credere a un modello video.
                        Un gesto = un passo di «Annulla». Ripremere ricalcola
                        i keyframe sulla durata attuale.
                        COLLAUDO 15/9: lo ZOOM si disabilita — l'unico
                        esportatore esistente (il crop di catena-filtri.ts,
                        voce 6) non sa cucire la misura variabile: premere il
                        bottone non muoveva nulla né in anteprima
                        (inquadraturaResaA disegna ciò che si consegna) né nel
                        file, e il guasto emergeva solo nell'avviso a export
                        finito. Resta il PAN, che anteprima e file consegnano
                        davvero. */}
                    <div
                      data-testid="anima-foto"
                      className="flex flex-wrap items-center gap-2"
                    >
                      <span className="text-min text-muted-foreground">
                        {t("video.anima")}
                      </span>
                      <button
                        type="button"
                        data-testid="anima-zoom"
                        disabled
                        aria-disabled="true"
                        title={t("video.anima.zoom.attesa")}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition",
                          "text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
                        )}
                      >
                        {t("video.anima.zoom")}
                      </button>
                      <button
                        type="button"
                        data-testid="anima-pan"
                        disabled={spazioPan >= 1}
                        aria-disabled={spazioPan >= 1 || undefined}
                        title={spazioPan >= 1 ? t("video.anima.pan.attesa") : undefined}
                        aria-pressed={sel.keyframes?.length ? sel.keyframes[0].v.x === 0 && sel.keyframes[1].v.x > 0 : false}
                        onClick={() => animaFoto("pan")}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition",
                          "text-muted-foreground hover:border-primary/50",
                          "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border",
                        )}
                      >
                        {t("video.anima.pan")}
                      </button>
                      <span
                        data-testid="anima-nota"
                        className="w-full text-min text-muted-foreground"
                      >
                        {t("video.anima.nota")}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-8 text-min text-muted-foreground">{t("video.from")}</span>
                      <Input
                        type="number"
                        min={0}
                        max={sel.end}
                        step={0.1}
                        value={sel.start}
                        data-testid="clip-start"
                        onChange={(e) =>
                          updateClip(sel.id, {
                            start: Math.max(0, Math.min(sel.end - 0.1, parseFloat(e.target.value) || 0)),
                          })
                        }
                        className="w-24 text-[14px]"
                      />
                      <span className="w-8 text-min text-muted-foreground">{t("video.to")}</span>
                      <Input
                        type="number"
                        min={sel.start}
                        max={sel.mediaDur}
                        step={0.1}
                        value={sel.end}
                        data-testid="clip-end"
                        onChange={(e) =>
                          updateClip(sel.id, {
                            end: Math.max(sel.start + 0.1, Math.min(sel.mediaDur, parseFloat(e.target.value) || sel.mediaDur)),
                          })
                        }
                        className="w-24 text-[14px]"
                      />
                      <span className="text-min text-muted-foreground">s</span>
                    </div>
                    {/* ── VELOCITÀ (30/7) ──
                        Solo per i video: un'immagine ferma non ha una velocità,
                        ha una durata — ed è già la casella qui sopra. Bottoni e
                        non uno slider perché i valori che servono davvero sono
                        sei, e centrarne uno preciso trascinando è una lotta. */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-min text-muted-foreground">{t("video.speed")}</span>
                      <div className="flex flex-wrap gap-1.5" data-testid="clip-speed">
                        {VELOCITA.map((v) => (
                          <button
                            key={v}
                            type="button"
                            data-testid={`clip-speed-${v}`}
                            aria-pressed={normalizzaVelocita(sel.speed) === v}
                            onClick={() => updateClip(sel.id, { speed: v })}
                            className={cn(
                              "rounded-lg border px-2.5 py-1.5 text-[13px] font-medium tabular-nums transition",
                              normalizzaVelocita(sel.speed) === v
                                ? "border-primary bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:border-primary/50",
                            )}
                          >
                            {etichettaVelocita(v)}
                          </button>
                        ))}
                      </div>
                      {velocitaAlterata(sel.speed) && (
                        <span
                          data-testid="clip-speed-durata"
                          className="text-[13px] tabular-nums text-muted-foreground"
                        >
                          {fmtT(clipDur(sel))}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        data-testid="gruppo-audio"
                        className="inline-flex items-center gap-1 rounded-lg border p-0.5"
                      >
                        {(["mp3", "wav"] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            data-testid={`audio-${f}`}
                            aria-pressed={formatoAudio === f}
                            onClick={() => setFormatoAudio(f)}
                            className={cn(
                              "rounded-md px-2 py-1 text-[12px] font-medium transition",
                              formatoAudio === f
                                ? "bg-foreground text-background"
                                : "text-muted-foreground hover:bg-muted",
                            )}
                          >
                            {f === "mp3" ? t("video.audioMp3") : t("video.audioWav")}
                          </button>
                        ))}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => extractAudio("clip")}
                        disabled={!!busy || !sel || sel.kind !== "video"}
                        data-testid="estrai-audio-clip"
                      >
                        <FileAudio className="mr-1.5 size-4" />
                        {t("video.audio")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => extractAudio("montaggio")}
                        disabled={!!busy || !outFileRef.current}
                        data-testid="estrai-audio-montaggio"
                        title={outFileRef.current ? undefined : t("video.esportaPrima")}
                      >
                        {t("video.audioWhole")}
                      </Button>
                      <button
                        type="button"
                        data-testid="clip-mute"
                        aria-pressed={sel.muted}
                        onClick={() => updateClip(sel.id, { muted: !sel.muted })}
                        title={t("video.muteClipTip")}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition",
                          sel.muted
                            ? "border-primary bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:border-primary/50",
                        )}
                      >
                        {sel.muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                        {t("video.muteClip")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── LA STRISCIA DELLE CLIP E' STATA RIMOSSA (28/7) ──
            C'erano DUE sezioni chiamate «Timeline» sulla stessa pagina: la
            traccia multi-traccia e questa striscia di schede. Due cose diverse
            con lo stesso nome, una sopra l'altra — proprio il difetto «sembra
            un prototipo con pezzi appiccicati» da cui era partito il
            rifacimento.

            Tutto quello che faceva vive ora NELLA traccia Video: importare
            (in fondo alla traccia), spostare, duplicare, eliminare, e la
            miniatura col filtro colore applicato. Con gli STESSI data-testid,
            cosi' le prove che le usavano continuano a valere. */}

        {/* elemento audio nascosto per la musica di sottofondo (anteprima) */}
        {audio.map((a) => (
          <audio
            key={a.traccia.id}
            ref={(el) => {
              if (el) musicRefs.current.set(a.traccia.id, el);
              else musicRefs.current.delete(a.traccia.id);
            }}
            src={a.url}
            preload="auto"
            className="hidden"
          />
        ))}
      </main>
    </div>
  );
}
