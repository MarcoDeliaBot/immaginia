"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BACCHETTA MAGICA — pannello (26/7, punto 4 della coda).
//
// Si clicca su una zona dell'immagine e si prende «tutta quella parte»: il
// cielo, il fondo bianco di un logo, la maglietta rossa. È l'attrezzo che
// Photopea e Pixlr hanno da sempre e a noi mancava del tutto.
//
// Tre scelte da spiegare:
//
// · **Due pulsanti e non uno.** «Togli questa zona» e «Tieni solo questa» sono
//   le due intenzioni reali, e sono opposte. Con un solo pulsante metà delle
//   volte si dovrebbe ragionare al contrario — cliccare sul fondo per ottenere
//   il soggetto — che è il modo più veloce di sbagliare.
//
// · **La tolleranza si prova, non si indovina.** Il cursore parte a 20 e si
//   annulla con Ctrl+Z: si clicca, si guarda, si aggiusta. Nessuna anteprima
//   in tempo reale, che su un'immagine grande costerebbe più del risultato.
//
// · **Se l'immagine viene da un altro dominio si dice perché non funziona.**
//   Il browser vieta di leggere i pixel di un'immagine esterna: è una regola di
//   sicurezza, non un guasto nostro, e va detta invece di lasciare un attrezzo
//   che non risponde.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import type { fabric } from "fabric";
import { Eraser, Scissors, Wand2 } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { SliderField } from "@/features/editor/components/slider-field";
import { cn } from "@/lib/utils";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const MESSAGGI: Record<string, string> = {
  "nessuna-immagine": "Seleziona prima un'immagine.",
  "fuori-immagine": "Hai cliccato fuori dall'immagine.",
  "niente-da-fare": "Lì non c'è niente di simile da prendere: prova ad alzare la tolleranza.",
  "non-leggibile":
    "Questa immagine arriva da un altro sito e il browser non ne lascia leggere i pixel. Caricala fra le tue immagini e riprova.",
};

export const MagicWandSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const [tolerance, setTolerance] = useState(20);
  const [contiguous, setContiguous] = useState(true);
  const [mode, setMode] = useState<"cancella" | "tieni">("cancella");
  const [nota, setNota] = useState<string | null>(null);
  const attivo = activeTool === "magic-wand";

  const onCanvasClick = useCallback(
    (event: fabric.IEvent) => {
      if (!editor) return;
      const point = editor.canvas.getPointer(event.e as MouseEvent);
      const esito = editor.applyWand({ point, tolerance, contiguous, mode });
      setNota(
        esito.ok
          ? `Fatto: ${esito.selected.toLocaleString("it-IT")} pixel. Non ti convince? Annulla con Ctrl+Z e cambia la tolleranza.`
          : (MESSAGGI[esito.motivo ?? ""] ?? "Non riuscito."),
      );
    },
    [editor, tolerance, contiguous, mode],
  );

  // Il clic si ascolta solo mentre il pannello è aperto, e si toglie alla
  // chiusura: un ascoltatore rimasto acceso trasformerebbe ogni clic
  // successivo in una cancellazione a sorpresa.
  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas || !attivo) return;
    canvas.on("mouse:down", onCanvasClick);
    return () => {
      canvas.off("mouse:down", onCanvasClick);
    };
  }, [editor, attivo, onCanvasClick]);

  return (
    <aside
      data-testid="magic-wand-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-white",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Bacchetta magica"
        description="Clicca una zona dell'immagine: prende tutto quello che le somiglia."
      />

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* ── Che cosa farne ── */}
        <div>
          <p className="text-[15px] font-semibold text-slate-800">Cosa vuoi fare</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="wand-mode-cancella"
              aria-pressed={mode === "cancella"}
              onClick={() => setMode("cancella")}
              className={cn(
                "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition",
                mode === "cancella"
                  ? "border-primary bg-primary/5"
                  : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <Eraser className="size-5 text-primary" aria-hidden="true" />
              <span className="text-[14.5px] font-medium">Togli questa zona</span>
              <span className="text-[13px] leading-5 text-slate-500">
                Per levare un fondo
              </span>
            </button>
            <button
              type="button"
              data-testid="wand-mode-tieni"
              aria-pressed={mode === "tieni"}
              onClick={() => setMode("tieni")}
              className={cn(
                "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition",
                mode === "tieni"
                  ? "border-primary bg-primary/5"
                  : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <Scissors className="size-5 text-primary" aria-hidden="true" />
              <span className="text-[14.5px] font-medium">Tieni solo questa</span>
              <span className="text-[13px] leading-5 text-slate-500">
                Per ritagliare un soggetto
              </span>
            </button>
          </div>
        </div>

        {/* ── Quanto somigliante ── */}
        <div>
          <SliderField
            label="Tolleranza"
            value={tolerance}
            min={0}
            max={100}
            testid="wand-tolerance"
            onChange={setTolerance}
          />
          <p className="mt-1 text-[13.5px] leading-6 text-slate-500">
            Bassa prende solo il colore identico, alta prende anche le sfumature
            vicine. Se il risultato non ti convince, annulla e cambia questo
            numero: si prova, non si indovina.
          </p>
        </div>

        {/* ── Attaccato o ovunque ── */}
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
          <input
            type="checkbox"
            checked={!contiguous}
            data-testid="wand-everywhere"
            onChange={(event) => setContiguous(!event.target.checked)}
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <span className="text-[14px] leading-6 text-slate-700">
            <b>Prendi il colore ovunque nell&apos;immagine</b>
            <br />
            Senza la spunta prende solo la macchia che hai cliccato. Con la
            spunta prende tutte le zone di quel colore, anche staccate.
          </span>
        </label>

        <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[13.5px] leading-6 text-slate-600">
          <Wand2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          Seleziona l&apos;immagine, poi clicca sulla zona da prendere.
        </p>

        {nota && (
          <p
            data-testid="wand-notice"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[14px] leading-6 text-slate-700"
          >
            {nota}
          </p>
        )}
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
