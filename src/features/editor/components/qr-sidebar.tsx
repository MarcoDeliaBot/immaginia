import { useRef, useState } from "react";
import { ImagePlus, Loader, X } from "lucide-react";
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
  const [logo, setLogo] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const onPickLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permette di ricaricare lo stesso file una seconda volta
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setLogo(reader.result as string);
    reader.readAsDataURL(file);
  };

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
        // Con un logo sopra serve la correzione d'errore più alta ("H", ~30%
        // dei moduli recuperabili): senza, coprire il centro col logo può
        // rendere il codice illeggibile agli scanner.
        ...(logo && {
          image: logo,
          qrOptions: { errorCorrectionLevel: "H" as const },
          imageOptions: { hideBackgroundDots: true, imageSize: 0.35, margin: 6 },
        }),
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

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              Logo al centro (opzionale)
            </label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPickLogo}
            />
            {logo ? (
              <div className="flex items-center gap-3 rounded-lg border p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo}
                  alt="Logo"
                  className="size-10 rounded object-contain bg-muted"
                />
                <span className="text-xs text-muted-foreground flex-1">
                  Il logo apparirà al centro del QR
                </span>
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  aria-label="Rimuovi logo"
                  className="size-7 grid place-items-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary transition"
              >
                <ImagePlus className="size-4" />
                Carica un&apos;immagine
              </button>
            )}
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
