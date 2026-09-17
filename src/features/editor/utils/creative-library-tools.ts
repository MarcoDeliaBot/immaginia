import { fabric } from "fabric";

import { TEXT_OPTIONS, type SvgAnimationOptions } from "@/features/editor/types";
import type { FontPairing } from "@/features/editor/utils/font-pairings";
import {
  fontPairingById,
  larghezzaCoppia,
} from "@/features/editor/utils/font-pairings";
import {
  ensureAddedObjectId,
  newEditorObjectId,
} from "@/features/editor/utils/object-id";
import { separaSottogruppo } from "@/features/editor/utils/svg-sottogruppo";
import type {
  ChartData,
  ChartLabels,
  ChartType,
} from "@/features/editor/utils/charts";

// ---------------------------------------------------------------------------
// LIBRERIA CREATIVA (#138): inserimento di grafici, icone SVG animate e coppie
// tipografiche. Estratti da use-editor.ts, che ha un tetto di righe bloccante:
// una funzione nuova paga il suo posto invece di far alzare il tetto (stessa
// regola di editor-text-tools.ts e editor-qr-composition.ts).
//
// addChart carica il motore di disegno con import() differito (chart-render.ts)
// solo quando si aggiunge un grafico: cosi il disegno Fabric non viaggia nel
// pacchetto iniziale dell editor. Comportamento identico all originale:
// stesse firme, stesso undo (skipSave), stessa serializzazione.
// ---------------------------------------------------------------------------

export interface CreativeLibraryDeps {
  canvas: fabric.Canvas;
  getWorkspace: () => fabric.Object | undefined;
  addToCanvas: (object: fabric.Object) => void;
  skipSave: { current: boolean };
  save: (skip?: boolean) => void;
}

