"use client";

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
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enVideo);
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
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { cueAt, normalizeCues, type SubtitleCue } from "@/lib/subtitles";
import { SubtitlesPanel } from "./subtitles-panel";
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
import { ridimensionaClip, spostaNellaSequenza } from "@/features/video/clip-edit";
import { PX_PER_SEC_DEFAULT } from "@/features/video/timeline-model";
import {
  VELOCITA,
  durataConVelocita,
  espressioneAtempo,
  etichettaVelocita,
  filtroSetpts,
  normalizzaVelocita,
  sorgenteDaLocale,
  velocitaAlterata,
} from "@/features/video/clip-speed";
import { loadProjectDoc, saveProjectDoc } from "@/features/video/project-storage";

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
}
type CaptionPos = "top" | "center" | "bottom";
// espressione ffmpeg per la rotazione (transpose è nel core)
const rotFF = (r: number) =>
  r === 90 ? "transpose=1" : r === 270 ? "transpose=2" : r === 180 ? "transpose=1,transpose=1" : "";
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

export default function VideoStudioPage() {
  const { t, lang } = useI18n();
  const [hydrated, setHydrated] = useState(false);
  const [clips, setClips] = useState<Clip[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [resId, setResId] = useState("landscape");
  const [playing, setPlaying] = useState(false);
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
  const [music, setMusic] = useState<{ file: File; url: string; name: string; volume: number } | null>(null);
  // SOTTOTITOLI TEMPORIZZATI (25/7): vivono sul montaggio intero, non sulla
  // singola clip. `burnSubs` decide se finiscono impressi nel file esportato.
  const [subs, setSubs] = useState<SubtitleCue[]>([]);
  const [burnSubs, setBurnSubs] = useState(true);
  const [asrBusy, setAsrBusy] = useState(false);
  const [asrStatus, setAsrStatus] = useState<string | null>(null);

  // ── TESTI SOVRIMPRESSI (28/7) ──
  // Non sono piu' un campo della clip con tre posizioni: sono OGGETTI con una
  // coordinata libera, un tempo proprio e uno stile proprio. Vedi
  // `features/video/types.ts` per il perche' del cambio di modello.
  const [overlays, setOverlays] = useState<TextOverlay[]>([]);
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

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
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
  const totalDur = durataMontaggio(tempiClip(clips));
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
  const selText = overlays.find((o) => o.id === selTextId) ?? null;
  const timelineEndRef = useRef(0);
  timelineEndRef.current = timelineEnd;

  useEffect(() => {
    setHydrated(true);
  }, []);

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
        const cw = swap ? h : w; // dimensioni "in cornice" dopo la rotazione
        const ch = swap ? w : h;
        const s = Math.min(canvas.width / cw, canvas.height / ch);
        const dw = w * s;
        const dh = h * s;
        ctx.save();
        ctx.filter = cssFilter(c.filter);
        ctx.globalAlpha = alpha;
        ctx.translate(canvas.width / 2 + dx, canvas.height / 2);
        if (rot) ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(el as any, -dw / 2, -dh / 2, dw, dh);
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
    const total = durataMontaggio(tempiClip(clipsRef.current));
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
    if (playingRef.current) rafRef.current = requestAnimationFrame(tick);
  };

  const play = () => {
    if (!clipsRef.current.length) return;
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
    const m = musicRef.current;
    if (m && music) {
      try {
        m.currentTime = Math.min(curRef.current, m.duration || curRef.current);
      } catch {}
      m.volume = music.volume;
      m.play().catch(() => {});
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const stop = (ended = false) => {
    playingRef.current = false;
    setPlaying(false);
    cancelAnimationFrame(rafRef.current);
    mediaRef.current.forEach((el) => {
      if (el instanceof HTMLVideoElement) el.pause();
    });
    musicRef.current?.pause();
    if (ended) setCurTime(curRef.current);
  };

  const seek = (time: number) => {
    stop();
    curRef.current = Math.max(0, Math.min(timelineEndRef.current, time));
    setCurTime(curRef.current);
    drawFrame(curRef.current);
    const m = musicRef.current;
    if (m) {
      try {
        m.currentTime = Math.min(curRef.current, m.duration || curRef.current);
      } catch {}
    }
  };

  useEffect(() => {
    drawFrame(curRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clips, resId]);

  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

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
      const clip: Clip = {
        id: uid(),
        kind: isImage ? "image" : "video",
        file: f,
        url,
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
      setClips((prev) => [...prev, clip]);
      setSelId(clip.id);
    }
  };

  // ── AZIONI SUI TESTI + CRONOLOGIA ───────────────────────────────────────────
  // La cronologia lavora sul DOCUMENTO serializzabile, non sull'interfaccia: uno
  // stato e' una fotografia completa, quindi ripristinarlo non puo' lasciare
  // l'editor a meta'. Le clip non ci entrano ancora — tengono un `File` in
  // memoria — ed e' scritto qui perche' e' un limite, non una dimenticanza.
  const docOf = (ov: TextOverlay[]) => ({
    version: 1 as const,
    id: "corrente",
    name: "video",
    format: "16:9" as const,
    clips: [],
    overlays: ov,
    music: null,
    updatedAt: 0,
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

  const deleteText = (id: string) => {
    commit(overlaysRef.current.filter((o) => o.id !== id));
    setSelTextId(null);
    selTextRef.current = null;
  };

  // ── SALVATAGGIO E RIAPERTURA ────────────────────────────────────────────────
  // Salva i TESTI, non ancora i filmati: le clip tengono un `File` in memoria e
  // non sono serializzabili finche' i byte non passano da IndexedDB (il modulo
  // c'e', `features/video/project-storage.ts`, ma il cablaggio delle clip e' il
  // prossimo passo). Dire «salvato» salvando meta' sarebbe peggio che non
  // salvare: qui si salva cio' che si dichiara di salvare.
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
    if (doc?.overlays?.length) {
      setOverlays(doc.overlays);
      overlaysRef.current = doc.overlays;
      setHistory(initHistory(docOf(doc.overlays)));
    }
    // Il disegno avviene dopo: al montaggio il canvas c'e' ma i media no.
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
    updateClip(id, { start: r.start, end: r.end, imgDur: r.imgDur });
  };

  /** Riordino per trascinamento: la clip va nella posizione indicata. */
  const riordinaClip = (id: string, indice: number) => {
    setClips((prev) => {
      // L'elenco degli id in UNA variabile: `spostaNellaSequenza` restituisce
      // l'array ricevuto quando non c'e' niente da spostare, e il confronto per
      // riferimento funziona solo se e' lo stesso oggetto.
      const ids = prev.map((c) => c.id);
      const ordine = spostaNellaSequenza(ids, id, indice);
      if (ordine === ids) return prev;
      const perId = new Map(prev.map((c) => [c.id, c]));
      const next = ordine.map((k) => perId.get(k)).filter(Boolean) as Clip[];
      // Se per qualunque ragione il riordino perdesse una clip, si tiene
      // l'elenco vecchio: meglio un riordino che non avviene di un montaggio
      // che perde un pezzo senza dirlo.
      return next.length === prev.length ? next : prev;
    });
  };

  const doUndo = () => {
    if (!history) return;
    const r = histUndo(history);
    if (!r) return;
    setHistory(r.state);
    const ov = r.project.overlays ?? [];
    setOverlays(ov);
    overlaysRef.current = ov;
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
    drawFrame(curRef.current);
  };

  const updateClip = (id: string, patch: Partial<Clip>) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };
  // applica un filtro colore a TUTTE le clip (comodità stile CapCut)
  const applyFilterToAll = (filterId: string) => {
    setClips((prev) => prev.map((c) => ({ ...c, filter: filterId })));
  };
  const removeClip = (id: string) => {
    setClips((prev) => prev.filter((c) => c.id !== id));
    mediaRef.current.delete(id);
    if (selId === id) setSelId(null);
    seek(0);
  };

  // ── MUSICA DI SOTTOFONDO ──
  const addMusic = (files: FileList | File[] | null) => {
    const f = files && Array.from(files)[0];
    if (!f || !f.type.startsWith("audio/")) return;
    setMusic((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return { file: f, url: URL.createObjectURL(f), name: f.name, volume: 0.8 };
    });
  };
  const removeMusic = () => {
    setMusic((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    musicRef.current?.pause();
  };
  const setMusicVolume = (v: number) => {
    setMusic((prev) => (prev ? { ...prev, volume: v } : prev));
    if (musicRef.current) musicRef.current.volume = v;
  };
  const duplicateClip = (id: string) => {
    setClips((prev) => {
      const i = prev.findIndex((c) => c.id === id);
      if (i === -1) return prev;
      const copy: Clip = { ...prev[i], id: uid() };
      const next = [...prev];
      next.splice(i + 1, 0, copy);
      return next;
    });
  };
  const moveClip = (id: string, dir: -1 | 1) => {
    setClips((prev) => {
      const i = prev.findIndex((c) => c.id === id);
      const j = i + dir;
      if (i === -1 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      const [m] = next.splice(i, 1);
      next.splice(j, 0, m);
      return next;
    });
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
    setClips((prev) => {
      const next = [...prev];
      const at = next.findIndex((x) => x.id === c.id);
      if (at === -1) return prev;
      next.splice(at, 1, left, right);
      return next;
    });
    setSelId(left.id);
  };
  // ricalcolato ad ogni render (curTime cambia lo stato → re-render)
  const canSplit = clips.length > 0 && splitInfo() !== null;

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
    if (!clips.length || busy) return;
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
      const vfBase = `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=black`;
      const vfTail = `fps=30,format=yuv420p`;
      // La velocita' entra nella riga di ffmpeg subito dopo la rotazione e
      // PRIMA della dissolvenza: `fade` conta gli istanti sui tempi in USCITA,
      // e su una clip a 2× una dissolvenza calcolata prima di `setpts`
      // durerebbe il doppio di quella che si vede nell'anteprima.
      const sptsFor = (c: Clip) => (c.kind === "video" ? filtroSetpts(c.speed) : null);
      const afFor = (c: Clip) => (c.kind === "video" ? espressioneAtempo(c.speed) : null);
      const vfFor = (c: Clip) => {
        const parts: string[] = [];
        const rp = rotFF(c.rotate);
        if (rp) parts.push(rp); // ruota PRIMA di scalare così la cornice combacia
        const sp = sptsFor(c);
        if (sp) parts.push(sp);
        parts.push(vfBase);
        const fx = FILTERS.find((f) => f.id === c.filter)?.ff;
        if (fx) parts.push(fx);
        if (c.fade) {
          const d = clipDur(c);
          const fd = Math.min(FADE_DUR, d / 2);
          parts.push(`fade=t=in:st=0:d=${fd.toFixed(2)}`);
          parts.push(`fade=t=out:st=${Math.max(0, d - fd).toFixed(2)}:d=${fd.toFixed(2)}`);
        }
        parts.push(vfTail);
        return parts.join(",");
      };
      // versione "sicura" (solo rotazione + scala): fallback se un filtro fallisce
      const vfPlainFor = (c: Clip) => {
        const parts: string[] = [];
        const rp = rotFF(c.rotate);
        if (rp) parts.push(rp);
        // La velocita' resta anche qui. Toglierla renderebbe il segmento lungo
        // quanto il taglio intero mentre il montaggio lo conta accorciato: da
        // li' in poi ogni clip successiva scivolerebbe, e il ripiego passerebbe
        // per un successo.
        const sp = sptsFor(c);
        if (sp) parts.push(sp);
        parts.push(vfBase, vfTail);
        return parts.join(",");
      };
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
        if (!ok && (c.filter !== "none" || c.fade)) ok = await encode(vfPlainFor(c));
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
        if (!unito) setNota(t("video.transJoinFailed"));
      }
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

      // musica di sottofondo: mix con l'audio del montaggio (fallback: senza musica)
      let finalName = baseName;
      let musicName = "";
      if (music) {
        try {
          setBusy(t("video.addingMusic"));
          setProgress(0);
          musicName = "music" + (music.file.name.match(/\.\w+$/)?.[0] ?? ".mp3");
          await ff.writeFile(musicName, await fetchFile(music.file));
          await ff
            .exec([
              "-i", baseName, "-i", musicName,
              "-filter_complex",
              `[1:a]volume=${music.volume.toFixed(2)}[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]`,
              "-map", "0:v", "-map", "[a]",
              "-c:v", "copy", "-c:a", "aac", "-shortest", "movie_m.mp4",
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
      if (musicName) await ff.deleteFile(musicName).catch(() => {});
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
      // riferirsi al video finale, non alla singola clip.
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
          // sposterebbe tutti in avanti a partire dalla prima clip accelerata.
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

      // Da WAV a campioni: lo fa il browser, che sa già decodificare l'audio.
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx({ sampleRate: 16000 });
      const buffer = await audioCtx.decodeAudioData(
        (wav as Uint8Array).slice().buffer as ArrayBuffer,
      );
      const samples = buffer.getChannelData(0);
      await audioCtx.close().catch(() => {});

      const { transcribeAudio } = await import("@/lib/speech-engine");
      const { chunksToCues } = await import("@/lib/subtitles-transcribe");
      const chunks = await transcribeAudio({
        samples,
        language: lang?.slice(0, 2),
        onProgress: ({ stage, ratio }) => {
          setAsrStatus(
            stage === "download"
              ? t("video.subsAutoDownload", { pct: Math.round(ratio * 100) })
              : t("video.subsAutoWorking"),
          );
        },
      });
      const produced = chunksToCues({ chunks, totalDuration: totalDur }).map((cue) => ({
        ...cue,
        id: "s" + Math.random().toString(36).slice(2, 9),
      }));
      if (!produced.length) {
        setAsrStatus(t("video.subsAutoNoAudio"));
        return;
      }
      setSubs(produced);
      setAsrStatus(t("video.subsAutoDone", { n: produced.length }));
    } catch {
      // I sottotitoli già scritti restano dove sono: una funzione che fallisce
      // non deve portarsi via il lavoro fatto a mano.
      setAsrStatus(t("video.subsAutoFailed"));
    } finally {
      setAsrBusy(false);
    }
  };

  // estrai audio dalla clip video selezionata (V1 conservata, per-clip)
  const extractAudio = async () => {
    if (!sel || sel.kind !== "video" || busy) return;
    setBusy(t("video.audio"));
    setProgress(0);
    setError(null);
    setOut(null);
    try {
      const ff = await getFF();
      const { fetchFile } = await import("@ffmpeg/util");
      const ext = (sel.file.name.match(/\.(\w+)$/)?.[1] || "mp4").toLowerCase();
      const isMp4 = ["mp4", "mov", "m4v"].includes(ext);
      const outName = isMp4 ? "audio.m4a" : "audio.ogg";
      const inName = `a.${ext}`;
      await ff.writeFile(inName, await fetchFile(sel.file));
      await ff.exec(["-i", inName, "-vn", "-acodec", "copy", outName]);
      const data = await ff.readFile(outName);
      const blob = new Blob([data], { type: isMp4 ? "audio/mp4" : "audio/ogg" });
      if (!blob.size) throw new Error("output vuoto / empty output");
      // L'estrazione audio non si condivide col foglio di sistema: e' un file
      // di lavoro, non un video finito.
      outFileRef.current = null;
      setCondivisibile(false);
      setOut({ name: outName, url: URL.createObjectURL(blob), size: blob.size });
      await ff.deleteFile(inName).catch(() => {});
      await ff.deleteFile(outName).catch(() => {});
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

  const fmtT = (s: number) => {
    const m = Math.floor(s / 60);
    const ss = (s - m * 60).toFixed(1);
    return `${m}:${ss.padStart(4, "0")}`;
  };

  const canvasAspect = `${res.w} / ${res.h}`;

  return (
    <div
      data-testid="video-root"
      data-hydrated={hydrated ? "true" : "false"}
      className="min-h-[100dvh] overflow-x-clip bg-[#F6F4FF]"
    >
      {/* header */}
      <div className="bg-white border-b">
        <div className="mx-auto flex h-16 max-w-6xl min-w-0 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="hidden sm:inline-flex"><Wordmark beta /></span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[13px] font-semibold text-primary">
              {t("video.title")}
            </span>
          </div>
          <Link
            href="/dashboard"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 text-[13px] text-slate-600 hover:bg-white hover:text-primary sm:px-0 sm:text-[14px]"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden min-[380px]:inline">{t("video.backToDashboard")}</span>
          </Link>
        </div>
      </div>

      <main className="mx-auto max-w-6xl min-w-0 px-3 py-5 sm:px-4 sm:py-8">
        <Briciole percorso="/video" className="mb-3 flex flex-wrap items-center gap-1.5 text-[14px] text-slate-500" />
        <h1 className="text-2xl font-semibold text-slate-800 sm:text-3xl">{t("video.h1")}</h1>
        <p className="mt-2 text-[15px] text-slate-500">{t("video.sub2")}</p>

        {/* ── ANTEPRIMA ── */}
        <div className="mt-5 grid min-w-0 gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div
              className="relative w-full overflow-hidden rounded-2xl bg-black shadow-lg"
              style={{ aspectRatio: canvasAspect, maxHeight: 480 }}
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
              {!clips.length && !overlays.length && (
                // `pointer-events-none`: questo strato copre il canvas, e senza
                // lasciava passare i clic soltanto dove non c'era. Un testo
                // aggiunto prima di importare un filmato non si poteva
                // afferrare — il difetto sembrava del trascinamento, era di un
                // <div> invisibile davanti.
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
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
                title={t("video.undo")}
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
                title={t("video.redo")}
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
                disabled={!clips.length}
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
              <span className="ml-auto shrink-0 text-right text-[12.5px] tabular-nums text-slate-600 sm:ml-0 sm:w-28 sm:text-[13.5px]">
                {fmtT(curTime)} / {fmtT(timelineEnd)}
              </span>
              <Button
                size="icon"
                variant="outline"
                title={t("video.splitTip")}
                data-testid="video-split"
                onClick={splitAtPlayhead}
                disabled={!canSplit}
              >
                <Scissors className="size-4" />
              </Button>
              <Button size="icon" variant="outline" title={t("video.frame")} onClick={snapFrame} disabled={!clips.length}>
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
              }))}
              overlays={overlays}
              music={music ? { name: music.name } : null}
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
              addLabel={t("video.addMedia")}
            />
          </div>

          {/* ── pannello clip selezionata + export ── */}
          <div className="min-w-0 space-y-4">
            <div className="rounded-2xl border bg-white p-4">
              <p className="text-[14px] font-semibold text-slate-700">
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
                        ? "border-primary bg-primary text-white"
                        : "text-slate-600 hover:border-primary/50",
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
              <p className="mt-2 text-[12.5px] text-slate-400">{t("video.privacy")}</p>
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
                  className="mt-2 text-[12.5px] leading-4 text-slate-400"
                >
                  {t("video.shareOnlyMobile")}
                </p>
              )}
              {esitoShare && (
                <p data-testid="video-share-state" className="mt-1.5 text-[13px] text-slate-600">
                  {esitoShare}
                </p>
              )}
            </div>

            {/* ── MUSICA DI SOTTOFONDO ── */}
            <div className="rounded-2xl border bg-white p-4" data-testid="music-panel">
              <p className="text-[14px] font-semibold text-slate-700">{t("video.music")}</p>
              {music ? (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13.5px] text-slate-600" data-testid="music-name">
                      🎵 {music.name.slice(0, 24)}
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
                  <label className="block">
                    <span className="text-[12.5px] text-slate-500">{t("video.musicVolume")}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={music.volume}
                      data-testid="music-volume"
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      className="mt-1 w-full accent-[#7C3AED]"
                    />
                  </label>
                </div>
              ) : (
                <label
                  className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-[13.5px] text-slate-500 transition hover:border-primary/60 hover:text-primary"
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

            {sel && (
              <div className="rounded-2xl border bg-white p-4" data-testid="clip-panel">
                <p className="text-[14px] font-semibold text-slate-700">
                  {sel.kind === "image" ? t("video.image") : t("video.clip")} ·{" "}
                  {sel.file.name.slice(0, 26)}
                </p>

                {/* ── FILTRI COLORE (stile CapCut) ── */}
                <div className="mt-3">
                  <p className="text-[13px] font-medium text-slate-600">{t("video.filter")}</p>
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
                            ? "border-primary bg-primary text-white"
                            : "text-slate-600 hover:border-primary/50",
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
                      className="mt-1.5 text-[12px] font-medium text-primary hover:underline"
                    >
                      {t("video.applyAll")}
                    </button>
                  )}
                </div>

                {/* ── DISSOLVENZA (fade in/out) ── */}
                <label className="mt-3 flex cursor-pointer items-center justify-between">
                  <span className="text-[13px] font-medium text-slate-600" title={t("video.fadeTip")}>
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
                      sel.fade ? "bg-primary" : "bg-slate-300",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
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
                      <span className="text-[13px] font-medium text-slate-600">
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
                          sel.transition ? "bg-primary" : "bg-slate-300",
                        )}
                      >
                        <span
                          className={cn(
                            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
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
                                  ? "border-primary bg-primary/10 font-bold text-primary"
                                  : "text-slate-600 hover:border-primary/50",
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
                            className="w-16 shrink-0 text-right text-[13px] tabular-nums text-slate-600"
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
                        <p className="mt-1.5 text-[13px] leading-5 text-slate-500">
                          {t("video.transHint")}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* ── ROTAZIONE 90° ── */}
                <button
                  type="button"
                  data-testid="clip-rotate"
                  onClick={() => updateClip(sel.id, { rotate: (sel.rotate + 90) % 360 })}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium text-slate-600 transition hover:border-primary/50"
                >
                  <RotateCw className="size-4" />
                  {t("video.rotate")}
                  {sel.rotate ? ` · ${sel.rotate}°` : ""}
                </button>

                {/* ── TESTO / TITOLO sovrimpresso ── */}
                <div className="mt-3">
                  <p className="text-[13px] font-medium text-slate-600">{t("video.caption")}</p>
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
                              ? "border-primary bg-primary text-white"
                              : "text-slate-600 hover:border-primary/50",
                          )}
                        >
                          {t(p === "top" ? "video.capTop" : p === "center" ? "video.capCenter" : "video.capBottom")}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {sel.kind === "image" ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[13.5px] text-slate-600">{t("video.imgDur")}</span>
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
                    <span className="text-[13.5px] text-slate-500">s</span>
                  </div>
                ) : (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-8 text-[13.5px] text-slate-600">{t("video.from")}</span>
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
                      <span className="w-8 text-[13.5px] text-slate-600">{t("video.to")}</span>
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
                      <span className="text-[13.5px] text-slate-500">s</span>
                    </div>
                    {/* ── VELOCITÀ (30/7) ──
                        Solo per i video: un'immagine ferma non ha una velocità,
                        ha una durata — ed è già la casella qui sopra. Bottoni e
                        non uno slider perché i valori che servono davvero sono
                        sei, e centrarne uno preciso trascinando è una lotta. */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] text-slate-600">{t("video.speed")}</span>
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
                                ? "border-primary bg-primary text-white"
                                : "text-slate-600 hover:border-primary/50",
                            )}
                          >
                            {etichettaVelocita(v)}
                          </button>
                        ))}
                      </div>
                      {velocitaAlterata(sel.speed) && (
                        <span
                          data-testid="clip-speed-durata"
                          className="text-[13px] tabular-nums text-slate-500"
                        >
                          {fmtT(clipDur(sel))}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="outline" onClick={extractAudio} disabled={!!busy}>
                        <FileAudio className="mr-1.5 size-4" />
                        {t("video.audio")}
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
                            ? "border-primary bg-primary text-white"
                            : "text-slate-600 hover:border-primary/50",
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
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio ref={musicRef} src={music?.url} preload="auto" className="hidden" />
      </main>
    </div>
  );
}
