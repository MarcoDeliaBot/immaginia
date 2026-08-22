"use client";

import { useState } from "react";

import { ActiveTool, Editor, FILL_COLOR } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ColorPicker } from "@/features/editor/components/color-picker";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FillColorSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

// Preset gradienti (coppie collaudate, stile Canva)
const GRADIENT_PRESETS: [string, string][] = [
  ["#7C3AED", "#EC4899"], ["#2563EB", "#06B6D4"], ["#F59E0B", "#EF4444"],
  ["#10B981", "#84CC16"], ["#F472B6", "#FBBF24"], ["#0EA5E9", "#8B5CF6"],
  ["#111827", "#6B7280"], ["#FB7185", "#7C3AED"], ["#22D3EE", "#22C55E"],
  ["#F97316", "#FACC15"], ["#1E3A8A", "#7C3AED"], ["#E11D48", "#111827"],
];

export const FillColorSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FillColorSidebarProps) => {
  const { t } = useI18n();
  const value = editor?.getActiveFillColor() || FILL_COLOR;
  // Gradienti (richiesta Marco 18/7)
  const [gradFrom, setGradFrom] = useState("#7C3AED");
  const [gradTo, setGradTo] = useState("#EC4899");
  const [gradAngle, setGradAngle] = useState(90);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const onChange = (value: string) => {
    editor?.changeFillColor(value);
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "fill" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("fill.title")}
        description={t("fill.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-6">
          <ColorPicker
            value={value}
            onChange={onChange}
            onPickFromCanvas={editor ? () => editor.pickColorFromCanvas() : undefined}
            projectColors={editor?.getProjectColors()}
          />

          {/* ── GRADIENTI (per testi, forme, simboli) ── */}
          <div className="space-y-3" data-testid="gradient-section">
            <p className="text-min font-mono uppercase tracking-wider text-muted-foreground">
              {t("fill.gradient")}
            </p>
            <div className="grid grid-cols-6 gap-2">
              {GRADIENT_PRESETS.map(([a, b2], i) => (
                <button
                  key={i}
                  type="button"
                  data-testid={`gradient-preset-${i}`}
                  aria-label={`${a} ${b2}`}
                  onClick={() => editor?.applyGradientFill([a, b2], gradAngle)}
                  className="aspect-square rounded-md border hover:scale-110 hover:shadow-md transition-transform"
                  style={{ background: `linear-gradient(${gradAngle}deg, ${a}, ${b2})` }}
                />
              ))}
            </div>
            {/* custom due colori + angolo */}
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={gradFrom}
                onChange={(e) => setGradFrom(e.target.value)}
                className="size-9 rounded-md border cursor-pointer p-0.5"
                aria-label="from"
              />
              <input
                type="color"
                value={gradTo}
                onChange={(e) => setGradTo(e.target.value)}
                className="size-9 rounded-md border cursor-pointer p-0.5"
                aria-label="to"
              />
              <div
                className="flex-1 h-9 rounded-md border"
                style={{ background: `linear-gradient(${gradAngle}deg, ${gradFrom}, ${gradTo})` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-14">
                {t("fill.gradient.angle")}
              </span>
              <input
                type="range"
                min={0}
                max={360}
                step={15}
                value={gradAngle}
                onChange={(e) => setGradAngle(Number(e.target.value))}
                className="flex-1 accent-[hsl(var(--primary))]"
                data-testid="gradient-angle"
              />
              <span className="text-xs tabular-nums w-9 text-right">{gradAngle}°</span>
            </div>
            <button
              type="button"
              data-testid="gradient-apply"
              onClick={() => editor?.applyGradientFill([gradFrom, gradTo], gradAngle)}
              className="w-full h-9 rounded-md text-primary-foreground text-sm font-medium grad-magia hover:brightness-105 transition"
            >
              {t("fill.gradient.apply")}
            </button>
            <p className="text-[13px] text-muted-foreground">
              {t("fill.gradient.hint")}
            </p>
          </div>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
