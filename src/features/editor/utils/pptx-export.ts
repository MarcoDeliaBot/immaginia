// ─────────────────────────────────────────────────────────────────────────────
// Presentazioni V2 — export PowerPoint VERO (.pptx) con PptxGenJS (MIT).
// Strategia "grafica rasterizzata + testo modificabile":
//   per ogni pagina renderizziamo TUTTO tranne i testi di primo livello in
//   un'immagine di sfondo a piena slide (fedeltà perfetta: forme, decori,
//   cornici, immagini, gradienti…), poi rimettiamo sopra i textbox come veri
//   box di testo PowerPoint, modificabili da chi riceve il file.
// Restano rasterizzati (per scelta): testi ruotati, con effetti, con fill
// non-colore o dentro gruppi — meglio un pixel giusto che un testo storto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { loadStaticPage } from "@/features/editor/utils/page-render";

interface PageInput {
  /** JSON fabric serializzato della pagina ("" = pagina mai visitata → vuota) */
  json: string;
}

const PX_PER_INCH = 96;

// "#rgb", "#rrggbb", "rgb(...)", "rgba(...)" → "RRGGBB" per pptxgenjs
const toPptxColor = (fill: unknown): string | null => {
  if (typeof fill !== "string") return null;
  const s = fill.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1];
    return (
      h.length === 3 ? h.split("").map((c) => c + c).join("") : h
    ).toUpperCase();
  }
  const rgb = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.min(255, parseInt(n, 10)).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  }
  return null;
};

/** Un textbox di primo livello è "estraibile" come testo PowerPoint vero? */
const isEditableText = (o: fabric.Object): boolean => {
  if (o.type !== "textbox") return false;
  if ((o as any).showInExport === false) return false;
  const angle = ((o.angle ?? 0) % 360 + 360) % 360;
  if (angle > 0.5 && angle < 359.5) return false;
  if ((o as any).textEffect) return false;
  if ((o.opacity ?? 1) < 0.99) return false;
  if (toPptxColor(o.fill) === null) return false; // gradienti/pattern → raster
  return true;
};

export async function exportPagesToPptx(opts: {
  pages: PageInput[];
  fileName: string;
}): Promise<void> {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();

  // Il layout è unico per la presentazione: lo prendiamo dalla PRIMA pagina
  // con un workspace (per i deck le pagine sono tutte uguali, es. 1920×1080).
  let layoutW = 1920;
  let layoutH = 1080;
  const loaded: { sc: fabric.StaticCanvas; ws: fabric.Object | null }[] = [];
  for (const page of opts.pages) {
    const item = await loadStaticPage(page.json, layoutW, layoutH);
    if (item.ws && loaded.every((l) => !l.ws)) {
      layoutW = item.ws.getScaledWidth();
      layoutH = item.ws.getScaledHeight();
    }
    loaded.push(item);
  }
  const inchW = layoutW / PX_PER_INCH;
  const inchH = layoutH / PX_PER_INCH;
  pptx.defineLayout({ name: "IMMAGINIA", width: inchW, height: inchH });
  pptx.layout = "IMMAGINIA";

  for (const { sc, ws } of loaded) {
    const slide = pptx.addSlide();
    if (!ws) {
      // pagina mai visitata: slide bianca
      slide.background = { color: "FFFFFF" };
      continue;
    }
    const wsLeft = ws.left ?? 0;
    const wsTop = ws.top ?? 0;
    const wsW = ws.getScaledWidth();
    const wsH = ws.getScaledHeight();

    // Nel canvas di lavoro queste filigrane sono invisibili per mantenere il
    // master pulito; nel file esportato devono invece essere renderizzate.
    sc.getObjects().forEach((object) => {
      const custom = object as any;
      if (
        custom.isWatermark &&
        custom.watermarkMode === "export" &&
        custom.showInExport !== false
      ) {
        object.set({ visible: true });
      }
    });

    const texts = sc.getObjects().filter(isEditableText) as fabric.Textbox[];
    const hiddenFromExport = sc.getObjects().filter(
      (o) =>
        (o as any).showInExport === false ||
        (o as any).name === "note" ||
        (o as any).name === "guide",
    );
    [...new Set<fabric.Object>([...texts, ...hiddenFromExport])].forEach((o) =>
      o.set({ visible: false }),
    );
    sc.renderAll();
    const bg = sc.toDataURL({
      left: wsLeft,
      top: wsTop,
      width: wsW,
      height: wsH,
      format: "png",
      multiplier: 2,
    });
    slide.addImage({ data: bg, x: 0, y: 0, w: inchW, h: inchH });

    for (const tb of texts) {
      const color = toPptxColor(tb.fill) ?? "000000";
      const scaleY = tb.scaleY ?? 1;
      const weight = tb.fontWeight;
      slide.addText(tb.text ?? "", {
        x: ((tb.left ?? 0) - wsLeft) / PX_PER_INCH,
        y: ((tb.top ?? 0) - wsTop) / PX_PER_INCH,
        w: tb.getScaledWidth() / PX_PER_INCH,
        h: tb.getScaledHeight() / PX_PER_INCH,
        fontSize: Math.max(1, Math.round((tb.fontSize ?? 32) * scaleY * 0.75)),
        color,
        bold: weight === "bold" || Number(weight) >= 600,
        italic: tb.fontStyle === "italic",
        underline: tb.underline ? { style: "sng" } : undefined,
        fontFace: tb.fontFamily ?? "Arial",
        align: (tb.textAlign as "left" | "center" | "right" | "justify") ?? "left",
        valign: "top",
        margin: 0,
        lineSpacingMultiple: tb.lineHeight ?? 1.16,
      });
    }
    sc.dispose();
  }

  await pptx.writeFile({ fileName: opts.fileName });
}
