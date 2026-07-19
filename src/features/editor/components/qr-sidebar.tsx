"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader, X } from "lucide-react";
import type { DotType } from "qr-code-styling";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface QrSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const STYLES: { labelKey: TranslationKey; type: DotType; color: string }[] = [
  { labelKey: "qr.style.classic", type: "square", color: "#1A1533" },
  { labelKey: "qr.style.dots", type: "dots", color: "#7C3AED" },
  { labelKey: "qr.style.rounded", type: "extra-rounded", color: "#C026D3" },
  { labelKey: "qr.style.classy", type: "classy-rounded", color: "#1A1533" },
];

// Cornici grafiche attorno al QR (#78, parità LidoJS)
type QrFrame = "none" | "card" | "badge";

const FRAME_OPTIONS: { value: QrFrame; labelKey: TranslationKey }[] = [
  { value: "none", labelKey: "qr.frame.none" },
  { value: "card", labelKey: "qr.frame.card" },
  { value: "badge", labelKey: "qr.frame.badge" },
];

// Mini-anteprime disegnate in CSS/SVG per i 3 layout
const QrFramePreview = ({ value }: { value: QrFrame }) => {
  if (value === "none") {
    return (
      <svg viewBox="0 0 60 74" className="h-14 mx-auto">
        <rect x="10" y="17" width="40" height="40" rx="3" fill="#1A1533" />
        <rect x="16" y="23" width="28" height="28" rx="2" fill="#fff" />
        <rect x="20" y="27" width="8" height="8" fill="#1A1533" />
        <rect x="32" y="27" width="8" height="8" fill="#1A1533" />
        <rect x="20" y="39" width="8" height="8" fill="#1A1533" />
        <rect x="34" y="41" width="6" height="6" fill="#1A1533" />
      </svg>
    );
  }
  if (value === "card") {
    return (
      <svg viewBox="0 0 60 74" className="h-14 mx-auto">
        <rect x="8" y="4" width="44" height="66" rx="6" fill="#0B0B0F" />
        <rect x="12" y="8" width="36" height="36" rx="3" fill="#fff" />
        <rect x="17" y="13" width="10" height="10" fill="#0B0B0F" />
        <rect x="33" y="13" width="10" height="10" fill="#0B0B0F" />
        <rect x="17" y="29" width="10" height="10" fill="#0B0B0F" />
        <text x="30" y="60" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="sans-serif">SCAN ME</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 60 74" className="h-14 mx-auto">
      <rect x="8" y="4" width="44" height="66" rx="8" fill="#0B0B0F" />
      <rect x="14" y="10" width="32" height="32" rx="2" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="19" y="15" width="8" height="8" fill="#fff" />
      <rect x="33" y="15" width="8" height="8" fill="#fff" />
      <rect x="19" y="29" width="8" height="8" fill="#fff" />
      <path d="M 27 50 L 33 50 L 30 46 Z" fill="#fff" />
      <text x="30" y="62" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="sans-serif">SCAN ME</text>
    </svg>
  );
};

export const QrSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: QrSidebarProps) => {
  const { t } = useI18n();
  const [content, setContent] = useState("https://immaginia.com");
  const [style, setStyle] = useState(0);
  const [frame, setFrame] = useState<QrFrame>("none");
  const [label, setLabel] = useState("SCAN ME");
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
      // Nel badge scuro il QR va in "negativo" (moduli chiari su fondo nero)
      const dark = frame === "badge";
      const qr = new QRCodeStyling({
        width: 600,
        height: 600,
        margin: 24,
        data: content.trim() || "https://immaginia.com",
        dotsOptions: { color: dark ? "#ffffff" : s.color, type: s.type },
        cornersSquareOptions: { color: dark ? "#ffffff" : s.color },
        backgroundOptions: { color: dark ? "#0B0B0F" : "#ffffff" },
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
        reader.onload = () => {
          const dataUrl = reader.result as string;
          if (frame === "none") {
            editor?.addImage(dataUrl);
          } else {
            editor?.addQrComposition({
              qrDataUrl: dataUrl,
              style: frame,
              label: label.trim() || "SCAN ME",
            });
          }
        };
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
        title={t("qr.title")}
        description={t("qr.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-5">
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              {t("qr.content")}
            </label>
            <Input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="https://…"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">{t("qr.style")}</label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((s, i) => (
                <button
                  key={s.labelKey}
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
                  {t(s.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">{t("qr.frame")}</label>
            <div className="grid grid-cols-3 gap-2">
              {FRAME_OPTIONS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFrame(f.value)}
                  data-testid={`qr-frame-${f.value}`}
                  className={cn(
                    "rounded-lg border px-1 py-2 transition",
                    frame === f.value
                      ? "border-primary bg-primary/5"
                      : "hover:border-primary/40",
                  )}
                >
                  <QrFramePreview value={f.value} />
                  <span className="block text-[13.5px] mt-1 text-center text-muted-foreground">
                    {t(f.labelKey)}
                  </span>
                </button>
              ))}
            </div>
            {frame !== "none" && (
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="SCAN ME"
                maxLength={16}
                aria-label={t("qr.frame.label")}
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              {t("qr.logo")}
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
                  {t("qr.logo.hint")}
                </span>
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  aria-label={t("qr.logo.remove")}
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
                {t("qr.logo.upload")}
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
              t("qr.add")
            )}
          </Button>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
