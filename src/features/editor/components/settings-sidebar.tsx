import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Grid3x3,
  Lock,
  LockOpen,
  Magnet,
  Ruler,
  Trash2,
} from "lucide-react";

import { ActiveTool, Editor, GridMode } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ColorPicker } from "@/features/editor/components/color-picker";

import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SettingsSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

const GRID_MODES: { value: GridMode; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "3x3", label: "3×3" },
  { value: "cols6", label: "6 col" },
  { value: "cols12", label: "12 col" },
  { value: "squares", label: "Quadretti" },
];

const Toggle = ({
  on,
  onClick,
  children,
  icon: Icon,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  icon: React.ElementType;
}) => (
  <Button
    type="button"
    variant="outline"
    onClick={onClick}
    className={cn(
      "w-full justify-start gap-2 font-normal",
      on && "border-primary/60 bg-primary/5 text-primary",
    )}
  >
    <Icon className="size-4" />
    <span className="flex-1 text-left">{children}</span>
    {on && <Check className="size-4" />}
  </Button>
);

export const SettingsSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: SettingsSidebarProps) => {
  const workspace = editor?.getWorkspace();

  const initialWidth = useMemo(() => `${workspace?.width ?? 0}`, [workspace]);
  const initialHeight = useMemo(() => `${workspace?.height ?? 0}`, [workspace]);
  const initialBackground = useMemo(() => workspace?.fill ?? "#ffffff", [workspace]);

  const [width, setWidth] = useState(initialWidth);
  const [height, setHeight] = useState(initialHeight);
  const [background, setBackground] = useState(initialBackground);
  const [magic, setMagic] = useState(true); // #47: adatta anche gli elementi

  // stato griglia/guide letto dal motore, ri-sincronizzato sull'evento
  const [, setTick] = useState(0);

  useEffect(() => {
    setWidth(initialWidth);
    setHeight(initialHeight);
    setBackground(initialBackground);
  },
  [
    initialWidth,
    initialHeight,
    initialBackground
  ]);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const bump = () => setTick((t) => t + 1);
    (canvas as any).on("gridguides:changed", bump);
    return () => {
      (canvas as any).off("gridguides:changed", bump);
    };
  }, [editor]);

  const grid = editor?.getGrid() ?? { mode: "off" as GridMode, size: 50, snap: true };
  const smart = editor?.getSmartGuides() ?? true;
  const rulers = editor?.getRulersVisible() ?? true;
  const locked = editor?.getGuidesLocked() ?? false;

  const changeWidth = (value: string) => setWidth(value);
  const changeHeight = (value: string) => setHeight(value);
  const changeBackground = (value: string) => {
    setBackground(value);
    editor?.changeBackground(value);
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const value = {
      width: parseInt(width, 10),
      height: parseInt(height, 10),
    };
    // Ridimensiona magico (#47): scala e riposiziona anche gli elementi
    if (magic) editor?.changeSizeMagic(value);
    else editor?.changeSize(value);
  }

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "settings" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Foglio"
        description="Dimensioni, sfondo, griglia e guide"
      />
      <ScrollArea>
        <form className="space-y-4 p-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label>
              Altezza
            </Label>
            <Input
              placeholder="Altezza"
              value={height}
              type="number"
              onChange={(e) => changeHeight(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>
              Larghezza
            </Label>
            <Input
              placeholder="Larghezza"
              value={width}
              type="number"
              onChange={(e) => changeWidth(e.target.value)}
            />
          </div>
          <Toggle on={magic} onClick={() => setMagic(!magic)} icon={Magnet}>
            Magico: adatta anche gli elementi
          </Toggle>
          <Button type="submit" className="w-full">
            {magic ? "Ridimensiona (magico)" : "Ridimensiona"}
          </Button>
        </form>

        <Separator />

        {/* ── Griglia / retina (#55) ── */}
        <div className="p-4 space-y-3">
          <Label className="flex items-center gap-2">
            <Grid3x3 className="size-4 text-primary" />
            Griglia (retina)
          </Label>
          <div className="grid grid-cols-5 gap-1">
            {GRID_MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => editor?.setGrid({ mode: m.value })}
                className={cn(
                  "text-[11px] rounded-md border px-1 py-1.5 transition",
                  grid.mode === m.value
                    ? "border-primary bg-primary text-white"
                    : "hover:border-primary/50",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          {grid.mode === "squares" && (
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground shrink-0">
                Lato quadretti
              </Label>
              <Input
                type="number"
                min={8}
                value={grid.size}
                onChange={(e) =>
                  editor?.setGrid({ size: parseInt(e.target.value, 10) || 50 })
                }
                className="h-8"
              />
              <span className="text-xs text-muted-foreground">px</span>
            </div>
          )}
          <Toggle
            on={grid.snap}
            onClick={() => editor?.setGrid({ snap: !grid.snap })}
            icon={Magnet}
          >
            Aggancia alla griglia
          </Toggle>
        </div>

        <Separator />

        {/* ── Guide (#55) ── */}
        <div className="p-4 space-y-3">
          <Label>Guide</Label>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => editor?.addGuide("v")}
            >
              ＋ Verticale
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => editor?.addGuide("h")}
            >
              ＋ Orizzontale
            </Button>
          </div>
          <Toggle
            on={locked}
            onClick={() => editor?.setGuidesLocked(!locked)}
            icon={locked ? Lock : LockOpen}
          >
            Blocca guide
          </Toggle>
          <Button
            type="button"
            variant="outline"
            onClick={() => editor?.clearGuides()}
            className="w-full justify-start gap-2 font-normal text-destructive hover:text-destructive"
          >
            <Trash2 className="size-4" />
            Pulisci tutte le guide
          </Button>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Suggerimento: clicca sui <b>righelli</b> per aggiungere una guida
            in quel punto, poi trascinala. Gli elementi si agganciano alle
            guide da soli.
          </p>
        </div>

        <Separator />

        {/* ── Aiuti visivi ── */}
        <div className="p-4 space-y-3">
          <Label>Aiuti</Label>
          <Toggle
            on={smart}
            onClick={() => editor?.setSmartGuides(!smart)}
            icon={Magnet}
          >
            Guide intelligenti (calamita)
          </Toggle>
          <Toggle
            on={rulers}
            onClick={() => editor?.setRulersVisible(!rulers)}
            icon={Ruler}
          >
            Righelli
          </Toggle>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Tieni premuto <b>Ctrl</b> (o ⌘) mentre trascini per sospendere
            momentaneamente la calamita.
          </p>
        </div>

        <Separator />

        <div className="p-4">
          <Label className="mb-2 block">Colore di sfondo</Label>
          <ColorPicker
            value={background as string} // We dont support gradients or patterns
            onChange={changeBackground}
          />
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
