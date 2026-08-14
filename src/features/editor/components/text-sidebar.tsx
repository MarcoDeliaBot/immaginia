"use client";

import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { TEXT_PRESETS } from "@/features/editor/utils/text-presets";
import { FONT_PAIRINGS } from "@/features/editor/utils/font-pairings";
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
  const addPairing = (id: string) => {
    editor?.addTextPairing(id, {
      heading: t("text.heading"),
      body: t("text.body"),
    });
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

        {/* Coppie curate #138: due testi veri, indipendenti e modificabili. */}
        <div className="px-4 pt-4 pb-1">
          <p className="text-[14px] font-semibold text-slate-800">
            {t("font.title")} × {t("text.styles")}
          </p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {t("text.styles.desc")}
          </p>
        </div>
        <div
          data-testid="font-pairings"
          className="grid grid-cols-2 gap-2 px-4 pt-2 pb-4"
        >
          {FONT_PAIRINGS.map((pairing) => (
            <button
              key={pairing.id}
              type="button"
              data-testid={`font-pairing-${pairing.id}`}
              onClick={() => addPairing(pairing.id)}
              className="group relative min-h-[106px] overflow-hidden rounded-2xl border bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
            >
              <span
                className="absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: pairing.accent }}
                aria-hidden="true"
              />
              <span
                className="block truncate pt-1 text-[19px] leading-tight"
                style={{
                  color: pairing.titleColor,
                  fontFamily: pairing.titleFont,
                  fontWeight: pairing.titleWeight,
                  textAlign: pairing.align,
                }}
              >
                {t("text.heading")}
              </span>
              <span
                className="mt-1 block truncate text-[12px]"
                style={{
                  color: pairing.bodyColor,
                  fontFamily: pairing.bodyFont,
                  fontWeight: pairing.bodyWeight,
                  textAlign: pairing.align,
                }}
              >
                {t("text.body")}
              </span>
              <span className="mt-2 block truncate text-[10px] text-slate-400">
                {pairing.titleFont} + {pairing.bodyFont}
              </span>
            </button>
          ))}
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
