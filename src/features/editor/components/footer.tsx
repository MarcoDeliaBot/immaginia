import { useEffect, useState } from "react";
import { Grid3x3, Magnet, Minimize, Ruler, ZoomIn, ZoomOut } from "lucide-react";

import { Editor } from "@/features/editor/types";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";

interface FooterProps {
  editor: Editor | undefined;
};

export const Footer = ({ editor }: FooterProps) => {
  const { t } = useI18n();
  // ri-legge lo stato del motore quando cambia (evento gridguides:changed)
  const [, setTick] = useState(0);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const bump = () => setTick((t) => t + 1);
    (canvas as any).on("gridguides:changed", bump);
    return () => {
      (canvas as any).off("gridguides:changed", bump);
    };
  }, [editor]);

  const rulers = editor?.getRulersVisible() ?? true;
  const smart = editor?.getSmartGuides() ?? true;
  const gridOn = (editor?.getGrid().mode ?? "off") !== "off";

  const toggleGrid = () => {
    if (!editor) return;
    editor.setGrid({ mode: gridOn ? "off" : "squares" });
  };

  return (
    <footer className="z-[49] flex h-12 w-full shrink-0 flex-row-reverse items-center gap-x-1 overflow-x-auto border-t bg-white px-2 py-1 [scrollbar-width:none] [&_button]:size-11 [&::-webkit-scrollbar]:hidden lg:h-[52px] lg:p-2 lg:px-4 lg:[&_button]:h-full lg:[&_button]:w-10 [@media(max-height:500px)]:hidden">
      <Hint label={t("footer.zoomFit")} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.autoZoom()}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <Minimize className="size-4" />
        </Button>
      </Hint>
      <Hint label={t("footer.zoomIn")} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.zoomIn()}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <ZoomIn className="size-4" />
        </Button>
      </Hint>
      <Hint label={t("footer.zoomOut")} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.zoomOut()}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <ZoomOut className="size-4" />
        </Button>
      </Hint>

      <div className="w-px h-6 bg-border mx-1" />

      <Hint label={t("footer.rulers")} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.setRulersVisible(!rulers)}
          size="icon"
          variant="ghost"
          className={cn("h-full", rulers && "bg-primary/10 text-marchio-testo")}
        >
          <Ruler className="size-4" />
        </Button>
      </Hint>
      <Hint label={t("footer.grid")} side="top" sideOffset={10}>
        <Button
          onClick={toggleGrid}
          size="icon"
          variant="ghost"
          className={cn("h-full", gridOn && "bg-primary/10 text-marchio-testo")}
        >
          <Grid3x3 className="size-4" />
        </Button>
      </Hint>
      <Hint
        label={t("footer.guides")}
        side="top"
        sideOffset={10}
      >
        <Button
          onClick={() => editor?.setSmartGuides(!smart)}
          size="icon"
          variant="ghost"
          className={cn("h-full", smart && "bg-primary/10 text-marchio-testo")}
        >
          <Magnet className="size-4" />
        </Button>
      </Hint>
    </footer>
  );
};
