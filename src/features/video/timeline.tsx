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

import {
  etichettaVelocita,
  normalizzaVelocita,
  velocitaAlterata,
} from "./clip-speed";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Layers,
  MoreHorizontal,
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
  formattaIstante,
  laneCount,
  moveOverlay,
  puntiAudio,
  pxToTime,
  resizeOverlay,
  rulerStep,
  snapPoints,
  snapTime,
  timeToPx,
  timelineWidth,
} from "./timeline-model";
import { indiceAllIstante } from "./clip-edit";
import { corsiaDi, nCorsie as quanteCorsie } from "./corsie-video";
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
/** Sei voci da 40 px piu' il bordo del pannello: serve PRIMA di aprirlo,
 *  per sapere da che parte aprirlo (voce 91-t1: due voci in più per le corsie). */
const ALTEZZA_MENU = 248;
const LARGHEZZA_MIN_CLIP = 96;

/** La clip vista dalla timeline: il minimo che serve per disegnarla. */
export interface TimelineClip extends VideoClip {
  /** Attributi che le prove esistenti leggono dalla barra. */
  hasCaption?: boolean;
  /** Miniatura (data URL). */
  thumb?: string | null;
  /** Il filtro colore in CSS: si vede SULLA miniatura, senza riprodurre. */
  cssFilter?: string;
  /** VOCE 91-t1 — la corsia video (0 = principale). L'invariante del piatto
   *  sta in `corsie-video.ts`: le corsie sono segmenti contigui, il montaggio
   *  è la loro concatenazione, quindi gli span GLOBALI restano `clipSpans(clips)`
   *  sul piatto com'era. */
  corsia?: number;
}

interface Props {
  clips: TimelineClip[];
  overlays: TextOverlay[];
  /**
   * VOCE 160 — le tracce audio del progetto con durata, per la corsia.
   * `durata` a zero vuol dire «file di cui non si è ancora letta la durata»:
   * la barra si disegna alla larghezza minima e si allarga appena la sa.
   */
  audioTracks: readonly { id: string; name: string; start: number; durata: number }[];
  selectedAudioId: string | null;
  onSelectAudio: (id: string) => void;
  /** Punto d'inizio: sposta la traccia sulla timeline (delta in secondi). */
  onMoveAudio: (id: string, deltaSec: number, coalesce?: boolean) => void;
  /** Taglio delle estremità: delta incrementale in secondi, come le clip. */
  onTrimAudio: (id: string, bordo: "inizio" | "fine", deltaSec: number) => void;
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
  /** Riordino: la clip va nella posizione `indice` della sequenza, e adotta
   *  la corsia della clip accanto a cui si posa (voce 91-t1). */
  onReorderClip: (id: string, indice: number) => void;
  /** VOCE 91-t1: la clip lascia la sua corsia e apre una riga nuova in fondo. */
  onClipANuovaTraccia: (id: string) => void;
  /** VOCE 91-t1: la clip torna in coda alla corsia precedente. */
  onClipATracciaPrecedente: (id: string) => void;
  addLabel: string;
}

type Trascinamento =
  | { tipo: "sposta"; id: string; inizioX: number; startIniziale: number }
  | { tipo: "bordo"; id: string; edge: "start" | "end" }
  | { tipo: "clip"; id: string; lato: "inizio" | "fine" }
  | { tipo: "audio"; id: string; inizioX: number; startIniziale: number }
  | { tipo: "audio-bordo"; id: string; bordo: "inizio" | "fine" }
  | null;

