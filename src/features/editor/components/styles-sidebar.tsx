"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO STILI (idea VistaCreate, Marco 19/7): il colpo d'occhio del
// progetto si cambia A UN CLICK.
// · PALETTE: 14 tavolozze curate. L'applicazione MAPPA PER LUMINANZA i
//   colori già in uso — il fill più chiaro del foglio prende il colore più
//   chiaro della palette e così via: la struttura del design resta, cambia
//   l'abito. I testi ricevono un controllo di contrasto con lo sfondo.
// · COMBINAZIONI FONT: coppie display+corpo curate. I testi più grandi
//   (entro l'80% del massimo) diventano display, gli altri corpo.
// · IN USO: i colori attuali del progetto, come promemoria.
// Tutto passa da object:modified → undo/redo e salvataggio normali.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useState } from "react";
import { Check, Palette as PaletteIcon } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { PaletteSection } from "@/features/editor/components/palette-section";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface StylesSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// 14 palette curate (5 colori: dalla più chiara alla più scura non è
// richiesto — l'ordinamento per luminanza avviene all'applicazione)
const PALETTES: { id: string; colors: string[] }[] = [
  { id: "immaginia", colors: ["#FFFFFF", "#FFB13D", "#C026D3", "#7C3AED", "#1A1533"] },
  { id: "sunset", colors: ["#FFF7ED", "#FDBA74", "#F97316", "#9A3412", "#1C1917"] },
  { id: "ocean", colors: ["#F0F9FF", "#7DD3FC", "#0284C7", "#0C4A6E", "#082F49"] },
  { id: "forest", colors: ["#F7FEE7", "#A3E635", "#4D7C0F", "#233F0B", "#0F172A"] },
  { id: "rose", colors: ["#FDF2F8", "#F9A8D4", "#DB2777", "#831843", "#27123B"] },
  { id: "honey", colors: ["#FFFBEB", "#FCD34D", "#D97706", "#92400E", "#451A03"] },
  { id: "indigo", colors: ["#EEF2FF", "#A5B4FC", "#4F46E5", "#312E81", "#141233"] },
  { id: "teal", colors: ["#F0FDFA", "#5EEAD4", "#0D9488", "#134E4A", "#042F2E"] },
  { id: "coral", colors: ["#FEF2F2", "#FCA5A5", "#DC2626", "#7F1D1D", "#2D0A0A"] },
  { id: "stone", colors: ["#FAFAF9", "#D6D3D1", "#78716C", "#44403C", "#1C1917"] },
  { id: "pop", colors: ["#FAFAFA", "#FACC15", "#3B82F6", "#EF4444", "#18181B"] },
  { id: "night", colors: ["#F8FAFC", "#94A3B8", "#475569", "#1E293B", "#020617"] },
  { id: "candy", colors: ["#FDF4FF", "#F0ABFC", "#D946EF", "#86198F", "#4A044E"] },
  { id: "emerald", colors: ["#ECFDF5", "#6EE7B7", "#059669", "#065F46", "#022C22"] },
];

// coppie display + corpo (solo famiglie già caricate nel programma)
const FONT_PAIRS: [string, string][] = [
  ["Playfair Display", "Inter"],
  ["Montserrat", "Georgia"],
  ["Bebas Neue", "Poppins"],
  ["Abril Fatface", "Inter"],
  ["Oswald", "Georgia"],
  ["DM Serif Text", "Poppins"],
  ["Space Grotesk", "Inter"],
  ["Fraunces", "Poppins"],
  ["Lobster", "Montserrat"],
  ["Caveat", "Inter"],
];

const isTextT = (t?: string) => t === "textbox" || t === "text" || t === "i-text";

const lum = (hex: string): number => {
  const h =
    hex.length === 4
      ? "#" + hex.slice(1).split("").map((c) => c + c).join("")
      : hex;
  const n = parseInt(h.slice(1, 7), 16);
  if (Number.isNaN(n)) return 128;
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
};

