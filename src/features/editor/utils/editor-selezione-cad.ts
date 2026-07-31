// ─────────────────────────────────────────────────────────────────────────────
// L'AGGANCIO AL CANVAS della selezione CAD (31/7). La regola sta in
// `selezione-cad.ts`, che è puro e si misura contando; qui c'è solo il
// collegamento con Fabric.
//
// ── PERCHÉ STA IN `useCanvasEvents` E NON IN UN PANNELLO ──
// Stessa ragione dei connettori, delle cornici e del timbro: è **il gesto**,
// non un comando. Una regola di selezione che si stacca appena cambi strumento
// non è una regola.
//
// ── DOVE FABRIC LEGGE COSA, E PERCHÉ IL MOMENTO CONTA ──
// · `selectionFullyContained` viene letto in `_collectObjects`, cioè **al
//   rilascio**. Impostarlo durante il movimento è quindi sufficiente.
// · `_maybeGroupObjects` gira **prima** che Fabric emetta `mouse:up`: il nostro
//   gestore del rilascio arriva a selezione già calcolata. Per questo lo stato
//   si azzera a `mouse:down` e non a `mouse:up` — azzerarlo troppo presto
//   avrebbe rimesso l'intersezione un istante prima che venisse letta, e la
//   funzione sarebbe stata verde in ogni prova e morta nell'uso.
// · `selectionDashArray` viene letto a ogni ridisegno, quindi il tratteggio
//   compare nell'istante in cui il verso si decide.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  aggiornaVerso,
  iniziaTrascinamento,
  regoleDelVerso,
  type StatoVerso,
} from "@/features/editor/utils/selezione-cad";

/** Il gesto viene da un dito? Allora il verso non è una scelta deliberata. */
const conDito = (e: Event | undefined): boolean => {
  if (!e) return false;
  if (typeof TouchEvent !== "undefined" && e instanceof TouchEvent) return true;
  const tipo = (e as PointerEvent).pointerType;
  return tipo === "touch" || tipo === "pen";
};

const applica = (canvas: fabric.Canvas, stato: StatoVerso | null) => {
  const regole = regoleDelVerso(stato?.verso ?? null);
  const cambia = canvas.selectionFullyContained !== regole.selectionFullyContained;
  canvas.selectionFullyContained = regole.selectionFullyContained;
  canvas.selectionDashArray = [...regole.selectionDashArray];
  // Si ridisegna solo quando qualcosa è cambiato davvero: durante un
  // trascinamento questo codice gira a ogni movimento del mouse.
  if (cambia) canvas.requestRenderAll();
};

/**
 * Accende la convenzione CAD sul canvas. Torna la funzione che la stacca.
 */
export const attachSelezioneCad = (canvas: fabric.Canvas): (() => void) => {
  let stato: StatoVerso | null = null;

  const onDown = (event: fabric.IEvent) => {
    // ⚠️ QUESTA CONDIZIONE È COPIATA DA FABRIC, e deve restarlo.
    //
    // La prima versione diceva `if (event.target) return`, che sembra ovvio —
    // «se hai preso un oggetto non stai selezionando» — ed **era sbagliata**.
    // `_checkTarget` di Fabric richiede `visible && evented`, NON `selectable`:
    // il piano di lavoro bianco sotto al disegno viene restituito come target.
    // Quindi ogni trascinamento che comincia sul foglio — cioè praticamente
    // tutti — sarebbe uscito di qui, e la convenzione CAD non si sarebbe accesa
    // mai. Fabric intanto il suo rettangolo lo disegnava lo stesso.
    //
    // Il rettangolo nasce quando NON c'è un bersaglio *afferrabile*: la stessa
    // riga che governa `_groupSelector`. Trascinare un oggetto vero non è una
    // selezione e non deve decidere niente.
    const t = event.target as (fabric.Object & { isEditing?: boolean }) | undefined;
    const rettangolo =
      canvas.selection &&
      (!t || (!t.selectable && !t.isEditing && t !== canvas.getActiveObject()));
    if (!rettangolo) {
      stato = null;
      applica(canvas, null);
      return;
    }
    const p = canvas.getPointer(event.e);
    stato = iniziaTrascinamento(p.x, conDito(event.e));
    applica(canvas, stato);
  };

  const onMove = (event: fabric.IEvent) => {
    if (!stato) return;
    const p = canvas.getPointer(event.e);
    const prima = stato.verso;
    stato = aggiornaVerso(stato, p.x);
    if (stato.verso !== prima) applica(canvas, stato);
  };

  canvas.on("mouse:down", onDown);
  canvas.on("mouse:move", onMove);

  return () => {
    canvas.off("mouse:down", onDown);
    canvas.off("mouse:move", onMove);
    // Si lascia il canvas com'era: chi stacca la funzione non deve ereditare
    // una selezione che si comporta in un modo che nessuno ha più acceso.
    stato = null;
    applica(canvas, null);
  };
};
