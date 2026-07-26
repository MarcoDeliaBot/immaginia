"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO DIAGRAMMA (25/7).
//
// Forme di flusso + connettori che restano attaccati alle caselle.
// La geometria è in `utils/connectors.ts` (pura, con test), il legame con
// Fabric in `utils/connector-links.ts`. Qui c'è solo l'interfaccia.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Link2, Waypoints } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  CONNECTOR_STYLES,
  DIAGRAM_SHAPES,
  STYLE_LABELS,
  type ConnectorStyle,
} from "@/features/editor/utils/connectors";
import {
  autoLayoutDiagram,
  createConnector,
  isConnector,
  refreshConnectors,
  selectedConnectorId,
  setConnectorLabel,
} from "@/features/editor/utils/connector-links";
import { ensureEditorObjectId, getEditorObjectId } from "@/features/editor/utils/object-id";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DiagramSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const DiagramSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: DiagramSidebarProps) => {
  const { t } = useI18n();
  const [style, setStyle] = useState<ConnectorStyle>("spezzato");
  const [arrow, setArrow] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [label, setLabel] = useState("");

  const canvas = editor?.canvas;

  const addShape = (id: string) => editor?.addDiagramShape(id);

  const connect = () => {
    setMessage(null);
    if (!canvas) return;
    // Le forme collegabili sono quelle vere: un connettore non si collega a
    // un altro connettore.
    const selected = canvas.getActiveObjects().filter((object) => !isConnector(object));
    if (selected.length !== 2) {
      setMessage(t("diagram.needTwo"));
      return;
    }
    // Le due forme devono avere un'identità stabile: il connettore la usa per
    // ritrovarle a ogni ridisegno.
    const used = new Set(
      canvas
        .getObjects()
        .map((object) => getEditorObjectId(object))
        .filter((id): id is string => !!id),
    );
    for (const object of selected) ensureEditorObjectId(object, used);

    const created = createConnector({
      canvas,
      from: selected[0],
      to: selected[1],
      style,
      arrow,
      color: editor?.getActiveStrokeColor?.() ?? "#1A1533",
    });
    if (!created.length) {
      setMessage(t("diagram.needTwo"));
      return;
    }
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    setMessage(t("diagram.connected"));
  };

  return (
    <aside
      data-testid="diagram-sidebar"
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "diagram" ? "visible" : "hidden",
      )}
    >
      {/* Nessuna descrizione nell'intestazione condivisa: usa text-xs, sotto la
          soglia di leggibilità del progetto. La spiegazione sta nel corpo, a
          13,5px, dove si legge davvero. */}
      <ToolSidebarHeader title={t("rail.diagram")} />
      <ScrollArea>
        <div className="p-4 space-y-5">
          <h2 className="text-[14px] font-semibold text-slate-800">{t("diagram.hintTitle")}</h2>
          <p className="text-[13.5px] leading-6 text-slate-600">{t("diagram.hintBody")}</p>

          {/* ── Forme ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-slate-800">{t("diagram.shapes")}</h3>
            <div className="mt-2 grid grid-cols-3 gap-2" data-testid="diagram-shapes">
              {DIAGRAM_SHAPES.map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  title={shape.hint}
                  data-testid={`diagram-shape-${shape.id}`}
                  onClick={() => addShape(shape.id)}
                  className="flex flex-col items-center gap-1 rounded-xl border p-2 transition hover:border-primary/60"
                >
                  <svg
                    viewBox={`0 0 ${shape.w} ${shape.h}`}
                    className="h-10 w-full"
                    aria-hidden
                  >
                    <path d={shape.d} fill="#EEF2FF" stroke="#1A1533" strokeWidth={4} />
                  </svg>
                  <span className="text-[13px] leading-4 text-slate-700">{shape.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* ── Connettori ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-slate-800">{t("diagram.style")}</h3>
            <div className="mt-2 grid grid-cols-3 gap-2" data-testid="diagram-styles">
              {CONNECTOR_STYLES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={style === value}
                  data-testid={`diagram-style-${value}`}
                  onClick={() => setStyle(value)}
                  className={cn(
                    "min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium transition",
                    style === value
                      ? "border-primary bg-primary text-white"
                      : "text-slate-700 hover:border-primary/50",
                  )}
                >
                  {STYLE_LABELS[value]}
                </button>
              ))}
            </div>

            <label className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-medium text-slate-700">{t("diagram.arrow")}</span>
              <button
                type="button"
                role="switch"
                aria-checked={arrow}
                data-testid="diagram-arrow"
                onClick={() => setArrow(!arrow)}
                className={cn(
                  "relative h-6 w-11 shrink-0 rounded-full transition",
                  arrow ? "bg-primary" : "bg-slate-300",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                    arrow ? "left-[22px]" : "left-0.5",
                  )}
                />
              </button>
            </label>

            <button
              type="button"
              data-testid="diagram-connect"
              onClick={connect}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2.5 text-[14px] font-medium text-white"
            >
              <Link2 className="size-4" aria-hidden />
              {t("diagram.connect")}
            </button>

            {/* Etichetta sul connettore (26/7): il «sì» e il «no» che escono
                da una decisione. Senza, un diagramma con biforcazioni non si
                legge — si vede la forma ma non la regola. */}
            <label className="mt-4 block text-[13.5px] font-medium text-slate-700">
              {t("diagram.label")}
              <input
                type="text"
                value={label}
                maxLength={40}
                data-testid="diagram-label-input"
                placeholder="sì / no / se fallisce"
                onChange={(event) => setLabel(event.target.value)}
                className="mt-1 h-10 w-full rounded-lg border px-2.5 text-[14px]"
              />
            </label>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              {t("diagram.labelHint")}
            </p>
            <button
              type="button"
              data-testid="diagram-label-apply"
              onClick={() => {
                setMessage(null);
                if (!canvas) return;
                const id = selectedConnectorId(canvas);
                if (!id) {
                  setMessage(t("diagram.labelNone"));
                  return;
                }
                setConnectorLabel(canvas, id, label);
                setMessage(t("diagram.labelDone"));
              }}
              className="mt-2 rounded-lg border px-3 py-2 text-[13.5px] font-medium text-slate-700 transition hover:border-primary/50"
            >
              {t("diagram.labelApply")}
            </button>

            {message && (
              <p data-testid="diagram-message" className="mt-2 text-[13.5px] leading-6 text-slate-700">
                {message}
              </p>
            )}
          </section>

          {/* ── Strumenti ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-slate-800">{t("diagram.tools")}</h3>

            {/* Allineamento: in un diagramma conta più che altrove — caselle
                storte si leggono come un errore, non come uno stile. */}
            <p className="mt-1 text-[13px] leading-5 text-slate-500">{t("diagram.alignHint")}</p>
            <div className="mt-2 grid grid-cols-2 gap-2" data-testid="diagram-align">
              {([
                ["left", "diagram.alignLeft"],
                ["centerH", "diagram.alignCenterH"],
                ["top", "diagram.alignTop"],
                ["middleV", "diagram.alignMiddleV"],
              ] as const).map(([dir, key]) => (
                <button
                  key={dir}
                  type="button"
                  data-testid={`diagram-align-${dir}`}
                  onClick={() => editor?.alignObjects(dir)}
                  className="min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium text-slate-700 transition hover:border-primary/50"
                >
                  {t(key)}
                </button>
              ))}
              <button
                type="button"
                data-testid="diagram-space-h"
                onClick={() => editor?.distributeObjects("h")}
                className="min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium text-slate-700 transition hover:border-primary/50"
              >
                {t("diagram.spaceH")}
              </button>
              <button
                type="button"
                data-testid="diagram-space-v"
                onClick={() => editor?.distributeObjects("v")}
                className="min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium text-slate-700 transition hover:border-primary/50"
              >
                {t("diagram.spaceV")}
              </button>
            </div>

            {/* Sistema il diagramma: la disposizione la decidono le frecce,
                non la mano. Con meno di due caselle collegate non c'è ordine
                da dedurre, e lo diciamo invece di non fare nulla. */}
            <button
              type="button"
              data-testid="diagram-auto-layout"
              onClick={() => {
                setMessage(null);
                if (!canvas) return;
                const moved = autoLayoutDiagram(canvas);
                setMessage(
                  moved > 0
                    ? t("diagram.autoLayoutDone", { n: moved })
                    : t("diagram.autoLayoutEmpty"),
                );
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-[14px] font-medium text-slate-700 transition hover:border-primary/50 hover:text-primary"
            >
              <Waypoints className="size-4" aria-hidden />
              {t("diagram.autoLayout")}
            </button>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              {t("diagram.autoLayoutHint")}
            </p>

            <button
              type="button"
              data-testid="diagram-refresh"
              onClick={() => {
                if (canvas) refreshConnectors(canvas);
              }}
              className="mt-2 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13.5px] font-medium text-slate-700 transition hover:border-primary/50"
            >
              <Waypoints className="size-4" aria-hidden />
              {t("diagram.tidy")}
            </button>
          </section>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