export const createCreativeLibraryTools = ({
  canvas,
  getWorkspace,
  addToCanvas,
  skipSave,
  save,
}: CreativeLibraryDeps) => ({
    // ── Grafici (#62): gruppo di forme vere, separabile e colorabile ──
    addChart: async (type: ChartType, data: ChartData, labels?: ChartLabels) => {
      const { buildChart } = await import("@/features/editor/utils/chart-render");
      const group = buildChart(type, data, labels);
      if (!group) return;
      const ws = getWorkspace();
      const target = Math.min(ws?.width ?? 800, ws?.height ?? 800) * 0.7;
      group.scaleToWidth(target);
      addToCanvas(group);
    },
    // ── Elementi SVG (#63) ──
    addSvg: (
      svg: string,
      svgOptions?: {
        width?: number;
        label?: string;
        meta?: Record<string, unknown>;
        animation?: SvgAnimationOptions;
      },
    ) => {
      // ── VOCE 140, tranche 5 (253): IL SOTTO-GRUPPO ANIMATO ──
      // Con `animation.gruppo` l'SVG si separa in due file completi (stesso
      // viewBox), ognuno diventa un gruppo Fabric, e i due fratelli stanno in
      // UN gruppo di cima. La cima ha identità e NESSUNA animazione: trasporta,
      // non danza. `parte` ha identità propria e l'anim del preset: è l'unico
      // figlio che si muove (la regola della 239 fa il resto).
      const anim = svgOptions?.animation;
      if (anim?.gruppo) {
        const separato = separaSottogruppo(svg, anim.gruppo);
        if (separato) {
          fabric.loadSVGFromString(separato.resto, (oggettiResto, opzioniResto) => {
            fabric.loadSVGFromString(separato.parte, (oggettiParte, opzioniParte) => {
              if (!oggettiResto?.length || !oggettiParte?.length) return;
              const resto = fabric.util.groupSVGElements(oggettiResto, opzioniResto);
              const parte = fabric.util.groupSVGElements(oggettiParte, opzioniParte);
              const cima = new fabric.Group([resto, parte]);
              cima.scaleToWidth(svgOptions?.width ?? 140);
              Object.assign(
                cima,
                svgOptions?.label ? { label: svgOptions.label } : {},
                svgOptions?.meta ?? {},
              );
              ensureAddedObjectId(canvas, cima);
              const idParte = newEditorObjectId();
              Object.assign(parte, {
                objectId: idParte,
                anim: {
                  objectId: idParte,
                  entry: anim.entry ?? "nessuna",
                  exit: anim.exit ?? "nessuna",
                  loop: anim.loop ?? "nessuno",
                  delay: Math.max(0, anim.delay ?? 0),
                  duration: Math.max(0.1, anim.duration ?? 0.6),
                  // LETTERA 404: la velocità viaggia nel dato dell'oggetto.
                  velocita: anim.velocita ?? 1,
                },
              });
              addToCanvas(cima);
            });
          });
          return;
        }
        // gruppo assente o file sbilanciato: il percorso di oggi, tutto piatto
        console.warn(
          "[adesivi] gruppo animato non trovato:",
          anim.gruppo,
          "— l'adesivo entra intero, senza sotto-animazione",
        );
      }
      fabric.loadSVGFromString(svg, (objects, options) => {
        if (!objects?.length) return;
        const obj = fabric.util.groupSVGElements(objects, options);
        obj.scaleToWidth(svgOptions?.width ?? 140);
        Object.assign(obj, svgOptions?.label ? { label: svgOptions.label } : {}, svgOptions?.meta ?? {});

        // Le icone animate non sono una GIF opaca: restano gruppi SVG
        // colorabili. Il movimento entra nel documento prima di object:added,
        // così il primo salvataggio contiene già identità e animazione.
        if (svgOptions?.animation) {
          const objectId = ensureAddedObjectId(canvas, obj);
          const animation = svgOptions.animation;
          Object.assign(obj, {
            anim: {
              objectId,
              entry: animation.entry ?? "nessuna",
              exit: animation.exit ?? "nessuna",
              loop: animation.loop ?? "nessuno",
              delay: Math.max(0, animation.delay ?? 0),
              duration: Math.max(0.1, animation.duration ?? 0.6),
              // LETTERA 404: la velocità viaggia nel dato dell'oggetto.
              velocita: animation.velocita ?? 1,
            },
          });
        }
        addToCanvas(obj);
      });
    },
    // ── Abbinamenti tipografici (#138) ──────────────────────────────────
    // Titolo e corpo sono due Textbox indipendenti: una coppia deve essere
    // una buona partenza, non un gruppo sigillato impossibile da riscrivere.
    addTextPairing: async (
      pairingId: string,
      copy: { heading: string; body: string },
      pairingOverride?: FontPairing,
    ) => {
      // Voce 245: le coppie del database arrivano per oggetto intero.
      const pairing = pairingOverride ?? fontPairingById(pairingId);
      if (!pairing || !getWorkspace()) return;

      // ⚠️ SI MISURA DOPO AVER CARICATO, NON PRIMA. Un Textbox decide dove
      // andare a capo MISURANDO il testo con il contesto 2D, e lo fa
      // nell'istante in cui nasce. I font di Immaginia sono self-hosted e si
      // scaricano quando servono: se la coppia nascesse prima che la faccia sia
      // pronta, Fabric misurerebbe il ripiego di sistema e fisserebbe altezza e
      // andate a capo su metriche di un altro font — poi la faccia arriva, il
      // testo cambia forma e il riquadro resta quello sbagliato.
      // Si chiedono le facce ESATTE, peso compreso: `16px Fraunces` non
      // promette il 500. E' la stessa cura che `changeFontFamily` fa piu' in
      // basso in questo file.
      if (typeof document !== "undefined" && document.fonts?.load) {
        try {
          await Promise.all([
            document.fonts.load(
              `${pairing.titleWeight} 16px "${pairing.titleFont}"`,
            ),
            document.fonts.load(
              `${pairing.bodyWeight} 16px "${pairing.bodyFont}"`,
            ),
          ]);
        } catch {
          // Un font che non arriva non deve impedire l'inserimento: si va
          // avanti col ripiego, che e' meglio di nessun testo.
        }
      }

      // Il foglio si rilegge DOPO l'attesa: nel frattempo puo' essere cambiato
      // (formato, pagina) o l'editor puo' essere stato chiuso.
      const workspace = getWorkspace();
      const point = workspace?.getCenterPoint();
      if (!workspace || !point) return;

      const width = larghezzaCoppia(workspace.width ?? 900);
      const title = new fabric.Textbox(copy.heading, {
        ...TEXT_OPTIONS,
        left: point.x,
        top: point.y - 82,
        originX: "center",
        originY: "center",
        width,
        fontFamily: pairing.titleFont,
        fontWeight: pairing.titleWeight,
        fontSize: 68,
        fill: pairing.titleColor,
        textAlign: pairing.align,
        name: "font-pairing-title",
      });
      const body = new fabric.Textbox(copy.body, {
        ...TEXT_OPTIONS,
        left: point.x,
        top: point.y + 36,
        originX: "center",
        originY: "center",
        width,
        fontFamily: pairing.bodyFont,
        fontWeight: pairing.bodyWeight,
        fontSize: 28,
        lineHeight: 1.35,
        fill: pairing.bodyColor,
        textAlign: pairing.align,
        name: "font-pairing-body",
      });
      Object.assign(title, {
        fontPairingId: pairing.id,
        fontPairingRole: "title",
      });
      Object.assign(body, {
        fontPairingId: pairing.id,
        fontPairingRole: "body",
      });
      ensureAddedObjectId(canvas, title);
      ensureAddedObjectId(canvas, body);
      // Una coppia e' UN gesto solo. Senza questa parentesi `object:added`
      // salva una volta per testo: la cronologia registrerebbe prima il solo
      // titolo e poi la coppia, e un Annulla lascerebbe il titolo sul foglio.
      const previousSkip = skipSave.current;
      skipSave.current = true;
      try {
        canvas.add(title, body);
        canvas.setActiveObject(
          new fabric.ActiveSelection([title, body], { canvas }),
        );
        canvas.requestRenderAll();
      } finally {
        skipSave.current = previousSkip;
      }
      save();
    },
});