export const StylesSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: StylesSidebarProps) => {
  const { t } = useI18n();
  const [appliedPal, setAppliedPal] = useState<string | null>(null);
  const [appliedPair, setAppliedPair] = useState<number | null>(null);
  const [, setTick] = useState(0); // refresh "in uso" dopo un'applicazione

  const onClose = () => onChangeActiveTool("select");

  // colori attualmente in uso sul foglio (fill stringa, senza doppioni)
  const inUse = useMemo(() => {
    void appliedPal;
    const canvas = editor?.canvas;
    if (!canvas) return [];
    const ws = editor?.getWorkspace() as any;
    const set = new Set<string>();
    if (typeof ws?.fill === "string") set.add(ws.fill);
    canvas.getObjects().forEach((o: any) => {
      if (o.name === "clip" || o.name === "guide") return;
      if (typeof o.fill === "string" && o.fill.startsWith("#")) set.add(o.fill);
    });
    return Array.from(set).slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, activeTool, appliedPal, appliedPair]);

  const applyPalette = (pal: { id: string; colors: string[] }) => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const ws = editor?.getWorkspace() as any;
    const sorted = [...pal.colors].sort((a, b) => lum(b) - lum(a)); // chiaro → scuro

    // fill in uso (oggetti veri, non guide/workspace), ordinati per luminanza
    const objs = canvas
      .getObjects()
      .filter((o: any) => o.name !== "clip" && o.name !== "guide");
    const distinct = Array.from(
      new Set(
        objs
          .map((o: any) => (typeof o.fill === "string" && o.fill.startsWith("#") ? o.fill : null))
          .filter(Boolean) as string[],
      ),
    ).sort((a, b) => lum(b) - lum(a));

    // sfondo → il colore più chiaro; i fill esistenti → i restanti, per rango
    if (ws && typeof ws.fill === "string") ws.set({ fill: sorted[0] });
    const rest = sorted.slice(1);
    const map = new Map<string, string>();
    distinct.forEach((c, i) => {
      map.set(c, rest[Math.min(i, rest.length - 1)]);
    });

    const bgLum = lum(sorted[0]);
    objs.forEach((o: any) => {
      if (typeof o.fill !== "string" || !map.has(o.fill)) return;
      let next = map.get(o.fill)!;
      // i testi non devono mai sparire sullo sfondo nuovo
      if (isTextT(o.type) && Math.abs(lum(next) - bgLum) < 60) {
        next = sorted[sorted.length - 1];
        if (Math.abs(lum(next) - bgLum) < 60) next = sorted[1];
      }
      o.set({ fill: next, dirty: true });
    });

    canvas.requestRenderAll();
    canvas.fire("object:modified", {}); // history + salvataggio
    setAppliedPal(pal.id);
    setTick((n) => n + 1);
  };

  const applyFontPair = (pair: [string, string], idx: number) => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const texts = canvas.getObjects().filter((o: any) => isTextT(o.type)) as any[];
    if (!texts.length) return;
    const maxSize = Math.max(...texts.map((tx) => (tx.fontSize ?? 32) * (tx.scaleY || 1)));
    texts.forEach((tx) => {
      const eff = (tx.fontSize ?? 32) * (tx.scaleY || 1);
      const isTitle = texts.length === 1 || eff >= maxSize * 0.8;
      tx.set({ fontFamily: isTitle ? pair[0] : pair[1], dirty: true });
    });
    canvas.requestRenderAll();
    canvas.fire("object:modified", {});
    setAppliedPair(idx);
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "styles" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader title={t("styles.title")} description={t("styles.desc")} />
      <ScrollArea>
        {/* ── colori in uso ── */}
        {inUse.length > 0 && (
          <div className="p-4 pb-2">
            <p className="text-[14px] font-semibold text-slate-700 mb-2">
              {t("styles.inUse")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {inUse.map((c) => (
                <span
                  key={c}
                  title={c}
                  className="size-7 rounded-md border ring-1 ring-black/5"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── palette ── */}
        <div className="p-4 pb-2" data-testid="styles-palettes">
          <p className="text-[14px] font-semibold text-slate-700 mb-2">
            {t("styles.palettes")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                data-palette={pal.id}
                onClick={() => applyPalette(pal)}
                className={cn(
                  "group relative h-12 overflow-hidden rounded-lg border transition hover:border-primary/60",
                  appliedPal === pal.id && "ring-2 ring-primary border-primary",
                )}
              >
                <span className="flex h-full w-full">
                  {pal.colors.map((c) => (
                    <span key={c} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </span>
                {appliedPal === pal.id && (
                  <span className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5">
                    <Check className="size-3.5 text-primary" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── combinazioni di font ── */}
        <div className="p-4" data-testid="styles-fonts">
          <p className="text-[14px] font-semibold text-slate-700 mb-2">
            {t("styles.fonts")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {FONT_PAIRS.map((pair, i) => (
              <button
                key={pair.join("-")}
                type="button"
                data-fontpair={i}
                onClick={() => applyFontPair(pair, i)}
                className={cn(
                  "rounded-lg border p-3 text-left transition hover:border-primary/60 hover:bg-primary/5",
                  appliedPair === i && "ring-2 ring-primary border-primary",
                )}
              >
                <span
                  className="block truncate text-[19px] leading-tight text-slate-800"
                  style={{ fontFamily: pair[0] }}
                >
                  {pair[0]}
                </span>
                <span
                  className="block truncate text-[13.5px] text-muted-foreground"
                  style={{ fontFamily: pair[1] }}
                >
                  {pair[1]}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[13.5px] text-muted-foreground">
            <PaletteIcon className="size-3.5" />
            {t("styles.hint")}
          </p>
        </div>
        {/* Ricolorare tutto il disegno (27/7, C5). Sta qui e non in una voce
            nuova della barra: e' l'aspetto generale del disegno, ed e' qui che
            uno viene a cercarlo. Una voce in piu' per una funzione che si usa
            una volta per progetto sarebbe rumore. */}
        <PaletteSection editor={editor} />
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
