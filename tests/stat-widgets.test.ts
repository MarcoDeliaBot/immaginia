import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  barGeometry,
  clampPercent,
  formatPercent,
  pictogramFilled,
  ringPath,
} from "../src/features/editor/utils/stat-widgets";

describe("la percentuale resta una percentuale", () => {
  it("fuori scala rientra", () => {
    assert.equal(clampPercent(-30), 0);
    assert.equal(clampPercent(180), 100);
  });

  it("non numerica diventa zero, non NaN", () => {
    // Un NaN nella geometria produce un tracciato che il canvas ignora: forma
    // invisibile e nessun errore che lo spieghi.
    for (const v of [Number.NaN, Infinity, -Infinity]) {
      assert.equal(clampPercent(v), 0);
    }
  });
});

describe("l'anello", () => {
  it("parte da ore dodici, non da ore tre", () => {
    // Sbagliarlo non da' errore: da' un anello che parte da destra e sembra
    // semplicemente storto.
    const { path, size } = ringPath(25, { size: 200 });
    const primo = path.match(/^M ([\d.]+) ([\d.]+)/);
    assert.ok(primo, "tracciato senza punto di partenza");
    assert.ok(Math.abs(Number(primo[1]) - size / 2) < 1e-6, "non parte dal centro in orizzontale");
    assert.ok(Number(primo[2]) < size / 2, "non parte dall'alto");
  });

  it("gira in senso orario", () => {
    // Al 25% il punto di arrivo deve stare a DESTRA, non a sinistra.
    const { path, size } = ringPath(25, { size: 200 });
    const fine = path.match(/([\d.]+) ([\d.]+)$/);
    assert.ok(fine, "tracciato senza punto di arrivo");
    assert.ok(Number(fine[1]) > size / 2, "e' andato in senso antiorario");
  });

  it("al 100% usa due semiarchi, o il cerchio non si chiude", () => {
    // A 360 gradi partenza e arrivo coincidono e il comando A non disegna
    // niente: e' il classico anello che «sparisce» proprio quando e' pieno.
    const { path } = ringPath(100);
    assert.equal((path.match(/A /g) ?? []).length, 2);
  });

  it("a zero non disegna niente, invece di un puntino", () => {
    assert.equal(ringPath(0).path, "");
  });

  it("lo sfondo e' sempre il cerchio intero", () => {
    for (const p of [0, 37, 100]) {
      assert.equal((ringPath(p).track.match(/A /g) ?? []).length, 2);
    }
  });

  it("uno spessore assurdo non produce un raggio negativo", () => {
    for (const thickness of [0, -10, 9999]) {
      const { path, track } = ringPath(50, { size: 100, thickness });
      assert.ok(!path.includes("NaN") && !track.includes("NaN"), `spessore ${thickness}`);
      assert.ok(!path.includes("-"), `raggio negativo con spessore ${thickness}`);
    }
  });
});

describe("la barra", () => {
  it("la parte piena segue la percentuale", () => {
    assert.equal(barGeometry(50, { width: 400 }).filled, 200);
    assert.equal(barGeometry(100, { width: 400 }).filled, 400);
  });

  it("a zero e' vuota davvero", () => {
    assert.equal(barGeometry(0).filled, 0);
  });

  it("all'1% resta visibile: «vuota» e «quasi vuota» sono due cose diverse", () => {
    assert.ok(barGeometry(1, { width: 400 }).filled >= 4);
  });
});

describe("il pittogramma", () => {
  it("arrotonda al piu' vicino, non per difetto", () => {
    // Al 96% per difetto se ne accenderebbero nove, e nove su dieci non e'
    // novantasei per cento: e' novanta.
    assert.equal(pictogramFilled(76, 10), 8);
    assert.equal(pictogramFilled(74, 10), 7);
  });

  it("«tutte» solo al cento per cento", () => {
    // Dieci su dieci significa TUTTI: dirlo al 96% e' una bugia piccola, ma e'
    // una bugia.
    assert.equal(pictogramFilled(96, 10), 9);
    assert.equal(pictogramFilled(100, 10), 10);
  });

  it("una percentuale piccola ma diversa da zero accende almeno una sagoma", () => {
    assert.equal(pictogramFilled(2, 10), 1);
    assert.equal(pictogramFilled(0, 10), 0);
  });

  it("totali strani non producono numeri impossibili", () => {
    for (const totale of [0, -5, 1]) {
      const n = pictogramFilled(50, totale);
      assert.ok(n >= 0 && Number.isInteger(n), `totale ${totale}`);
    }
  });
});

describe("il testo al centro", () => {
  it("si legge come una percentuale", () => {
    assert.equal(formatPercent(87), "87%");
    assert.equal(formatPercent(87.456, 1), "87.5%");
  });

  it("valori sporchi non finiscono sul disegno", () => {
    assert.equal(formatPercent(Number.NaN), "0%");
    assert.equal(formatPercent(250), "100%");
  });
});
