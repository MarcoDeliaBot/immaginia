import { fabric } from "fabric";
import { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Group as GroupIcon,
  ImageIcon,
  Lock,
  LockOpen,
  Pencil,
  Square,
  Type,
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { t, useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LayersSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const isText = (t?: string) =>
  t === "textbox" || t === "i-text" || t === "text";

const labelFor = (o: fabric.Object): string => {
  const custom = (o as any).label;
  if (typeof custom === "string" && custom.trim()) return custom.slice(0, 40);

  if (isText(o.type)) {
    // @ts-ignore — i testi hanno .text
    const txt: string = o.text ?? "";
    return txt.trim() ? txt.trim().slice(0, 26) : t("layers.type.text");
  }
  if (o.type === "image") return t("layers.type.image");
  if (o.type === "group") return t("layers.type.group");
  return t("layers.type.shape");
};

const iconFor = (o: fabric.Object) => {
  if (isText(o.type)) return Type;
  if (o.type === "image") return ImageIcon;
  if (o.type === "group") return GroupIcon;
  return Square;
};

// firma economica per invalidare la cache dell'anteprima solo quando il
// contenuto cambia davvero (non ad ogni re-render, es. durante il drag).
const thumbSig = (o: fabric.Object): string =>
  [
    o.type,
    Math.round((o.width ?? 0) * 10),
    Math.round((o.height ?? 0) * 10),
    (o.scaleX ?? 1).toFixed(2),
    (o.scaleY ?? 1).toFixed(2),
    Math.round(o.angle ?? 0),
    String(o.fill ?? ""),
    (o as any).text ?? "",
    (o as any).src ?? (o as any)._element?.src ?? "",
    o.flipX ? "1" : "0",
    o.flipY ? "1" : "0",
  ].join("|");

// intersezione dei bounding-box assoluti (per la vista "Sovrapposizione")
const overlaps = (a: fabric.Object, b: fabric.Object): boolean => {
  const ra = a.getBoundingRect(true, true);
  const rb = b.getBoundingRect(true, true);
  return !(
    ra.left + ra.width <= rb.left ||
    rb.left + rb.width <= ra.left ||
    ra.top + ra.height <= rb.top ||
    rb.top + rb.height <= ra.top
  );
};

export const LayersSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: LayersSidebarProps) => {
  const { t } = useI18n();
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const [tab, setTab] = useState<"all" | "overlap">("all");
  const [expanded, setExpanded] = useState<Set<fabric.Object>>(new Set());
  const [editing, setEditing] = useState<fabric.Object | null>(null);
  const [editValue, setEditValue] = useState("");

  // cache anteprime: oggetto → { firma, url }
  const thumbCache = useRef<Map<fabric.Object, { sig: string; url: string | null }>>(
    new Map(),
  );

  const canvas = editor?.canvas;

  const thumbFor = (o: fabric.Object): string | null => {
    const sig = thumbSig(o);
    const cached = thumbCache.current.get(o);
    if (cached && cached.sig === sig) return cached.url;
    let url: string | null = null;
    try {
      const w = Math.max(1, o.getScaledWidth());
      const h = Math.max(1, o.getScaledHeight());
      const mult = Math.min(1.5, Math.max(0.02, 48 / Math.max(w, h)));
      url = o.toDataURL({ format: "png", multiplier: mult, enableRetinaScaling: false });
    } catch {
      url = null;
    }
    thumbCache.current.set(o, { sig, url });
    return url;
  };

  const startRename = (o: fabric.Object) => {
    setEditing(o);
    setEditValue(labelFor(o));
  };

  const commitRename = () => {
    if (!editing) return;
    const v = editValue.trim();
    (editing as any).label = v || undefined;
    setEditing(null);
    canvas?.fire("object:modified", {});
    refresh();
  };

  // top-level, dall'alto verso il basso (l'ultimo aggiunto in cima), no foglio/guide
  const objects = canvas
    ? canvas.getObjects().filter((o) => o.name !== "clip" && o.name !== "guide").reverse()
    : [];
  const active = canvas?.getActiveObject();

  // vista "Sovrapposizione": solo i livelli che intersecano quello selezionato
  const overlapMode = tab === "overlap";
  const overlapBase =
    overlapMode && active && active.name !== "clip" && active.name !== "guide"
      ? objects.filter((o) => o === active || overlaps(o, active))
      : objects;

  // TRASCINAMENTO (solo vista "Tutti", solo top-level)
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const onDropRow = (from: number, to: number) => {
    setDragIdx(null);
    setOverIdx(null);
    if (!canvas || from === to) return;
    const dragged = objects[from];
    const target = objects[to];
    if (!dragged || !target) return;
    const tIdx = canvas.getObjects().indexOf(target);
    canvas.moveTo(dragged, tIdx);
    canvas.setActiveObject(dragged);
    canvas.requestRenderAll();
    canvas.fire("object:modified", {});
    refresh();
  };

  const select = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    canvas?.renderAll();
    refresh();
  };

  const moveUp = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    editor?.bringForward();
    refresh();
  };
  const moveDown = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    editor?.sendBackwards();
    refresh();
  };
  const toggleVisible = (o: fabric.Object) => {
    o.set({ visible: !o.visible });
    canvas?.renderAll();
    refresh();
  };
  const toggleLockRow = (o: fabric.Object) => {
    canvas?.setActiveObject(o);
    editor?.toggleLock();
    refresh();
  };
  const toggleExpand = (o: fabric.Object) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(o) ? next.delete(o) : next.add(o);
      return next;
    });
  };

  const onClose = () => onChangeActiveTool("select");

  // riga singola (ricorsiva per i gruppi). `index` valorizzato solo per il
  // trascinamento delle righe top-level nella vista "Tutti".
  const renderRow = (
    o: fabric.Object,
    depth: number,
    index: number | null,
  ): JSX.Element => {
    const Icon = iconFor(o);
    const isActive = o === active;
    const locked = !!(o as any).locked;
    const isGroup = o.type === "group";
    const children = isGroup
      ? [...(o as fabric.Group).getObjects()].reverse()
      : [];
    const isOpen = expanded.has(o);
    const thumb = thumbFor(o);
    const draggable = index !== null && tab === "all";

    return (
      <div key={(o as any).__uid ?? `${depth}-${index}-${labelFor(o)}`}>
        <div
          onClick={() => select(o)}
          draggable={draggable}
          data-testid="layer-row"
          data-depth={depth}
          data-kind={o.type}
          onDragStart={(e) => {
            if (!draggable) return;
            setDragIdx(index);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            if (!draggable) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (overIdx !== index) setOverIdx(index);
          }}
          onDragLeave={() => index !== null && overIdx === index && setOverIdx(null)}
          onDrop={(e) => {
            if (!draggable) return;
            e.preventDefault();
            if (dragIdx !== null && index !== null) onDropRow(dragIdx, index);
          }}
          onDragEnd={() => {
            setDragIdx(null);
            setOverIdx(null);
          }}
          style={{ paddingLeft: 8 + depth * 16 }}
          className={cn(
            "group flex items-center gap-2 rounded-lg py-1.5 pr-2 transition",
            draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
            isActive ? "bg-primary/10 ring-1 ring-primary/40" : "hover:bg-muted",
            dragIdx === index && index !== null && "opacity-50",
            overIdx === index && dragIdx !== null && dragIdx !== index &&
              "ring-2 ring-primary/50 ring-inset",
          )}
        >
          {/* freccia espansione gruppo */}
          {isGroup ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(o);
              }}
              data-testid="layer-expand"
              className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
              aria-label={isOpen ? t("layers.up") : t("layers.down")}
            >
              {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            </button>
          ) : (
            <span className="w-5 shrink-0" />
          )}

          {/* ANTEPRIMA del contenuto (come Canva) */}
          <span
            data-testid="layer-thumb"
            className={cn(
              "grid h-9 w-14 shrink-0 place-items-center overflow-hidden rounded-md border",
              isActive ? "border-primary/40 bg-primary/5" : "border-transparent bg-muted",
            )}
          >
            {thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <Icon className="size-4 text-muted-foreground" />
            )}
          </span>

          {editing === o ? (
            <input
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              onBlur={commitRename}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") setEditing(null);
              }}
              maxLength={40}
              className="min-w-0 flex-1 rounded border border-primary/50 bg-white px-1.5 py-0.5 text-[13px] outline-none"
            />
          ) : (
            <span
              onDoubleClick={(e) => {
                e.stopPropagation();
                startRename(o);
              }}
              title={t("layers.renameHint")}
              className={cn(
                "flex-1 truncate text-[13px]",
                isActive && "font-medium text-primary",
                !o.visible && "line-through opacity-40",
              )}
            >
              {labelFor(o)}
            </span>
          )}
          {locked && <Lock className="size-3 shrink-0 text-primary" />}

          <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
            <button
              onClick={(e) => { e.stopPropagation(); startRename(o); }}
              className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
              aria-label={t("layers.rename")}
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); toggleLockRow(o); }}
              className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
              aria-label={locked ? t("layers.unlock") : t("layers.lock")}
            >
              {locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); moveUp(o); }}
              className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
              aria-label={t("layers.up")}
            >
              <ChevronUp className="size-3.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); moveDown(o); }}
              className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
              aria-label={t("layers.down")}
            >
              <ChevronDown className="size-3.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); toggleVisible(o); }}
              className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
              aria-label={o.visible ? t("layers.hide") : t("layers.show")}
            >
              {o.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            </button>
          </div>
        </div>

        {/* sottogruppi: figli del gruppo (ricorsivo) */}
        {isGroup && isOpen && (
          <div className="mt-0.5 space-y-0.5 border-l border-dashed border-slate-200" style={{ marginLeft: 8 + depth * 16 }}>
            {children.length ? (
              children.map((child) => renderRow(child, depth + 1, null))
            ) : (
              <p className="py-1 pl-4 text-[12px] text-muted-foreground">—</p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "layers" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader title={t("layers.title")} description={t("layers.desc")} />

      {/* Tab Tutti / Sovrapposizione (come Canva) */}
      <div className="px-3 pt-3">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" data-testid="layers-tabs">
          <button
            type="button"
            data-testid="layers-tab-all"
            aria-pressed={tab === "all"}
            onClick={() => setTab("all")}
            className={cn(
              "rounded-lg py-1.5 text-[13px] font-medium transition",
              tab === "all" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700",
            )}
          >
            {t("layers.tab.all")}
          </button>
          <button
            type="button"
            data-testid="layers-tab-overlap"
            aria-pressed={tab === "overlap"}
            onClick={() => setTab("overlap")}
            className={cn(
              "rounded-lg py-1.5 text-[13px] font-medium transition",
              tab === "overlap" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700",
            )}
          >
            {t("layers.tab.overlap")}
          </button>
        </div>
      </div>

      {objects.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-y-3 px-6 text-center">
          <p className="text-xs text-muted-foreground">{t("layers.empty")}</p>
        </div>
      )}

      {objects.length > 0 && overlapMode && (!active || active.name === "clip" || active.name === "guide") && (
        <div className="flex flex-1 flex-col items-center justify-center gap-y-3 px-6 text-center">
          <p className="text-xs text-muted-foreground">{t("layers.overlap.empty")}</p>
        </div>
      )}

      <ScrollArea>
        <div className="space-y-0.5 p-3" data-testid="layers-list">
          {overlapBase.map((o, i) => renderRow(o, 0, tab === "all" ? i : null))}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
