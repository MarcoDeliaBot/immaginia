import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  compensaAngoli,
  raggioCompensato,
} from "../src/features/editor/utils/angoli-scaling";

const vicini = (a: number, b: number) => Math.abs(a - b) < 1e-9;

describe("la cura degli angoli stirati (incarico 11)", () => {
  it("con scala uniforme l'angolo visivo resta tondo: niente da guarire", () => {
    assert.equal(compensaAngoli(10, 10, 1, 1), null);
    assert.equal(compensaAngoli(10, 10, 2, 2), null);
  });

  it("stirato in larghezza, i due raggi VISUALI tornano uguali", () => {
    const c = compensaAngoli(10, 10, 2, 1);
    assert.ok(c, "la cura doveva intervenire");
    // prima: 10·2 e 10·1 — a goccia. dopo: rx·sx === ry·sy.
    assert.ok(vicini(c.rx * 2, c.ry * 1), `${c.rx * 2} vs ${c.ry}`);
    // e l'obiettivo è la media geometrica dei raggi visivi di partenza
    const obiettivo = Math.sqrt(10 * 2 * 10 * 1);
    assert.ok(vicini(c.rx * 2, obiettivo), `${c.rx * 2} vs ${obiettivo}`);
    assert.ok(vicini(c.ry * 1, obiettivo));
  });

  it("stirato in altezza con raggi diversi, stessa cura simmetrica", () => {
    const c = compensaAngoli(12, 24, 1, 3);
    assert.ok(c, "la cura doveva intervenire");
    const obiettivo = Math.sqrt(12 * 1 * 24 * 3);
    assert.ok(vicini(c.rx * 1, obiettivo));
    assert.ok(vicini(c.ry * 3, obiettivo));
  });

  it("la cura e' idempotente: applicata due volte non muove niente", () => {
    const prima = compensaAngoli(10, 10, 2, 1);
    assert.ok(prima, "la prima cura doveva intervenire");
    const dopo = compensaAngoli(prima.rx, prima.ry, 2, 1);
    assert.ok(dopo, "la seconda cura doveva intervenire");
    assert.ok(vicini(prima.rx, dopo.rx) && vicini(prima.ry, dopo.ry));
  });

  it("l'area visiva dell'angolo non cambia (la cura riarmonizza, non rimpicciolisce)", () => {
    const c = compensaAngoli(8, 20, 3, 0.5);
    assert.ok(c, "la cura doveva intervenire");
    const areaPrima = 8 * 3 * 20 * 0.5; // rxVis · ryVis
    const areaDopo = c.rx * 3 * (c.ry * 0.5);
    assert.ok(vicini(areaPrima, areaDopo));
  });

  it("gli angoli squadrati e i numeri insensati non si toccano", () => {
    assert.equal(compensaAngoli(0, 0, 2, 1), null);
    assert.equal(compensaAngoli(NaN, 10, 2, 1), null);
    assert.equal(compensaAngoli(10, Infinity, 2, 1), null);
    // scale rotte tornano a 1: qui diventano uniformi, quindi nessuna cura
    assert.equal(compensaAngoli(10, 10, 0, -3), null);
  });

  it("una sola scala insensata si ripara: l'altra vale e si cura con quella", () => {
    const c = compensaAngoli(10, 10, 2, NaN);
    assert.ok(c, "la cura doveva intervenire (sy invalido = 1)");
    assert.ok(vicini(c.rx * 2, c.ry * 1));
  });

  it("raggioCompensato divide e protegge dai numeri rotti", () => {
    assert.equal(raggioCompensato(20, 2), 10);
    assert.equal(raggioCompensato(20, 0), 0);
    assert.equal(raggioCompensato(NaN, 2), 0);
    assert.equal(raggioCompensato(20, Infinity), 0);
  });
});
