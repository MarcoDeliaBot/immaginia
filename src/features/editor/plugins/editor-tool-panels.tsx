"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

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

// Skeleton mostrato per la frazione di secondo in cui il chunk del pannello si
// carica alla PRIMA apertura (poi resta in cache del browser).
const PanelSkeleton = () => (
  <aside className="relative z-[40] flex h-full w-[360px] flex-col border-r bg-white">
    <div className="animate-pulse space-y-3 p-4">
      <div className="h-5 w-1/2 rounded bg-muted" />
      <div className="h-16 rounded bg-muted" />
      <div className="h-16 rounded bg-muted" />
      <div className="h-16 rounded bg-muted" />
    </div>
  </aside>
);

// EGRESS/BUNDLE (Marco 23/7): i 22 pannelli non vengono più importati tutti nel
// chunk iniziale dell'editor (First Load JS ~813 kB). Ognuno diventa un chunk
// lazy caricato SOLO quando apri quello strumento — riduce il bundle d'ingresso.
// ssr:false perché l'editor è comunque client-only.
const lazy = (
  loader: () => Promise<ComponentType<EditorToolPanelProps>>,
): ComponentType<EditorToolPanelProps> =>
  dynamic(loader, { ssr: false, loading: () => <PanelSkeleton /> });

const EDITOR_PANEL_COMPONENTS = {
  templates: lazy(() =>
    import("@/features/editor/components/template-sidebar").then((m) => m.TemplateSidebar),
  ),
  images: lazy(() =>
    import("@/features/editor/components/image-sidebar").then((m) => m.ImageSidebar),
  ),
  background: lazy(() =>
    import("@/features/editor/components/background-sidebar").then((m) => m.BackgroundSidebar),
  ),
  text: lazy(() =>
    import("@/features/editor/components/text-sidebar").then((m) => m.TextSidebar),
  ),
  shapes: lazy(() =>
    import("@/features/editor/components/shape-sidebar").then((m) => m.ShapeSidebar),
  ),
  styles: lazy(() =>
    import("@/features/editor/components/styles-sidebar").then((m) => m.StylesSidebar),
  ),
  frames: lazy(() =>
    import("@/features/editor/components/frame-sidebar").then((m) => m.FrameSidebar),
  ),
  stickers: lazy(() =>
    import("@/features/editor/components/sticker-sidebar").then((m) => m.StickerSidebar),
  ),
  draw: lazy(() =>
    import("@/features/editor/components/draw-sidebar").then((m) => m.DrawSidebar),
  ),
  layers: lazy(() =>
    import("@/features/editor/components/layers-sidebar").then((m) => m.LayersSidebar),
  ),
  diagram: lazy(() =>
    import("@/features/editor/components/diagram-sidebar").then((m) => m.DiagramSidebar),
  ),
  hero: lazy(() =>
    import("@/features/editor/components/hero-sidebar").then((m) => m.HeroSidebar),
  ),
  qr: lazy(() =>
    import("@/features/editor/components/qr-sidebar").then((m) => m.QrSidebar),
  ),
  ai: lazy(() =>
    import("@/features/editor/components/ai-sidebar").then((m) => m.AiSidebar),
  ),
  settings: lazy(() =>
    import("@/features/editor/components/settings-sidebar").then((m) => m.SettingsSidebar),
  ),
  fill: lazy(() =>
    import("@/features/editor/components/fill-color-sidebar").then((m) => m.FillColorSidebar),
  ),
  "stroke-color": lazy(() =>
    import("@/features/editor/components/stroke-color-sidebar").then((m) => m.StrokeColorSidebar),
  ),
  "stroke-width": lazy(() =>
    import("@/features/editor/components/stroke-width-sidebar").then((m) => m.StrokeWidthSidebar),
  ),
  font: lazy(() =>
    import("@/features/editor/components/font-sidebar").then((m) => m.FontSidebar),
  ),
  opacity: lazy(() =>
    import("@/features/editor/components/opacity-sidebar").then((m) => m.OpacitySidebar),
  ),
  filter: lazy(() =>
    import("@/features/editor/components/filter-sidebar").then((m) => m.FilterSidebar),
  ),
  "remove-bg": lazy(() =>
    import("@/features/editor/components/remove-bg-sidebar").then((m) => m.RemoveBgSidebar),
  ),
  "magic-layers": lazy(() =>
    import("@/features/editor/components/magic-layers-sidebar").then((m) => m.MagicLayersSidebar),
  ),
  "magic-eraser": lazy(() =>
    import("@/features/editor/components/magic-eraser-sidebar").then((m) => m.MagicEraserSidebar),
  ),
  "magic-wand": lazy(() =>
    import("@/features/editor/components/magic-wand-sidebar").then((m) => m.MagicWandSidebar),
  ),
  "clone-stamp": lazy(() =>
    import("@/features/editor/components/clone-stamp-sidebar").then((m) => m.CloneStampSidebar),
  ),
  mask: lazy(() =>
    import("@/features/editor/components/mask-sidebar").then((m) => m.MaskSidebar),
  ),
  bulk: lazy(() =>
    import("@/features/editor/components/bulk-sidebar").then((m) => m.BulkSidebar),
  ),
  pen: lazy(() =>
    import("@/features/editor/components/pen-sidebar").then((m) => m.PenSidebar),
  ),
  mockup: lazy(() =>
    import("@/features/editor/components/mockup-sidebar").then((m) => m.MockupSidebar),
  ),
  animate: lazy(() =>
    import("@/features/editor/components/animate-sidebar").then((m) => m.AnimateSidebar),
  ),
  chart: lazy(() =>
    import("@/features/editor/components/chart-sidebar").then((m) => m.ChartSidebar),
  ),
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
      className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] max-lg:z-[68] max-lg:flex max-lg:h-[min(50dvh,460px)] max-lg:pointer-events-none max-lg:[&>aside]:!flex max-lg:[&>aside]:!h-full max-lg:[&>aside]:!w-full max-lg:[&>aside]:!rounded-t-2xl max-lg:[&>aside]:!border-r-0 max-lg:[&>aside]:!shadow-2xl max-lg:[&>aside]:pointer-events-auto max-lg:[&>aside]:!bg-white/90 max-lg:[&>aside]:backdrop-blur-xl lg:contents"
    >
      <Panel {...props} />
    </div>
  );
};
