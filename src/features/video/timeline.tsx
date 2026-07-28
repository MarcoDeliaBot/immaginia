"use client";

// ─────────────────────────────────────────────────────────────────────────────
// TIMELINE MULTI-TRACCIA (28/7).
//
// ── COSA CAMBIA RISPETTO A PRIMA ──
// Il montaggio era un ELENCO di schede: le clip in fila, e nient'altro. I testi
// non comparivano da nessuna parte — avevano un tempo (da/a) che si poteva solo
// digitare in due caselle, senza vedere dove cadesse rispetto alle immagini.
// Qui il tempo diventa spazio: si vede quale titolo sta sopra quale clip, e lo
// si sposta trascinandolo.
//
// ── TRE TRACCE, ANCHE QUANDO SONO VUOTE ──
// Video, Testi, Audio si mostrano sempre. Una traccia che appare solo quando ha
// qualcosa dentro non insegna che esiste: chi non ha mai aggiunto musica non
// scopre che può farlo. Vuota, dice cosa ci va.
//
// ── PERCHÉ IL DISEGNO È FATTO CON DIV E NON CON UN CANVAS ──
// Le barre devono essere raggiungibili da tastiera e leggibili da uno screen
// reader: su un canvas non esistono. Il gate di accessibilità del progetto
// (`test:e2e:a11y`) gira su questa pagina.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Music2,
  Plus,
  Trash2,
  Type as TypeIcon,
  Video as VideoIcon,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  MIN_ELEMENT_DUR,
  PX_PER_SEC_MAX,
  PX_PER_SEC_MIN,
  assignLanes,
  clipSpans,
  formatRuler,
  laneCount,
  moveOverlay,
  pxToTime,
  resizeOverlay,
  rulerStep,
  snapPoints,
  snapTime,
  timeToPx,
  timelineWidth,
} from "./timeline-model";
import type { TextOverlay, VideoClip } from "./types";

const ALTEZZA_TRACCIA = 46;
/**
 * Larghezza minima di una barra di clip.
 *
 * Non e' estetica: sotto questa misura i comandi (sposta, duplica, elimina)
 * non ci stanno e diventano irraggiungibili. Gli editor veri fanno lo stesso —
 * la barra smette di essere proporzionale quando diventare piu' stretta
 * significherebbe diventare inutilizzabile.
 */
const LARGHEZZA_MIN_CLIP = 96;

/** La clip vista dalla timeline: il minimo che serve per disegnarla. */
export interface TimelineClip extends VideoClip {
  /** Attributi che le prove esistenti leggono dalla barra. */
  hasCaption?: boolean;
  /** Miniatura (data URL). */
  thumb?: string | null;
  /** Il filtro colore in CSS: si vede SULLA miniatura, senza riprodurre. */
  cssFilter?: string;
}

interface Props {
  clips: TimelineClip[];
  overlays: TextOverlay[];
  music: { name: string } | null;
  total: number;
  playhead: number;
  pxPerSec: number;
  selectedClipId: string | null;
  selectedTextId: string | null;
  onSeek: (t: number) => void;
  onZoom: (px: number) => void;
  onSelectClip: (id: string) => void;
  onSelectText: (id: string) => void;
  onPatchText: (id: string, patch: Partial<TextOverlay>, coalesce?: boolean) => void;
  onAddFiles: (files: FileList | null) => void;
  onMoveClip: (id: string, dir: -1 | 1) => void;
  onDuplicateClip: (id: string) => void;
  onRemoveClip: (id: string) => void;
  /** Trascinamento di un estremo della clip: delta in secondi. */
  onTrimClip: (id: string, lato: "inizio" | "fine", deltaSec: number) => void;
  addLabel: string;
}

type Trascinamento =
  | { tipo: "sposta"; id: string; inizioX: number; startIniziale: number }
  | { tipo: "bordo"; id: string; edge: "start" | "end" }
  | { tipo: "clip"; id: string; lato: "inizio" | "fine" }
  | null;

