"use client";

import { type MouseEvent, useCallback, useEffect, useState } from "react";
import { Search, Star } from "lucide-react";

import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { fonts } from "@/features/editor/catalogs/fonts";
import {
  leggiFontMiei,
  registraFontMiei,
  type FontMio,
} from "@/features/editor/components/upload-font-panel";
import { UploadFontPanel } from "@/features/editor/components/upload-font-panel";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FontSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

// Preferiti + Recenti (Marco 23/7): persistiti in localStorage. I preferiti li
// aggiungi con la stellina; i recenti si popolano quando applichi un font.
const FAV_KEY = "imm-font-favorites";
const RECENT_KEY = "imm-font-recents";
const RECENT_MAX = 6;

const readList = (key: string): string[] => {
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export const FontSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FontSidebarProps) => {
  const { t } = useI18n();
  const value = editor?.getActiveFontFamily();
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);
  // ── VOCE 170/138-140: i font CARICATI dall'utente («Miei font») ──
  const [miei, setMiei] = useState<FontMio[]>([]);

  // VOCE 267/138-140: i MIEI font si registrano nel documento (FontFace) al
  // mount, così un testo riaperto con un font caricato si vede col font vero.
  useEffect(() => {
    void registraFontMiei().then(setMiei);
  }, []);
  useEffect(() => {
    setFavorites(readList(FAV_KEY));
    setRecents(readList(RECENT_KEY));
  }, []);

  const onClose = () => onChangeActiveTool("select");

  const norm = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const q = norm(query.trim());
  const visibleFonts = q ? fonts.filter((f) => norm(f).includes(q)) : fonts;

  const pick = useCallback(
    (font: string) => {
      editor?.changeFontFamily(font);
      setRecents((prev) => {
        const next = [font, ...prev.filter((f) => f !== font)].slice(0, RECENT_MAX);
        try {
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [editor],
  );

  const toggleFav = useCallback(
    (font: string, e: MouseEvent) => {
      e.stopPropagation();
      setFavorites((prev) => {
        const next = prev.includes(font)
          ? prev.filter((f) => f !== font)
          : [font, ...prev];
        try {
          localStorage.setItem(FAV_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [],
  );

  const row = (font: string, prefix: string) => {
    const isFav = favorites.includes(font);
    return (
      <div key={`${prefix}-${font}`} className="relative">
        <Button
          variant="secondary"
          size="lg"
          className={cn(
            "w-full h-16 justify-start text-left pr-11",
            value === font && "border-2 border-primary",
          )}
          style={{ fontFamily: font, fontSize: "16px", padding: "8px 16px" }}
          onClick={() => pick(font)}
        >
          {font}
        </Button>
        <button
          type="button"
          aria-label={isFav ? t("font.unfavorite") : t("font.favorite")}
          data-testid={`font-fav-${font}`}
          onClick={(e) => toggleFav(font, e)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition hover:bg-foreground/5"
        >
          <Star className={cn("size-4", isFav && "fill-yellow-400 text-yellow-400")} />
        </button>
      </div>
    );
  };

  const label = (text: string, extra?: string) => (
    <p
      className={cn(
        "px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
        extra,
      )}
    >
      {text}
    </p>
  );

  // Preferiti/recenti solo quando NON stai cercando.
  const favFonts = favorites.filter((f) => fonts.includes(f));
  const recentFonts = recents.filter(
    (f) => fonts.includes(f) && !favFonts.includes(f),
  );
  const hasTop = !q && (favFonts.length > 0 || recentFonts.length > 0);

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "font" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("font.title")}
        description={t("font.desc")}
      />
      <div className="p-4 pb-2 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("font.search")}
            aria-label={t("font.search")}
            className="pl-9"
            data-testid="font-search"
          />
        </div>
        {/* Voce 37, TRANCHE 0: la licenza OFL vuole attribuzioni raggiungibili */}
        <a
          href="/font"
          target="_blank"
          rel="noreferrer"
          data-testid="font-licenze-link"
          className="mt-2 mb-1 inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground underline"
        >
          {t("font.licenze")}
        </a>
      </div>
      <ScrollArea>
        <UploadFontPanel
          onAggiunta={(font) => {
            setMiei((prev) => [font, ...prev.filter((x) => x.nome !== font.nome)]);
          }}
        />
        {miei.length > 0 && !q && (
          <div className="p-4 pb-2">
            {label(t("font.miei"), "pt-1")}
            <div className="space-y-1">
              {miei.map((f) => (
                <button
                  key={f.nome}
                  type="button"
                  data-testid={`font-mio-${f.nome}`}
                  onClick={() => pick(f.nome)}
                  className={cn(
                    "w-full rounded-xl border px-3 py-2 text-left text-[15px] transition hover:bg-muted",
                    value === f.nome && "border-2 border-primary",
                  )}
                  style={{ fontFamily: f.nome }}
                >
                  {f.nome}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="p-4 space-y-1 border-b">
          {!q && favFonts.length > 0 && (
            <>
              {label(t("font.favorites"), "pt-1")}
              {favFonts.map((f) => row(f, "fav"))}
            </>
          )}
          {!q && recentFonts.length > 0 && (
            <>
              {label(t("font.recents"), "pt-3")}
              {recentFonts.map((f) => row(f, "recent"))}
            </>
          )}
          {hasTop && label(t("font.all"), "pt-3")}
          {visibleFonts.map((f) => row(f, "all"))}
          {visibleFonts.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("font.noResults")}
            </p>
          )}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
