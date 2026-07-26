"use client";

// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE — pannello (26/7, punto 4 della coda).
//
// Si sceglie un punto da cui prendere, poi si dipinge altrove: sotto il
// pennello compaiono i pixel presi da lì. Serve a togliere un lampione da una
// foto, allungare un muro, coprire una data su un manifesto.
//
// ── LA SCELTA DI INTERFACCIA CHE CONTA ──
// In Photoshop la sorgente si prende con **Alt+clic**, e ogni anno migliaia di
// persone non riescono a usare il timbro perché nessuno gliel'ha detto. Qui
// c'è un **pulsante**: si preme «Prendi da qui», si clicca, e il pulsante
// diventa «Sorgente presa». Alt+clic funziona lo stesso per chi lo conosce,
// ma non è l'unico modo — una scorciatoia che non si può scoprire è una
// funzione che per metà delle persone non esiste.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react";
import type { fabric } from "fabric";
import { Crosshair, Stamp } from "lucide-react";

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

export const CloneStampSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const [radius, setRadius] = useState(24);
  const [hardness, setHardness] = useState(60);
  const [flow, setFlow] = useState(80);
  const [picking, setPicking] = useState(false);
  const [hasAnchor, setHasAnchor] = useState(false);
  const [nota, setNota] = useState<string | null>(null);
  const { t } = useI18n();
  // In un ref e non in uno stato: durante il tratto arrivano decine di eventi
  // al secondo, e un re-render per ognuno sarebbe uno spreco visibile.
  const painting = useRef(false);
  const attivo = activeTool === "clone-stamp";

  const onDown = useCallback(
    (event: fabric.IEvent) => {
      if (!editor) return;
      const point = editor.canvas.getPointer(event.e as MouseEvent);
      const alt = (event.e as MouseEvent).altKey;

      if (picking || alt) {
        const preso = editor.setStampAnchor(point);
        setPicking(false);
        setHasAnchor(preso);
        setNota(t(preso ? "stamp.ready" : "wand.outside"));
        return;
      }

      if (!editor.hasStampAnchor()) {
        setNota(t("stamp.pickFirst"));
        return;
      }
      if (!editor.beginStamp(point)) {
        setNota(t("wand.foreign"));
        return;
      }
      painting.current = true;
      setNota(null);
    },
    [editor, picking, t],
  );

  const onMove = useCallback(
    (event: fabric.IEvent) => {
      if (!editor || !painting.current) return;
      editor.moveStamp({
        point: editor.canvas.getPointer(event.e as MouseEvent),
        radius,
        hardness: hardness / 100,
        flow: flow / 100,
      });
    },
    [editor, radius, hardness, flow],
  );

  const onUp = useCallback(() => {
    if (!editor || !painting.current) return;
    painting.current = false;
    editor.endStamp();
  }, [editor]);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas || !attivo) return;
    // Senza questa riga il timbro è inutilizzabile: toccare l'immagine la
    // trascina invece di dipingerci sopra (segnalato da Marco il 26/7).
    editor?.setPixelToolActive(true);
    canvas.on("mouse:down", onDown);
    canvas.on("mouse:move", onMove);
    canvas.on("mouse:up", onUp);
    return () => {
      editor?.setPixelToolActive(false);
      canvas.off("mouse:down", onDown);
      canvas.off("mouse:move", onMove);
      canvas.off("mouse:up", onUp);
      // Un tratto interrotto dalla chiusura del pannello va comunque chiuso,
      // o resterebbe a metà: dipinto in memoria e mai scritto sull'immagine.
      if (painting.current) {
        painting.current = false;
        editor?.endStamp();
      }
    };
  }, [editor, attivo, onDown, onMove, onUp]);

  return (
    <aside
      data-testid="clone-stamp-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-white",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("stamp.title")}
        description={t("stamp.desc")}
      />

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <button
          type="button"
          data-testid="stamp-pick"
          onClick={() => {
            setPicking(true);
            setNota(t("stamp.pickNow"));
          }}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition",
            picking
              ? "border-primary bg-primary/10"
              : hasAnchor
                ? "border-emerald-300 bg-emerald-50"
                : "border-slate-200 hover:bg-slate-50",
          )}
        >
          <Crosshair
            className={cn("size-5", hasAnchor ? "text-emerald-600" : "text-primary")}
            aria-hidden="true"
          />
          <span>
            <span className="block text-[15px] font-medium">
              {t(picking ? "stamp.picking" : hasAnchor ? "stamp.picked" : "stamp.pick")}
            </span>
            <span className="text-[13px] leading-5 text-slate-500">
              {t("stamp.alt")}
            </span>
          </span>
        </button>

        <SliderField
          label={t("stamp.size")}
          value={radius}
          min={2}
          max={120}
          suffix=" px"
          testid="stamp-radius"
          onChange={setRadius}
        />
        <SliderField
          label={t("stamp.hardness")}
          value={hardness}
          min={0}
          max={100}
          suffix="%"
          testid="stamp-hardness"
          onChange={setHardness}
        />
        <p className="-mt-3 text-[13.5px] leading-6 text-slate-500">
          {t("stamp.hardness.hint")}
        </p>
        <SliderField
          label={t("stamp.flow")}
          value={flow}
          min={10}
          max={100}
          suffix="%"
          testid="stamp-flow"
          onChange={setFlow}
        />
        <p className="-mt-3 text-[13.5px] leading-6 text-slate-500">
          {t("stamp.flow.hint")}
        </p>

        <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[13.5px] leading-6 text-slate-600">
          <Stamp className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          {t("stamp.undo")}
        </p>

        {nota && (
          <p
            data-testid="stamp-notice"
            className="rounded-lg border border-slate-200 px-3 py-2 text-[14px] leading-6 text-slate-700"
          >
            {nota}
          </p>
        )}
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
