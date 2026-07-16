import Image from "next/image";
import { toast } from "sonner";
import { useState } from "react";
import { AlertTriangle, Loader } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { removeBackground } from "@/lib/remove-bg";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface RemoveBgSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

// GRATIS: lo scontorno gira NEL BROWSER (MODNet, Apache-2.0). Niente server/chiavi.
export const RemoveBgSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: RemoveBgSidebarProps) => {
  const [loading, setLoading] = useState(false);

  const selectedObject = editor?.selectedObjects[0];

  // @ts-ignore
  const imageSrc = selectedObject?._originalElement?.currentSrc;

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const onClick = async () => {
    if (!imageSrc) return;
    setLoading(true);
    try {
      const result = await removeBackground(imageSrc);
      editor?.addImage(result);
    } catch {
      toast.error(
        "Non sono riuscito a rimuovere lo sfondo. Riprova con un'altra immagine.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "remove-bg" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Rimuovi sfondo"
        description="Scontorna il soggetto con l'AI · gratis"
      />
      {!imageSrc && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-6 text-center">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            Seleziona prima un&apos;immagine sul foglio, poi torna qui.
          </p>
        </div>
      )}
      {imageSrc && (
        <ScrollArea>
          <div className="p-4 space-y-4">
            <div
              className={cn(
                "relative aspect-square rounded-md overflow-hidden transition bg-muted",
                loading && "opacity-50",
              )}
            >
              <Image
                src={imageSrc}
                fill
                alt="Immagine"
                className="object-cover"
              />
            </div>
            <Button
              disabled={loading}
              onClick={onClick}
              className="w-full grad-magia text-white hover:brightness-105"
            >
              {loading ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                "Rimuovi sfondo"
              )}
            </Button>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Tutto avviene nel tuo browser: la prima volta scarica il modello
              (pochi secondi), poi è istantaneo. Le tue immagini non lasciano il
              dispositivo.
            </p>
          </div>
        </ScrollArea>
      )}
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
