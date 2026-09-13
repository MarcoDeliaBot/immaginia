import { fabric } from "fabric";
import { geometriaSegniTaglio } from "@/features/editor/utils/segni-taglio";
import { jsPDF } from "jspdf";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { isGuide } from "@/features/editor/utils/grid-guides";
import { createWorkspace, type PageState } from "@/features/editor/utils/pages";
import { fisicoDaPixel, resaPdfDi } from "@/lib/server/misura-fisica";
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
  /** VOCE 19 (pezzo 3): segni di taglio nel margine di bleed (se > 0). */
  segniTaglio?: boolean;
  bleedPx?: number;
  /** VOCE 288/184, FASE 3 (374): chi è il documento — se `unita ≠ "px"` la
   *  resa è la densità del documento (scala 1) e la pagina è in mm fisici. */
  documento?: { unita: string; dpi: number };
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

const rasterizeCanvas = (
  canvas: fabric.StaticCanvas,
  workspace: fabric.Object,
  multiplier: number,
  comprimi = false,
): RasterPage => {
  const width = Number(workspace.width) || 900;
  const height = Number(workspace.height) || 1200;
  const restore = exportVisibility(canvas);
  try {
    return {
      // VOCE 297 (242): con «Comprimi» le pagine escono in JPEG 0,85 invece
      // di PNG senza perdita — il compress di jsPDF è già acceso da sempre.
      dataUrl: canvas.toDataURL({
        format: comprimi ? "jpeg" : "png",
        quality: comprimi ? 0.85 : 1,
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

export async function buildEditorPagesPdf({
  canvas,
  workspace,
  pages,
  activePageId,
  multiplier,
  segniTaglio = false,
  bleedPx = 0,
  comprimi = false,
  documento,
}: ExportEditorPdfOptions & {
  comprimi?: boolean;
  documento?: { unita: string; dpi: number };
}): Promise<jsPDF> {
  const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
  const completePages = pages.map((page) => page.id === activePageId ? { ...page, json: currentJson } : page);
  const fallbackWidth = Number(workspace.width) || 900;
  const fallbackHeight = Number(workspace.height) || 1200;

  // ── VOCE 288/184, FASE 3 (374): LA RESA ALLA QUALITÀ DEL DOCUMENTO ──
  // Un documento carta (unita ≠ px) esce alla PROPRIA densità: la tela è
  // nata 2480×3508 per un A4 a 300 DPI, quindi il raster va fatto a scala 1
  // (il moltiplicatore ×3 della stampa la gonfierebbe a 600 DPI oltre la
  // promessa) e la pagina jsPDF va dichiarata in MILLIMETRI fisici
  // (210×297), non in px. Per i documenti px: il percorso di oggi, intatto.
  const resa = documento
    ? resaPdfDi(
        { larghezza: Number(workspace.width) || fallbackWidth, altezza: Number(workspace.height) || fallbackHeight },
        documento,
        multiplier,
      )
    : null;
  const moltiplicatoreResa = resa ? resa.moltiplicatore : multiplier;
  const unitaPagina: "px" | "mm" = resa?.pagina.unita ?? "px";
  const rasters: RasterPage[] = [];
  for (const page of completePages) {
    rasters.push(page.id === activePageId
      ? rasterizeCanvas(canvas, workspace, moltiplicatoreResa, comprimi)
      : await rasterizeStoredPage(page, moltiplicatoreResa, fallbackWidth, fallbackHeight));
  }

  const first = rasters[0];
  // VOCE 19 (pezzo 3): con i segni di taglio la pagina è il foglio ALLARGATO
  // del bleed per lato; il disegno resta del foglio vero, centrato.
  // In mm il bleed si converte (i px del foglio alla densità del documento).
  const aggiuntaPx = segniTaglio && bleedPx > 0 ? bleedPx : 0;
  // il bleed si converte px→mm SOLO quando la pagina è in mm; per i
  // documenti px resta in px, l'unità della pagina (com'era).
  const aggiunta =
    aggiuntaPx > 0 && unitaPagina === "mm" && documento && documento.dpi
      ? (aggiuntaPx * 25.4) / documento.dpi
      : aggiuntaPx;
  // Per i documenti carta la pagina jsPDF è quella FISICA (resa, mm); per
  // i documenti px ogni pagina resta della propria raster (com'era).
  const inMm = unitaPagina === "mm" && resa !== null;
  const pagLargo = (w: number) => (inMm && resa ? resa.pagina.larghezza : w);
  const pagAlto = (h: number) => (inMm && resa ? resa.pagina.altezza : h);
  const pdf = new jsPDF({
    orientation: first.width >= first.height ? "landscape" : "portrait",
    unit: unitaPagina,
    format: [pagLargo(first.width) + aggiunta * 2, pagAlto(first.height) + aggiunta * 2],
    hotfixes: unitaPagina === "px" ? ["px_scaling"] : [],
    compress: true,
    putOnlyUsedFonts: true,
  });
  const pageNumberById = new Map(completePages.map((page, index) => [page.id, index + 1]));
  rasters.forEach((page, index) => {
    if (index > 0)
      pdf.addPage(
        [pagLargo(page.width) + aggiunta * 2, pagAlto(page.height) + aggiunta * 2],
        page.width >= page.height ? "landscape" : "portrait",
      );
    // le dimensioni del disegno sono nell'UNITÀ della pagina: mm per i
    // documenti carta (il raster 2480×3508 riempie 210×297 mm), px per gli
    // schermo; i link, raccolti in px della tela, si scalano a mm.
    const scala = unitaPagina === "mm" && documento && documento.dpi ? 25.4 / documento.dpi : 1;
    const disegnoLargo = pagLargo(page.width);
    const disegnoAlto = pagAlto(page.height);
    pdf.addImage(
      page.dataUrl,
      comprimi ? "JPEG" : "PNG",
      aggiunta,
      aggiunta,
      disegnoLargo,
      disegnoAlto,
      undefined,
      "FAST",
    );
    page.links.forEach((link) => {
      if (link.url) pdf.link(link.x * scala + aggiunta, link.y * scala + aggiunta, link.width * scala, link.height * scala, { url: link.url });
      const destination = link.pageId ? pageNumberById.get(link.pageId) : undefined;
      if (destination)
        pdf.link(link.x * scala + aggiunta, link.y * scala + aggiunta, link.width * scala, link.height * scala, { pageNumber: destination, top: 0 });
    });
    if (aggiunta > 0) {
      // I segni si disegnano DOPO l'immagine, nell'unità della pagina
      const segni = geometriaSegniTaglio(disegnoLargo, disegnoAlto, aggiunta);
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.4);
      for (const s of segni) pdf.line(s.x1, s.y1, s.x2, s.y2);
    }
  });
  return pdf;
}
