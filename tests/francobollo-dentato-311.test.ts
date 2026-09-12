// ─────────────────────────────────────────────────────────────────────────────
// IL FRANCOBOLLO DENTELLATO SI PROVA (voce 311 — incarico 239).
//
// (a) il vincolo di faccia: a 400×400 i punti sono quelli di sempre;
// (b) 300×100: profondità dei denti uguale e passo d'arco uniforme — il
//     lato corto comanda, l'allungato non stir più nulla;
// (c) 100×300: simmetrico; niente NaN mai.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  dentiFrancobollo,
  PROFONDITA_RATIO,
} from "@/features/editor/utils/francobollo-dentato";

const starPts = (
  n: number,
  rOut: number,
  innerRatio: number,
  angleOffset = -Math.PI / 2,
): [number, number][] => {
  const pts: [number, number][] = [];
  const rIn = rOut * innerRatio;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (Math.PI / n) * i + angleOffset;
    pts.push([rOut + r * Math.cos(a) + 4, rOut + r * Math.sin(a) + 4]);
  }
  return pts;
};

/** La profondità VERA di una valle: la distanza minima dalla punta più
 *  vicina proiettata… no: la distanza fra la valle e il contorno esterno
 *  (l'ellisse campionata fine) — è ciò che l'occhio chiama «dente». */
const profonditaValle = (
  valle: [number, number],
  w: number,
  h: number,
): number => {
  const a = w / 2 - 4;
  const b = h / 2 - 4;
  let minima = Infinity;
  for (let i = 0; i <= 20000; i++) {
    const t = -Math.PI / 2 + (i / 20000) * 2 * Math.PI;
    const d = Math.hypot(valle[0] - (w / 2 + a * Math.cos(t)), valle[1] - (h / 2 + b * Math.sin(t)));
    if (d < minima) minima = d;
  }
  return minima;
};

const profondo = PROFONDITA_RATIO * (Math.min(300, 100) / 2);

describe("il francobollo dentellato si ridisegna (voce 311 — 239)", () => {
  it("(a) a 400×400 i punti sono quelli di sempre (vincolo di faccia)", () => {
    const punti = dentiFrancobollo(400, 400);
    const vecchi = starPts(20, 196, 0.84);
    assert.equal(punti.length, 40);
    punti.forEach((p, i) => {
      const d = Math.hypot(p[0] - vecchi[i][0], p[1] - vecchi[i][1]);
      assert.ok(d <= 1, `punto ${i} dista ${d.toFixed(2)} dal francobollo di oggi`);
    });
  });

  it("(b) a 300×100 la profondità è uguale su tutti i denti e il passo uniforme", () => {
    const punti = dentiFrancobollo(300, 100);
    // niente NaN, riquadro dentro il rettangolo (±1)
    for (const [x, y] of punti) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), "un punto non è un numero");
      assert.ok(x >= -1 && x <= 301 && y >= -1 && y <= 101, `punto fuori: ${x},${y}`);
    }
    // le profondità (valle → contorno) tutte uguali ±1 %
    const profondita = punti
      .filter((_, i) => i % 2 === 1)
      .map((v) => profonditaValle(v, 300, 100));
    const media = profondita.reduce((a, b) => a + b, 0) / profondita.length;
    for (const p of profondita) {
      assert.ok(
        Math.abs(p - media) / profondo <= 0.01,
        `profondità non uniforme: ${p.toFixed(3)} vs media ${media.toFixed(3)}`,
      );
    }
    // la profondità è quella del lato corto (non il max!)
    assert.ok(
      Math.abs(media - profondo) < 0.1 * profondo,
      `la profondità ${media.toFixed(2)} non è quella del lato corto (${profondo.toFixed(2)})`,
    );
    // il PASSO D'ARCO fra le punte consecutive è uniforme ±3 % (su un'ellisse
    // schiacciata le corde variano anche con archi uguali: si integra l'arco)
    const punte = punti.filter((_, i) => i % 2 === 0);
    const N = 20000;
    const da2 = -Math.PI / 2;
    const a2 = 146;
    const b2 = 46;
    const archi: number[] = [0];
    let px2 = a2 * Math.cos(da2);
    let py2 = b2 * Math.sin(da2);
    for (let i = 1; i <= N; i++) {
      const t = da2 + (i / N) * 2 * Math.PI;
      const qx = a2 * Math.cos(t);
      const qy = b2 * Math.sin(t);
      archi.push(archi[i - 1] + Math.hypot(qx - px2, qy - py2));
      px2 = qx;
      py2 = qy;
    }
    const totale = archi[N];
    const arcoDi = (p: [number, number]): number => {
      let minima = Infinity;
      let arco = 0;
      for (let i = 0; i <= N; i++) {
        const t = da2 + (i / N) * 2 * Math.PI;
        const d = Math.hypot(p[0] - (150 + a2 * Math.cos(t)), p[1] - (50 + b2 * Math.sin(t)));
        if (d < minima) {
          minima = d;
          arco = archi[i];
        }
      }
      return arco;
    };
    const passi: number[] = [];
    for (let i = 1; i < punte.length; i++) {
      passi.push(arcoDi(punte[i]) - arcoDi(punte[i - 1]));
    }
    const passoMedio = passi.reduce((a, b) => a + b, 0) / passi.length;
    for (const p of passi) {
      assert.ok(Math.abs(p - passoMedio) / passoMedio <= 0.03, `passo d'arco irregolare: ${p.toFixed(2)}`);
    }
  });

  it("(c) 100×300 ha gli stessi denti (stesso perimetro) e punti nei bounds", () => {
    const orizzontale = dentiFrancobollo(300, 100);
    const verticale = dentiFrancobollo(100, 300);
    assert.equal(verticale.length, orizzontale.length, "stesso numero di denti");
    for (const [x, y] of verticale) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.ok(x >= -1 && x <= 101 && y >= -1 && y <= 301, `punto fuori: ${x},${y}`);
    }
    // le profondità delle valli: uguali fra loro (lato corto comanda anche qui)
    const profonditaV = verticale
      .filter((_, i) => i % 2 === 1)
      .map((v) => profonditaValle(v, 100, 300));
    const mediaV = profonditaV.reduce((a, b) => a + b, 0) / profonditaV.length;
    for (const p of profonditaV) {
      assert.ok(Math.abs(p - mediaV) / profondo <= 0.01, `profondità non uniforme: ${p.toFixed(3)}`);
    }
  });

  it("niente NaN su misure estreme", () => {
    for (const [w, h] of [[40, 40], [1000, 40], [40, 1000], [300, 100]] as const) {
      for (const [x, y] of dentiFrancobollo(w, h)) {
        assert.ok(Number.isFinite(x) && Number.isFinite(y), `${w}x${h}: ${x},${y}`);
      }
    }
  });
});
