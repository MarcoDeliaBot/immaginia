"use client";

import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { TEXT_PRESETS } from "@/features/editor/utils/text-presets";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

interface TextSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const TextSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TextSidebarProps) => {
  const { t } = useI18n();

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Bug 2 (Marco 23/7): su MOBILE, dopo aver scelto una scritta il pannello si
  // chiude da solo e torni alla schermata principale (vedi il testo aggiunto e
  // lo posizioni). Su desktop il pannello resta aperto per aggiungere più testi.
  const afterAdd = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches
    ) {
      onChangeActiveTool("select");
    }
  };
  const addText = (label: string, opts?: Record<string, unknown>) => {
    editor?.addText(label, opts as any);
    afterAdd();
  };
  const addPreset = (id: string) => {
    editor?.addTextPreset(id);
    afterAdd();
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "text" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("text.title")}
        description={t("text.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-4 border-b">
          <Button
            className="w-full grad-magia text-white hover:brightness-105"
            onClick={() => addText(t("text.textbox"))}
          >
            {t("text.addTextbox")}
          </Button>
          <Button
            className="w-full h-16"
            variant="secondary"
            size="lg"
            onClick={() => addText(t("text.heading"), {
              fontSize: 80,
              fontWeight: 700,
            })}
          >
            <span className="text-3xl font-bold">
              {t("text.addHeading")}
            </span>
          </Button>
          <Button
            className="w-full h-16"
            variant="secondary"
            size="lg"
            onClick={() => addText(t("text.subheading"), {
              fontSize: 44,
              fontWeight: 600,
            })}
          >
            <span className="text-xl font-semibold">
              {t("text.addSubheading")}
            </span>
          </Button>
          <Button
            className="w-full h-16"
            variant="secondary"
            size="lg"
            onClick={() => addText(t("text.body"), {
              fontSize: 32,
            })}
          >
            {t("text.addBody")}
          </Button>
        </div>

        {/* ── Stili pronti (#77, parità LidoJS) ── */}
        <div className="px-4 pt-4 pb-1">
          <p className="text-[13.5px] font-mono uppercase tracking-wider text-muted-foreground">
            {t("text.styles")}
          </p>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            {t("text.styles.desc")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 p-4 pt-2 pb-8">
          {TEXT_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => addPreset(p.id)}
              data-testid={`text-preset-${p.id}`}
              className="min-h-[72px] border rounded-md px-2 py-3 hover:border-primary/60 hover:bg-primary/5 transition grid place-items-center overflow-hidden"
            >
              <span style={p.previewCss} className="whitespace-nowrap leading-none">
                {p.text}
              </span>
            </button>
          ))}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
