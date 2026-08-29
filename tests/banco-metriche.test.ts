import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  abbinaConGt,
  areaBox,
  iouBox,
  iouMaschere,
  sovrapposizioni,
  type Rilevazione,
} from "@/lib/livelli-v2/banco-metriche";

// ─────────────────────────────────────────────────────────────────────────────
// 250-F0 — LE METRICHE DEL BANCO, in node con numeri a mano. Se la matematica
// del confronto mente, tutti i numeri del banco mentono: prima la matematica.
// ─────────────────────────────────────────────────────────────────────────────

describe("box", () => {
  it("area: zero su box invertiti o vuoti", () => {
    assert.equal(areaBox({ x1: 0, y1: 0, x2: 10, y2: 10 }), 100);
    assert.equal(areaBox({ x1: 10, y1: 0, x2: 0, y2: 10 }), 0);
  });

  it("IoU: identiche 1, disgiunte 0, metà e metà 1/3", () => {
    const a = { x1: 0, y1: 0, x2: 10, y2: 10 };
    assert.equal(iouBox(a, { x1: 0, y1: 0, x2: 10, y2: 10 }), 1);
    assert.equal(iouBox(a, { x1: 100, y1: 100, x2: 110, y2: 110 }), 0);
    // intersezione 5x10=50, unione 100+100-50=150
    assert.ok(Math.abs(iouBox(a, { x1: 5, y1: 0, x2: 15, y2: 10 }) - 1 / 3) < 1e-9);
  });
});

describe("abbinaConGt", () => {
  const gt = [
    { etichetta: "pianta", box: { x1: 0, y1: 0, x2: 100, y2: 100 } },
    { etichetta: "tazza", box: { x1: 200, y1: 0, x2: 300, y2: 100 } },
  ];
  const rilevata = (box: Rilevazione["box"], etichetta = "x", punteggio = 0.9): Rilevazione => ({
    etichetta,
    punteggio,
    box,
  });

  it("due rilevazioni giuste: due coppie, nessun falso positivo", () => {
    const e = abbinaConGt(
      [rilevata({ x1: 2, y1: 2, x2: 98, y2: 98 }), rilevata({ x1: 205, y1: 0, x2: 295, y2: 100 })],
      gt,
    );
    assert.equal(e.trovate.length, 2);
    assert.equal(e.mancate.length, 0);
    assert.equal(e.falsoPositivi.length, 0);
    assert.ok(e.iouMedio > 0.85);
  });

  it("una sola rilevazione non trova due GT: il secondo è mancato", () => {
    const e = abbinaConGt([rilevata({ x1: 2, y1: 2, x2: 98, y2: 98 })], gt);
    assert.equal(e.trovate.length, 1);
    assert.deepEqual(e.mancate.map((m) => m.etichetta), ["tazza"]);
  });

  it("sotto soglia è falso positivo, non un match debole", () => {
    const e = abbinaConGt([rilevata({ x1: 50, y1: 0, x2: 150, y2: 100 })], gt);
    assert.equal(e.trovate.length, 0);
    assert.equal(e.falsoPositivi.length, 1);
  });

  it("la migliore IoU vince l'accoppiamento", () => {
    const e = abbinaConGt(
      [
        rilevata({ x1: 10, y1: 10, x2: 95, y2: 95 }, "debole"),
        rilevata({ x1: 0, y1: 0, x2: 100, y2: 100 }, "perfetta"),
      ],
      gt.slice(0, 1),
    );
    assert.equal(e.trovate[0].rilevata.etichetta, "perfetta");
    assert.deepEqual(e.falsoPositivi.map((f) => f.etichetta), ["debole"]);
  });
});

describe("maschere", () => {
  // 4×1: due pixel pieni | un pixel pieno | vuoto
  const a = new Uint8Array([1, 1, 0, 0]);
  const b = new Uint8Array([1, 0, 1, 0]);

  it("IoU maschere: intersezione/unione pixel per pixel", () => {
    assert.equal(iouMaschere(a, b), 1 / 3);
    assert.equal(iouMaschere(a, a), 1);
    assert.equal(iouMaschere(a, new Uint8Array([0, 0, 0, 0])), 0);
  });

  it("sovrapposizioni: quanto della minore sta sotto la maggiore", () => {
    const s = sovrapposizioni([a, b], 0.05);
    // a coperto da b: 1/2; b coperto da a: 1/2 (la coppia esce in entrambe le direzioni)
    assert.equal(s.length, 2);
    assert.ok(s.every((x) => Math.abs(x.coperta - 0.5) < 1e-9));
  });

  it("sotto soglia di copertura la coppia non esce", () => {
    const piena = new Uint8Array([1, 1, 1, 1]);
    const piccola = new Uint8Array([1, 0, 0, 0]);
    const s = sovrapposizioni([piena, piccola], 0.4);
    // piccola coperta al 100% esce; piena coperta al 25% no
    assert.equal(s.length, 1);
    assert.equal(s[0].i, 1);
  });
});
