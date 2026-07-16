import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Tabelle (#73) — griglia di rettangoli + testi come GRUPPO di livelli veri.
// Intestazione col viola del brand, righe alternate. Ctrl+Shift+G per
// separare e modificare ogni cella. Zero librerie, export vettoriale.
// ─────────────────────────────────────────────────────────────────────────────

export const buildTable = (rows: number, cols: number): fabric.Group => {
  const W = 680;
  const rowH = 58;
  const colW = W / cols;
  const objs: fabric.Object[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isHead = r === 0;
      objs.push(
        new fabric.Rect({
          left: c * colW,
          top: r * rowH,
          width: colW,
          height: rowH,
          fill: isHead ? "#7C3AED" : r % 2 ? "#F6F4FB" : "#FFFFFF",
          stroke: "#E7E2F3",
          strokeWidth: 1,
        }),
      );
      objs.push(
        new fabric.Textbox(isHead ? `Titolo ${c + 1}` : "Testo", {
          left: c * colW + 12,
          top: r * rowH + rowH / 2 - (isHead ? 11 : 10),
          width: colW - 24,
          fontSize: isHead ? 18 : 16,
          fontFamily: "Inter",
          fontWeight: isHead ? 700 : 400,
          fill: isHead ? "#FFFFFF" : "#1A1533",
          // @ts-ignore — richiesto dal loader JSON
          styles: {},
        }),
      );
    }
  }

  const group = new fabric.Group(objs, { name: "table" });
  (group as any).label = "Tabella";
  return group;
};
