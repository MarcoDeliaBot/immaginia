// ─────────────────────────────────────────────────────────────────────────────
// RAGGRUPPA / SEPARA + BLOCCA (#60) — il decimo split di use-editor.ts
// (incarico 197; il tetto scende con il file, regola 1 dei tetti).
//
// Le tre azioni di selezione leggono SOLO la tela e la regola del lucchetto
// (`isLocked`/`applyLockProps` di utils/lock.ts — il segno `!!o.locked` della
// 162 NON si tocca): due dipendenze, `canvas` e `save`, e nient'altro. La
// lezione del nono split è scritta nel cancello: le chiavi di un oggetto di
// dipendenze non si minificano, quindi si estrae un concetto intero con una
// superficie di dipendenze minima, non si spostano righe.
//
// Le funzioni escono TALI QUALI: chi le passa all'API dell'editor non si
// accorge dello spostamento (stesso nome, stesso comportamento, stesso ordine
// di eventi).
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { isGuide } from "@/features/editor/utils/grid-guides";
import { applyLockProps, isLocked } from "@/features/editor/utils/lock";

export const creaGruppiEBlocco = (canvas: fabric.Canvas, save: () => void) => ({
  groupSelection: () => {
    const objs = canvas
      .getActiveObjects()
      .filter((o) => !isGuide(o) && o.name !== "clip" && !isLocked(o));
    if (objs.length < 2) return;

    canvas.discardActiveObject();
    const sel = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(sel);
    const group = sel.toGroup();
    group.set({ name: "group" });
    // toGroup() imposta _activeObject direttamente senza emettere eventi:
    // notifichiamo noi la UI (pannelli, toolbar) del nuovo stato
    canvas.fire("selection:created", { selected: [group] });
    canvas.requestRenderAll();
    save();
  },

  ungroupSelection: () => {
    const active = canvas.getActiveObject();
    if (!active || active.type !== "group" || isLocked(active)) return;
    const sel = (active as fabric.Group).toActiveSelection();
    canvas.fire("selection:created", { selected: sel.getObjects() });
    canvas.requestRenderAll();
    save();
  },

  toggleLock: () => {
    const objs = canvas
      .getActiveObjects()
      .filter((o) => !isGuide(o) && o.name !== "clip");
    if (!objs.length) return;

    // se non tutti sono bloccati → blocca tutti; altrimenti sblocca
    const next = !objs.every((o) => isLocked(o));
    objs.forEach((o) => applyLockProps(o, next));

    // rinfresca la selezione così toolbar e pannelli si aggiornano subito
    canvas.discardActiveObject();
    if (objs.length === 1) {
      canvas.setActiveObject(objs[0]);
    } else if (!next) {
      canvas.setActiveObject(new fabric.ActiveSelection(objs, { canvas }));
    }
    canvas.requestRenderAll();
    save();
  },
});
