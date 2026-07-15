import { useState } from "react";
import { Loader } from "lucide-react";
import type { DotType } from "qr-code-styling";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface QrSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const STYLES: { label: string; type: DotType; color: string }[] = [
  { label: "Classico", type: "square", color: "#1A1533" },
  { label: "Punti", type: "dots", color: "#7C3AED" },
  { label: "Arrotondato", type: "extra-rounded", color: "#C026D3" },
  { label: "Elegante", type: "classy-rounded", color: "#1A1533" },
];

export const QrSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: QrSidebarProps) => {
  const [content, setContent] = useState("https://immaginia.com");
  const [style, setStyle] = useState(0);
  const [loading, setLoading] = useState(false);

  const onGenerate = async () => {
    setLoading(true);
    try {
      // import dinamico: qr-code-styling usa il DOM (solo lato client)
      const QRCodeStyling = (await import("qr-code-styling")).default;
      const s = STYLES[style];
      const qr = new QRCodeStyling({
        width: 600,
        height: 600,
        margin: 24,
        data: content.trim() || "https://immaginia.com",
        dotsOptions: { color: s.color, type: s.type },
        cornersSquareOptions: { color: s.color },
        backgroundOptions: { color: "#ffffff" },
      });
      const blob = await qr.getRawData("png");
      if (blob) {
        const reader = new FileReader();
        reader.onload = () => editor?.addImage(reader.result as string);
        reader.readAsDataURL(blob as Blob);
      }
    } finally {
      setLoading(false);
    }
  };

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "qr" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="QR code"
        description="Crea un QR e aggiungilo al foglio"
      />
      <ScrollArea>
        <div className="p-4 space-y-5">
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              Link o testo
            </label>
            <Input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="https://…"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">Stile</label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((s, i) => (
                <button
                  key={s.label}
                  onClick={() => setStyle(i)}
                  className={cn(
                    "text-sm rounded-lg border px-3 py-2 transition text-left",
                    style === i
                      ? "border-primary bg-primary/5 text-primary font-medium"
                      : "hover:border-primary/40",
                  )}
                >
                  <span
                    className="inline-block size-2.5 rounded-sm mr-2 align-middle"
                    style={{ background: s.color }}
                  />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={onGenerate}
            disabled={loading}
            className="w-full grad-magia text-white hover:brightness-105"
          >
            {loading ? (
              <Loader className="size-4 animate-spin" />
            ) : (
              "Aggiungi il QR al foglio"
            )}
          </Button>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
