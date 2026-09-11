import { useEffect, useRef, useState } from "react";
import { onCanvasEvent } from "@/features/editor/utils/editor-object-helpers";
import { toast } from "sonner";
import {
  Copy,
  MoreVertical,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ZoomIn,
} from "lucide-react";

import { Editor } from "@/features/editor/types";
import {
  MAX_PAGES,
  pageDisplayName,
  renderPageThumbnail,
} from "@/features/editor/utils/pages";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface PageStripProps {
  editor: Editor | undefined;
}

// Multi-pagina (#35) — striscia di navigazione in stile Canva, sotto il
// foglio. Nessuno stato React "vero" per l'elenco pagine: come
// Footer/LayersSidebar, si limita a "ritoccare" un contatore ogni volta che
// il motore emette "pages:changed" e rilegge tutto fresco da editor.
export const PageStrip = ({ editor }: PageStripProps) => {
  const { t } = useI18n();
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  // riordino col trascinamento (Marco 19/7; fix 19/7 sera: l'inserimento
  // dipende dalla POSIZIONE — metà sinistra di una pagina = prima,
  // metà destra = dopo — e il drop vale OVUNQUE nella striscia)
  const [dragId, setDragId] = useState<string | null>(null);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  // taglia delle anteprime (Marco 19/7: "devo vederle meglio"): 3 misure
  // cicliche, memorizzata. Default = media (80px), il doppio di prima.
  const THUMB_SIZES = [48, 80, 116];
  const [sizeIdx, setSizeIdx] = useState(() => {
    if (typeof window === "undefined") return 1;
    const n = parseInt(localStorage.getItem("imm-page-thumb-size") || "1", 10);
    return n >= 0 && n < 3 ? n : 1;
  });
  const thumbH = THUMB_SIZES[sizeIdx];
  const cycleSize = () => {
    const next = (sizeIdx + 1) % THUMB_SIZES.length;
    setSizeIdx(next);
    try {
      localStorage.setItem("imm-page-thumb-size", String(next));
    } catch {}
  };

  // Bug 6 (Marco 23/7): su mobile la striscia anteprime si comprime con una
  // freccia (persistita). Su desktop resta sempre visibile.
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("imm-pagestrip-collapsed") === "1";
  });
  const setCollapsedPersist = (v: boolean) => {
    setCollapsed(v);
    try {
      localStorage.setItem("imm-pagestrip-collapsed", v ? "1" : "0");
    } catch {}
    window.dispatchEvent(new CustomEvent("immaginia:pagine-stato", { detail: { visibili: !v } }));
  };

  // L'interruttore nel footer (Marco 7/9: «un'icona che richiama le pagine,
  // devo poter far sparire la linea delle pagine») comanda il collasso da
  // ogni larghezza di schermo, non piu' solo su telefono.
  const collapsedRef = useRef(collapsed);
  collapsedRef.current = collapsed;
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("immaginia:pagine-stato", { detail: { visibili: !collapsedRef.current } }));
    const toggle = () => {
      const next = !collapsedRef.current;
      setCollapsedPersist(next);
    };
    window.addEventListener("immaginia:pagine-toggle", toggle);
    return () => window.removeEventListener("immaginia:pagine-toggle", toggle);
  }, []);

  // indice di inserimento dalla posizione X del mouse: conta quante
  // miniature hanno il centro alla sinistra del puntatore
  const computeInsert = (clientX: number) => {
    const nodes = stripRef.current?.querySelectorAll('[data-testid="page-thumb"]');
    if (!nodes) return 0;
    let idx = 0;
    nodes.forEach((n) => {
      const r = (n as HTMLElement).getBoundingClientRect();
      if (clientX > r.x + r.width / 2) idx++;
    });
    return idx;
  };

  // l'indice arriva RICALCOLATO dall'evento drop (non dallo stato React:
  // in un drop immediato lo stato del dragover non è ancora committato)
  const onStripDrop = (at: number) => {
    if (dragId) {
      const from = pages.findIndex((p) => p.id === dragId);
      // togliendo la sorgente, gli indici a destra scalano di 1
      const to = from < at ? at - 1 : at;
      if (to !== from && from !== -1) editor?.movePageTo(dragId, to);
    }
    setDragId(null);
    setInsertAt(null);
  };

  const canvas = editor?.canvas;
  const requestId = useRef(0);

  useEffect(() => {
    if (!canvas) return;
    const bump = () => refresh();
    const togli = onCanvasEvent(canvas, "pages:changed", bump);
    return () => togli();
  }, [canvas]);

  const pages = editor?.getPages() ?? [];
  const activeId = editor?.getActivePageId();
  const ws = editor?.getWorkspace() as fabric.Object | undefined;
  const wsWidth = ws?.width || 900;
  const wsHeight = ws?.height || 1200;

  // Rigenera tutte le miniature quando cambia l'elenco pagine (aggiunta,
  // eliminazione, cambio pagina attiva…) — "eventualmente consistenti": chi
  // sta editando vede il foglio vero, non la miniatura, quindi non serve
  // rigenerarle a ogni battitura.
  useEffect(() => {
    if (!pages.length) return;
    const myRequest = ++requestId.current;
    let cancelled = false;

    Promise.all(
      pages.map(async (p) => {
        const url = await renderPageThumbnail(p.json, wsWidth, wsHeight, 180);
        return [p.id, url] as const;
      }),
    ).then((entries) => {
      if (cancelled || myRequest !== requestId.current) return;
      setThumbs(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
// eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages.map((p) => `${p.id}:${p.json.length}`).join("|"), wsWidth, wsHeight]);

  if (!editor) return null;

  const startRename = (id: string, currentName: string) => {
    setEditingId(id);
    setEditValue(currentName);
  };

  const commitRename = () => {
    if (editingId) editor.renamePage(editingId, editValue);
    setEditingId(null);
  };

  const onAdd = () => {
    const ok = editor.addPage();
    if (!ok) toast.error(t("pages.max", { max: MAX_PAGES }));
  };

  const onDuplicate = (id: string) => {
    const ok = editor.duplicatePage(id);
    if (!ok) toast.error(t("pages.max", { max: MAX_PAGES }));
  };

  const aspect = wsWidth && wsHeight ? `${wsWidth} / ${wsHeight}` : "4 / 5";

  return (
    <>
      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsedPersist(false)}
          aria-label={t("pages.show")}
          className="z-[41] flex h-8 w-full shrink-0 items-center justify-center gap-1.5 border-t bg-card/90 text-xs font-medium text-muted-foreground backdrop-blur lg:hidden"
        >
          <ChevronUp className="size-4" />
          {t("pages.show")}
        </button>
      )}
    <div
      className={cn(
        "z-[41] flex h-[76px] w-full shrink-0 items-center gap-x-2 overflow-x-auto border-t bg-card px-2 [--page-thumb-max:48px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:h-auto sm:min-h-20 sm:gap-x-3 sm:px-4 sm:[--page-thumb-max:116px] [@media(max-height:500px)]:h-14 [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:[--page-thumb-max:34px]",
        collapsed && "hidden",
      )}
      onDragOver={(e) => {
        if (!dragId) return;
        e.preventDefault();
        setInsertAt(computeInsert(e.clientX));
      }}
      onDrop={(e) => {
        e.preventDefault();
        onStripDrop(computeInsert(e.clientX));
      }}
    >
      <button
        type="button"
        onClick={() => setCollapsedPersist(true)}
        aria-label={t("pages.hide")}
        className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-foreground/5 lg:hidden"
      >
        <ChevronDown className="size-4" />
      </button>
      <div ref={stripRef} className="flex items-end py-2">
        {pages.map((p, i) => {
          const isActive = p.id === activeId;
          // nome automatico → etichetta nella lingua corrente, in base
          // alla posizione (fix lingua mista "Pagina 1" con UI inglese)
          const displayName = pageDisplayName(p.name, i);
          return (
            <div key={p.id} className="flex items-end shrink-0">
              {/* barra di inserimento PRIMA di questa pagina */}
              <div
                className={cn(
                  "mx-0.5 w-1 rounded-full self-stretch transition-colors",
                  dragId && insertAt === i ? "bg-primary" : "bg-transparent",
                )}
              />
              <div
                className={cn(
                  "group relative shrink-0 flex flex-col items-center rounded-md transition",
                  dragId === p.id && "opacity-40",
                )}
              >
              <button
                type="button"
                draggable
                onDragStart={(e) => {
                  setDragId(p.id);
                  try {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", p.id);
                  } catch {}
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setInsertAt(null);
                }}
                onClick={() => editor.switchPage(p.id)}
                data-testid="page-thumb"
                data-page-id={p.id}
                data-active={isActive}
                style={{
                  aspectRatio: aspect,
                  height: `min(${thumbH}px, var(--page-thumb-max))`,
                }}
                className={cn(
                  // altezza FISSA via style (non h-full): dentro un
                  // flex-col, h-full schiaccerebbe l'etichetta sotto.
                  "rounded-md border-2 bg-card overflow-hidden relative transition shrink-0 cursor-grab active:cursor-grabbing",
                  isActive
                    ? "border-primary shadow-[0_0_0_2px_hsl(var(--primary)/0.25)]"
                    : "border-transparent hover:border-primary/40",
                )}
              >
                {thumbs[p.id] ? (
// eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbs[p.id]}
                    alt={displayName}
                    className="w-full h-full object-contain bg-[repeating-conic-gradient(#f3f4f6_0%_25%,white_0%_50%)] bg-[length:8px_8px]"
                  />
                ) : (
                  <div className="w-full h-full bg-muted animate-pulse" />
                )}
                <span
                  className={cn(
                    "absolute bottom-0 left-0 right-0 text-[13px] leading-tight text-center py-0.5 truncate px-1",
                    isActive ? "bg-primary text-primary-foreground" : "bg-palcoscenico/40 text-primary-foreground opacity-0 group-hover:opacity-100",
                  )}
                >
                  {i + 1}
                </span>
              </button>

              {editingId === p.id ? (
                <input
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename();
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  maxLength={40}
                  className="mt-1 w-full text-min text-center bg-card border border-primary/50 rounded px-1 py-0.5 outline-none"
                />
              ) : (
                <span
                  onDoubleClick={() => startRename(p.id, displayName)}
                  title={t("layers.renameHint")}
                  data-testid="page-name-label"
                  className="mt-1 hidden max-w-full truncate text-min text-muted-foreground sm:block"
                >
                  {displayName}
                </span>
              )}

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("pages.options", { n: i + 1 })}
                    className="absolute -right-1.5 -top-1.5 grid size-8 place-items-center rounded-full border bg-card text-muted-foreground opacity-100 shadow-sm transition hover:text-marchio-testo sm:size-5 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <MoreVertical className="size-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuItem onClick={() => startRename(p.id, displayName)}>
                    {t("pages.rename")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={pages.length >= MAX_PAGES}
                    onClick={() => onDuplicate(p.id)}
                  >
                    <Copy className="size-4 mr-2" />
                    {t("pages.duplicate")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={i === 0}
                    onClick={() => editor.movePage(p.id, "left")}
                  >
                    <ChevronLeft className="size-4 mr-2" />
                    {t("pages.moveLeft")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={i === pages.length - 1}
                    onClick={() => editor.movePage(p.id, "right")}
                  >
                    <ChevronRight className="size-4 mr-2" />
                    {t("pages.moveRight")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={pages.length <= 1}
                    onClick={() => editor.deletePage(p.id)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="size-4 mr-2" />
                    {t("pages.delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              </div>
            </div>
          );
        })}
        {/* barra di inserimento DOPO l'ultima pagina */}
        <div
          className={cn(
            "mx-0.5 w-1 rounded-full self-stretch transition-colors",
            dragId && insertAt === pages.length ? "bg-primary" : "bg-transparent",
          )}
        />
      </div>

      <Hint label={t("pages.add")} side="top" sideOffset={10}>
        <Button
          onClick={onAdd}
          size="icon"
          variant="ghost"
          aria-label={t("pages.add")}
          className="shrink-0 size-9 rounded-md border border-dashed"
        >
          <Plus className="size-4" />
        </Button>
      </Hint>

      <Hint label={t("pages.thumbSize")} side="top" sideOffset={10}>
        <Button
          onClick={cycleSize}
          size="icon"
          variant="ghost"
          aria-label={t("pages.thumbSize")}
          data-testid="thumb-size-btn"
          className="shrink-0 size-9 rounded-md border"
        >
          <ZoomIn className="size-4" />
        </Button>
      </Hint>

      <span className="ml-1 hidden shrink-0 text-sm text-muted-foreground sm:inline">
        {t("pages.page")} {(pages.findIndex((p) => p.id === activeId) ?? 0) + 1} {t("pages.of")} {pages.length}
      </span>
    </div>
    </>
  );
};
