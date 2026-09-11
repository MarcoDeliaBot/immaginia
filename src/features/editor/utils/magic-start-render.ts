import { fabric } from "fabric";

import type { Editor } from "@/features/editor/types";

import type { OggettoProposto, PropostaMagicStart } from "./magic-start";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 148 (tranche 2, incarico 205) — IL DISEGNATORE DI MAGIC START.
// Prende la proposta PURA di `magic-start.ts` e la posa sulla tela con i
// Fabric veri dell'editor (idioma di `buildMagicDesign`): coordinate relative
// al foglio traslate sul workspace, `changeBackground`, ogni oggetto come
// LIVELLO separato e modificabile.
//
// ── I NOMI ── ogni oggetto porta `name: "magic-start:<tipo>"`: è il gancio
// che la prova e il pannello Livelli leggono per riconoscere la proposta.
//
// ── LE IMMAGINI ── in questa tranche non chiamano nessun motore (zero costi):
// diventano un segnaposto con il bordo tratteggiato, pronto da riempire.
//
// ── LE INDICAZIONI ── restano nel modulo puro (italiano fisso): mostrarle in
// 36 lingue è la tranche 3.
// ─────────────────────────────────────────────────────────────────────────────

const allineamentoFabric = (a: OggettoProposto["allineamento"]): "left" | "center" | "right" =>
  a === "centro" ? "center" : a === "destra" ? "right" : "left";

export const disegnaProposta = (editor: Editor, proposta: PropostaMagicStart): void => {
  const canvas = editor.canvas;
  const ws = editor.getWorkspace();
  if (!ws) return;

  const L = (ws.left ?? 0) as number;
  const T = (ws.top ?? 0) as number;

  editor.changeBackground(proposta.sfondo);

  const creati: fabric.Object[] = [];
  for (const o of proposta.oggetti as readonly OggettoProposto[]) {
    if (o.tipo === "titolo" || o.tipo === "sottotitolo" || o.tipo === "corpo") {
      creati.push(
        new fabric.Textbox(o.testo ?? "", {
          name: `magic-start:${o.tipo}`,
          left: L + o.x,
          top: T + o.y,
          width: o.larghezza,
          fontSize: o.dimensioneFont ?? 24,
          fill: o.coloreTesto ?? "#111827",
          textAlign: allineamentoFabric(o.allineamento),
        }),
      );
      continue;
    }
    // forma e immagine: una forma piena; l'immagine è un SEGNAPOSTO con il
    // bordo tratteggiato (nessun motore d'immagini in questa tranche).
    creati.push(
      new fabric.Rect({
        name: `magic-start:${o.tipo}`,
        left: L + o.x,
        top: T + o.y,
        width: o.larghezza,
        height: o.altezza,
        fill: o.coloreSfondo ?? "#E5E7EB",
        ...(o.tipo === "immagine"
          ? { stroke: "#9CA3AF", strokeDashArray: [6, 4], strokeWidth: 1.5 }
          : {}),
      }),
    );
  }

  for (const o of creati) canvas.add(o);

  const titolo = creati.find((o) => o.name === "magic-start:titolo");
  if (titolo) canvas.setActiveObject(titolo);
  canvas.requestRenderAll();
};
