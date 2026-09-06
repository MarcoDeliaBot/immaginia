"use client";

// Pannello SFONDI ([A5], 22/7) — stile Canva: dai alla pagina un colore, un
// gradiente o una FOTO come sfondo, con un clic. Due schede (Colori / Foto),
// una striscia «Recenti» condivisa e le foto di tendenza da /api/images.
// Riusa i mattoni esistenti: editor.changeBackground (tinta), il nuovo
// editor.setBackgroundGradient (gradiente sul workspace) e
// editor.setBackgroundImage (foto a tutta pagina, dietro a tutto).

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Grid3x3, ImageIcon, Loader, Lock, Palette, Pencil, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { fabric } from "fabric";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ColorPicker } from "@/features/editor/components/color-picker";

import { useGetImages } from "@/features/images/api/use-get-images";
import { useBrandColors } from "@/features/brand/api/use-brand-colors";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { client } from "@/lib/hono";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

// ── VOCE 25 (correzione disegno, 6/9): LE GRIGLIE STAMPABILI SONO SFONDI ──
// Le tre di voce 56 (scripts/genera-griglie.mjs, A4 300 DPI) vivono anche nel
// catalogo template; qui entrano come SFONDI DI PAGINA: il JSON viene
// rasterizzato fuori schermo alla misura del foglio e applicato con
// `setBackgroundImage` — lo stesso meccanismo delle foto: piena pagina,
// niente maniglie, modificabile con «Modifica sfondo».
const GRIGLIE_STAMPABILI = [
  { id: "builtin-griglia-quadretti", file: "griglia-quadretti", nome: "Quadretti 5 mm — A4", svg: "/templates/griglia-quadretti.svg", larghezza: 2480, altezza: 3508 },
  { id: "builtin-griglia-puntinata", file: "griglia-puntinata", nome: "Puntinata 5 mm — A4", svg: "/templates/griglia-puntinata.svg", larghezza: 2480, altezza: 3508 },
  { id: "builtin-griglia-isometrica", file: "griglia-isometrica", nome: "Isometrica 10 mm — A4", svg: "/templates/griglia-isometrica.svg", larghezza: 2480, altezza: 3508 },
] as const;

// Attribuzione richiesta dalle linee guida Unsplash
const UTM = "?utm_source=immaginia&utm_medium=referral";

type StockImage = {
  id: string;
  urls: { small?: string; regular: string; thumb?: string };
  alt_description?: string | null;
  links: { html: string; download_location?: string };
  user: { name: string; links?: { html: string } };
};

// Palette tinta unita, stile Canva (bianco/neutri + colori vivi + pastelli)
const SOLID_COLORS = [
  "#FFFFFF", "#F8FAFC", "#E2E8F0", "#94A3B8", "#475569", "#000000",
  "#FEE2E2", "#FCA5A5", "#EF4444", "#B91C1C", "#7F1D1D", "#451A03",
  "#FFEDD5", "#FDBA74", "#F97316", "#FACC15", "#FEF08A", "#FEF9C3",
  "#DCFCE7", "#86EFAC", "#22C55E", "#0D9488", "#0EA5E9", "#1E3A8A",
  "#EDE9FE", "#C4B5FD", "#8B5CF6", "#7C3AED", "#EC4899", "#F9A8D4",
];

// Preset gradienti (coerenti con quelli del pannello Colore forma)
const GRADIENT_PRESETS: [string, string][] = [
  ["#7C3AED", "#EC4899"], ["#2563EB", "#06B6D4"], ["#F59E0B", "#EF4444"],
  ["#10B981", "#84CC16"], ["#F472B6", "#FBBF24"], ["#0EA5E9", "#8B5CF6"],
  ["#111827", "#6B7280"], ["#FB7185", "#7C3AED"], ["#22D3EE", "#22C55E"],
];

// ── Recenti (localStorage) ────────────────────────────────────────────────
type RecentBg =
  | { kind: "color"; value: string }
  | { kind: "gradient"; colors: [string, string]; angle: number }
  | { kind: "image"; url: string; thumb: string };

