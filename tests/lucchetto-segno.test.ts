import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fabric } from "fabric";

import { applyLockProps, isLocked } from "../src/features/editor/utils/lock";

// ─────────────────────────────────────────────────────────────────────────────
// IL SEGNO DEL LUCCHETTO (incarico 162, difetto di produzione del 4/9).
//
// La passata «as any» (voce 42, incarico 80) tolse `(o as any).locked` e con
// essa perse anche il doppio negativo: `isLocked` diventò `!!o && !o.locked` —
// il VERSO GIRATO. In produzione dal 4/9 12:51 ogni selezione sembrava
// bloccata (barra contestuale nascosta, tasti rapidi spariti) e il lucchetto
// vero non bloccava più. Nessuna prova lo copriva: questa è quella guardia.
// ─────────────────────────────────────────────────────────────────────────────

describe("il segno del lucchetto (162)", () => {
  it("isLocked dice VERO solo su un oggetto col lucchetto ACCESO", () => {
    const bloccato = new fabric.Rect({ width: 10, height: 10 });
    bloccato.locked = true;
    const libero = new fabric.Rect({ width: 10, height: 10 });
    libero.locked = false;

    assert.equal(isLocked(bloccato), true, "un oggetto locked=true DEVE risultare bloccato");
    assert.equal(isLocked(libero), false, "un oggetto locked=false deve risultare libero");
    assert.equal(isLocked(null), false, "null non è bloccato");
    assert.equal(isLocked(undefined), false, "undefined non è bloccato");
  });

  it("applyLockProps accende e spegne, e isLocked segue il VERSO giusto", () => {
    const o = new fabric.Rect({ width: 10, height: 10 });

    applyLockProps(o, true);
    assert.equal(isLocked(o), true, "dopo applyLockProps(true) l'oggetto è bloccato");
    assert.equal(o.lockMovementX, true, "bloccato: non si muove");
    assert.equal(o.hasControls, false, "bloccato: niente maniglie");

    applyLockProps(o, false);
    assert.equal(isLocked(o), false, "dopo applyLockProps(false) l'oggetto è libero");
    assert.equal(o.lockMovementX, false, "libero: si muove");
    assert.equal(o.hasControls, true, "libero: maniglie di ritorno");
  });
  // (l'«editable» del testo bloccato vive nella stessa applyLockProps ma il
  // Textbox non si costruisce in node senza DOM: lo copre la sonda e2e del 114)
});
