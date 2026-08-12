import {
  MAX_QR_TESTO,
  MARGINE_QR,
  corseScure,
  matriceQr,
  motivoQrIllegibile,
  type CorrezioneQr,
} from "../mcp/qr-mcp";

export interface PlannerQrBox {
  x: number;
  y: number;
  size: number;
}

export interface PlannerQrRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlannerQrVector {
  value: string;
  moduleCount: number;
  totalModuleCount: number;
  moduleSize: number;
  quietZoneModules: typeof MARGINE_QR;
  box: PlannerQrBox;
  darkRects: PlannerQrRect[];
}

export interface PlannerQrPdfAdapter {
  setFillColor(color: string): unknown;
  rect(x: number, y: number, width: number, height: number, style: "F"): unknown;
}

const finitePositive = (value: number) => Number.isFinite(value) && value > 0;

/**
 * Traduce il QR condiviso dell'editor in geometria indipendente da jsPDF.
 * La zona bianca di quattro moduli fa parte del quadrato: non puo essere
 * tagliata dal layout o dimenticata dal singolo renderer.
 */
export const buildPlannerQrVector = (
  value: string,
  box: PlannerQrBox,
  correction: CorrezioneQr = "M",
): PlannerQrVector => {
  const text = value.trim();
  if (!text || text.length > MAX_QR_TESTO) throw new Error("planner-qr-invalid-value");
  if (![box.x, box.y].every(Number.isFinite) || !finitePositive(box.size)) {
    throw new Error("planner-qr-invalid-box");
  }
  const matrix = matriceQr(text, correction);
  const totalModuleCount = matrix.lato + MARGINE_QR * 2;
  const moduleSize = box.size / totalModuleCount;
  const startX = box.x + MARGINE_QR * moduleSize;
  const startY = box.y + MARGINE_QR * moduleSize;
  const darkRects = corseScure(matrix).map((run) => ({
    x: startX + run.colonna * moduleSize,
    y: startY + run.riga * moduleSize,
    width: run.lunghezza * moduleSize,
    height: moduleSize,
  }));
  return {
    value: text,
    moduleCount: matrix.lato,
    totalModuleCount,
    moduleSize,
    quietZoneModules: MARGINE_QR,
    box: { ...box },
    darkRects,
  };
};

export const drawPlannerQrVector = (
  pdf: PlannerQrPdfAdapter,
  vector: PlannerQrVector,
  colors: { modules?: string; background?: string } = {},
) => {
  const modules = colors.modules ?? "#111111";
  const background = colors.background ?? "#FFFFFF";
  const reason = motivoQrIllegibile(modules, background);
  if (reason) throw new Error(`planner-qr-illegible: ${reason}`);
  pdf.setFillColor(background);
  pdf.rect(vector.box.x, vector.box.y, vector.box.size, vector.box.size, "F");
  pdf.setFillColor(modules);
  vector.darkRects.forEach((rect) => {
    pdf.rect(rect.x, rect.y, rect.width, rect.height, "F");
  });
};

export const renderPlannerQrVector = (
  pdf: PlannerQrPdfAdapter,
  value: string,
  box: PlannerQrBox,
  colors?: { modules?: string; background?: string },
) => {
  const vector = buildPlannerQrVector(value, box);
  drawPlannerQrVector(pdf, vector, colors);
  return vector;
};
