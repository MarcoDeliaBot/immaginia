"use client";

import { useMemo, useState } from "react";
import { Search, X, Loader } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import {
  STICKERS,
  STICKER_CATEGORIES,
  StickerCategory,
} from "@/features/editor/data/stickers";
import {
  ADESIVI_ANIMATI,
  type AdesivoAnimatoPreset,
} from "@/features/editor/data/adesivi-animati";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

// ─────────────────────────────────────────────────────────────────────────────
// Sticker/illustrazioni (#69): 101 illustrazioni vettoriali multicolore
// (licenza MIT, vedi public/stickers/LICENSE.md), ricercabili in italiano e
// filtrabili per categoria — stesso spirito della libreria Icone (#63), ma
// per pezzi decorativi più ricchi (scene, oggetti, personaggi) invece di
// icone a un colore solo.
// ─────────────────────────────────────────────────────────────────────────────

interface StickerSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const StickerSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: StickerSidebarProps) => {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<StickerCategory | "tutti">("tutti");
  const [addingFile, setAddingFile] = useState<string | null>(null);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    // Categoria "Animati": solo la collezione con provenienza e preset (#140).
    if (category === "animati") {
      return ADESIVI_ANIMATI.filter((s) => {
        if (!q) return true;
        return (
          s.label.toLowerCase().includes(q) ||
          s.keywords.some((k) => k.toLowerCase().includes(q))
        );
      });
    }

    return STICKERS.filter((s) => {
      if (category !== "tutti" && s.category !== category) return false;
      if (!q) return true;
      return (
        s.label.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [search, category]);

  // Gli sticker restano file statici in public/ (leggeri, cacheable dal
  // browser) — solo quando l'utente ne sceglie uno si legge il markup SVG
  // per passarlo a editor.addSvg, che lo aggiunge come oggetto vero e
  // colorabile sul foglio (stesso motore delle Icone, #63).
  const onAdd = async (file: string, preset?: AdesivoAnimatoPreset) => {
    if (addingFile) return;
    setAddingFile(file);
    try {
      const res = await fetch(`/stickers/${file}`);
      const svg = await res.text();
      // Gli adesivi animati nascono con il preset del documento (#140):
      // loop + durata, tutto reversibile e persistito nel modello temporale.
      editor?.addSvg(svg, preset ? { animation: { loop: preset.loop, duration: preset.duration } } : undefined);
    } catch {
      // rete/file non disponibile: nessun crash, l'utente può riprovare
    } finally {
      setAddingFile(null);
    }
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "stickers" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("stickers.title")}
        description={t("stickers.desc")}
      />
      <div className="px-4 pt-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("stickers.search.placeholder")}
            className="pl-8 pr-8 h-9 text-sm"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={t("images.search.clear")}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STICKER_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={cn(
                "text-[13px] rounded-full border px-2.5 py-1 transition",
                category === c.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {t(`stickers.cat.${c.value}` as Parameters<typeof t>[0])}
            </button>
          ))}
        </div>
      </div>
      <ScrollArea>
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {t("stickers.none", { query: search })}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 p-4">
            {filtered.map((s) => {
              const preset = "preset" in s ? s.preset : undefined;
              return (
                <button
                  key={s.file}
                  type="button"
                  title={s.label}
                  onClick={() => onAdd(s.file, preset)}
                  disabled={addingFile !== null}
                  className="relative aspect-square border rounded-lg p-2 hover:border-primary/60 hover:bg-primary/5 transition flex items-center justify-center disabled:opacity-60"
                >
                  {addingFile === s.file ? (
                    <Loader className="size-5 animate-spin text-marchio-testo" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/stickers/${s.file}`}
                      alt={s.label}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  )}
                  {preset && (
                    <span
                      className="absolute bottom-1 right-1 rounded bg-primary px-1 text-[10px] leading-4 text-primary-foreground"
                      title={`${preset.loop} · ${preset.duration}s`}
                    >
                      ▶ {preset.speed}x
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <p className="px-4 pb-4 text-min text-muted-foreground">
          {t("stickers.count", { count: filtered.length })}
        </p>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
