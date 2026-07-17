"use client";

import { ActiveTool, Editor } from "@/features/editor/types";
import {
  DECOR_CATALOG,
  DECOR_CATEGORIES,
  DecorCategory,
  DecorDef,
} from "@/features/editor/utils/decor";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n, TranslationKey } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DecorSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// Anteprima: stessa geometria dell'oggetto che finirà sul foglio
const DecorPreview = ({ def }: { def: DecorDef }) => (
  <svg
    viewBox={`-6 -6 ${def.w + 12} ${def.h + 12}`}
    className="h-full w-full"
    preserveAspectRatio="xMidYMid meet"
  >
    {def.paths.map((p, i) => (
      <path key={i} d={p.d} fill={p.fill ?? def.defaultFill} />
    ))}
  </svg>
);

export const DecorSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: DecorSidebarProps) => {
  const { t } = useI18n();
  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "decor" ? "visible" : "hidden",
      )}
      data-testid="decor-sidebar"
    >
      <ToolSidebarHeader
        title={t("decor.title")}
        description={t("decor.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-5">
          {DECOR_CATEGORIES.map((cat: DecorCategory) => (
            <div key={cat}>
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                {t(`decor.cat.${cat}` as TranslationKey)}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DECOR_CATALOG.filter((d) => d.category === cat).map((def) => (
                  <button
                    key={def.id}
                    type="button"
                    aria-label={def.id}
                    data-decor-id={def.id}
                    onClick={() => editor?.addDecorElement(def.id)}
                    className="aspect-square rounded-md border bg-white hover:bg-slate-50 hover:border-primary/40 transition p-2"
                  >
                    <DecorPreview def={def} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
