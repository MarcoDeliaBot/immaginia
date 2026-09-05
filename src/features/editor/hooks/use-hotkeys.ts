import { fabric } from "fabric";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useRef } from "react";
import { useEvent } from "react-use";

import {
  apriEtichettaConnettore,
  selectedConnectorId,
} from "@/features/editor/utils/connector-links";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
import {
  cancellazioneConsentita,
} from "@/features/editor/utils/elementi-pro";
import {
  apriTestoDellaForma,
  puoAvereTestoDentro,
} from "@/features/editor/utils/shape-text";

// Spostamento con le frecce: 1px, con Shift 10px (standard Canva/Figma).
const NUDGE: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

interface UseHotkeysProps {
  canvas: fabric.Canvas | null;
  undo: () => void;
  redo: () => void;
  save: (skip?: boolean) => void;
  copy: () => void;
  paste: () => void;
}

const isLocked = (o: fabric.Object) => !!o.locked;

export const useHotkeys = ({ canvas, undo, redo, save, copy, paste }: UseHotkeysProps) => {
  // VOCE 293 tranche 0: il Canc non cancella gli elementi Pro di chi non paga.
  const { puoAprire } = usePaywall();
  // Una raffica di frecce = UN solo passo di undo: salviamo poco dopo l'ultima.
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEvent("keydown", (event) => {
    const isCtrlKey = event.ctrlKey || event.metaKey;
    const isBackspace = event.key === "Backspace";
    const isInput = ["INPUT", "TEXTAREA"].includes((event.target as HTMLElement).tagName);

    if (isInput) return;

    const deleteSelected = () => {
      if (!canvas) return;
      // gli elementi bloccati non si eliminano
      canvas
        .getActiveObjects()
        .filter((o) => !isLocked(o) && cancellazioneConsentita(o, puoAprire))
        .forEach((o) => canvas.remove(o));
      canvas.discardActiveObject();
      canvas.renderAll();
    };

    // ESC = deseleziona (26/7). Mancava, ed è la scorciatoia che chiunque
    // arrivi da un altro editor prova per prima. Se un testo è in modifica
    // Fabric la usa già per uscire dal testo: lì non ci mettiamo in mezzo,
    // altrimenti un solo Esc farebbe due cose insieme.
    if (event.key === "Escape" && canvas) {
      const active = canvas.getActiveObject() as fabric.IText | null;
      if (active && (active as { isEditing?: boolean }).isEditing) return;
      if (canvas.getActiveObjects().length) {
        canvas.discardActiveObject();
        canvas.requestRenderAll();
      }
      return;
    }

    // Trova e sostituisci (140): Ctrl+F apre la finestra, come Canva —
    // preventDefault per non aprire la ricerca del browser. Il guard isInput
    // sopra ha già fatto return: in un campo di testo Ctrl+F resta del campo.
    if (isCtrlKey && event.key === "f") {
      event.preventDefault();
      window.dispatchEvent(new Event("immaginia:trova"));
      return;
    }

    // La scheda delle scorciatoie (138): il «?» (Shift+/ sulle tastiere
    // it/us) apre il riquadro, con lo stesso canale del bottone in footer.
    // Il guard isInput sopra ha già fatto return: dentro un campo di testo
    // il punto interrogativo si SCRIVE, come deve.
    if (event.key === "?") {
      event.preventDefault();
      window.dispatchEvent(new Event("immaginia:scorciatoie"));
      return;
    }

    // F2 = scrivi sulla freccia selezionata (voce 43, 13/8). È la strada da
    // tastiera per le etichette dei connettori: col mouse è il doppio clic,
    // ma un doppio clic non lo si può fare senza mouse, e un'etichetta
    // raggiungibile solo col mouse non è raggiungibile da tutti. F2 è il tasto
    // che ovunque significa «rinomina questo».
    if (event.key === "F2" && canvas) {
      const id = selectedConnectorId(canvas);
      if (id) {
        event.preventDefault();
        apriEtichettaConnettore(canvas, id);
        return;
      }
      // …e se non è una freccia ma una CASELLA, lo stesso tasto ci scrive
      // dentro. Col mouse è il doppio clic; senza mouse un doppio clic non
      // esiste, e una casella su cui si può scrivere solo col mouse non è una
      // casella su cui possono scrivere tutti.
      const attivo = canvas.getActiveObject();
      if (puoAvereTestoDentro(attivo)) {
        event.preventDefault();
        // Il motore del testo-nella-forma arriva differito, ma quando il canvas
        // e' interattivo `initShapeText` l'ha gia' caricato e messo in cache:
        // `apriTestoDellaForma` torna una Promise che si risolve nello stesso
        // giro. Il cancello `puoAvereTestoDentro` e' eager, quindi qui si decide
        // (e si consuma il tasto) senza attendere alcun import.
        void apriTestoDellaForma(canvas, attivo);
        return;
      }
    }

    // delete key
    if (event.keyCode === 46) {
      deleteSelected();
    }

    if (isBackspace) {
      deleteSelected();
    }

    // Ctrl+Z = annulla · Ctrl+Shift+Z = ripeti (event.key diventa "Z" con Shift)
    if (isCtrlKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }

    if (isCtrlKey && event.key === "y") {
      event.preventDefault();
      redo();
    }

    if (isCtrlKey && event.key === "c") {
      event.preventDefault();
      copy();
    }

    // Ctrl+V: gestito dall'evento "paste" nativo (vedi editor.tsx) così
    // funziona anche con immagini/testo copiati FUORI da Immaginia.

    if (isCtrlKey && event.key === "s") {
      event.preventDefault();
      // ⚠️ IN DEMO NON BASTA CHE NON SUCCEDA NIENTE. La coda di
      // salvataggio gia' si ferma da sola (`editor.tsx`, `if (demo)
      // return`), quindi nessun PATCH partiva nemmeno prima: ma chi preme
      // Ctrl+S sta CHIEDENDO di salvare, e riceveva silenzio. Un comando
      // che non risponde si legge come un guasto, e la persona lo ripete.
      // ⚠️ `preventDefault` resta PRIMA e fuori dal divieto: senza, il
      // browser aprirebbe «Salva pagina con nome» sopra la nostra finestra.
      if (bloccaInDemo("salva")) return;
      save(true);
    }

    // Ctrl+G = raggruppa · Ctrl+Shift+G = separa
    if (isCtrlKey && event.key.toLowerCase() === "g") {
      event.preventDefault();
      if (!canvas) return;

      if (event.shiftKey) {
        const active = canvas.getActiveObject();
        if (active?.type === "group" && !isLocked(active)) {
          const sel = (active as fabric.Group).toActiveSelection();
          canvas.fire("selection:created", { selected: sel.getObjects() });
          canvas.renderAll();
          save();
        }
      } else {
        const objs = canvas
          .getActiveObjects()
          .filter((o) => o.name !== "guide" && o.name !== "clip" && !isLocked(o));
        if (objs.length > 1) {
          canvas.discardActiveObject();
          const sel = new fabric.ActiveSelection(objs, { canvas });
          canvas.setActiveObject(sel);
          const group = sel.toGroup();
          group.set({ name: "group" });
          canvas.fire("selection:created", { selected: [group] });
          canvas.renderAll();
          save();
        }
      }
    }

    if (isCtrlKey && event.key === "a") {
      event.preventDefault();
      canvas?.discardActiveObject();

      // seleziona tutto tranne foglio, guide ed elementi bloccati
      const allObjects = canvas
        ?.getObjects()
        .filter(
          (object) =>
            object.selectable &&
            object.name !== "guide" &&
            !isLocked(object),
        );

      canvas?.setActiveObject(new fabric.ActiveSelection(allObjects, { canvas }));
      canvas?.renderAll();
    }

    // Ctrl+D = duplica (identico al menu tasto destro)
    if (isCtrlKey && event.key.toLowerCase() === "d") {
      event.preventDefault();
      copy();
      paste();
    }

    // ── Ordine dei livelli — standard condiviso Canva/Figma/Photoshop ──
    // Ctrl+]  porta avanti · Ctrl+[  porta indietro
    // Ctrl+Alt+]  primo piano · Ctrl+Alt+[  secondo piano
    // (uso event.code così funziona anche su layout non-US, dove Alt può
    //  cambiare il carattere prodotto dal tasto).
    const isBracketRight =
      event.code === "BracketRight" || event.key === "]";
    const isBracketLeft = event.code === "BracketLeft" || event.key === "[";
    if (isCtrlKey && (isBracketRight || isBracketLeft) && canvas) {
      event.preventDefault();
      const clip = canvas.getObjects().find((o) => o.name === "clip");
      const objs = canvas.getActiveObjects();
      objs.forEach((o) => {
        if (isBracketRight) {
          event.altKey ? canvas.bringToFront(o) : canvas.bringForward(o);
        } else {
          event.altKey ? canvas.sendToBack(o) : canvas.sendBackwards(o);
        }
      });
      clip?.sendToBack(); // il foglio resta sempre in fondo
      canvas.renderAll();
      if (objs.length) save();
    }

    // ── Spostamento con le frecce (1px · Shift 10px) ──────────────────────
    // Sposta l'oggetto o l'intera selezione attiva. Niente Ctrl (là le frecce
    // non c'entrano). Nel testo in modifica il guard isInput ha già fatto
    // return, quindi le frecce muovono il cursore, non l'oggetto.
    const delta = NUDGE[event.key];
    if (delta && canvas && !isCtrlKey) {
      const active = canvas.getActiveObject();
      if (active && !isLocked(active) && active.name !== "clip") {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        active.set({
          left: (active.left ?? 0) + delta[0] * step,
          top: (active.top ?? 0) + delta[1] * step,
        });
        active.setCoords();
        canvas.requestRenderAll();
        // un solo salvataggio per raffica → un solo Ctrl+Z
        if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
        nudgeTimer.current = setTimeout(() => save(), 350);
      }
    }
  });
};
