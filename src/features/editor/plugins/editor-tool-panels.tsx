"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import type { ActiveTool, Editor } from "@/features/editor/types";
import {
  EDITOR_PANEL_PLUGIN_IDS,
  type EditorPanelPluginId,
} from "@/features/editor/plugins/editor-plugin-manifest";
import { TavolaStrumentiContesto } from "@/features/editor/components/tavola-strumenti-contesto";
import {
  esitoDelTrascinamento,
  spostamentoVisibile,
  velocitaDelTratto,
  FINESTRA_VELOCITA,
} from "@/features/editor/utils/tavola-strumenti";
import { cn } from "@/lib/utils";

export interface EditorToolPanelProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  // Voce 288/184 Fase 2 (lettera 373): l'intenzione del documento, per i
  // pannelli che la rispettano (Ridimensiona). Opzionale: le altre superfici
  // non la conoscono e non la chiedono.
  unitaProgetto?: "px" | "mm" | "cm" | "in";
  dpiProgetto?: number;
  projectId?: string;
}

// Skeleton mostrato per la frazione di secondo in cui il chunk del pannello si
// carica alla PRIMA apertura (poi resta in cache del browser).
const PanelSkeleton = () => (
  <aside className="relative z-[40] flex h-full w-[360px] flex-col border-r bg-card">
    <div className="animate-pulse space-y-3 p-4">
      <div className="h-5 w-1/2 rounded bg-muted" />
      <div className="h-16 rounded bg-muted" />
      <div className="h-16 rounded bg-muted" />
      <div className="h-16 rounded bg-muted" />
    </div>
  </aside>
);

// EGRESS/BUNDLE (Marco 23/7): i 22 pannelli non vengono più importati tutti nel
// chunk iniziale dell'editor (First Load JS ~813 kB). Ognuno diventa un chunk
// lazy caricato SOLO quando apri quello strumento — riduce il bundle d'ingresso.
// ssr:false perché l'editor è comunque client-only.
const lazy = (
  loader: () => Promise<ComponentType<EditorToolPanelProps>>,
): ComponentType<EditorToolPanelProps> =>
  dynamic(loader, { ssr: false, loading: () => <PanelSkeleton /> });

