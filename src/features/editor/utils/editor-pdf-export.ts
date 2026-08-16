import { fabric } from "fabric";
import { jsPDF } from "jspdf";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { isGuide } from "@/features/editor/utils/grid-guides";
import { createWorkspace, type PageState } from "@/features/editor/utils/pages";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaJsonSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaJsonSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaJsonSenzaCongelare(...a));

interface PdfLinkArea {
  x: number;
  y: number;
  width: number;
  height: number;
  url?: string;
  pageId?: string;
}

interface RasterPage {
  dataUrl: string;
  width: number;
  height: number;
  links: PdfLinkArea[];
}

type ExportObject = fabric.Object & {
  linkData?: string;
  linkPageId?: string;
  showInExport?: boolean;
  isWatermark?: boolean;
  watermarkMode?: string;
};

interface ExportEditorPdfOptions {
  canvas: fabric.Canvas;
  workspace: fabric.Object;
  pages: PageState[];
  activePageId: string;
  multiplier: number;
}

const exportVisibility = (canvas: fabric.StaticCanvas) => {
  const changed = canvas.getObjects().flatMap((object) => {
    const custom = object as ExportObject;
    const hide = isGuide(object) || custom.name === "note" || custom.showInExport === false;
    const target = hide ? false : custom.isWatermark && custom.watermarkMode === "export" ? true : object.visible;
    return target !== object.visible ? [{ object, visible: object.visible, target }] : [];
  });
  changed.forEach(({ object, target }) => object.set({ visible: target }));
  canvas.renderAll();
  return () => {
    changed.forEach(({ object, visible }) => object.set({ visible }));
    canvas.renderAll();
  };
};

const collectLinks = (canvas: fabric.StaticCanvas, workspace: fabric.Object): PdfLinkArea[] => {
  const left = workspace.left ?? 0;
  const top = workspace.top ?? 0;
  return canvas.getObjects().flatMap((object) => {
    const custom = object as ExportObject;
    const url = typeof custom.linkData === "string" && /^https?:\/\//i.test(custom.linkData.trim()) ? custom.linkData.trim() : undefined;
    const pageId = typeof custom.linkPageId === "string" && custom.linkPageId.trim() ? custom.linkPageId.trim() : undefined;
    if ((!url && !pageId) || object.visible === false) return [];
    const rect = object.getBoundingRect(true, true);
    const x = Math.max(0, rect.left - left);
    const y = Math.max(0, rect.top - top);
    return [{
      x,
      y,
      width: Math.max(1, Math.min(rect.width, Number(workspace.width) - x)),
      height: Math.max(1, Math.min(rect.height, Number(workspace.height) - y)),
      url,
      pageId,
    }];
  });
};

const rasterizeCanvas = (canvas: fabric.StaticCanvas, workspace: fabric.Object, multiplier: number): RasterPage => {
  const width = Number(workspace.width) || 900;
  const height = Number(workspace.height) || 1200;
  const restore = exportVisibility(canvas);
  try {
    return {
      dataUrl: canvas.toDataURL({
        format: "png",
        quality: 1,
        multiplier,
        width,
        height,
        left: workspace.left ?? 0,
        top: workspace.top ?? 0,
      }),
      width,
      height,
      links: collectLinks(canvas, workspace),
    };
  } finally {
    restore();
  }
};

const rasterizeStoredPage = (page: PageState, multiplier: number, fallbackWidth: number, fallbackHeight: number): Promise<RasterPage> =>
  new Promise((resolve, reject) => {
    const scratch = new fabric.StaticCanvas(document.createElement("canvas"));
    const finish = () => {
      normalizeWatermarkStack(scratch);
      const workspace = scratch.getObjects().find((object) => object.name === "clip") ?? createWorkspace(scratch, fallbackWidth, fallbackHeight);
      scratch.renderAll();
      try {
        resolve(rasterizeCanvas(scratch, workspace, multiplier));
      } catch (error) {
        reject(error);
      } finally {
        scratch.dispose();
      }
    };
    if (!page.json) {
      createWorkspace(scratch, fallbackWidth, fallbackHeight);
      finish();
      return;
    }
    try {
      void caricaJsonSenzaCongelare(scratch, JSON.parse(page.json))
        .then(finish)
        .catch((error) => { scratch.dispose(); reject(error); });
    } catch (error) {
      scratch.dispose();
      reject(error);
    }
  });

export async function buildEditorPagesPdf({ canvas, workspace, pages, activePageId, multiplier }: ExportEditorPdfOptions): Promise<jsPDF> {
  const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
  const completePages = pages.map((page) => page.id === activePageId ? { ...page, json: currentJson } : page);
  const fallbackWidth = Number(workspace.width) || 900;
  const fallbackHeight = Number(workspace.height) || 1200;
  const rasters: RasterPage[] = [];
  for (const page of completePages) {
    rasters.push(page.id === activePageId
      ? rasterizeCanvas(canvas, workspace, multiplier)
      : await rasterizeStoredPage(page, multiplier, fallbackWidth, fallbackHeight));
  }

  const first = rasters[0];
  const pdf = new jsPDF({
    orientation: first.width >= first.height ? "landscape" : "portrait",
    unit: "px",
    format: [first.width, first.height],
    hotfixes: ["px_scaling"],
    compress: true,
    putOnlyUsedFonts: true,
  });
  const pageNumberById = new Map(completePages.map((page, index) => [page.id, index + 1]));
  rasters.forEach((page, index) => {
    if (index > 0) pdf.addPage([page.width, page.height], page.width >= page.height ? "landscape" : "portrait");
    pdf.addImage(page.dataUrl, "PNG", 0, 0, page.width, page.height, undefined, "FAST");
    page.links.forEach((link) => {
      if (link.url) pdf.link(link.x, link.y, link.width, link.height, { url: link.url });
      const destination = link.pageId ? pageNumberById.get(link.pageId) : undefined;
      if (destination) pdf.link(link.x, link.y, link.width, link.height, { pageNumber: destination, top: 0 });
    });
  });
  return pdf;
}
