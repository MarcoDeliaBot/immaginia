import { fabric } from "fabric";
import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Group,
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
  // nome personalizzato dell'utente (doppio clic per rinominare)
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
  if (o.type === "group") return Group;
  return Square;
};

export const LayersSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: LayersSidebarProps) => {
  const { t } = useI18n();
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  // rinomina livello (doppio clic sul nome)
  const [editing, setEditing] = useState<fabric.Object | null>(null);
  const [editValue, setEditValue] = useState("");

  const canvas = editor?.canvas;

  const startRename = (o: fabric.Object) => {
    setEditing(o);
    setEditValue(labelFor(o));
  };

  const commitRename = () => {
    if (!editing) return;
    const v = editValue.trim();
    (editing as any).label = v || undefined;
    setEditing(null);
    // persiste il nome nel progetto (label è in JSON_KEYS)
    canvas?.fire("object:modified", {});
    refresh();
  };
  // Dall'alto verso il basso (l'ultimo aggiunto in cima), esclusi foglio e guide
  const objects = canvas
    ? canvas.getObjects().filter((o) => o.name !== "clip" && o.name !== "guide").reverse()
    : [];
  const active = canvas?.getActiveObject();

  // TRASCINAMENTO livelli (richiesta Marco 18/7): drag & drop nativo.
  // Drop su una riga = il livello prende il posto di quella riga.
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
    canvas.fire("object:modified", {}); // persiste ordine nello storico/progetto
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

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "layers" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("layers.title")}
        description={t("layers.desc")}
      />
      {objects.length === 0 && (
        <div className="flex flex-col gap-y-3 items-center justify-center flex-1 px-6 text-center">
          <p className="text-muted-foreground text-xs">
            {t("layers.empty")}
          </p>
        </div>
      )}
      <ScrollArea>
        <div className="p-3 space-y-1">
          {objects.map((o, i) => {
            const Icon = iconFor(o);
            const isActive = o === active;
            const locked = !!(o as any).locked;
            return (
              <div
                key={i}
                onClick={() => select(o)}
                draggable
                data-testid="layer-row"
                onDragStart={(e) => {
                  setDragIdx(i);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overIdx !== i) setOverIdx(i);
                }}
                onDragLeave={() => overIdx === i && setOverIdx(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null) onDropRow(dragIdx, i);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                className={cn(
                  "group flex items-center gap-2 rounded-lg px-2 py-2 cursor-grab active:cursor-grabbing transition",
                  isActive ? "bg-primary/10" : "hover:bg-muted",
                  dragIdx === i && "opacity-50",
                  overIdx === i && dragIdx !== null && dragIdx !== i &&
                    "ring-2 ring-primary/50 ring-inset",
                )}
              >
                <span
                  className={cn(
                    "grid place-items-center size-7 rounded-md shrink-0",
                    isActive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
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
                    className="flex-1 text-[13px] bg-white border border-primary/50 rounded px-1.5 py-0.5 outline-none min-w-0"
                  />
                ) : (
                  <span
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startRename(o);
                    }}
                    title={t("layers.renameHint")}
                    className={cn(
                      "flex-1 text-[13px] truncate",
                      isActive && "text-primary font-medium",
                      !o.visible && "opacity-40 line-through",
                    )}
                  >
                    {labelFor(o)}
                  </span>
                )}
                {locked && (
                  <Lock className="size-3 text-primary shrink-0" />
                )}
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(o);
                    }}
                    className="size-6 grid place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-background"
                    aria-label={t("layers.rename")}
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLockRow(o);
                    }}
                    className="size-6 grid place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-background"
                    aria-label={locked ? t("layers.unlock") : t("layers.lock")}
                  >
                    {locked ? (
                      <Lock className="size-3.5" />
                    ) : (
                      <LockOpen className="size-3.5" />
                    )}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveUp(o);
                    }}
                    className="size-6 grid place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-background"
                    aria-label={t("layers.up")}
                  >
                    <ChevronUp className="size-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveDown(o);
                    }}
                    className="size-6 grid place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-background"
                    aria-label={t("layers.down")}
                  >
                    <ChevronDown className="size-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleVisible(o);
                    }}
                    className="size-6 grid place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-background"
                    aria-label={o.visible ? t("layers.hide") : t("layers.show")}
                  >
                    {o.visible ? (
                      <Eye className="size-3.5" />
                    ) : (
                      <EyeOff className="size-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
