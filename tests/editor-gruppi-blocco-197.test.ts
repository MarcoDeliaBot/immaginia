import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fabric } from "fabric";

import {
  creaGruppiEBlocco,
} from "../src/features/editor/utils/editor-gruppi-blocco";
import { applyLockProps, isLocked } from "../src/features/editor/utils/lock";

// ─────────────────────────────────────────────────────────────────────────────
// RAGGRUPPA / SEPARA + BLOCCA, fuori da use-editor (incarico 197, decimo
// split — voce 292/293). Il modulo nuovo ha DUE dipendenze (canvas, save) e
// la regola del lucchetto di casa (`isLocked`/`applyLockProps` della 162:
// il segno `!!o.locked` non si tocca — il controllo positivo in fondo
// ricostruisce il segno rovesciato in una copia e mostra che diverge).
//
// Fabric vero in Node: la tela nasce senza elemento DOM, con i due render
// inseriti a mano (idioma `tests/corpo-scelto-nella-forma.test.ts`).
// ─────────────────────────────────────────────────────────────────────────────

const banco = () => {
  const canvas = new fabric.Canvas(
    null as unknown as HTMLCanvasElement,
    { width: 800, height: 600 },
  );
  (canvas as unknown as { renderAll: () => void }).renderAll = () => canvas;
  (canvas as unknown as { requestRenderAll: () => void }).requestRenderAll =
    () => canvas;
  return canvas;
};

const rettangolo = (sx: number) =>
  new fabric.Rect({ left: sx, top: 10, width: 40, height: 40 });

describe("editor-gruppi-blocco (197)", () => {
  it("groupSelection: due oggetti diventano un gruppo, e salva", () => {
    const canvas = banco();
    let salvato = 0;
    const { groupSelection } = creaGruppiEBlocco(canvas, () => salvato++);
    const a = rettangolo(10);
    const b = rettangolo(120);
    canvas.add(a, b);
    canvas.setActiveObject(new fabric.ActiveSelection([a, b], { canvas }));

    groupSelection();

    const attivo = canvas.getActiveObject() as fabric.Group;
    assert.ok(attivo, "dopo il raggruppamento non c'è nessun oggetto attivo");
    assert.equal(attivo.type, "group", "l'attivo non è un gruppo");
    assert.equal((attivo as fabric.Group).getObjects().length, 2);
    assert.equal(attivo.name, "group", "il gruppo deve chiamarsi «group»");
    assert.equal(salvato, 1, "il raggruppamento salva");
  });

  it("ungroupSelection: il gruppo torna a due oggetti selezionati, e salva", () => {
    const canvas = banco();
    let salvato = 0;
    const { groupSelection, ungroupSelection } = creaGruppiEBlocco(
      canvas,
      () => salvato++,
    );
    const a = rettangolo(10);
    const b = rettangolo(120);
    canvas.add(a, b);
    canvas.setActiveObject(new fabric.ActiveSelection([a, b], { canvas }));
    groupSelection();

    ungroupSelection();

    assert.equal(canvas.getObjects().length, 2, "i due oggetti non sono tornati alla tela");
    const attivi = canvas.getActiveObjects();
    assert.equal(attivi.length, 2, "dopo la separazione entrambi sono selezionati");
    assert.equal(salvato, 2, "la separazione salva");
  });

  it("toggleLock con blocchi misti: prima blocca tutti, poi sblocca tutti", () => {
    const canvas = banco();
    let salvato = 0;
    const { toggleLock } = creaGruppiEBlocco(canvas, () => salvato++);
    const libero = rettangolo(10);
    const semiBloccato = rettangolo(70);
    applyLockProps(semiBloccato, true);
    canvas.add(libero, semiBloccato);
    canvas.setActiveObject(new fabric.ActiveSelection([libero, semiBloccato], { canvas }));

    toggleLock();

    assert.equal(isLocked(libero), true, "il libero deve finire bloccato");
    assert.equal(isLocked(semiBloccato), true, "il bloccato resta bloccato");
    // dopo il BLOCCO la selezione si rilascia (il codice la ripristina solo
    // quando sblocca): per il secondo giro la selezione torna con un clic.
    assert.equal(canvas.getActiveObjects().length, 0, "il blocco rilascia la selezione");
    canvas.setActiveObject(new fabric.ActiveSelection([libero, semiBloccato], { canvas }));

    toggleLock();

    assert.equal(isLocked(libero), false, "al secondo giro tutti liberi");
    assert.equal(isLocked(semiBloccato), false, "al secondo giro tutti liberi");
    assert.equal(canvas.getActiveObjects().length, 2, "dopo lo SBLOCCO la selezione torna");
    assert.equal(salvato, 2, "due scorciatoie, due salvataggi");
  });

  it("controllo positivo: il segno rovesciato in una copia DIVERGE dal modulo vero", () => {
    // La 162 ha insegnato cos'è un segno di lucchetto girato: qui lo
    // ricostruiamo in una copia della sola regola di scelta, e pretendiamo che
    // il modulo VERO e la copia rovesciata non siano la stessa cosa — se un
    // giorno il segno gira dentro il modulo, la prima metà arrossisce.
    const mixed = () => {
      const canvas = banco();
      const libero = rettangolo(10);
      const bloccato = rettangolo(70);
      applyLockProps(bloccato, true);
      canvas.add(libero, bloccato);
      canvas.setActiveObject(new fabric.ActiveSelection([libero, bloccato], { canvas }));
      return canvas;
    };

    // il modulo VERO: blocchi misti → prossima mossa = blocca tutti
    const vero = mixed();
    creaGruppiEBlocco(vero, () => {}).toggleLock();
    assert.ok(
      [vero.getObjects()[0], vero.getObjects()[1]].every((o) => isLocked(o)),
      "il modulo vero non blocca tutti su blocchi misti: il segno è girato",
    );

    // la copia col segno ROVESCIATO (isLocked letto al contrario): sugli
    // stessi oggetti sblocca invece di bloccare
    const copia = mixed();
    const objs = copia.getActiveObjects().filter(
      (o) => o.name !== "clip",
    );
    const prossimaMossaRovesciata = !!objs.every((o) => isLocked(o));
    objs.forEach((o) => applyLockProps(o, prossimaMossaRovesciata));
    assert.ok(
      !objs.every((o) => isLocked(o)),
      "la copia rovesciata ha bloccato: non diverge dal modulo vero, il controllo positivo non vale",
    );
  });
});
