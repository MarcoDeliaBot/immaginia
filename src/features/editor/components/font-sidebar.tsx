"use client";

import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { Search, Star } from "lucide-react";

import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { fonts } from "@/features/editor/catalogs/fonts";
import {
  categoriaDi,
  CATEGORIE_FONT,
  conteggiDaDati,
  DATI_FONT,
  type CategoriaFont,
} from "@/features/editor/catalogs/font-categorie";
import {
  caricaFontFamiglie,
  caricaFontFamily,
  fontCaricato,
} from "@/features/editor/utils/carica-font";
import {
  finestraRighe,
  ALTEZZA_RIGA,
} from "@/features/editor/utils/finestra-font";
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

// ── VOCE 37, TRANCHE 1: la riga carica il SUO font al mount ──
// Mentre il CSS arriva, la riga mostra il font dell'interfaccia
// (font-display:swap sul lato @font-face fa lo stesso lavoro).
const RigaFont = ({
  font,
  selected,
  onPick,
  carica,
}: {
  font: string;
  selected: boolean;
  onPick: (font: string) => void;
  carica: (font: string) => Promise<void>;
}) => {
  const [pronta, setPronta] = useState(() => fontCaricato(font));
  useEffect(() => {
    if (fontCaricato(font)) {
      setPronta(true);
      return;
    }
    let vivo = true;
    void carica(font).then(() => {
      if (vivo) setPronta(true);
    });
    return () => {
      vivo = false;
    };
  }, [font, carica]);
  return (
    <Button
      variant="secondary"
      size="lg"
      data-testid={`font-riga-${font}`}
      className={cn(
        "w-full h-16 justify-start text-left pr-11",
        selected && "border-2 border-primary",
      )}
      style={{ fontFamily: pronta ? font : undefined, fontSize: "16px", padding: "8px 16px" }}
      onClick={() => onPick(font)}
    >
      {font}
    </Button>
  );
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
  // ── VOCE 37, TRANCHE 2: le CATEGORIE tengono la lista orientabile ──
  // Ricerca e categoria si sommano; «tutte» non filtra. La riga di conteggio
  // dice quanti risultati ci sono DAVVERO (la lista è finestra: il DOM ne
  // mostra solo una parte).
  const [cat, setCat] = useState<CategoriaFont | "tutte">("tutte");
  const etichetteCat: Record<CategoriaFont | "tutte", string> = {
    tutte: t("font.cat.tutte"),
    sans: t("font.cat.sans"),
    serif: t("font.cat.serif"),
    display: t("font.cat.display"),
    script: t("font.cat.script"),
    mono: t("font.cat.mono"),
    ricorrenze: t("font.cat.ricorrenze"),
    mondo: t("font.cat.mondo"),
  };
  const conteggi = conteggiDaDati(DATI_FONT);
  const filtra = (f: string) =>
    (cat === "tutte" || categoriaDi(f) === cat) && (!q || norm(f).includes(q));
  const visibleFonts = q || cat !== "tutte" ? fonts.filter(filtra) : fonts;

  // ── VOCE 37, TRANCHE 1: FINESTRAMENTO + CARICAMENTO A RICHIESTA ──
  // La lista intera (155→350 famiglie) disegna solo la finestra visibile;
  // le famiglie delle righe disegnate partono SOLO allora (non tutte insieme
  // all'apertura). Con la ricerca attiva le righe sono poche: niente finestre.
  const [scrollY, setScrollY] = useState(0);
  const [viewportH, setViewportH] = useState(700);
  const vpRef = useRef<HTMLElement | null>(null);
  const agganciaScroll = useCallback((nodo: HTMLDivElement | null) => {
    const vp = nodo?.closest("[data-radix-scroll-area-viewport]") as HTMLElement | null;
    if (!vp) return;
    vpRef.current = vp;
    setViewportH(vp.clientHeight || 700);
    vp.addEventListener("scroll", () => setScrollY(vp.scrollTop), { passive: true });
    setScrollY(vp.scrollTop);
  }, []);
  const usaFinestra = !q;
  const fin = finestraRighe(
    usaFinestra ? visibleFonts.length : 0,
    scrollY,
    viewportH,
  );
  const chiaveVisibili = visibleFonts.join("|");
  useEffect(() => {
    // le famiglie delle righe disegnate (con margine) partono SOLO allora:
    // non tutte insieme all'apertura del pannello.
    const daCaricare = usaFinestra
      ? visibleFonts.slice(fin.inizio, fin.fine)
      : visibleFonts;
    void caricaFontFamiglie(daCaricare);
    // la lista è un dato stabile: la chiave stringa evita re-trigger inutili
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usaFinestra, fin.inizio, fin.fine, chiaveVisibili]);

  const pick = useCallback(
    (font: string) => {
      // il CSS deve essere lì PRIMA che la tela disegni: fabric non si
      // ri-rende da solo quando un font arriva dopo
      void caricaFontFamily(font).then(() => editor?.changeFontFamily(font));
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
        <RigaFont font={font} selected={value === font} onPick={pick} carica={caricaFontFamily} />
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
        {/* Voce 37, TRANCHE 2: le categorie — con 300+ voci la lista resta
            orientabile. Il conteggio sta sull'attributo per la prova e2e. */}
        <div className="flex flex-wrap gap-1 pb-2" data-testid="font-categorie">
          {(["tutte", ...CATEGORIE_FONT] as const).map((c, i) => (
            <button
              key={c}
              type="button"
              data-testid={`font-cat-${c}`}
              data-conteggio={c === "tutte" ? fonts.length : conteggi[i - 1]}
              onClick={() => {
                setCat(c);
                vpRef.current?.scrollTo({ top: 0 });
                setScrollY(0);
              }}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[12px] transition",
                cat === c
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-foreground/5",
              )}
            >
              {etichetteCat[c]}
            </button>
          ))}
        </div>
      </div>
      <ScrollArea>
        <div ref={agganciaScroll}>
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
        <div className="p-4 space-y-1 border-b" data-testid="font-lista">
          {(q || cat !== "tutte") && (
            <p
              className="pt-1 text-[12px] text-muted-foreground"
              data-testid="font-conteggio"
            >
              {t("font.conteggio", { n: visibleFonts.length })}
            </p>
          )}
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
          {/* VOCE 37: la lista intera è FINESTRATA — spaziatori tengono
              l'altezza, le righe fuori viewport non esistono nel DOM */}
          {usaFinestra ? (
            <>
              <div style={{ height: fin.padSu }} />
              {visibleFonts.slice(fin.inizio, fin.fine).map((f) => row(f, "all"))}
              <div style={{ height: fin.padGiu }} />
            </>
          ) : (
            visibleFonts.map((f) => row(f, "all"))
          )}
          {visibleFonts.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("font.noResults")}
            </p>
          )}
        </div>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