const EDITOR_PANEL_COMPONENTS = {
  templates: lazy(() =>
    import("@/features/editor/components/template-sidebar").then((m) => m.TemplateSidebar),
  ),
  images: lazy(() =>
    import("@/features/editor/components/image-sidebar").then((m) => m.ImageSidebar),
  ),
  background: lazy(() =>
    import("@/features/editor/components/background-sidebar").then((m) => m.BackgroundSidebar),
  ),
  text: lazy(() =>
    import("@/features/editor/components/text-sidebar").then((m) => m.TextSidebar),
  ),
  shapes: lazy(() =>
    import("@/features/editor/components/shape-sidebar").then((m) => m.ShapeSidebar),
  ),
  styles: lazy(() =>
    import("@/features/editor/components/styles-sidebar").then((m) => m.StylesSidebar),
  ),
  frames: lazy(() =>
    import("@/features/editor/components/frame-sidebar").then((m) => m.FrameSidebar),
  ),
  stickers: lazy(() =>
    import("@/features/editor/components/sticker-sidebar").then((m) => m.StickerSidebar),
  ),
  draw: lazy(() =>
    import("@/features/editor/components/draw-sidebar").then((m) => m.DrawSidebar),
  ),
  layers: lazy(() =>
    import("@/features/editor/components/layers-sidebar").then((m) => m.LayersSidebar),
  ),
  diagram: lazy(() =>
    import("@/features/editor/components/diagram-sidebar").then((m) => m.DiagramSidebar),
  ),
  hero: lazy(() =>
    import("@/features/editor/components/hero-sidebar").then((m) => m.HeroSidebar),
  ),
  qr: lazy(() =>
    import("@/features/editor/components/qr-sidebar").then((m) => m.QrSidebar),
  ),
  ai: lazy(() =>
    import("@/features/editor/components/ai-sidebar").then((m) => m.AiSidebar),
  ),
  settings: lazy(() =>
    import("@/features/editor/components/settings-sidebar").then((m) => m.SettingsSidebar),
  ),
  fill: lazy(() =>
    import("@/features/editor/components/fill-color-sidebar").then((m) => m.FillColorSidebar),
  ),
  "stroke-color": lazy(() =>
    import("@/features/editor/components/stroke-color-sidebar").then((m) => m.StrokeColorSidebar),
  ),
  "stroke-width": lazy(() =>
    import("@/features/editor/components/stroke-width-sidebar").then((m) => m.StrokeWidthSidebar),
  ),
  font: lazy(() =>
    import("@/features/editor/components/font-sidebar").then((m) => m.FontSidebar),
  ),
  opacity: lazy(() =>
    import("@/features/editor/components/opacity-sidebar").then((m) => m.OpacitySidebar),
  ),
  filter: lazy(() =>
    import("@/features/editor/components/filter-sidebar").then((m) => m.FilterSidebar),
  ),
  "remove-bg": lazy(() =>
    import("@/features/editor/components/remove-bg-sidebar").then((m) => m.RemoveBgSidebar),
  ),
  "magic-layers": lazy(() =>
    import("@/features/editor/components/magic-layers-sidebar").then((m) => m.MagicLayersSidebar),
  ),
  "magic-eraser": lazy(() =>
    import("@/features/editor/components/magic-eraser-sidebar").then((m) => m.MagicEraserSidebar),
  ),
  "magic-wand": lazy(() =>
    import("@/features/editor/components/magic-wand-sidebar").then((m) => m.MagicWandSidebar),
  ),
  "clone-stamp": lazy(() =>
    import("@/features/editor/components/clone-stamp-sidebar").then((m) => m.CloneStampSidebar),
  ),
  mask: lazy(() =>
    import("@/features/editor/components/mask-sidebar").then((m) => m.MaskSidebar),
  ),
  apps: lazy(() =>
    import("@/features/editor/components/apps-sidebar").then((m) => m.AppsSidebar),
  ),
  bulk: lazy(() =>
    import("@/features/editor/components/bulk-sidebar").then((m) => m.BulkSidebar),
  ),
  pen: lazy(() =>
    import("@/features/editor/components/pen-sidebar").then((m) => m.PenSidebar),
  ),
  mockup: lazy(() =>
    import("@/features/editor/components/mockup-sidebar").then((m) => m.MockupSidebar),
  ),
  animate: lazy(() =>
    import("@/features/editor/components/animate-sidebar").then((m) => m.AnimateSidebar),
  ),
  chart: lazy(() =>
    import("@/features/editor/components/chart-sidebar").then((m) => m.ChartSidebar),
  ),
  resize: lazy(() =>
    import("@/features/editor/components/resize-sidebar").then((m) => m.ResizeSidebar),
  ),
  table: lazy(() =>
    import("@/features/editor/components/table-sidebar").then((m) => m.TableSidebar),
  ),
  // Carta stampabile (voce 56, lettera 495): il pannello è un chunk lazy, e
  // il motore della carta (generatori + dlToFabric) si scarica con import()
  // solo quando applichi — all'apertura dell'editor non pesa.
  carta: lazy(() =>
    import("@/features/carta/pannello-carta").then((m) => m.PannelloCarta),
  ),
} satisfies Record<EditorPanelPluginId, ComponentType<EditorToolPanelProps>>;

/** Quanto dura lo scivolamento d'uscita. Sotto i 150 ms si legge come uno scatto. */
const DURATA_USCITA = 200;

/** Il breakpoint `lg` di Tailwind: sotto è telefono/tablet, cioè c'è la tavola. */
const suTelefono = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

