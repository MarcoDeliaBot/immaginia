import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Copy,
  MoreVertical,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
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
  // riordino col trascinamento (Marco 19/7)
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const canvas = editor?.canvas;
  const requestId = useRef(0);

  useEffect(() => {
    if (!canvas) return;
    const bump = () => refresh();
    (canvas as any).on("pages:changed", bump);
    return () => {
      (canvas as any).off("pages:changed", bump);
    };
  }, [canvas]);

  const pages = editor?.getPages() ?? [];
  const activeId = editor?.getActivePageId();
  const ws = editor?.getWorkspace() as fabric.Object | undefined;
  const wsWidth = (ws as any)?.width || 900;
  const wsHeight = (ws as any)?.height || 1200;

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
    <div className="h-20 border-t bg-white w-full flex items-center gap-x-3 px-4 shrink-0 overflow-x-auto z-[41]">
      <div className="flex items-end gap-x-2 py-2">
        {pages.map((p, i) => {
          const isActive = p.id === activeId;
          // nome automatico → etichetta nella lingua corrente, in base
          // alla posizione (fix lingua mista "Pagina 1" con UI inglese)
          const displayName = pageDisplayName(p.name, i);
          return (
            <div
              key={p.id}
              className={cn(
                "group relative shrink-0 flex flex-col items-center rounded-md transition",
                // indicatore della destinazione durante il trascinamento
                overIndex === i && dragId && dragId !== p.id &&
                  "ring-2 ring-primary/70 ring-offset-2",
                dragId === p.id && "opacity-40",
              )}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                setOverIndex(i);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && dragId !== p.id) editor.movePageTo(dragId, i);
                setDragId(null);
                setOverIndex(null);
              }}
            >
              <button
                type="button"
                draggable
                onDragStart={(e) => {
                  setDragId(p.id);
                  e.dataTransfer.effectAllowed = "move";
                  try {
                    e.dataTransfer.setData("text/plain", p.id);
                  } catch {}
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverIndex(null);
                }}
                onClick={() => editor.switchPage(p.id)}
                data-testid="page-thumb"
                data-page-id={p.id}
                data-active={isActive}
                style={{ aspectRatio: aspect }}
                className={cn(
                  // h-12 FISSA (non h-full): dentro un flex-col, h-full
                  // schiaccerebbe l'etichetta sotto a 0px di altezza —
                  // scoperto da un test Playwright che trovava lo span del
                  // nome con boundingBox height:0.
                  "h-12 rounded-md border-2 bg-white overflow-hidden relative transition shrink-0 cursor-grab active:cursor-grabbing",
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
                    "absolute bottom-0 left-0 right-0 text-[9px] leading-tight text-center py-0.5 truncate px-1",
                    isActive ? "bg-primary text-white" : "bg-black/40 text-white opacity-0 group-hover:opacity-100",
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
                  className="mt-1 w-full text-[10px] text-center bg-white border border-primary/50 rounded px-1 py-0.5 outline-none"
                />
              ) : (
                <span
                  onDoubleClick={() => startRename(p.id, displayName)}
                  title={t("layers.renameHint")}
                  data-testid="page-name-label"
                  className="mt-1 text-[10px] text-muted-foreground truncate max-w-full"
                >
                  {displayName}
                </span>
              )}

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("pages.options", { n: i + 1 })}
                    className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-white border shadow-sm grid place-items-center opacity-0 group-hover:opacity-100 transition text-muted-foreground hover:text-primary"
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
          );
        })}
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

      <span className="text-xs text-muted-foreground shrink-0 ml-1">
        {t("pages.page")} {(pages.findIndex((p) => p.id === activeId) ?? 0) + 1} {t("pages.of")} {pages.length}
      </span>
    </div>
  );
};
