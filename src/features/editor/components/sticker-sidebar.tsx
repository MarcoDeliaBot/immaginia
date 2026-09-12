"use client";

import { enAnimate } from "@/lib/i18n/en-animate";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enAnimate);

import { useEffect, useMemo, useState } from "react";
import { Search, X, Loader, Star, ZapOff } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import {
  ELENCO_LICENZE_STICKER,
  STICKERS,
  STICKER_CATEGORIES,
  StickerCategory,
} from "@/features/editor/data/stickers";
import {
  ADESIVI_ANIMATI,
  adesiviConProvenienza,
  EXPORT_CON_MOVIMENTO,
  EXPORT_FERMI,
  type AdesivoAnimatoPreset,
} from "@/features/editor/data/adesivi-animati";
import {
  alternaPreferito,
  aggiungiRecente,
  leggiPreferiti,
  leggiRecenti,
  leggiVelocita,
  presetEffettivo,
  scriviVelocita,
  VELOCITA,
  type Velocita,
} from "@/features/editor/utils/sticker-preferiti";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

// ─────────────────────────────────────────────────────────────────────────────
// Sticker/illustrazioni (#69): 101 illustrazioni vettoriali multicolore
// (licenza MIT, vedi public/stickers/LICENSE.md), ricercabili in italiano e
// filtrabili per categoria — stesso spirito della libreria Icone (#63), ma
// per pezzi decorativi più ricchi (scene, oggetti, personaggi) invece di
// icone a un colore solo.
//
// ADESIVI ANIMATI (#140): collezione con provenienza e preset di movimento.
// Riusa SVG MIT esistenti — nessun asset esterno.
//
// TERZA TRANCHE (#140): preferiti e recenti (schema di font-sidebar), scelta
// di velocità per i preset e «riduci movimento» del sistema rispettato con
// fallback statico — la regola sta in utils/sticker-preferiti.ts ed è provata
// lì; questo file la usa, non la ripete.
// ─────────────────────────────────────────────────────────────────────────────

type StickerId = string;