const animazioneRidotta = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface PresaInCorso {
  puntatore: number;
  partenzaY: number;
  ultimaY: number;
  ultimoIstante: number;
  riferimentoY: number;
  riferimentoIstante: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// LA TAVOLA — il guscio che si può trascinare via (16/8, richiesta di Marco).
//
// ── DOVE SI AFFERRA, E PERCHE' SOLO LI' ──
// Il gesto parte SOLO dalla maniglia e dall'intestazione. È il difetto classico
// di questo schema: se la presa vale su tutta la tavola, chi scorre l'elenco
// delle cornici col dito se la vede sparire, e non capisce perché. Qui il
// contenuto scorre e basta, per costruzione — non per una soglia azzeccata.
//
// ── E PERCHE' NON RUBA I GESTI DELLA TELA ──
// Non c'è un solo ascoltatore su `window` o su `document`: i puntatori li legge
// il foglio (e con `setPointerCapture` il resto del gesto torna comunque a
// lui), la tastiera la legge il foglio. Sotto, il pizzico a due dita della tela
// continua ad arrivare dove è sempre arrivato. La tavola inoltre non occupa un
// pixel più di prima: stessa altezza, stessa quota.
// ─────────────────────────────────────────────────────────────────────────────
const TavolaStrumenti = ({
  onChiudi,
  children,
}: {
  onChiudi: () => void;
  children: ReactNode;
}) => {
  const foglio = useRef<HTMLDivElement>(null);
  const presa = useRef<PresaInCorso | null>(null);
  const focusDiRitorno = useRef<HTMLElement | null>(null);
  const uscita = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [spostamento, setSpostamento] = useState(0);
  const [inGesto, setInGesto] = useState(false);
  const [chiudendo, setChiudendo] = useState(false);
  const [menoMovimento, setMenoMovimento] = useState(false);

  // Chi ha chiesto meno movimento nel sistema operativo non deve vedere la
  // tavola scivolare. La preferenza si può cambiare a pagina aperta, quindi si
  // ascolta invece di leggerla una volta sola.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const aggiorna = () => setMenoMovimento(query.matches);
    aggiorna();
    query.addEventListener("change", aggiorna);
    return () => query.removeEventListener("change", aggiorna);
  }, []);

  // Chi aveva il focus quando la tavola è comparsa — quasi sempre la voce della
  // rail che l'ha aperta. Alla chiusura ci si torna: senza, il focus cade sul
  // `body` e chi naviga da tastiera riparte dall'inizio della pagina.
  useEffect(() => {
    focusDiRitorno.current = document.activeElement as HTMLElement | null;
    return () => {
      if (uscita.current) clearTimeout(uscita.current);
    };
  }, []);

  /**
   * `accompagna` = fai uscire il foglio scivolando prima di smontarlo.
   *
   * ── ⚠️ PERCHE' IL PULSANTE NON LO FA, E IL DITO SI (misurato il 16/8) ──
   * Accompagnare l'uscita vuol dire tenere lo strumento ancora aperto per due
   * decimi di secondo: in quella finestra l'applicazione è in uno stato
   * intermedio, e il re-render che arriva alla fine cade addosso a quello che
   * la persona ha fatto NEL FRATTEMPO. Con l'animazione anche sul pulsante,
   * `test-mobile-recovery` è diventata rossa: chiudeva il pannello, apriva
   * subito il menu Esporta, e il menu gli si richiudeva sotto le dita —
   * l'esportazione non partiva più. Il difetto non era della prova: era vero, e
   * lo avrebbe visto chiunque chiuda e tocchi subito qualcos'altro.
   *
   * Chi preme il pulsante vuole che sparisca: sparisce, come ha sempre fatto.
   * Chi la trascina la sta già muovendo col dito, e troncarle l'uscita a metà
   * corsa sarebbe la cosa brutta — lì l'animazione resta, e in quel momento non
   * c'è nient'altro da premere.
   */
  const chiudi = useCallback((accompagna = false) => {
    if (chiudendo) return;
    const congeda = () => {
      // Il focus si sposta PRIMA di smontare: dopo, l'elemento che lo teneva
      // non esiste più e il fuoco è già finito sul `body`.
      const torna = focusDiRitorno.current;
      if (torna && document.body.contains(torna)) torna.focus();
      onChiudi();
    };
    if (!accompagna || !suTelefono() || animazioneRidotta()) {
      congeda();
      return;
    }
    setChiudendo(true);
    uscita.current = setTimeout(congeda, DURATA_USCITA);
  }, [chiudendo, onChiudi]);

  const inizioPresa = (evento: ReactPointerEvent<HTMLDivElement>) => {
    if (chiudendo || !suTelefono()) return;
    if (evento.pointerType === "mouse" && evento.button !== 0) return;
    const bersaglio = evento.target as HTMLElement | null;
    if (!bersaglio?.closest("[data-presa-tavola],[data-tool-sidebar-header]")) return;
    presa.current = {
      puntatore: evento.pointerId,
      partenzaY: evento.clientY,
      ultimaY: evento.clientY,
      ultimoIstante: evento.timeStamp,
      riferimentoY: evento.clientY,
      riferimentoIstante: evento.timeStamp,
    };
    setInGesto(true);
    evento.currentTarget.setPointerCapture(evento.pointerId);
  };

  const durantePresa = (evento: ReactPointerEvent<HTMLDivElement>) => {
    const corrente = presa.current;
    if (!corrente || evento.pointerId !== corrente.puntatore) return;
    // Il riferimento per la velocità scorre: si tiene l'ultimo campione più
    // vecchio della finestra, così la velocità è quella del tratto finale e non
    // la media di tutto il gesto.
    if (evento.timeStamp - corrente.riferimentoIstante > FINESTRA_VELOCITA) {
      corrente.riferimentoY = corrente.ultimaY;
      corrente.riferimentoIstante = corrente.ultimoIstante;
    }
    corrente.ultimaY = evento.clientY;
    corrente.ultimoIstante = evento.timeStamp;
    setSpostamento(spostamentoVisibile(evento.clientY - corrente.partenzaY));
  };

  const finePresa = (evento: ReactPointerEvent<HTMLDivElement>) => {
    const corrente = presa.current;
    if (!corrente || evento.pointerId !== corrente.puntatore) return;
    presa.current = null;
    setInGesto(false);
    if (evento.currentTarget.hasPointerCapture(evento.pointerId)) {
      evento.currentTarget.releasePointerCapture(evento.pointerId);
    }
    const velocita = velocitaDelTratto(
      corrente.ultimaY - corrente.riferimentoY,
      corrente.ultimoIstante - corrente.riferimentoIstante,
    );
    const esito = esitoDelTrascinamento({
      spostamento: evento.clientY - corrente.partenzaY,
      altezza: foglio.current?.getBoundingClientRect().height ?? 0,
      velocita,
    });
    if (esito === "chiudi") chiudi(true); // il foglio finisce la corsa che il dito ha cominciato
    else setSpostamento(0);
  };

  // Esc chiude, ma SOLO se il fuoco è dentro la tavola: l'ascoltatore sta sul
  // foglio, non su `document`. Sulla tela Esc continua a fare quello che ha
  // sempre fatto (deselezionare, annullare un tracciato), e nessuna scorciatoia
  // dell'editor cambia comportamento.
  const tastiera = (evento: ReactKeyboardEvent<HTMLDivElement>) => {
    if (evento.key !== "Escape" || evento.defaultPrevented) return;
    const bersaglio = evento.target as HTMLElement | null;
    // In un campo di testo Esc annulla la digitazione: non è affare della tavola.
    if (bersaglio?.closest("input,textarea,select,[contenteditable='true']")) return;
    evento.preventDefault();
    chiudi();
  };

  const contesto = useMemo(
    // Mentre scivola via non è più aperta: l'attributo `aria-expanded` e il
    // verso della freccia lo dicono prima che sparisca, non dopo.
    // ⚠️ `() => chiudi()` e non `chiudi`: il pulsante lo usa come `onClick`, e
    // React gli passerebbe l'evento come primo argomento — cioè un oggetto al
    // posto di `accompagna`, che è truthy. Il pulsante si ritroverebbe
    // l'animazione, e con lei lo stato intermedio che questa correzione toglie.
    () => ({ aperta: !chiudendo, chiudi: () => chiudi() }),
    [chiudendo, chiudi],
  );

  // ── ⚠️ L'ANIMAZIONE STA QUI E NON IN UNA CLASSE (misurato il 16/8) ──
  // Con Tailwind serviva `max-lg:motion-safe:transition-transform` più
  // `max-lg:duration-200`, e il risultato letto dal browser era un'altra cosa
  // ancora (`all` in 0,2s con la preferenza «meno movimento» accesa): fra
  // varianti di pari specificità decide l'ordine nel foglio, che non è mio.
  // Tre righe di stile in linea dicono esattamente quello che fanno, e la prova
  // legge lo stesso numero che vede la persona.
  const stile = {
    transform: chiudendo
      ? "translateY(100%)"
      : spostamento
        ? `translateY(${spostamento}px)`
        : undefined,
    // Mentre il dito è sul vetro nessuna transizione: la tavola deve stare
    // SOTTO il dito, non inseguirlo con un ritardo.
    transition: inGesto || menoMovimento ? "none" : `transform ${DURATA_USCITA}ms ease-out`,
  };

  return (
    <TavolaStrumentiContesto.Provider value={contesto}>
      <div
        ref={foglio}
        data-testid="editor-tool-panel-layer"
        style={stile}
        onPointerDown={inizioPresa}
        onPointerMove={durantePresa}
        onPointerUp={finePresa}
        onPointerCancel={finePresa}
        onKeyDown={tastiera}
        className={cn(
          "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] max-lg:z-[68] max-lg:flex max-lg:h-[min(50dvh,460px)] max-lg:flex-col max-lg:overflow-hidden max-lg:rounded-t-2xl max-lg:bg-card/90 max-lg:shadow-2xl max-lg:backdrop-blur-xl",
          "max-lg:[&>aside]:!flex max-lg:[&>aside]:!min-h-0 max-lg:[&>aside]:!flex-1 max-lg:[&>aside]:!w-full max-lg:[&>aside]:!rounded-none max-lg:[&>aside]:!border-r-0 max-lg:[&>aside]:!bg-transparent",
          // Mentre il dito è sul vetro nessuna transizione: la tavola deve
          // stare SOTTO il dito, non inseguirlo con un ritardo.
          "lg:contents",
        )}
      >
        {/* La maniglia: se si può trascinare, si deve vedere che si può. È
            decorativa per chi usa uno screen reader — lì il comando è il
            pulsante a freccia, che ha nome e stato. */}
        <div
          data-presa-tavola
          aria-hidden="true"
          className="flex h-7 shrink-0 cursor-grab touch-none select-none items-center justify-center active:cursor-grabbing lg:hidden"
        >
          <span className="h-1.5 w-12 rounded-full bg-muted-foreground/30" />
        </div>
        {children}
      </div>
    </TavolaStrumentiContesto.Provider>
  );
};

export const EditorToolPanels = (props: EditorToolPanelProps) => {
  const id = EDITOR_PANEL_PLUGIN_IDS.find((candidate) => candidate === props.activeTool);
  if (!id) return null;
  const Panel = EDITOR_PANEL_COMPONENTS[id];

  // Un solo pannello montato alla volta: oltre a ridurre drasticamente il DOM,
  // su telefono il pannello diventa un bottom sheet sopra la rail, senza
  // sottrarre 360 px alla tela.
  // `key={id}`: cambiando strumento la tavola RIPARTE, senza portarsi dietro un
  // trascinamento a metà o un'uscita in corso.
  return (
    <TavolaStrumenti key={id} onChiudi={() => props.onChangeActiveTool("select")}>
      <Panel {...props} />
    </TavolaStrumenti>
  );
};