export const VideoTimeline = ({
  clips,
  overlays,
  audioTracks,
  selectedAudioId,
  onSelectAudio,
  onMoveAudio,
  onTrimAudio,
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
  onReorderClip,
  onClipANuovaTraccia,
  onClipATracciaPrecedente,
  addLabel,
}: Props) => {
  const { t } = useI18n();
  const pistaRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Trascinamento>(null);
  const [aggancio, setAggancio] = useState<number | null>(null);
  // ── MENU COMPATTO DEI COMANDI (28/7) ──
  // I quattro pulsanti in fila occupavano quasi tutta una barra stretta: il
  // CENTRO cadeva su un pulsante, e cliccare in mezzo a una clip per
  // selezionarla la SPOSTAVA. Misurato: l'ordine A,B diventava B,A al primo
  // clic secco. Un solo bottone da 24 px lascia libera la barra.
  //
  // Il pannello e' `position: fixed`, calcolato dal rettangolo del bottone:
  // la pista scorre in orizzontale, quindi un pannello in flusso normale
  // verrebbe tagliato dal contenitore.
  //
  // Niente DropdownMenu di Radix: CLAUDE.md registra che le sue voci spesso
  // non si attivano coi clic sintetici delle prove, e questi comandi hanno
  // gia' una prova in CI che li usa.
  const [menuClip, setMenuClip] = useState<{ id: string; x: number; y: number } | null>(null);
  // ── PERCHE' UN RIFERIMENTO E NON LO STATO (28/7) ──
  // Il taglio applica un delta INCREMENTALE, quindi serve ricordare la x
  // precedente. Tenerla nello stato significava una `setDrag` a ogni movimento
  // del mouse: l'effetto che ascolta `pointermove` ha `drag` fra le dipendenze,
  // quindi si smontava e rimontava decine di volte al secondo. Il trascinamento
  // si impiantava. Un riferimento cambia senza far ripartire niente.
  const ultimaXRef = useRef(0);
  // ── IL RIORDINO VIVE IN RIFERIMENTI, NON NELLO STATO (28/7) ──
  // Due ragioni, entrambe misurate.
  //
  // 1. Fra il `pointerdown` e il `pointerup` di un CLIC non c'e' il tempo che
  //    React ridisegni: un ascoltatore registrato da un effetto che dipende
  //    dallo stato non esiste ancora al rilascio, e il trascinamento restava
  //    appeso — il clic successivo lo concludeva, riordinando una clip che
  //    l'utente aveva solo selezionato.
  // 2. Aggiornare uno stato a ogni movimento fa ridisegnare la timeline a ogni
  //    movimento, e col thread occupato il browser ACCORPA i `pointermove`:
  //    misurato, il gestore entrava UNA volta su dieci.
  //
  // Con i riferimenti l'ascolto si registra una volta sola e l'indicatore si
  // accende toccando il nodo: zero ridisegni durante il gesto.
  const riordinoRef = useRef<{ id: string; partenzaX: number; iniziato: boolean } | null>(null);
  const destinazioneRef = useRef<number | null>(null);
  const indicatoreRef = useRef<HTMLDivElement>(null);
  const clipsRef = useRef(clips);
  clipsRef.current = clips;
  const pxRef = useRef(pxPerSec);
  pxRef.current = pxPerSec;
  const onReorderRef = useRef(onReorderClip);
  onReorderRef.current = onReorderClip;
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
  // VOCE 160: stessa disciplina delle clip — i gestori audio in riferimenti,
  // così il trascinamento di una barra audio non smonta l'ascolto a ogni
  // ridisegno del genitore.
  const onMoveAudioRef = useRef(onMoveAudio);
  onMoveAudioRef.current = onMoveAudio;
  const onTrimAudioRef = useRef(onTrimAudio);
  onTrimAudioRef.current = onTrimAudio;
  const audioRef = useRef(audioTracks);
  audioRef.current = audioTracks;

  const larghezza = timelineWidth(total, pxPerSec);
  const spans = clipSpans(clips);
  // ── VOCE 91, tranche 1: LE CORSIE VIDEO ──
  // Gli span restano quelli del piatto, e sono GIÀ globali: il montaggio è la
  // concatenazione delle corsie nell'ordine, quindi cambia solo la riga su cui
  // ogni barra si posa — non il tempo che la barra dice.
  const corsieVideo = quanteCorsie(clips);
  const altezzaVideo = ALTEZZA_TRACCIA * corsieVideo;
  // Posizione DENTRO la propria corsia, per spegnere «sposta» ai bordi di
  // riga: attraversare il bordo non è un movimento, è un cambio di corsia —
  // e quello ha le sue due voci di menu.
  const indiceInCorsia = new Map<string, number>();
  const conteggioCorsia = new Map<number, number>();
  for (const c of clips) {
    const k = corsiaDi(c);
    indiceInCorsia.set(c.id, conteggioCorsia.get(k) ?? 0);
    conteggioCorsia.set(k, (conteggioCorsia.get(k) ?? 0) + 1);
  }
  // VOCE 165, tranche 2 (244): i bordi delle ALTRE tracce audio entrano nei
  // punti notevoli SOLO mentre si trascina una barra (l'esclusione toglie
  // quella che si muove): clip e testi continuano ad agganciarsi come prima,
  // ai punti di sempre.
  const punti =
    drag?.tipo === "audio"
      ? snapPoints(clips, playhead, total, puntiAudio(audioRef.current, drag.id))
      : snapPoints(clips, playhead, total);
  // Corsie: due testi che si sovrappongono nel tempo non stanno sulla stessa
  // riga, o si coprono a vicenda e non si capisce quale si sta afferrando.
  const corsie = assignLanes(overlays);
  // VOCE 160: le tracce audio prendono le corsie con la stessa regola dei
  // testi — due che suonano insieme non si coprono. Oggi l'interfaccio ne
  // carica una; la regola c'è già, così la seconda non rompe niente.
  const corsieAudio = assignLanes(
    audioTracks.map((a) => ({ id: a.id, start: a.start, end: a.start + Math.max(a.durata, MIN_ELEMENT_DUR) })),
  );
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
  const nCorsieAudio = Math.max(1, laneCount(corsieAudio));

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
      // VOCE 160 — le due mosse della barra audio: il punto d'inizio segue il
      // mouse in modo assoluto (con l'aggancio ai punti notevoli), il taglio
      // delle estremità lavora a delta incrementali come le clip.
      if (drag.tipo === "audio-bordo") {
        const delta = pxToTime(e.clientX - ultimaXRef.current, pxPerSec);
        if (delta !== 0) {
          ultimaXRef.current = e.clientX;
          onTrimAudioRef.current(drag.id, drag.bordo, delta);
        }
        return;
      }
      if (drag.tipo === "audio") {
        const a = audioRef.current.find((x) => x.id === drag.id);
        if (!a) return;
        const bersaglio = Math.max(
          0,
          drag.startIniziale + (istanteDa(e.clientX) - istanteDa(drag.inizioX)),
        );
        // VOCE 165, tranche 2 (244) — D1: CONTROL (o ⌘) SPEGNE la calamita per
        // il gesto, lo stesso tasto che la 210 usa sul foglio per ignorare le
        // guide. La posizione resta quella grezza del mouse e la guida, se
        // era accesa, si spegne finché il controllo è giù.
        if (e.ctrlKey || e.metaKey) {
          setAggancio(null);
          onMoveAudioRef.current(drag.id, bersaglio - a.start, true);
          return;
        }
        const s = snapTime(bersaglio, punti, pxPerSec);
        setAggancio(s.snapped);
        onMoveAudioRef.current(drag.id, s.time - a.start, true);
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

  useEffect(() => {
    if (!menuClip) return;
    const chiudi = () => setMenuClip(null);
    const tasto = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuClip(null);
    };
    // `pointerdown` e non `click`: chiudere al click lascerebbe il menu aperto
    // per tutta la durata di un trascinamento iniziato altrove.
    window.addEventListener("pointerdown", chiudi);
    window.addEventListener("keydown", tasto);
    window.addEventListener("scroll", chiudi, true);
    return () => {
      window.removeEventListener("pointerdown", chiudi);
      window.removeEventListener("keydown", tasto);
      window.removeEventListener("scroll", chiudi, true);
    };
  }, [menuClip]);

  useEffect(() => {
    const muovi = (e: PointerEvent) => {
      const r = riordinoRef.current;
      if (!r) return;
      // SOGLIA ANTI-CLIC: sotto i 5 px non e' un trascinamento, e' una mano che
      // trema mentre clicca. Senza, selezionare una clip la riordinerebbe.
      if (!r.iniziato && Math.abs(e.clientX - r.partenzaX) < 5) return;
      if (!r.iniziato) {
        r.iniziato = true;
        // Trascinare col tasto premuto fa SELEZIONARE il testo della pagina:
        // nello screenshot si vedeva l'azzurro colare dalla clip fino alla
        // traccia dei testi. Si spegne per la durata del gesto e si rimette
        // com'era al rilascio — non con `preventDefault` sul `pointerdown`,
        // che toglierebbe anche il fuoco da tastiera alla barra.
        document.body.style.userSelect = "none";
      }
      const el = pistaRef.current;
      const ind = indicatoreRef.current;
      if (!el || !ind) return;
      const rect = el.getBoundingClientRect();
      const istante = Math.max(
        0,
        pxToTime(e.clientX - rect.left + el.scrollLeft, pxRef.current),
      );
      const durate = clipsRef.current.map((c) =>
        c.kind === "image" ? c.imgDur : Math.max(0, c.end - c.start),
      );
      const indice = indiceAllIstante(durate, istante);
      destinazioneRef.current = indice;
      const inizio = durate.slice(0, indice).reduce((a, d) => a + d, 0);
      ind.style.left = `${timeToPx(inizio, pxRef.current)}px`;
      ind.style.display = "block";
    };
    const molla = () => {
      const r = riordinoRef.current;
      // Si applica al RILASCIO, non durante: riordinare a ogni movimento
      // farebbe saltare le clip sotto il puntatore mentre lo si muove.
      if (r?.iniziato && destinazioneRef.current !== null) {
        onReorderRef.current(r.id, destinazioneRef.current);
      }
      riordinoRef.current = null;
      destinazioneRef.current = null;
      document.body.style.userSelect = "";
      if (indicatoreRef.current) indicatoreRef.current.style.display = "none";
    };
    window.addEventListener("pointermove", muovi);
    window.addEventListener("pointerup", molla);
    window.addEventListener("pointercancel", molla);
    return () => {
      window.removeEventListener("pointermove", muovi);
      window.removeEventListener("pointerup", molla);
      window.removeEventListener("pointercancel", molla);
    };
  }, []);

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
      <Icona className={cn("size-4", quante ? "text-marchio-testo" : "text-muted-foreground")} />
      <span className="truncate text-[13px] font-medium text-foreground">
        {t(chiave)}
      </span>
    </div>
  );

  return (
    <section
      data-testid="video-tracks"
      className="mt-4 overflow-hidden rounded-2xl border bg-card"
      aria-label={t("video.timeline")}
    >
      <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <h3 className="text-[14px] font-semibold text-foreground">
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
          <Etichetta icona={VideoIcon} chiave={"video.trackVideo" as TranslationKey} quante={clips.length} altezza={altezzaVideo} />
          <Etichetta icona={TypeIcon} chiave={"video.trackText" as TranslationKey} quante={overlays.length} altezza={altezzaTesti} />
          <Etichetta icona={Music2} chiave={"video.trackAudio" as TranslationKey} quante={audioTracks.length} />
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
                  className="absolute top-0 h-full border-l border-border pl-1 text-[11px] leading-[26px] text-muted-foreground"
                  style={{ left: timeToPx(s, pxPerSec) }}
                >
                  {formatRuler(s, pxPerSec)}
                </div>
              ))}
            </div>

            {/* ── traccia VIDEO, a corsie (voce 91-t1): una riga per traccia.
                    Con una sola corsia è la traccia di sempre, identica. ── */}
            <div
              data-testid="track-video"
              className="relative border-b"
              style={{ height: altezzaVideo }}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) onSeek(istanteDa(e.clientX));
              }}
            >
              {/* I tag di corsia stanno SOTTO le barre: primo nel DOM, e non
                  prendono eventi — servono a leggere la riga, non a cliccarla. */}
              {corsieVideo > 1 &&
                Array.from({ length: corsieVideo }, (_, i) => (
                  <div key={`corsia-${i}`} className="pointer-events-none absolute left-0 right-0" style={{ top: i * ALTEZZA_TRACCIA, height: ALTEZZA_TRACCIA }}>
                    {i > 0 && <div className="absolute left-0 right-0 top-0 border-t border-border/60" />}
                    <span className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded bg-muted/60 px-1 text-[10px] font-medium text-muted-foreground">
                      {t("video.trackVideoN", { n: String(i + 1) })}
                    </span>
                  </div>
                ))}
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
                  data-speed={String(normalizzaVelocita(clip.speed))}
                  data-trans={clip.transition?.tipo ?? ""}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    corsieVideo > 1
                      ? `${clip.name} — ${t("video.trackVideoN", { n: String(corsiaDi(clip) + 1) })}`
                      : clip.name
                  }
                  onClick={() => onSelectClip(clip.id)}
                  onPointerDown={(e) => {
                    // Le maniglie e i comandi fermano gia' la propagazione:
                    // qui arriva solo il corpo della barra.
                    onSelectClip(clip.id);
                    riordinoRef.current = {
                      id: clip.id,
                      partenzaX: e.clientX,
                      iniziato: false,
                    };
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectClip(clip.id);
                    }
                  }}
                  className={cn(
                    "group absolute flex items-center overflow-hidden rounded-lg border px-3 text-left text-[12px] font-medium transition-colors",
                    selectedClipId === clip.id
                      ? "border-primary bg-primary/15 text-marchio-testo ring-2 ring-primary/25"
                      : "border-border bg-muted text-foreground hover:bg-muted",
                    "cursor-grab active:cursor-grabbing",
                  )}
                  style={{
                    left: timeToPx(start, pxPerSec),
                    width: Math.max(LARGHEZZA_MIN_CLIP, timeToPx(end - start, pxPerSec) - 2),
                    height: ALTEZZA_TRACCIA - 8,
                    // VOCE 91-t1: la riga è la corsia. Con una sola corsia
                    // vale 4 px come il `top-1` di sempre.
                    top: corsiaDi(clip) * ALTEZZA_TRACCIA + 4,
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
                    className="absolute left-0 top-0 z-10 h-full w-2.5 cursor-ew-resize rounded-l-lg bg-foreground/10 hover:bg-primary/40"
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
                    className="absolute right-0 top-0 z-10 h-full w-2.5 cursor-ew-resize rounded-r-lg bg-foreground/10 hover:bg-primary/40"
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
                  {/* La velocita' si vede SULLA barra, non solo nel pannello:
                      il pannello mostra la clip selezionata, e su un montaggio
                      di dieci clip bisognerebbe cliccarle una a una per sapere
                      quali sono al rallentatore. */}
                  {velocitaAlterata(clip.speed) && (
                    <span
                      data-testid="clip-speed-badge"
                      className="ml-1 shrink-0 rounded bg-foreground/15 px-1 text-[11px] font-semibold tabular-nums"
                    >
                      {etichettaVelocita(clip.speed)}
                    </span>
                  )}
                  {/* I comandi compaiono al passaggio del mouse e restano
                      raggiungibili col Tab. */}
                  <button
                    type="button"
                    data-testid="clip-menu"
                    aria-label={t("video.clipActions")}
                    title={t("video.clipActions")}
                    aria-haspopup="menu"
                    aria-expanded={menuClip?.id === clip.id}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      // La timeline sta IN FONDO alla pagina: un pannello che si
                      // apre sempre verso il basso finisce fuori dallo schermo e
                      // i comandi non si vedono. Se sotto non ci sta, si ribalta
                      // sopra il pulsante.
                      const ci_sta_sotto =
                        r.bottom + 4 + ALTEZZA_MENU <= window.innerHeight;
                      setMenuClip(
                        menuClip?.id === clip.id
                          ? null
                          : {
                              id: clip.id,
                              x: r.left,
                              y: ci_sta_sotto ? r.bottom + 4 : r.top - ALTEZZA_MENU - 4,
                            },
                      );
                      onSelectClip(clip.id);
                    }}
                    // ⚠️ `bg-foreground/10`, non `bg-primary-foreground/70` (22/8). Il
                    // secondo è il token del TESTO sopra il viola, bianco puro nei due
                    // temi: qui faceva da fondo dell’hover sopra una clip `bg-muted`.
                    // Di notte la clip è scura, il velo bianco al 70% la ribaltava in
                    // chiaro e `text-foreground` — che di notte è quasi bianco —
                    // restava sopra a 1,67. Di giorno il velo bianco su un fondo già
                    // quasi bianco non si vedeva (stacco 1,06): un hover senza
                    // risposta. `--foreground` è l’inchiostro del tema, quindi il velo
                    // scurisce di giorno e schiarisce di notte — sempre in contrasto
                    // col proprio fondo. È anche l’idioma di questo file: le maniglie
                    // di taglio e la targhetta della durata usano già lo stesso velo.
                    className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-foreground/10 hover:text-foreground group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                </div>
              ))}
              {/* Dove cadra' la clip. E' SEMPRE nel DOM e si accende toccando
                  il nodo: montarlo e smontarlo significherebbe ridisegnare a
                  ogni movimento, ed e' proprio cio' che faceva perdere gli
                  eventi. */}
              <div
                ref={indicatoreRef}
                data-testid="clip-drop-indicator"
                className="pointer-events-none absolute top-0 z-20 h-full w-1 rounded bg-primary"
                style={{ display: "none", left: 0 }}
              />
              {/* Aggiunta dei file IN FONDO alla traccia: e' il punto in cui si
                  guarda per allungare il montaggio. */}
              <label
                data-testid="video-add"
                className="absolute top-1 flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:border-primary hover:text-marchio-testo"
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
                        ? "border-primary bg-primary/15 text-marchio-testo ring-2 ring-primary/25"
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
                      className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-foreground/10"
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
                      className="absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-foreground/10"
                    />
                  </div>
                );
              })}
              {!overlays.length && (
                <p className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-min text-muted-foreground">
                  {t("video.trackTextEmpty")}
                </p>
              )}
            </div>

            {/* ── traccia AUDIO (voce 160): barre col loro tempo ── */}
            <div
              data-testid="track-audio"
              className="relative"
              style={{ height: ALTEZZA_TRACCIA * nCorsieAudio }}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) onSeek(istanteDa(e.clientX));
              }}
            >
              {audioTracks.map((a) => {
                const sinistra = timeToPx(a.start, pxPerSec);
                const largo = Math.max(
                  18,
                  timeToPx(a.durata > 0 ? a.durata : MIN_ELEMENT_DUR, pxPerSec) - 2,
                );
                const scelto = selectedAudioId === a.id;
                return (
                  <div
                    key={a.id}
                    data-testid={`tl-audio-${a.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={a.name}
                    onClick={() => onSelectAudio(a.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectAudio(a.id);
                      }
                      // Frecce: spostare nel tempo senza mouse, come i testi.
                      const passoTastiera = e.shiftKey ? 1 : 0.1;
                      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                        e.preventDefault();
                        const verso = e.key === "ArrowLeft" ? -1 : 1;
                        onMoveAudio(a.id, verso * passoTastiera);
                      }
                    }}
                    onPointerDown={(e) => {
                      if ((e.target as HTMLElement).dataset.edge) return;
                      onSelectAudio(a.id);
                      setDrag({
                        tipo: "audio",
                        id: a.id,
                        inizioX: e.clientX,
                        startIniziale: a.start,
                      });
                    }}
                    className={cn(
                      "absolute flex cursor-grab items-center overflow-hidden rounded-lg border text-[12px] font-medium transition-colors select-none",
                      scelto
                        ? "border-primary bg-primary/15 text-marchio-testo ring-2 ring-primary/25"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
                    )}
                    style={{
                      left: sinistra,
                      width: largo,
                      height: ALTEZZA_TRACCIA - 8,
                      top: (corsieAudio.get(a.id) ?? 0) * ALTEZZA_TRACCIA + 4,
                    }}
                    title={a.name}
                  >
                    <span
                      data-edge="inizio"
                      data-testid={`tl-audio-${a.id}-start`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectAudio(a.id);
                        ultimaXRef.current = e.clientX;
                        setDrag({ tipo: "audio-bordo", id: a.id, bordo: "inizio" });
                      }}
                      className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-foreground/10"
                    />
                    <span className="truncate px-2.5">🎵 {a.name}</span>
                    {drag?.tipo === "audio" && drag.id === a.id && (
                      // VOCE 165, tranche 2 (244) — D2: mentre trascini, la
                      // barra dice DOVE sta posando: l'INIZIO della traccia,
                      // in m:ss.d come il righello (formattaIstante). Al
                      // rilascio sparisce: `drag` torna null.
                      <span
                        data-testid="tl-audio-tempo"
                        className="ml-auto shrink-0 rounded bg-foreground/80 px-1 py-0.5 text-[10px] tabular-nums text-background"
                      >
                        {formattaIstante(a.start)}
                      </span>
                    )}
                    <span
                      data-edge="fine"
                      data-testid={`tl-audio-${a.id}-end`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectAudio(a.id);
                        ultimaXRef.current = e.clientX;
                        setDrag({ tipo: "audio-bordo", id: a.id, bordo: "fine" });
                      }}
                      className="absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-foreground/10"
                    />
                  </div>
                );
              })}
              {audioTracks.length === 0 && (
                <p className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-min text-muted-foreground">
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
                  height: 26 + altezzaVideo + altezzaTesti + ALTEZZA_TRACCIA * nCorsieAudio,
                }}
              />
            )}

            {/* testina di riproduzione */}
            <div
              data-testid="timeline-playhead"
              className="pointer-events-none absolute top-0 w-0.5 bg-primary"
              style={{
                left: timeToPx(playhead, pxPerSec),
                height: 26 + altezzaVideo + altezzaTesti + ALTEZZA_TRACCIA * nCorsieAudio,
              }}
            >
              <span className="absolute -left-[5px] top-0 size-3 rounded-full bg-primary" />
            </div>
          </div>
        </div>
      </div>

      {menuClip && (
        <div
          data-testid="clip-menu-panel"
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed z-50 min-w-44 overflow-hidden rounded-xl border bg-card py-1 shadow-xl"
          style={{ left: Math.min(menuClip.x, (typeof window !== "undefined" ? window.innerWidth : 1200) - 190), top: menuClip.y }}
        >
          {[
            {
              testid: "clip-move-left",
              icona: ChevronLeft,
              testo: t("pages.moveLeft"),
              // VOCE 91-t1: i bordi sono quelli della PROPRIA corsia — il
              // movimento attraversa le righe solo con le voci dedicate qui
              // sotto. Con una corsia sola è il acceso/spento di sempre.
              spento: (indiceInCorsia.get(menuClip.id) ?? 0) === 0,
              azione: () => onMoveClip(menuClip.id, -1),
            },
            {
              testid: "clip-move-right",
              icona: ChevronRight,
              testo: t("pages.moveRight"),
              spento:
                (indiceInCorsia.get(menuClip.id) ?? 0) >=
                (conteggioCorsia.get(corsiaDi(clips.find((c) => c.id === menuClip.id) ?? {})) ?? 1) - 1,
              azione: () => onMoveClip(menuClip.id, 1),
            },
            {
              testid: "clip-duplicate",
              icona: Copy,
              testo: t("video.duplicate"),
              spento: false,
              azione: () => onDuplicateClip(menuClip.id),
            },
            {
              testid: "clip-remove",
              icona: Trash2,
              testo: t("pages.delete"),
              spento: false,
              azione: () => onRemoveClip(menuClip.id),
            },
            // ── VOCE 91, tranche 1: LE CORSIE ── una riga in fondo si apre
            // con una clip dentro (mai vuota: una riga che non ha niente non
            // insegna che esiste), e si richiude da sola quando la clip
            // torna sopra.
            {
              testid: "clip-new-track",
              icona: Layers,
              testo: t("video.clipToNewTrack"),
              spento: false,
              azione: () => onClipANuovaTraccia(menuClip.id),
            },
            {
              testid: "clip-prev-track",
              icona: ChevronUp,
              testo: t("video.clipToPrevTrack"),
              spento: corsiaDi(clips.find((c) => c.id === menuClip.id) ?? {}) === 0,
              azione: () => onClipATracciaPrecedente(menuClip.id),
            },
          ].map((voce) => (
            <button
              key={voce.testid}
              type="button"
              role="menuitem"
              data-testid={voce.testid}
              disabled={voce.spento}
              onClick={() => {
                voce.azione();
                setMenuClip(null);
              }}
              className={cn(
                "flex h-10 w-full items-center gap-2.5 px-3 text-left text-min transition-colors",
                voce.testid === "clip-remove"
                  ? "text-destructive hover:bg-destructive/5"
                  : "text-foreground hover:bg-muted",
                voce.spento && "cursor-not-allowed opacity-40 hover:bg-transparent",
              )}
            >
              <voce.icona className="size-4" />
              {voce.testo}
            </button>
          ))}
        </div>
      )}

      <p className="border-t px-3 py-2 text-min text-muted-foreground">
        {t("video.timelineHint", { min: String(MIN_ELEMENT_DUR) })}
      </p>
    </section>
  );
};
