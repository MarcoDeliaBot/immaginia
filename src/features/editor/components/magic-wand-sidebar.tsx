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

import { useCallback, useEffect, useRef, useState } from "react";
import type { fabric } from "fabric";
import { Eraser, Scissors, Wand2 } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { SliderField } from "@/features/editor/components/slider-field";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

/** Ogni motivo di fallimento ha la sua frase: «non riuscito» non aiuta nessuno. */
const MESSAGGI = {
  "nessuna-immagine": "wand.needImage",
  "fuori-immagine": "wand.outside",
  "niente-da-fare": "wand.empty",
  "non-leggibile": "wand.foreign",
} as const;

export const MagicWandSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const [tolerance, setTolerance] = useState(20);
  const [contiguous, setContiguous] = useState(true);
  const [mode, setMode] = useState<"cancella" | "tieni">("cancella");
  const [nota, setNota] = useState<string | null>(null);
  const { t } = useI18n();
  const attivo = activeTool === "magic-wand";

  const onCanvasClick = useCallback(
    (event: fabric.IEvent) => {
      if (!editor) return;
      const point = editor.canvas.getPointer(event.e as MouseEvent);
      const esito = editor.applyWand({ point, tolerance, contiguous, mode });
      const chiave = MESSAGGI[esito.motivo as keyof typeof MESSAGGI];
      setNota(esito.ok ? t("wand.done") : t(chiave ?? "wand.empty"));
    },
    [editor, tolerance, contiguous, mode, t],
  );

  // Il clic si ascolta solo mentre il pannello è aperto, e si toglie alla
  // chiusura: un ascoltatore rimasto acceso trasformerebbe ogni clic
  // successivo in una cancellazione a sorpresa.
  // Stessa trappola del timbro (26/7): `editor` è un oggetto nuovo a ogni
  // cambio di cronologia, quindi un effetto che dipende da lui si smonta e
  // rimonta a ogni salvataggio — spegnendo e riaccendendo la modalità pennello
  // in continuazione. Qui non si perdeva un tratto, perché la bacchetta è un
  // clic solo, ma il rimedio è lo stesso: agganciarsi a ciò che è stabile.
  const azione = useRef(onCanvasClick);
  azione.current = onCanvasClick;
  const editorRef = useRef(editor);
  editorRef.current = editor;
  const canvas = editor?.canvas;

  useEffect(() => {
    if (!canvas || !attivo) return;
    const click = (event: fabric.IEvent) => azione.current(event);
    editorRef.current?.setPixelToolActive(true);
    canvas.on("mouse:down", click);
    return () => {
      editorRef.current?.setPixelToolActive(false);
      canvas.off("mouse:down", click);
    };
  }, [canvas, attivo]);

  return (
    <aside
      data-testid="magic-wand-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("wand.title")}
        description={t("wand.desc")}
      />

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* ── Che cosa farne ── */}
        <div>
          <p className="text-[15px] font-semibold text-foreground">{t("wand.what")}</p>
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
                  : "border-border hover:bg-muted",
              )}
            >
              <Eraser className="size-5 text-marchio-testo" aria-hidden="true" />
              <span className="text-nota font-medium">{t("wand.remove")}</span>
              <span className="text-[13px] leading-5 text-muted-foreground">
                {t("wand.remove.hint")}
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
                  : "border-border hover:bg-muted",
              )}
            >
              <Scissors className="size-5 text-marchio-testo" aria-hidden="true" />
              <span className="text-nota font-medium">{t("wand.keep")}</span>
              <span className="text-[13px] leading-5 text-muted-foreground">
                {t("wand.keep.hint")}
              </span>
            </button>
          </div>
        </div>

        {/* ── Quanto somigliante ── */}
        <div>
          <SliderField
            label={t("wand.tolerance")}
            value={tolerance}
            min={0}
            max={100}
            testid="wand-tolerance"
            onChange={setTolerance}
          />
          <p className="mt-1 text-min leading-6 text-muted-foreground">
            {t("wand.tolerance.hint")}
          </p>
        </div>

        {/* ── Attaccato o ovunque ── */}
        <label className="flex items-start gap-3 rounded-xl border border-border p-3">
          <input
            type="checkbox"
            checked={!contiguous}
            data-testid="wand-everywhere"
            onChange={(event) => setContiguous(!event.target.checked)}
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <span className="text-[14px] leading-6 text-foreground">
            <b>{t("wand.everywhere")}</b>
            <br />
            {t("wand.everywhere.hint")}
          </span>
        </label>

        <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          <Wand2 className="mt-0.5 size-4 shrink-0 text-marchio-testo" aria-hidden="true" />
          {t("wand.howto")}
        </p>

        {nota && (
          <p
            data-testid="wand-notice"
            className="rounded-lg border border-border bg-card px-3 py-2 text-[14px] leading-6 text-foreground"
          >
            {nota}
          </p>
        )}
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