const RECENTS_KEY = "immaginia.bg.recents";
const RECENTS_MAX = 10;

const recentId = (r: RecentBg) =>
  r.kind === "color"
    ? `c:${r.value}`
    : r.kind === "gradient"
      ? `g:${r.colors.join(",")}:${r.angle}`
      : `i:${r.url}`;

const readRecents = (): RecentBg[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
    return Array.isArray(raw) ? (raw as RecentBg[]) : [];
  } catch {
    return [];
  }
};

interface BackgroundSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const BackgroundSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: BackgroundSidebarProps) => {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<"colors" | "photos" | "griglie">("colors");
  const coloriBrand = useBrandColors();
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [customColor, setCustomColor] = useState("#FFFFFF");
  const [recents, setRecents] = useState<RecentBg[]>([]);

  // Recenti letti dopo il mount (niente mismatch di idratazione)
  useEffect(() => setRecents(readRecents()), []);

  // VOCE 25: la griglia diventa sfondo di pagina. Il JSON del template viene
  // caricato su un telaio FUORI SCHERMO alla misura del foglio (coprendo,
  // perché una griglia tagliata è sempre meglio di una griglia col buco),
  // rasterizzato e consegnato a `setBackgroundImage`: esattamente la strada
  // delle foto — piena pagina, niente maniglie, un solo undo.
  const [grigliaInCorso, setGrigliaInCorso] = useState<string | null>(null);
  const applicaGriglia = async (griglia: (typeof GRIGLIE_STAMPABILI)[number]) => {
    const foglio = editor?.getWorkspace();
    if (!editor || !foglio || grigliaInCorso) return;
    const larghezza = Math.round(foglio.width ?? 1080);
    const altezza = Math.round(foglio.height ?? 1080);
    setGrigliaInCorso(griglia.id);
    try {
      const modulo = await import(`../data/templates/${griglia.file}.json`);
      const tela = new fabric.StaticCanvas(null, { width: larghezza, height: altezza });
      // voce 95: la reidratazione passa SEMPRE dal confine (carica-neutri
      // strippa i filtri prima di Fabric) — mai dalla primitiva grezza.
      // Import differito: il cancello carica-boundary-deferred vieta l'import
      // statico del confine nei file di prodotto.
      const { caricaNeutri, dipendenzeNeutri } = await import(
        "@/features/editor/utils/carica-neutri"
      );
      await caricaNeutri(tela, (modulo as { default: unknown }).default, dipendenzeNeutri());
      tela.renderAll();
      const scala = Math.max(larghezza / griglia.larghezza, altezza / griglia.altezza);
      tela.getObjects().forEach((o) =>
        o.set({
          left: (o.left ?? 0) * scala,
          top: (o.top ?? 0) * scala,
          scaleX: (o.scaleX ?? 1) * scala,
          scaleY: (o.scaleY ?? 1) * scala,
        }),
      );
      const url = tela.toDataURL({ format: "png", multiplier: 2 });
      tela.dispose();
      editor.setBackgroundImage(url);
    } catch {
      toast.error(t("toast.errorRetry"));
    } finally {
      setGrigliaInCorso(null);
    }
  };

