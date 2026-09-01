import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  geometriaSegniTaglio,
  paginaConSegni,
} from "../src/features/editor/utils/segni-taglio";

const PX_MM = 96 / 25.4;
const vicini = (a: number, b: number) => Math.abs(a - b) < 1e-9;

describe("i segni di taglio (voce 19, pezzo 3)", () => {
  it("la pagina cresce del bleed per lato", () => {
    const p = paginaConSegni(1080, 1920, 11.34);
    assert.ok(vicini(p.w, 1080 + 22.68) && vicini(p.h, 1920 + 22.68));
  });

  it("sono otto segmenti: due per spigolo", () => {
    assert.equal(geometriaSegniTaglio(1080, 1080, 3 * PX_MM).length, 8);
  });

  it("nessun segno invadere il rettangolo di taglio", () => {
    const m = 3 * PX_MM;
    for (const s of geometriaSegniTaglio(1080, 1080, m)) {
      // la distanza vale lungo l'asse del segno: un segno orizzontale giace
      // SUL filo del taglio (stessa y) e sta fuori lungo x, e viceversa
      const orizzontale = vicini(s.y1, s.y2);
      const distanzaDalTaglio = orizzontale
        ? Math.min(Math.abs(s.x1 - m), Math.abs(s.x2 - m), Math.abs(s.x1 - (m + 1080)), Math.abs(s.x2 - (m + 1080)))
        : Math.min(Math.abs(s.y1 - m), Math.abs(s.y2 - m), Math.abs(s.y1 - (m + 1080)), Math.abs(s.y2 - (m + 1080)));
      assert.ok(distanzaDalTaglio > 0, `segmento dentro il taglio: ${JSON.stringify(s)}`);
    }
  });

  it("tutti i segni restano DENTRO la pagina", () => {
    const m = 3 * PX_MM;
    const p = paginaConSegni(1080, 1080, m);
    for (const s of geometriaSegniTaglio(1080, 1080, m)) {
      for (const x of [s.x1, s.x2]) assert.ok(x >= 0 && x <= p.w);
      for (const y of [s.y1, s.y2]) assert.ok(y >= 0 && y <= p.h);
    }
  });

  it("con bleed assente o sottile non ci sono segni (non si strozzano)", () => {
    assert.equal(geometriaSegniTaglio(1080, 1080, 0).length, 0);
    assert.equal(geometriaSegniTaglio(1080, 1080, -5).length, 0);
    assert.equal(geometriaSegniTaglio(1080, 1080, 0.3).length, 0);
  });

  it("bleed negativo o non numerico: lista vuota, mai un crash", () => {
    assert.equal(geometriaSegniTaglio(1080, 1080, NaN).length, 0);
    assert.equal(geometriaSegniTaglio(1080, 1080, Infinity).length, 0);
  });
});
