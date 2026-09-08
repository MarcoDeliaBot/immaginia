// ─────────────────────────────────────────────────────────────────────────────
// MOCKUP DI PRODOTTO — la composizione (27/7, B4).
//
// Il catalogo e la geometria stanno in `product-mockups.ts` e non sanno che
// Fabric esiste. Qui c'è solo il disegno vero e proprio.
//
// ── PERCHÉ IL RISULTATO È UNA SOLA IMMAGINE ──
// Si potrebbe comporre un gruppo Fabric di venti sagome. Sarebbe un gruppo che
// l'utente può aprire, smontare per sbaglio e rompere — e che finisce nel JSON
// del progetto moltiplicando le righe salvate a ogni mockup. Un'immagine sola si
// sposta, si ridimensiona e si esporta come qualunque foto, e chi la guarda non
// deve sapere com'è fatta dentro.
//
// ── L'ORDINE DEI PASSAGGI NON È NEGOZIABILE ──
// prodotto → ritaglio sull'area → stampa → ombre in `multiply`. Le ombre DOPO
// la stampa: è quello che fa sembrare il disegno stampato invece che incollato.
// Metterle prima darebbe una figura piatta appoggiata sopra, ed è la differenza
// che si nota senza saperla spiegare.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";
import { enMockup } from "@/lib/i18n/en-mockup";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Anche l'azione dell'editor può caricare questo motore senza aprire il pannello.
registraDizionarioExtra(enMockup);

import {
  areaSize,
  areaTransform,
  fitDesign,
  fourthCorner,
  getMockup,
  type ProductMockup,
} from "@/features/editor/utils/product-mockups";
import { ensureAddedObjectId } from "@/features/editor/utils/object-id";

/** Disegna il prodotto con il disegno stampato dentro, e torna un PNG. */
export const renderMockup = (mockup: ProductMockup, design: HTMLImageElement): string => {
  const el = document.createElement("canvas");
  el.width = mockup.width;
  el.height = mockup.height;
  const ctx = el.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = mockup.base;
  ctx.fillRect(0, 0, mockup.width, mockup.height);
  for (const forma of mockup.shapes) {
    ctx.save();
    ctx.globalAlpha = forma.opacity ?? 1;
    ctx.fillStyle = forma.fill;
    ctx.fill(new Path2D(forma.d));
    ctx.restore();
  }

  for (const faccia of mockup.faces) {
    const { area } = faccia;
    const quarto = fourthCorner(area);
    const { w, h } = areaSize(area);
    const m = areaTransform(area, w, h);
    if (!m) continue;

    ctx.save();
    // Il ritaglio sull'area: ciò che avanza del disegno esce dai bordi del
    // prodotto e va tagliato, o si vedrebbe la stampa debordare nell'aria.
    ctx.beginPath();
    ctx.moveTo(area.origin.x, area.origin.y);
    ctx.lineTo(area.right.x, area.right.y);
    ctx.lineTo(quarto.x, quarto.y);
    ctx.lineTo(area.down.x, area.down.y);
    ctx.closePath();
    ctx.clip();

    ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    const fit = fitDesign(w, h, design.naturalWidth, design.naturalHeight);
    ctx.drawImage(
      design,
      fit.dx,
      fit.dy,
      design.naturalWidth * fit.scale,
      design.naturalHeight * fit.scale,
    );
    ctx.restore();

    if (faccia.shade > 0) {
      // Una faccia laterale riceve meno luce: senza questo, la scatola sembra
      // aperta e piatta invece che girata.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(area.origin.x, area.origin.y);
      ctx.lineTo(area.right.x, area.right.y);
      ctx.lineTo(quarto.x, quarto.y);
      ctx.lineTo(area.down.x, area.down.y);
      ctx.closePath();
      ctx.globalAlpha = faccia.shade;
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.restore();
    }
  }

  for (const ombra of mockup.shading) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = ombra.opacity;
    ctx.fillStyle = ombra.fill;
    ctx.fill(new Path2D(ombra.d));
    ctx.restore();
  }

  return el.toDataURL("image/png");
};

export const createMockupTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => ({
  /**
   * Applica un mockup al disegno corrente.
   *
   * La fotografia del foglio si scatta **prima** di aggiungere il mockup, o al
   * secondo si stamperebbe il mockup dentro sé stesso — una scatola con sopra la
   * foto di quella scatola. È il difetto che si vede solo alla seconda prova.
   */
  applyMockup: async (id: string): Promise<boolean> => {
    const mockup = getMockup(id);
    if (!mockup) return false;

    const sorgente = canvas.toDataURL({ format: "png", multiplier: 1 });
    const design = await new Promise<HTMLImageElement | null>((risolvi) => {
      const img = new Image();
      img.onload = () => risolvi(img);
      img.onerror = () => risolvi(null);
      img.src = sorgente;
    });
    if (!design || !design.naturalWidth) return false;

    const png = renderMockup(mockup, design);
    if (!png) return false;

    const oggetto = await new Promise<fabric.Image | null>((risolvi) => {
      fabric.Image.fromURL(
        png,
        (immagine) => risolvi(immagine ?? null),
        { crossOrigin: "anonymous" },
      );
    });
    if (!oggetto) return false;

    // Entra intero nel foglio invece che a misura naturale: un mockup più grande
    // della pagina nascerebbe fuori campo, e sembrerebbe che non sia successo
    // niente.
    const foglio = canvas.getObjects().find((o) => (o as { name?: string }).name === "clip");
    const larghezza = foglio?.width ?? canvas.getWidth();
    const altezza = foglio?.height ?? canvas.getHeight();
    const scala = Math.min(
      (larghezza * 0.8) / mockup.width,
      (altezza * 0.8) / mockup.height,
      1,
    );
    oggetto.set({
      left: (foglio?.left ?? 0) + (larghezza - mockup.width * scala) / 2,
      top: (foglio?.top ?? 0) + (altezza - mockup.height * scala) / 2,
      scaleX: scala,
      scaleY: scala,
    });
    (oggetto as fabric.Image & { label?: string }).label = mockup.id;

    canvas.add(oggetto);
    ensureAddedObjectId(canvas, oggetto);
    canvas.setActiveObject(oggetto);
    canvas.requestRenderAll();
    save();
    return true;
  },
});