  const pushRecent = (entry: RecentBg) => {
    const id = recentId(entry);
    const next = [entry, ...readRecents().filter((r) => recentId(r) !== id)].slice(
      0,
      RECENTS_MAX,
    );
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
    } catch {}
    setRecents(next);
  };

  const {
    data,
    isLoading,
    isError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useGetImages(query);

  const images = useMemo(() => {
    const flat = (data?.pages ?? []).flatMap((page): StockImage[] => page.data);
    const seen = new Set<string>();
    return flat.filter((image) => {
      if (seen.has(image.id)) return false;
      seen.add(image.id);
      return true;
    });
  }, [data]);

  // ⚠️ UN CONTATORE, NON UN BOOLEANO. La presenza della foto la sa il canvas,
  // non React: tenerne una copia in stato vorrebbe dire due verita' che
  // divergono appena qualcuno toglie lo sfondo da un'altra parte (annulla,
  // cambio pagina, comando). Qui si conta solo «e' successo qualcosa», e la
  // risposta si richiede ogni volta a chi la sa davvero.
  const [giri, setGiri] = useState(0);
  const conFoto = giri >= 0 && !!editor?.hasBackgroundImage();
  const inModifica = giri >= 0 && !!editor?.sfondoPaginaInModifica();

  const applyColor = (value: string) => {
    editor?.changeBackground(value);
    pushRecent({ kind: "color", value });
  };
  const applyGradient = (colors: [string, string], angle = 90) => {
    editor?.setBackgroundGradient(colors, angle);
    pushRecent({ kind: "gradient", colors, angle });
  };
  const applyImage = (image: StockImage) => {
    editor?.setBackgroundImage(image.urls.regular);
    setGiri((n) => n + 1);
    pushRecent({
      kind: "image",
      url: image.urls.regular,
      thumb: image.urls.thumb ?? image.urls.small ?? image.urls.regular,
    });
    // Linee guida Unsplash: registra l'uso della foto
    const dl = image.links?.download_location;
    if (dl) client.api.images.track.$get({ query: { url: dl } }).catch(() => {});
  };
  const reapplyRecent = (r: RecentBg) => {
    if (r.kind === "color") editor?.changeBackground(r.value);
    else if (r.kind === "gradient") editor?.setBackgroundGradient(r.colors, r.angle);
    else editor?.setBackgroundImage(r.url);
    setGiri((n) => n + 1);
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(term.trim());
  };
  const onClear = () => {
    setTerm("");
    setQuery("");
  };
  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      data-testid="background-panel"
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "background" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader title={t("bg.title")} description={t("bg.desc")} />

      {/* Schede Colori / Foto */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          <button
            type="button"
            data-testid="bg-tab-colors"
            onClick={() => setTab("colors")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md py-2 text-[14px] font-medium transition",
              tab === "colors" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground",
            )}
          >
            <Palette className="size-4" />
            {t("bg.tab.colors")}
          </button>
          <button
            type="button"
            data-testid="bg-tab-photos"
            onClick={() => setTab("photos")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md py-2 text-[14px] font-medium transition",
              tab === "photos" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground",
            )}
          >
            <ImageIcon className="size-4" />
            {t("bg.tab.photos")}
          </button>
          <button
            type="button"
            data-testid="bg-tab-griglie"
            onClick={() => setTab("griglie")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md py-2 text-[14px] font-medium transition",
              tab === "griglie" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground",
            )}
          >
            <Grid3x3 className="size-4" />
            {t("bg.tab.griglie")}
          </button>
        </div>
      </div>

      {/* ── LA FOTO DI SFONDO C'E', ED E' BLOCCATA ──────────────────────────
          ⚠️ Questo riquadro non e' decorativo: e' la CONSEGUENZA del blocco.
          Da quando il clic passa attraverso l'immagine, chi ne mette una per
          sbaglio non ha piu' nessun modo di levarla dal foglio — e un blocco
          senza la sua via d'uscita e' una trappola, non una protezione.
          Dice anche PERCHE' non si riesce a selezionarla: senza, sembra un
          guasto. */}
      {conFoto && (
        <div className="px-4 pt-3" data-testid="bg-photo-set">
          <div className="rounded-xl bg-muted px-3 py-2.5">
            <p className="flex items-start gap-2 text-min leading-5 text-foreground">
              <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              {inModifica ? t("bg.photo.editing") : t("bg.photo.locked")}
            </p>
            {/* ⚠️ MODIFICA PRIMA DI TOGLI (9/8). Marco: «voglio poterla
                aggiustare, spostare, modificare, allargare». Fino a oggi qui
                c'era solo «Togli la foto»: una foto entrata storta si poteva
                soltanto buttare e rimettere, cioe' rifare il lavoro invece di
                correggerlo. Sta SOPRA perche' e' l'azione che si vuole quasi
                sempre; togliere e' quella che si fa una volta. */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid={inModifica ? "bg-photo-edit-done" : "bg-photo-edit"}
              onClick={() => {
                if (inModifica) editor?.fineModificaSfondoPagina();
                else editor?.modificaSfondoPagina();
                setGiri((n) => n + 1);
              }}
              className="mt-2 h-auto min-h-[44px] w-full gap-2 bg-card text-[14px]"
            >
              {inModifica ? (
                <Lock className="size-4" aria-hidden="true" />
              ) : (
                <Pencil className="size-4" aria-hidden="true" />
              )}
              {inModifica ? t("bg.photo.editDone") : t("bg.photo.edit")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="bg-photo-remove"
              onClick={() => {
                editor?.removeBackgroundImage();
                setGiri((n) => n + 1);
              }}
              className="mt-2 h-auto min-h-[44px] w-full gap-2 bg-card text-[14px]"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("bg.photo.remove")}
            </Button>
          </div>
        </div>
      )}

      {/* Recenti (condivisi tra le schede) */}
      {recents.length > 0 && (
        <div className="px-4 pt-3" data-testid="bg-recents">
          <p className="pb-2 text-[13px] font-medium text-muted-foreground">
            {t("bg.recents")}
          </p>
          <div className="flex flex-wrap gap-2">
            {recents.map((r) => (
              <button
                key={recentId(r)}
                type="button"
                data-testid="bg-recent"
                onClick={() => reapplyRecent(r)}
                title={t("bg.apply")}
                className="relative size-8 overflow-hidden rounded-md border transition hover:scale-110 hover:shadow-md"
                style={
                  r.kind === "color"
                    ? { background: r.value }
                    : r.kind === "gradient"
                      ? { background: `linear-gradient(${r.angle}deg, ${r.colors[0]}, ${r.colors[1]})` }
                      : undefined
                }
              >
                {r.kind === "image" && (
                  <Image src={r.thumb} alt="" fill className="object-cover" sizes="32px" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Scheda COLORI ── */}
      <div className={cn("flex-1 min-h-0", tab === "colors" ? "flex flex-col" : "hidden")}>
        <ScrollArea>
          <div className="p-4 space-y-6">
            <div className="space-y-3">
              <p className="text-[13px] font-medium text-muted-foreground">
                {t("bg.colors.solid")}
              </p>
              <div className="grid grid-cols-6 gap-2">
                {SOLID_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    data-testid="bg-color"
                    data-color={color}
                    aria-label={color}
                    title={color}
                    onClick={() => applyColor(color)}
                    className="aspect-square rounded-md border transition-transform hover:scale-110 hover:shadow-md"
                    style={{ background: color }}
                  />
                ))}
              </div>
            </div>

            {coloriBrand.length > 0 && (
              <div className="space-y-3" data-testid="brand-palette">
                <p className="text-[13px] font-medium text-muted-foreground">Brand Kit</p>
                <div className="grid grid-cols-6 gap-2">
                  {coloriBrand.map((color) => (
                    <button key={color} type="button" data-testid="bg-brand-color" data-color={color} aria-label={color} title={color} onClick={() => applyColor(color)} className="aspect-square rounded-md border transition-transform hover:scale-110 hover:shadow-md" style={{ background: color }} />
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-3">
              <p className="text-[13px] font-medium text-muted-foreground">
                {t("bg.colors.gradient")}
              </p>
              <div className="grid grid-cols-6 gap-2">
                {GRADIENT_PRESETS.map(([a, b], i) => (
                  <button
                    key={i}
                    type="button"
                    data-testid="bg-gradient"
                    aria-label={`${a} ${b}`}
                    onClick={() => applyGradient([a, b])}
                    className="aspect-square rounded-md border transition-transform hover:scale-110 hover:shadow-md"
                    style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[13px] font-medium text-muted-foreground">
                {t("bg.colors.custom")}
              </p>
              <ColorPicker
                value={customColor}
                onChange={(value) => {
                  setCustomColor(value);
                  editor?.changeBackground(value);
                }}
                onPickFromCanvas={editor ? () => editor.pickColorFromCanvas() : undefined}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full"
                data-testid="bg-color-save"
                onClick={() => applyColor(customColor)}
              >
                {t("bg.apply")}
              </Button>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* ── Scheda FOTO ── */}
      <div className={cn("flex-1 min-h-0", tab === "griglie" ? "flex flex-col" : "hidden")} data-testid="bg-griglie-panel">
        <ScrollArea>
          <div className="px-4 pt-3">
            <p className="text-min leading-snug text-muted-foreground">
              {t("bg.griglie.hint")}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 p-4 pt-3">
            {GRIGLIE_STAMPABILI.map((griglia) => (
              <button
                key={griglia.id}
                type="button"
                data-testid={`bg-griglia-${griglia.file}`}
                disabled={grigliaInCorso !== null}
                onClick={() => void applicaGriglia(griglia)}
                className="group flex items-center gap-3 rounded-xl border p-2 text-left transition hover:border-primary/60 disabled:opacity-60"
              >
                <Image
                  src={griglia.svg}
                  alt={griglia.nome}
                  width={56}
                  height={79}
                  unoptimized
                  className="h-[79px] w-14 shrink-0 rounded-lg border bg-white object-cover"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-foreground">
                    {griglia.nome}
                  </span>
                  <span className="block text-min text-muted-foreground">
                    {grigliaInCorso === griglia.id ? t("bg.griglie.attesa") : t("bg.griglie.applica")}
                  </span>
                </span>
                {grigliaInCorso === griglia.id && (
                  <Loader className="ml-auto size-4 animate-spin shrink-0" />
                )}
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className={cn("flex-1 min-h-0", tab === "photos" ? "flex flex-col" : "hidden")}>
        <div className="p-4 border-b">
          <form onSubmit={onSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t("bg.photos.search")}
              className="pl-9 pr-9"
              data-testid="bg-photo-search"
            />
            {term && (
              <button
                type="button"
                onClick={onClear}
                aria-label={t("images.search.clear")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </form>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center flex-1">
            <Loader className="size-4 text-muted-foreground animate-spin" />
          </div>
        )}
        {isError && (
          <div className="flex flex-col gap-y-4 items-center justify-center flex-1">
            <AlertTriangle className="size-4 text-muted-foreground" />
            <p className="text-muted-foreground text-xs">{t("images.unavailable")}</p>
          </div>
        )}
        {!isLoading && !isError && images.length === 0 && (
          <div className="flex flex-col gap-y-2 items-center justify-center flex-1 px-6 text-center">
            <p className="text-muted-foreground text-xs">{t("bg.photos.none", { query })}</p>
          </div>
        )}
        <ScrollArea>
          <div className="p-4">
            {!query && images.length > 0 && (
              <p className="text-[13px] text-muted-foreground pb-3">{t("bg.photos.trending")}</p>
            )}
            <div
              className={cn(
                "grid grid-cols-2 gap-4 transition-opacity",
                isFetching && !isFetchingNextPage && "opacity-60",
              )}
            >
              {images.map((image) => (
                <button
                  key={image.id}
                  type="button"
                  data-testid="bg-photo"
                  title={t("bg.apply")}
                  onClick={() => applyImage(image)}
                  className="relative w-full h-[100px] group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border"
                >
                  <Image
                    src={image.urls.small ?? image.urls.thumb ?? image.urls.regular}
                    alt={image.alt_description || t("images.alt")}
                    className="object-cover"
                    fill
                    sizes="(max-width: 768px) 50vw, 160px"
                  />
                  <Link
                    target="_blank"
                    href={`${image.user?.links?.html || image.links.html}${UTM}`}
                    onClick={(e) => e.stopPropagation()}
                    className="opacity-0 group-hover:opacity-100 absolute left-0 bottom-0 w-full text-min truncate text-primary-foreground hover:underline p-1 bg-palcoscenico/50 text-left"
                  >
                    {image.user.name}
                  </Link>
                </button>
              ))}
            </div>
            {hasNextPage && images.length > 0 && (
              <Button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                variant="outline"
                className="w-full mt-4"
              >
                {isFetchingNextPage ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  t("images.loadMore")
                )}
              </Button>
            )}
          </div>
        </ScrollArea>
      </div>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
