import { useEffect, useState } from "react";
import { Grid3x3, Magnet, Minimize, Ruler, ZoomIn, ZoomOut } from "lucide-react";

import { Editor } from "@/features/editor/types";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";

interface FooterProps {
  editor: Editor | undefined;
};

export const Footer = ({ editor }: FooterProps) => {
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
    <footer className="h-[52px] border-t bg-white w-full flex items-center overflow-x-auto z-[49] p-2 gap-x-1 shrink-0 px-4 flex-row-reverse">
      <Hint label="Reset" side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.autoZoom()}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <Minimize className="size-4" />
        </Button>
      </Hint>
      <Hint label="Zoom in" side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.zoomIn()}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <ZoomIn className="size-4" />
        </Button>
      </Hint>
      <Hint label="Zoom out" side="top" sideOffset={10}>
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

      <Hint label={rulers ? "Nascondi righelli" : "Mostra righelli"} side="top" sideOffset={10}>
        <Button
          onClick={() => editor?.setRulersVisible(!rulers)}
          size="icon"
          variant="ghost"
          className={cn("h-full", rulers && "bg-primary/10 text-primary")}
        >
          <Ruler className="size-4" />
        </Button>
      </Hint>
      <Hint label={gridOn ? "Nascondi griglia" : "Mostra griglia (retina)"} side="top" sideOffset={10}>
        <Button
          onClick={toggleGrid}
          size="icon"
          variant="ghost"
          className={cn("h-full", gridOn && "bg-primary/10 text-primary")}
        >
          <Grid3x3 className="size-4" />
        </Button>
      </Hint>
      <Hint
        label={smart ? "Calamita attiva (Ctrl per sospendere)" : "Calamita spenta"}
        side="top"
        sideOffset={10}
      >
        <Button
          onClick={() => editor?.setSmartGuides(!smart)}
          size="icon"
          variant="ghost"
          className={cn("h-full", smart && "bg-primary/10 text-primary")}
        >
          <Magnet className="size-4" />
        </Button>
      </Hint>
    </footer>
  );
};
