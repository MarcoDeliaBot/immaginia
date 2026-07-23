"use client";

import type { ComponentType } from "react";

import { AiSidebar } from "@/features/editor/components/ai-sidebar";
import { BackgroundSidebar } from "@/features/editor/components/background-sidebar";
import { DrawSidebar } from "@/features/editor/components/draw-sidebar";
import { FillColorSidebar } from "@/features/editor/components/fill-color-sidebar";
import { FilterSidebar } from "@/features/editor/components/filter-sidebar";
import { FontSidebar } from "@/features/editor/components/font-sidebar";
import { FrameSidebar } from "@/features/editor/components/frame-sidebar";
import { ImageSidebar } from "@/features/editor/components/image-sidebar";
import { LayersSidebar } from "@/features/editor/components/layers-sidebar";
import { MagicEraserSidebar } from "@/features/editor/components/magic-eraser-sidebar";
import { MagicLayersSidebar } from "@/features/editor/components/magic-layers-sidebar";
import { OpacitySidebar } from "@/features/editor/components/opacity-sidebar";
import { QrSidebar } from "@/features/editor/components/qr-sidebar";
import { RemoveBgSidebar } from "@/features/editor/components/remove-bg-sidebar";
import { SettingsSidebar } from "@/features/editor/components/settings-sidebar";
import { ShapeSidebar } from "@/features/editor/components/shape-sidebar";
import { StickerSidebar } from "@/features/editor/components/sticker-sidebar";
import { StrokeColorSidebar } from "@/features/editor/components/stroke-color-sidebar";
import { StrokeWidthSidebar } from "@/features/editor/components/stroke-width-sidebar";
import { StylesSidebar } from "@/features/editor/components/styles-sidebar";
import { TemplateSidebar } from "@/features/editor/components/template-sidebar";
import { TextSidebar } from "@/features/editor/components/text-sidebar";
import type { ActiveTool, Editor } from "@/features/editor/types";
import {
  EDITOR_PANEL_PLUGIN_IDS,
  type EditorPanelPluginId,
} from "@/features/editor/plugins/editor-plugin-manifest";

export interface EditorToolPanelProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const EDITOR_PANEL_COMPONENTS = {
  templates: TemplateSidebar,
  images: ImageSidebar,
  background: BackgroundSidebar,
  text: TextSidebar,
  shapes: ShapeSidebar,
  styles: StylesSidebar,
  frames: FrameSidebar,
  stickers: StickerSidebar,
  draw: DrawSidebar,
  layers: LayersSidebar,
  qr: QrSidebar,
  ai: AiSidebar,
  settings: SettingsSidebar,
  fill: FillColorSidebar,
  "stroke-color": StrokeColorSidebar,
  "stroke-width": StrokeWidthSidebar,
  font: FontSidebar,
  opacity: OpacitySidebar,
  filter: FilterSidebar,
  "remove-bg": RemoveBgSidebar,
  "magic-layers": MagicLayersSidebar,
  "magic-eraser": MagicEraserSidebar,
} satisfies Record<EditorPanelPluginId, ComponentType<EditorToolPanelProps>>;

export const EditorToolPanels = (props: EditorToolPanelProps) => {
  const id = EDITOR_PANEL_PLUGIN_IDS.find((candidate) => candidate === props.activeTool);
  if (!id) return null;
  const Panel = EDITOR_PANEL_COMPONENTS[id];

  // Un solo pannello montato alla volta: oltre a ridurre drasticamente il DOM,
  // su telefono il pannello diventa un bottom sheet sopra la rail, senza
  // sottrarre 360 px alla tela.
  return (
    <div
      data-testid="editor-tool-panel-layer"
      className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] max-lg:z-[68] max-lg:flex max-lg:h-[min(68dvh,620px)] max-lg:pointer-events-none max-lg:[&>aside]:!flex max-lg:[&>aside]:!h-full max-lg:[&>aside]:!w-full max-lg:[&>aside]:!rounded-t-2xl max-lg:[&>aside]:!border-r-0 max-lg:[&>aside]:!shadow-2xl max-lg:[&>aside]:pointer-events-auto lg:contents"
    >
      <Panel {...props} />
    </div>
  );
};
