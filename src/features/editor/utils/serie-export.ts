// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DELLA SERIE, FUORI DALL'APERTURA (voce 266, tetto di peso).
//
// Rasterizzare duecento righe e comporre uno zip è lavoro di EXPORT: chi apre
// l'editor non lo usa mai. Tutto sta qui, raggiunto con import() da
// `editor-bulk` — le semantiche (riga→file, tetto, nome) restano lì.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { BULK_MAX, type CsvTable } from "@/features/editor/utils/csv-bulk";
import { isGuide } from "@/features/editor/utils/grid-guides";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

import type { FormatoSerie } from "@/features/editor/utils/editor-bulk";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): come gli altri confini.
const caricaJsonSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaJsonSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaJsonSenzaCongelare(...a));

// ── IL FOGLIO, NON LA FINESTRA ──
// Il canvas dell'editor è più grande del foglio e ha dentro guide, note e
// oggetti «solo sullo schermo». L'export giusto è il ritaglio sul foglio
// (l'oggetto `clip` del workspace) con le stesse regole di visibilità della
// filiera PDF: guide e note fuori, watermark da export dentro.
const visibilitaExport = (scratch: fabric.StaticCanvas) => {
  const mosse = scratch.getObjects().flatMap((object) => {
    const o = object as fabric.Object & { showInExport?: boolean; name?: string };
    const nascondi = isGuide(object) || o.name === "note" || o.showInExport === false;
    const target = nascondi ? false : object.visible;
    return target !== object.visible ? [{ object, target }] : [];
  });
  mosse.forEach(({ object, target }) => object.set({ visible: target }));
  scratch.renderAll();
  return () => {
    mosse.forEach(({ object, target }) => object.set({ visible: target }));
    scratch.renderAll();
  };
};

type PaginaRaster = { dataUrl: string; width: number; height: number };

const rasterizzaRiga = (scratch: fabric.StaticCanvas, multiplier: number): PaginaRaster => {
  const width = scratch.getWidth();
  const height = scratch.getHeight();
  const clip = scratch.getObjects().find((o) => o.name === "clip");
  const left = clip ? (clip.left ?? 0) : 0;
  const top = clip ? (clip.top ?? 0) : 0;
  const latoX = clip ? Number(clip.width) || width : width;
  const latoY = clip ? Number(clip.height) || height : height;
  const restore = visibilitaExport(scratch);
  try {
    return {
      dataUrl: scratch.toDataURL({
        format: "png",
        quality: 1,
        multiplier,
        width: latoX,
        height: latoY,
        left,
        top,
      }),
      width: latoX,
      height: latoY,
    };
  } finally {
    restore();
  }
};

/** Un canvas di lavoro delle stesse misure della finestra dell'editor. */
const telaDiLavoro = (latoX: number, latoY: number): fabric.StaticCanvas =>
  new fabric.StaticCanvas(null, { width: latoX, height: latoY });

/**
 * Il disegno con i valori della prima riga già dentro, reso piccolo.
 *
 * L'anteprima della voce 266: si vede che cosa uscirà PRIMA di generare
 * duecento file. ~360 px di lato bastano a leggere un nome.
 */
export const anteprimaSerie = async (
  rigaJson: string,
  latoX: number,
  latoY: number,
): Promise<string | null> => {
  const scratch = telaDiLavoro(latoX, latoY);
  try {
    await caricaJsonSenzaCongelare(scratch, rigaJson);
    normalizeWatermarkStack(scratch);
    const lato = Math.max(latoX, latoY) || 1;
    return rasterizzaRiga(scratch, Math.min(1, 360 / lato)).dataUrl;
  } catch {
    return null;
  } finally {
    scratch.dispose();
  }
};

/**
 * Ogni riga diventa UN file (PNG o PDF) dentro uno zip.
 *
 * Il tetto si rispetta QUI, non solo nel pannello: una funzione che dice
 * «duecento» e poi ne esporta di più è una bugia con un avanzamento verosimile.
 */
export const creaZipSerie = async ({
  righeJson,
  table,
  latoX,
  latoY,
  nome,
  formato,
  onProgress,
}: {
  righeJson: string[];
  table: CsvTable;
  latoX: number;
  latoY: number;
  nome: (row: readonly string[], index: number) => string;
  formato: FormatoSerie;
  onProgress?: (fatte: number, totale: number) => void;
}): Promise<Blob | null> => {
  const righe = table.rows.slice(0, BULK_MAX);
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  // jsPDF solo se il formato lo chiede: il ramo PNG non lo carica mai.
  const moduloPdf = formato === "pdf" ? await import("jspdf") : null;

  const scratch = telaDiLavoro(latoX, latoY);
  try {
    for (let i = 0; i < righe.length; i++) {
      const row = righe[i];
      await caricaJsonSenzaCongelare(scratch, righeJson[i]);
      normalizeWatermarkStack(scratch);
      const pagina = rasterizzaRiga(scratch, 1);
      if (formato === "pdf" && moduloPdf) {
        // Un PDF PER riga (voce 266): la tipografia stampa un file alla
        // volta, non vorrebbe un unico volume da duecento pagine.
        // jsPDF scrive in px con px_scaling, come la filiera PDF esistente.
        const { jsPDF } = moduloPdf;
        const pdf = new jsPDF({
          orientation: pagina.width >= pagina.height ? "landscape" : "portrait",
          unit: "px",
          format: [pagina.width, pagina.height],
          hotfixes: ["px_scaling"],
          compress: true,
          putOnlyUsedFonts: true,
        });
        pdf.addImage(pagina.dataUrl, "PNG", 0, 0, pagina.width, pagina.height, undefined, "FAST");
        zip.file(`${nome(row, i)}.pdf`, pdf.output("arraybuffer"));
      } else {
        const base64 = pagina.dataUrl.split(",")[1] ?? "";
        zip.file(`${nome(row, i)}.png`, base64, { base64: true });
      }
      onProgress?.(i + 1, righe.length);
    }
    return await zip.generateAsync({ type: "blob" });
  } catch {
    return null;
  } finally {
    scratch.dispose();
  }
};
