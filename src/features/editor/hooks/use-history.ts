import { fabric } from "fabric";
import { useCallback, useRef, useState } from "react";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { ensureCanvasObjectIds } from "@/features/editor/utils/object-id";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaEProsegui = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaEProsegui"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaEProsegui(...a));

interface UseHistoryProps {
  canvas: fabric.Canvas | null;
  saveCallback?: (values: {
    json: string;
    height: number;
    width: number;
  }) => void;
};

export const MAX_HISTORY_ENTRIES = 50;
const MAX_HISTORY_CHARACTERS = 12_000_000;

const trimHistory = (history: string[]) => {
  while (history.length > MAX_HISTORY_ENTRIES) history.shift();
  let characters = history.reduce(
    (total, snapshot) => total + snapshot.length,
    0,
  );
  // Conserva sempre stato corrente + almeno un Annulla, anche se un singolo
  // documento con immagini incorporate supera da solo il budget indicativo.
  while (history.length > 2 && characters > MAX_HISTORY_CHARACTERS) {
    characters -= history[0].length;
    history.shift();
  }
};

export const useHistory = ({ canvas, saveCallback }: UseHistoryProps) => {
  const [historyIndex, commitHistoryIndex] = useState(0);
  const historyIndexRef = useRef(0);
  const canvasHistory = useRef<string[]>([]);
  const skipSave = useRef(false);
  const historyBusyRef = useRef(false);

  const setHistoryIndex = useCallback<React.Dispatch<React.SetStateAction<number>>>(
    (value) => {
      const next =
        typeof value === "function" ? value(historyIndexRef.current) : value;
      historyIndexRef.current = next;
      commitHistoryIndex(next);
    },
    [],
  );

  const canUndo = useCallback(() => {
    return historyIndex > 0;
  }, [historyIndex]);

  const canRedo = useCallback(() => {
    return historyIndex < canvasHistory.current.length - 1;
  }, [historyIndex]);

  const getHistoryIndex = useCallback(() => historyIndexRef.current, []);

  const save = useCallback((skip = false) => {
    // Una transazione composita non deve produrre né passi di history né
    // autosave/PATCH intermedi. Il chiamante riporta il flag a false e salva
    // una sola volta lo stato conclusivo.
    if (!canvas || skipSave.current) return;

    ensureCanvasObjectIds(canvas);
    const currentState = canvas.toJSON(JSON_KEYS);
    const json = JSON.stringify(currentState);

    if (!skip && !skipSave.current) {
      const history = canvasHistory.current;
      const currentIndex = Math.min(
        historyIndexRef.current,
        history.length - 1,
      );
      // Una nuova modifica dopo Annulla crea un ramo nuovo: i vecchi stati
      // "Ripeti" non devono riapparire né restare intrappolati nello stack.
      if (currentIndex < history.length - 1) {
        history.splice(Math.max(0, currentIndex + 1));
      }
      if (history[history.length - 1] !== json) history.push(json);
      trimHistory(history);
      setHistoryIndex(Math.max(0, history.length - 1));
    }

    const workspace = canvas
      .getObjects()
      .find((object) => object.name === "clip");
    // PARACADUTE (18/7, bug trovato sul progetto rotto di Marco): se in
    // questo istante il workspace non c'è (canvas svuotato, transizione,
    // stato anomalo), il vecchio codice salvava width=0/height=0 + json
    // quasi vuoto nel DB → al load successivo divisione per zero nello
    // zoom → "Application error" e contenuto SOVRASCRITTO. Uno stato senza
    // workspace non è un documento: storia locale sì, PATCH mai.
    if (!workspace || !workspace.width || !workspace.height) return;

    saveCallback?.({
      json,
      height: workspace.height,
      width: workspace.width,
    });
  }, 
  [
    canvas,
    saveCallback,
    setHistoryIndex,
  ]);

  const undo = useCallback(() => {
    if (!canvas || historyBusyRef.current || !canUndo()) return;
    historyBusyRef.current = true;
    skipSave.current = true;
    canvas.clear().renderAll();

    const previousIndex = historyIndexRef.current - 1;
    const previousState = canvasHistory.current[previousIndex]; // stringa: parsata DENTRO il confine (in try)

    // ⚠️ Caricamento dal confine asincrono (voce 95): i filtri si ricalcolano
    // FUORI dal thread, quindi l'undo non ri-congela. `skipSave`/`busy` si
    // liberano SEMPRE nel `sempre`; il salvataggio solo a restore riuscito.
    void caricaEProsegui(canvas, previousState, {
      suSuccesso: () => {
        ensureCanvasObjectIds(canvas);
        normalizeWatermarkStack(canvas);
        canvas.renderAll();
        setHistoryIndex(previousIndex);
        // ⚠️ ORDINE: prima si RILASCIA skipSave/busy, poi si salva — altrimenti
        // `save(true)` girerebbe con `skipSave` ancora vero e non farebbe nulla.
        skipSave.current = false;
        historyBusyRef.current = false;
        save(true);
      },
      // Fallback su fallimento (se `suSuccesso` non ha girato): niente save.
      sempre: () => {
        skipSave.current = false;
        historyBusyRef.current = false;
      },
    }).catch((e) => console.error("[history] undo", e));
  }, [canUndo, canvas, save, setHistoryIndex]);

  const redo = useCallback(() => {
    if (!canvas || historyBusyRef.current || !canRedo()) return;
    historyBusyRef.current = true;
    skipSave.current = true;
    canvas.clear().renderAll();

    const nextIndex = historyIndexRef.current + 1;
    const nextState = canvasHistory.current[nextIndex]; // stringa: parsata DENTRO il confine (in try)

    void caricaEProsegui(canvas, nextState, {
      suSuccesso: () => {
        ensureCanvasObjectIds(canvas);
        normalizeWatermarkStack(canvas);
        canvas.renderAll();
        setHistoryIndex(nextIndex);
        skipSave.current = false;
        historyBusyRef.current = false;
        save(true);
      },
      sempre: () => {
        skipSave.current = false;
        historyBusyRef.current = false;
      },
    }).catch((e) => console.error("[history] redo", e));
  }, [canvas, canRedo, save, setHistoryIndex]);

  return {
    save,
    canUndo,
    canRedo,
    undo,
    redo,
    historyIndex,
    getHistoryIndex,
    setHistoryIndex,
    canvasHistory,
    // Esposto per le operazioni composite (es. Livelli Magici): sopprime i
    // salvataggi automatici intermedi di useCanvasEvents così l'intera
    // operazione diventa UN SOLO passo di undo.
    skipSave,
  };
};
