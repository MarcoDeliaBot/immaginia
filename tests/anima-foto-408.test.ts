import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  animaFotoClip,
  keyframesReel,
  ritaglioReel,
  ritaglioPer,
} from "@/features/video/generatore-reel";
import { ZOOM_FINALE } from "@/features/video/regole-ritmo";

// ─────────────────────────────────────────────────────────────────────────────
// ANIMA UNA FOTO — IL PERCORSO FOTO→CLIP (voce 22, tranche 1).
//
// ⚠️ NIENTE RETE, NIENTE MODELLI: il movimento è quello del reel automatico
// (keyframesReel), generalizzato alla cornice del progetto. Il rete-vietato
// qui sotto è il cancello: se qualcuno un giorno trasformasse «Anima» in una
// chiamata, questa prova arrossisce prima che parta la prima richiesta.
//
// La legge che la prova fissa: il ritaglio ha il rapporto ESATTO della
// cornice d'uscita — il lato limitante comanda, niente stirature mai —
// ed è lo stesso calcolo del reel (ritaglioReel = il caso 9:16).
// ─────────────────────────────────────────────────────────────────────────────

const fetchOriginale = globalThis.fetch;
let rete = 0;
before(() => {
  globalThis.fetch = (async () => {
    rete += 1;
    throw new Error("408: rete vietata nel percorso foto→clip");
  }) as typeof fetch;
});
after(() => {
  globalThis.fetch = fetchOriginale;
  assert.equal(rete, 0, "il percorso foto→clip non deve fare richieste");
});

/** Il rapporto pixel del ritaglio: (w·W)/(h·H) — deve eguagliare la cornice. */
const rapportoPixel = (
  r: { x: number; y: number; w: number; h: number },
  rapportoSorgente: number,
): number => (r.w / r.h) * rapportoSorgente;

describe("anima-foto 408 — il ritaglio segue la cornice, senza stirare", () => {
  it("ritaglioPer a 9:16 è IDENTICO a ritaglioReel: il reel non è toccato", () => {
    for (const r of [0.5, 0.75, 1, 1.4, 1.778, 2.35]) {
      assert.deepEqual(ritaglioPer(r, 9 / 16), ritaglioReel(r), `r=${r}`);
    }
  });

  it("il lato limitante comanda: il rapporto pixel eguaglia la cornice", () => {
    const cornici = [
      { nome: "16:9", c: 16 / 9 },
      { nome: "9:16", c: 9 / 16 },
      { nome: "1:1", c: 1 },
      { nome: "4:5", c: 4 / 5 },
    ];
    for (const r of [0.5, 0.8, 1, 1.333, 1.778, 2.5]) {
      for (const { nome, c } of cornici) {
        const taglio = ritaglioPer(r, c);
        assert.ok(
          Math.abs(rapportoPixel(taglio, r) - c) < 1e-9,
          `${nome} su sorgente ${r}: rapporto pixel ${rapportoPixel(taglio, r)} ≠ cornice ${c}`,
        );
        // e il ritaglio sta dentro la sorgente
        assert.ok(taglio.w <= 1 && taglio.h <= 1 && taglio.x >= 0 && taglio.y >= 0);
      }
    }
  });

  it("una foto orizzontale in 9:16 si stringe in larghezza; una verticale in altezza", () => {
    const orizzontale = ritaglioPer(1.778, 9 / 16);
    assert.equal(orizzontale.h, 1, "il lato alto si riempie");
    assert.ok(orizzontale.w < 1, "è la larghezza a stringersi");
    const verticale = ritaglioPer(0.45, 9 / 16); // più stretta del 9:16
    assert.equal(verticale.w, 1, "il lato largo si riempie");
    assert.ok(verticale.h < 1, "è l'altezza a stringersi");
    // centrato
    assert.equal(orizzontale.x, (1 - orizzontale.w) / 2);
  });
});

describe("anima-foto 408 — i keyframe attesi", () => {
  it("zoom-in: da piena a stretta, easing morbido, t=0 e t=durata", () => {
    const kf = animaFotoClip("zoom-in", 4, 1.778, 16 / 9);
    assert.equal(kf.length, 2);
    assert.equal(kf[0].t, 0);
    assert.equal(kf[1].t, 4, "la durata della clip comanda il secondo tempo");
    assert.equal(kf[0].easing, "morbido");
    assert.equal(kf[1].easing, "morbido");
    // zoom-in: si parte dal ritaglio pieno e si stringe di ZOOM_FINALE
    assert.equal(kf[0].v.w, ritaglioPer(1.778, 16 / 9).w);
    assert.ok(
      Math.abs(kf[1].v.w / kf[0].v.w - ZOOM_FINALE) < 1e-9,
      `lo stringimento è ZOOM_FINALE (${kf[1].v.w / kf[0].v.w})`,
    );
    // centrato anche da stretto
    assert.ok(Math.abs(kf[1].v.x - (kf[0].v.x + (kf[0].v.w * (1 - ZOOM_FINALE)) / 2)) < 1e-9);
  });

  it("pan: si parte dal bordo sinistro e si arriva al bordo destro", () => {
    const kf = animaFotoClip("pan", 3, 2, 16 / 9);
    const piena = ritaglioPer(2, 16 / 9);
    assert.equal(kf.length, 2);
    assert.equal(kf[0].v.x, 0);
    assert.ok(Math.abs(kf[1].v.x - (1 - piena.w)) < 1e-9);
    assert.equal(kf[1].t, 3);
  });

  it("deterministico: lo stesso ingresso dà gli stessi keyframe", () => {
    const a = animaFotoClip("zoom-in", 3.5, 1.5, 1);
    const b = animaFotoClip("zoom-in", 3.5, 1.5, 1);
    assert.deepEqual(a, b);
  });

  it("keyframesReel senza il parametro nuovo resta 9:16 (i cancelli del reel valgono)", () => {
    const tre = keyframesReel("zoom-out", 2, 1.778);
    const quattro = keyframesReel("zoom-out", 2, 1.778, 9 / 16);
    assert.deepEqual(tre, quattro);
  });
});