// Il preset vale per FILE, non per riga del catalogo: lo stesso SVG animato
// scelto dai preferiti o dai recenti (dove compare anche come sticker fermo)
// deve nascere con lo stesso movimento.
const PRESET_PER_FILE = new Map<string, AdesivoAnimatoPreset>(
  ADESIVI_ANIMATI.map((a) => [a.file, a.preset]),
);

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
  const [favorites, setFavorites] = useState<StickerId[]>([]);
  const [recents, setRecents] = useState<StickerId[]>([]);
  const [speed, setSpeed] = useState<Velocita>(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Il localStorage esiste solo nel browser: le liste si leggono al montaggio,
  // come in font-sidebar — la prima pittura resta la vuota, senza lampi.
  useEffect(() => {
    setFavorites(leggiPreferiti());
    setRecents(leggiRecenti());
    setSpeed(leggiVelocita());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = () => setReducedMotion(mq.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    // Categoria "Animati": solo la collezione con provenienza e preset (#140).
    if (category === "animati") {
      return adesiviConProvenienza(ADESIVI_ANIMATI).filter((s) => {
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
  }, [category, search]);

  const allStickers = category === "animati" ? adesiviConProvenienza(ADESIVI_ANIMATI) : STICKERS;

  const favIds = new Set(favorites);
  const isFav = (id: StickerId) => favIds.has(id);

  // Home: preferiti → recenti → il resto. I recenti cadono se il file non è
  // più nel catalogo (niente tessere morte).
  const recentIds = recents.filter((id) => allStickers.some((s) => s.file === id));
  const favStickers = allStickers.filter((s) => favIds.has(s.file));
  const recentStickers = allStickers.filter((s) => recentIds.includes(s.file));
  const otherStickers = filtered.filter(
    (s) => !favIds.has(s.file) && !recentIds.includes(s.file)
  );
  const hasTop = !search && (favStickers.length > 0 || recentStickers.length > 0);

  const onAdd = async (file: string) => {
    if (addingFile) return;
    setAddingFile(file);
    setRecents(aggiungiRecente(file));
    try {
      const res = await fetch(`/stickers/${file}`);
      const svg = await res.text();
      // Gli adesivi animati nascono con il preset del documento (#140), già
      // diviso per la velocità scelta e muto se «riduci movimento» è attivo.
      const anim = presetEffettivo(PRESET_PER_FILE.get(file), speed, reducedMotion);
      // VOCE 140, tranche 5 (253): se l'adesivo ha un sotto-gruppo curato,
      // l'animazione va a LUI, non a tutto l'adesivo.
      const gruppo = ADESIVI_ANIMATI.find((a) => a.file === file)?.gruppoAnimato;
      editor?.addSvg(svg, anim ? { animation: { ...anim, gruppo } } : undefined);
    } catch {
      // rete/file non disponibile: nessun crash, l'utente può riprovare
    } finally {
      setAddingFile(null);
    }
  };

  const onToggleFav = (file: string) => {
    setFavorites(alternaPreferito(file));
  };

  const StickerButton = ({
    s,
    kind,
  }: {
    s: (typeof allStickers)[0];
    kind: "fav" | "recent" | "normal";
  }) => {
    const preset = "preset" in s ? s.preset : undefined;
    const isAnim = !!preset;
    const isAdding = addingFile === s.file;
    const isFavNow = isFav(s.file);

    return (
      <div className="relative">
        <button
          type="button"
          title={s.label}
          data-testid={`sticker-add-${s.file}`}
          onClick={() => onAdd(s.file)}
          disabled={addingFile !== null}
          className={cn(
            "relative aspect-square border rounded-lg p-2 hover:border-primary/60 hover:bg-primary/5 transition flex items-center justify-center disabled:opacity-60",
            kind === "fav" && "ring-2 ring-primary/30",
          )}
        >
          {isAdding ? (
            <Loader className="size-5 animate-spin text-marchio-testo" />
          ) : (
            // Gli adesivi sono file statici di /public e spesso ANIMATI:
            // next/image li ri-encoderebbe e fermerebbe il movimento.
// eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/stickers/${s.file}`}
              alt={s.label}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          )}
          {isAnim && !reducedMotion && (
            <span
              className="absolute bottom-1 right-1 rounded bg-primary px-1 text-[10px] leading-4 text-primary-foreground"
              title={`${t(`animate.loop.${preset.loop}` as "animate.loop.nessuno")} · ${t("stickers.speed")} ${speed}×`}
            >
              ▶ {speed}×
            </span>
          )}
          {isAnim && reducedMotion && (
            <span
              className="absolute bottom-1 right-1 rounded bg-muted px-1 text-[10px] leading-4 text-muted-foreground"
              title={t("stickers.reducedMotion")}
              data-testid="sticker-motion-paused"
            >
              <ZapOff className="size-3" />
            </span>
          )}
        </button>
        <button
          type="button"
          aria-label={isFavNow ? t("stickers.removeFavorite") : t("stickers.addFavorite")}
          data-testid={`sticker-fav-${s.file}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav(s.file);
          }}
          className="absolute top-1 right-1 rounded p-0.5 text-muted-foreground transition hover:bg-foreground/5"
        >
          <Star className={cn("size-3.5", isFavNow && "fill-yellow-400 text-yellow-400")} />
        </button>
      </div>
    );
  };

  const sectionLabel = (text: string) => (
    <div className="px-4 pt-2 pb-1">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {text}
      </p>
    </div>
  );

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
      <div className="px-4 pt-4 space-y-3 border-b pb-3">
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
        {/* Voce 63: la provenienza NON resta nei dati — l'utente la vede
            qui, come per le icone (icon-library-licenses). */}
        <p
          data-testid="sticker-library-licenses"
          role="note"
          className="text-[11px] leading-4 text-muted-foreground"
        >
          {t("stickers.licenze", { dettagli: ELENCO_LICENZE_STICKER })}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {STICKER_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              data-testid={`sticker-cat-${c.value}`}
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
        {/* Velocità dei preset + stato di «riduci movimento» (#140) */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t("stickers.speed")}</span>
          <select
            value={speed}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setSpeed(v as Velocita);
              scriviVelocita(v as Velocita);
            }}
            className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[13px]"
            aria-label={t("stickers.speed")}
            data-testid="sticker-speed"
          >
            {VELOCITA.map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
          {reducedMotion && (
            <span
              className="flex items-center gap-1 text-orange-500"
              title={t("stickers.reducedMotion")}
              data-testid="sticker-reduced-motion"
            >
              <ZapOff className="size-3" />
              <span>{t("stickers.reducedMotion")}</span>
            </span>
          )}
        </div>
        {/* ── VOCE 140 (quarta tranche, incarico 208): la matrice export SI
            VEDE prima di scegliere: le liste sono costruite dalle costanti,
            non scritte a mano. Solo nella categoria Animati. ── */}
        {category === "animati" && (
          <p
            role="note"
            data-testid="sticker-matrice-export"
            className="text-[11px] leading-4 text-muted-foreground"
          >
            {t("stickers.matriceExport", {
              movimento: [...EXPORT_CON_MOVIMENTO]
                .map((e) => e.toUpperCase())
                .join(", "),
              fermo: EXPORT_FERMI.map((e) => e.toUpperCase()).join(", "),
            })}
          </p>
        )}
      </div>
      <ScrollArea>
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {t("stickers.none", { query: search })}
            </p>
          </div>
        ) : hasTop ? (
          <>
            {favStickers.length > 0 && (
              <>
                {sectionLabel(t("stickers.favorites"))}
                <div className="grid grid-cols-3 gap-2 px-4 pb-3" data-testid="sticker-favorites">
                  {favStickers.map((s) => (
                    <StickerButton key={s.file} s={s} kind="fav" />
                  ))}
                </div>
              </>
            )}
            {recentStickers.length > 0 && (
              <>
                {sectionLabel(t("stickers.recents"))}
                <div className="grid grid-cols-3 gap-2 px-4 pb-3" data-testid="sticker-recents">
                  {recentStickers.map((s) => (
                    <StickerButton key={s.file} s={s} kind="recent" />
                  ))}
                </div>
              </>
            )}
            {otherStickers.length > 0 && (
              <>
                {sectionLabel(t("stickers.all"))}
                <div className="grid grid-cols-3 gap-2 px-4 pb-3" data-testid="sticker-grid">
                  {otherStickers.map((s) => (
                    <StickerButton key={s.file} s={s} kind="normal" />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="grid grid-cols-3 gap-2 p-4" data-testid="sticker-grid">
            {filtered.map((s) => (
              <StickerButton key={s.file} s={s} kind="normal" />
            ))}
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
