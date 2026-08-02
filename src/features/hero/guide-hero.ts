// ─────────────────────────────────────────────────────────────────────────────
// LE GUIDE DELLA HERO SUL FOGLIO (2/8, voce 13).
//
// Il calcolo sta in `zone-sicure.ts`, puro. Qui c'è solo il disegno.
//
// ── ⚠️ IL VINCOLO PIÙ IMPORTANTE: LE GUIDE NON ESCONO NELL'ESPORTAZIONE ──
// La richiesta lo diceva prima della funzione. E non è una promessa che si può
// mantenere «facendo attenzione»: si mantiene per **costruzione**. Ogni oggetto
// creato qui porta `showInExport: false`, che è la bandiera che
// `withExportObjectsHidden` (in `editor-exporters.ts`) già consulta per PNG,
// JPG, WebP, SVG e PDF. Non c'è un secondo elenco da tenere allineato: c'è il
// meccanismo che esiste dal giorno delle note.
//
// Sono anche `selectable: false, evented: false`: un oggetto di servizio che
// sta sopra il disegno **ruba i clic**, ed è costato una consegna il 26/7 col
// livello di ritocco del timbro clone. Restano comunque visibili nel pannello
// Livelli, che usa `setActiveObject`.
//
// ── E NON ENTRANO NELLA CRONOLOGIA ──
// Accendere e spegnere una guida non è una modifica al progetto: se lo fosse,
// Ctrl+Z riporterebbe indietro la guida invece dell'ultima cosa disegnata. Per
// questo si usa `canvas.add` con `excludeFromExport` **e** la bandiera nostra:
// il salvataggio automatico le ignora perché non fanno parte del disegno.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  controllaFocale,
  zonaSicura,
  type PuntoFocale,
} from "@/features/hero/zone-sicure";

import type { MisuraHero, PiattaformaHero } from "@/features/hero/formati-hero";

/** Il nome che identifica una guida della hero: è il modo per ritrovarle. */
export const NOME_GUIDA_HERO = "hero-guide";

const COLORE_ZONA = "#7C3AED";
const COLORE_FUORI = "#DC2626";

export interface OpzioniGuide {
  canvas: fabric.Canvas;
  misura: MisuraHero;
  piattaforma: PiattaformaHero;
  focale: PuntoFocale;
}

const origineFoglio = (canvas: fabric.Canvas): { x: number; y: number } => {
  const clip = canvas.getObjects().find((object) => object.name === "clip");
  if (!clip) return { x: 0, y: 0 };
  const rect = clip.getBoundingRect(true, true);
  return { x: rect.left, y: rect.top };
};

/** Le guide presenti adesso. Serve sia per toglierle sia per sapere se ci sono. */
export const guideHero = (canvas: fabric.Canvas): fabric.Object[] =>
  canvas.getObjects().filter((object) => object.name === NOME_GUIDA_HERO);

export const nascondiGuideHero = (canvas: fabric.Canvas): number => {
  const presenti = guideHero(canvas);
  for (const oggetto of presenti) canvas.remove(oggetto);
  if (presenti.length) canvas.requestRenderAll();
  return presenti.length;
};

/**
 * Disegna la zona sicura e il punto focale. Toglie prima le guide vecchie:
 * due zone sicure sovrapposte, di due formati diversi, sarebbero due promesse
 * contraddittorie disegnate una sopra l'altra.
 *
 * Restituisce quanti oggetti ha creato — non quanti intendeva creare.
 */
export const mostraGuideHero = ({
  canvas,
  misura,
  piattaforma,
  focale,
}: OpzioniGuide): number => {
  nascondiGuideHero(canvas);

  const zona = zonaSicura(misura, piattaforma);
  const origine = origineFoglio(canvas);
  const esito = controllaFocale(focale, misura, piattaforma);

  const comuni = {
    name: NOME_GUIDA_HERO,
    selectable: false,
    evented: false,
    excludeFromExport: true,
    objectCaching: false,
    // La bandiera che legge `withExportObjectsHidden`: è questa che tiene le
    // guide fuori da PNG, JPG, WebP, SVG e PDF.
    showInExport: false,
  } as unknown as fabric.IObjectOptions;

  const creati: fabric.Object[] = [];

  // Il rettangolo della zona sicura: tratteggiato, perché una linea continua
  // si legge come un elemento del disegno.
  creati.push(
    new fabric.Rect({
      ...comuni,
      left: origine.x + zona.left,
      top: origine.y + zona.top,
      width: zona.width,
      height: zona.height,
      fill: "",
      stroke: COLORE_ZONA,
      strokeWidth: 2,
      strokeDashArray: [10, 7],
      strokeUniform: true,
    }),
  );

  // Il punto focale: un cerchio con la croce dentro. Il cerchio da solo si
  // confonde con un elemento; la croce dice «questo è un riferimento».
  const fx = origine.x + focale.x * misura.w;
  const fy = origine.y + focale.y * misura.h;
  const colore = esito.dentro ? COLORE_ZONA : COLORE_FUORI;
  const raggio = Math.max(12, Math.round(Math.min(misura.w, misura.h) * 0.02));
  creati.push(
    new fabric.Circle({
      ...comuni,
      left: fx - raggio,
      top: fy - raggio,
      radius: raggio,
      fill: "",
      stroke: colore,
      strokeWidth: 2,
      strokeUniform: true,
    }),
  );
  creati.push(
    new fabric.Line([fx - raggio * 1.6, fy, fx + raggio * 1.6, fy], {
      ...comuni,
      stroke: colore,
      strokeWidth: 2,
      strokeUniform: true,
    }),
  );
  creati.push(
    new fabric.Line([fx, fy - raggio * 1.6, fx, fy + raggio * 1.6], {
      ...comuni,
      stroke: colore,
      strokeWidth: 2,
      strokeUniform: true,
    }),
  );

  for (const oggetto of creati) {
    canvas.add(oggetto);
    // In cima: una guida coperta dalla foto non guida nessuno.
    canvas.bringToFront(oggetto);
  }
  canvas.requestRenderAll();
  return creati.length;
};