export const VideoTimeline = ({
  clips,
  overlays,
  music,
  total,
  playhead,
  pxPerSec,
  selectedClipId,
  selectedTextId,
  onSeek,
  onZoom,
  onSelectClip,
  onSelectText,
  onPatchText,
  onAddFiles,
  onMoveClip,
  onDuplicateClip,
  onRemoveClip,
  onTrimClip,
  addLabel,
}: Props) => {
  const { t } = useI18n();
  const pistaRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Trascinamento>(null);
  const [aggancio, setAggancio] = useState<number | null>(null);
  // ── PERCHE' UN RIFERIMENTO E NON LO STATO (28/7) ──
  // Il taglio applica un delta INCREMENTALE, quindi serve ricordare la x
  // precedente. Tenerla nello stato significava una `setDrag` a ogni movimento
  // del mouse: l'effetto che ascolta `pointermove` ha `drag` fra le dipendenze,
  // quindi si smontava e rimontava decine di volte al secondo. Il trascinamento
  // si impiantava. Un riferimento cambia senza far ripartire niente.
  const ultimaXRef = useRef(0);
  // ── GESTORI IN RIFERIMENTI, NON FRA LE DIPENDENZE (28/7) ──
  // `onTrimClip` e `onPatchText` sono funzioni ricreate a ogni render del
  // genitore. Mettendole fra le dipendenze dell'effetto, l'ascolto di
  // `pointermove` veniva smontato e rimontato a OGNI ridisegno — cioe' decine
  // di volte al secondo durante un trascinamento — e gli eventi che cadevano
  // in mezzo andavano persi. Misurato: 360 px di mouse producevano 36 px di
  // taglio. Un riferimento cambia senza far ripartire l'effetto.
  const onTrimRef = useRef(onTrimClip);
  onTrimRef.current = onTrimClip;
  const onPatchRef = useRef(onPatchText);
  onPatchRef.current = onPatchText;

  const larghezza = timelineWidth(total, pxPerSec);
  const spans = clipSpans(clips);
  const punti = snapPoints(clips, playhead, total);
  // Corsie: due testi che si sovrappongono nel tempo non stanno sulla stessa
  // riga, o si coprono a vicenda e non si capisce quale si sta afferrando.
  const corsie = assignLanes(overlays);
  // ── DOVE FINISCONO DAVVERO LE BARRE (28/7) ──
  // Non dove finisce il TEMPO: una clip cortissima viene disegnata alla
  // larghezza minima, quindi sporge oltre il proprio tempo. Mettendo il
  // pulsante "aggiungi" alla fine del tempo, quello finiva SOPRA l'ultima
  // clip e le rubava i clic — misurato: clip 468-564, pulsante 480-680, e al
  // centro della clip il browser trovava il pulsante. Playwright rifiutava il
  // clic, giustamente, e il test andava in timeout senza dire perche'.
  const fineVisiva = clipSpans(clips).reduce(
    (max, { start, end }) =>
      Math.max(
        max,
        timeToPx(start, pxPerSec) +
          Math.max(LARGHEZZA_MIN_CLIP, timeToPx(end - start, pxPerSec) - 2),
      ),
    0,
  );
  // La pista deve estendersi oltre il pulsante, o resta tagliato fuori.
  const larghezzaPista = Math.max(larghezza, fineVisiva + 260);
  const nCorsie = laneCount(corsie);
  const altezzaTesti = ALTEZZA_TRACCIA * nCorsie;

  /** Dal punto del mouse al secondo, tenendo conto dello scorrimento. */
  const istanteDa = useCallback(
    (clientX: number): number => {
      const el = pistaRef.current;
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return Math.max(0, pxToTime(clientX - r.left + el.scrollLeft, pxPerSec));
    },
    [pxPerSec],
  );

  // I gestori stanno su `window`: il trascinamento deve continuare anche se il
  // puntatore esce dalla barra, altrimenti basta muoversi in fretta e l'elemento
  // resta piantato dov'era.
  useEffect(() => {
    if (!drag) return;
    const muovi = (e: PointerEvent) => {
      if (drag.tipo === "clip") {
        const delta = pxToTime(e.clientX - ultimaXRef.current, pxPerSec);
        if (delta !== 0) {
          ultimaXRef.current = e.clientX;
          onTrimRef.current(drag.id, drag.lato, delta);
        }
        return;
      }
      const o = overlays.find((x) => x.id === drag.id);
      if (!o) return;
      const istante = istanteDa(e.clientX);
      if (drag.tipo === "bordo") {
        const s = snapTime(istante, punti, pxPerSec);
        setAggancio(s.snapped);
        onPatchRef.current(drag.id, resizeOverlay(o, drag.edge, s.time), true);
        return;
      }
      const delta = istante - istanteDa(drag.inizioX);
      const grezzo = moveOverlay(o, delta + (drag.startIniziale - o.start), total);
      const s = snapTime(grezzo.start, punti, pxPerSec);
      setAggancio(s.snapped);
      const durata = o.end - o.start;
      onPatchRef.current(drag.id, { start: s.time, end: s.time + durata }, true);
    };
    const molla = () => {
      setDrag(null);
      setAggancio(null);
    };
    window.addEventListener("pointermove", muovi);
    window.addEventListener("pointerup", molla);
    window.addEventListener("pointercancel", molla);
    return () => {
      window.removeEventListener("pointermove", muovi);
      window.removeEventListener("pointerup", molla);
      window.removeEventListener("pointercancel", molla);
    };
  }, [drag, overlays, punti, pxPerSec, total, istanteDa]);

  const passo = rulerStep(pxPerSec);
  const tacche: number[] = [];
  for (let s = 0; s <= Math.max(total, 1) + passo; s += passo) tacche.push(s);

  const Etichetta = ({
    icona: Icona,
    chiave,
    quante,
    altezza = ALTEZZA_TRACCIA,
  }: {
    icona: typeof VideoIcon;
    chiave: TranslationKey;
    quante: number;
    altezza?: number;
  }) => (
    <div
      className="flex shrink-0 items-start gap-2 border-r bg-muted/40 px-3 pt-3"
      style={{ width: 132, height: altezza }}
    >
      <Icona className={cn("size-4", quante ? "text-primary" : "text-slate-400")} />
      <span className="truncate text-[13px] font-medium text-slate-700">
        {t(chiave)}
      </span>
    </div>
  );

  return (
    <section
      data-testid="video-tracks"
      className="mt-4 overflow-hidden rounded-2xl border bg-white"
      aria-label={t("video.timeline")}
    >
      <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <h3 className="text-[14px] font-semibold text-slate-800">
          {t("video.timeline")}
        </h3>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="size-9"
            data-testid="timeline-zoom-out"
            aria-label={t("video.zoomOut")}
            title={t("video.zoomOut")}
            disabled={pxPerSec <= PX_PER_SEC_MIN}
            onClick={() => onZoom(Math.max(PX_PER_SEC_MIN, Math.round(pxPerSec / 1.5)))}
          >
            <ZoomOut className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-9"
            data-testid="timeline-zoom-in"
            aria-label={t("video.zoomIn")}
            title={t("video.zoomIn")}
            disabled={pxPerSec >= PX_PER_SEC_MAX}
            onClick={() => onZoom(Math.min(PX_PER_SEC_MAX, Math.round(pxPerSec * 1.5)))}
          >
            <ZoomIn className="size-4" />
          </Button>
        </div>
      </header>

      <div className="flex">
        {/* colonna delle etichette, ferma mentre la pista scorre */}
        <div className="shrink-0" style={{ width: 132 }}>
          <div className="border-b border-r bg-muted/40" style={{ height: 26 }} />
          <Etichetta icona={VideoIcon} chiave={"video.trackVideo" as TranslationKey} quante={clips.length} />
          <Etichetta icona={TypeIcon} chiave={"video.trackText" as TranslationKey} quante={overlays.length} altezza={altezzaTesti} />
          <Etichetta icona={Music2} chiave={"video.trackAudio" as TranslationKey} quante={music ? 1 : 0} />
        </div>

        <div ref={pistaRef} className="relative min-w-0 flex-1 overflow-x-auto">
          <div style={{ width: larghezzaPista }}>
            {/* righello: cliccarlo sposta la testina */}
            <div
              data-testid="timeline-ruler"
              className="relative cursor-pointer border-b bg-muted/20"
              style={{ height: 26 }}
              onPointerDown={(e) => onSeek(istanteDa(e.clientX))}
            >
              {tacche.map((s) => (
                <div
                  key={s}
                  className="absolute top-0 h-full border-l border-slate-200 pl-1 text-[11px] leading-[26px] text-slate-500"
                  style={{ left: timeToPx(s, pxPerSec) }}
                >
                  {formatRuler(s, pxPerSec)}
                </div>
              ))}
            </div>

            {/* ── traccia VIDEO ── */}
            <div
              data-testid="track-video"
              className="relative border-b"
              style={{ height: ALTEZZA_TRACCIA }}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) onSeek(istanteDa(e.clientX));
              }}
            >
              {spans.map(({ clip, start, end }, i) => (
                <div
                  key={clip.id}
                  data-testid="video-clip"
                  data-kind={clip.kind}
                  data-filter={clip.filter}
                  data-muted={clip.muted ? "1" : "0"}
                  data-fade={clip.fade ? "1" : "0"}
                  data-caption={clip.hasCaption ? "1" : "0"}
                  data-rotate={String(clip.rotate ?? 0)}
                  role="button"
                  tabIndex={0}
                  aria-label={clip.name}
                  onClick={() => onSelectClip(clip.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectClip(clip.id);
                    }
                  }}
                  className={cn(
                    "group absolute top-1 flex items-center overflow-hidden rounded-lg border px-3 text-left text-[12px] font-medium transition-colors",
                    selectedClipId === clip.id
                      ? "border-primary bg-primary/15 text-primary ring-2 ring-primary/25"
                      : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200",
                  )}
                  style={{
                    left: timeToPx(start, pxPerSec),
                    width: Math.max(LARGHEZZA_MIN_CLIP, timeToPx(end - start, pxPerSec) - 2),
                    height: ALTEZZA_TRACCIA - 8,
                  }}
                  title={clip.name}
                >
                  {/* Maniglie di taglio: 10px per lato. Fermano la
                      propagazione, o il clic selezionerebbe la clip e basta. */}
                  <span
                    data-testid={`clip-trim-${clip.id}-inizio`}
                    aria-hidden="true"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectClip(clip.id);
                      ultimaXRef.current = e.clientX;
                      setDrag({ tipo: "clip", id: clip.id, lato: "inizio" });
                    }}
                    className="absolute left-0 top-0 z-10 h-full w-2.5 cursor-ew-resize rounded-l-lg bg-black/10 hover:bg-primary/40"
                  />
                  <span
                    data-testid={`clip-trim-${clip.id}-fine`}
                    aria-hidden="true"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectClip(clip.id);
                      ultimaXRef.current = e.clientX;
                      setDrag({ tipo: "clip", id: clip.id, lato: "fine" });
                    }}
                    className="absolute right-0 top-0 z-10 h-full w-2.5 cursor-ew-resize rounded-r-lg bg-black/10 hover:bg-primary/40"
                  />
                  {clip.thumb && (
                    // La miniatura porta il filtro colore applicato: e' il modo di
                    // vedere l'effetto senza far partire la riproduzione.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={clip.thumb}
                      alt=""
                      className="mr-1.5 h-full w-8 shrink-0 rounded object-cover"
                      style={{ filter: clip.cssFilter ?? "none" }}
                    />
                  )}
                  <span className="truncate">
                    {clip.name} · {(end - start).toFixed(1)}s
                  </span>
                  {/* I comandi compaiono al passaggio del mouse e restano
                      raggiungibili col Tab. */}
                  <span className="ml-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                    <button
                      type="button"
                      aria-label={t("pages.moveLeft")}
                      title={t("pages.moveLeft")}
                      disabled={i === 0}
                      onClick={(e) => { e.stopPropagation(); onMoveClip(clip.id, -1); }}
                      className="rounded p-0.5 hover:bg-white/70 disabled:opacity-30"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t("pages.moveRight")}
                      title={t("pages.moveRight")}
                      disabled={i === spans.length - 1}
                      onClick={(e) => { e.stopPropagation(); onMoveClip(clip.id, 1); }}
                      className="rounded p-0.5 hover:bg-white/70 disabled:opacity-30"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="clip-duplicate"
                      aria-label={t("video.duplicate")}
                      title={t("video.duplicate")}
                      onClick={(e) => { e.stopPropagation(); onDuplicateClip(clip.id); }}
                      className="rounded p-0.5 hover:bg-white/70"
                    >
                      <Copy className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="clip-remove"
                      aria-label={t("pages.delete")}
                      title={t("pages.delete")}
                      onClick={(e) => { e.stopPropagation(); onRemoveClip(clip.id); }}
                      className="rounded p-0.5 text-destructive hover:bg-white/70"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                </div>
              ))}
              {/* Aggiunta dei file IN FONDO alla traccia: e' il punto in cui si
                  guarda per allungare il montaggio. */}
              <label
                data-testid="video-add"
                className="absolute top-1 flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-2.5 text-[12px] font-medium text-slate-500 transition-colors hover:border-primary hover:text-primary"
                style={{
                  left: fineVisiva + 6,
                  height: ALTEZZA_TRACCIA - 8,
                }}
                title={addLabel}
              >
                <Plus className="size-3.5" />
                <span className="whitespace-nowrap">{addLabel}</span>
                <input
                  type="file"
                  accept="video/*,image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    onAddFiles(e.target.files);
                    e.currentTarget.value = "";
                  }}
                />
              </label>

            </div>

            {/* ── traccia TESTI ── */}
            <div
              data-testid="track-text"
              className="relative border-b"
              style={{ height: altezzaTesti }}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) onSeek(istanteDa(e.clientX));
              }}
            >
              {overlays.map((o) => {
                const sinistra = timeToPx(o.start, pxPerSec);
                const largo = Math.max(18, timeToPx(o.end - o.start, pxPerSec) - 2);
                const scelto = selectedTextId === o.id;
                return (
                  <div
                    key={o.id}
                    data-testid={`tl-text-${o.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={o.text || t("video.textPanelTitle")}
                    onClick={() => onSelectText(o.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectText(o.id);
                      }
                      // Frecce: spostare nel tempo senza mouse. Un decimo per
                      // pressione, un secondo con Shift.
                      const passoTastiera = e.shiftKey ? 1 : 0.1;
                      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                        e.preventDefault();
                        const verso = e.key === "ArrowLeft" ? -1 : 1;
                        onPatchText(o.id, moveOverlay(o, verso * passoTastiera, total));
                      }
                    }}
                    onPointerDown={(e) => {
                      if ((e.target as HTMLElement).dataset.edge) return;
                      onSelectText(o.id);
                      setDrag({
                        tipo: "sposta",
                        id: o.id,
                        inizioX: e.clientX,
                        startIniziale: o.start,
                      });
                    }}
                    className={cn(
                      "absolute flex cursor-grab items-center overflow-hidden rounded-lg border text-[12px] font-medium transition-colors select-none",
                      scelto
                        ? "border-primary bg-primary/15 text-primary ring-2 ring-primary/25"
                        : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100",
                    )}
                    style={{
                      left: sinistra,
                      width: largo,
                      height: ALTEZZA_TRACCIA - 8,
                      top: (corsie.get(o.id) ?? 0) * ALTEZZA_TRACCIA + 4,
                    }}
                    title={o.text}
                  >
                    {/* maniglie: 8px per lato, sopra il corpo della barra */}
                    <span
                      data-edge="start"
                      data-testid={`tl-text-${o.id}-start`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectText(o.id);
                        setDrag({ tipo: "bordo", id: o.id, edge: "start" });
                      }}
                      className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-black/10"
                    />
                    <span className="truncate px-2.5">{o.text}</span>
                    <span
                      data-edge="end"
                      data-testid={`tl-text-${o.id}-end`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectText(o.id);
                        setDrag({ tipo: "bordo", id: o.id, edge: "end" });
                      }}
                      className="absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-black/10"
                    />
                  </div>
                );
              })}
              {!overlays.length && (
                <p className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12.5px] text-slate-400">
                  {t("video.trackTextEmpty")}
                </p>
              )}
            </div>

            {/* ── traccia AUDIO ── */}
            <div
              data-testid="track-audio"
              className="relative"
              style={{ height: ALTEZZA_TRACCIA }}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) onSeek(istanteDa(e.clientX));
              }}
            >
              {music ? (
                <div
                  data-testid="tl-music"
                  className="absolute top-1 flex items-center truncate rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-[12px] font-medium text-emerald-800"
                  style={{
                    left: 0,
                    width: Math.max(18, timeToPx(total, pxPerSec) - 2),
                    height: ALTEZZA_TRACCIA - 8,
                  }}
                  title={music.name}
                >
                  {music.name}
                </div>
              ) : (
                <p className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12.5px] text-slate-400">
                  {t("video.trackAudioEmpty")}
                </p>
              )}
            </div>

            {/* guida di aggancio: si vede solo mentre serve */}
            {aggancio !== null && (
              <div
                data-testid="timeline-snap"
                className="pointer-events-none absolute top-0 w-px bg-primary/70"
                style={{
                  left: timeToPx(aggancio, pxPerSec),
                  height: 26 + ALTEZZA_TRACCIA * 2 + altezzaTesti,
                }}
              />
            )}

            {/* testina di riproduzione */}
            <div
              data-testid="timeline-playhead"
              className="pointer-events-none absolute top-0 w-0.5 bg-primary"
              style={{
                left: timeToPx(playhead, pxPerSec),
                height: 26 + ALTEZZA_TRACCIA * 2 + altezzaTesti,
              }}
            >
              <span className="absolute -left-[5px] top-0 size-3 rounded-full bg-primary" />
            </div>
          </div>
        </div>
      </div>

      <p className="border-t px-3 py-2 text-[12.5px] text-slate-500">
        {t("video.timelineHint", { min: String(MIN_ELEMENT_DUR) })}
      </p>
    </section>
  );
};
