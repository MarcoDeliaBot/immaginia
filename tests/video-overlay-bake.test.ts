import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drawTextOverlay } from "@/features/video/renderer";
import { segmentiOverlay } from "@/features/video/overlay-segments";
import { newTextOverlay, type TextOverlay } from "@/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ QUESTA E' LA PROVA CHE L'ANIMAZIONE ESCE DAVVERO NEL FILE.
//
// `video-overlay-segments.test.ts` prova il PIANO: quali istanti si cuociono.
// Un piano giusto non dimostra niente se poi i fotogrammi cotti a quegli
// istanti sono tutti identici — e sarebbe esattamente il difetto di prima,
// sopravvissuto dentro una funzione nuova.
//
// Qui si chiama il renderer VERO (`drawTextOverlay`, lo stesso che usa
// l'anteprima) agli istanti che il piano produce, con un contesto finto che
// registra quello che gli viene chiesto. Se l'animazione arriva fino al
// disegno, l'opacita' e la trasformazione DEVONO cambiare fra un istante e
// l'altro.
//
// Il contesto finto non e' una scorciatoia: e' l'unico modo di misurare i
// pixel-nel-tempo senza un canvas. L'export vero passa da `bakeOverlaysPng`,
// che chiama questo stesso `drawTextOverlay` — quindi cio' che si misura qui e'
// cio' che finisce nel PNG.
// ─────────────────────────────────────────────────────────────────────────────

interface Registrazione {
  alpha: number;
  scale: number;
  righe: { text: string; x: number; y: number }[];
}

/** Un `CanvasRenderingContext2D` finto che registra invece di disegnare. */
const contestoFinto = () => {
  const reg: Registrazione = { alpha: 1, scale: 1, righe: [] };
  const ctx = {
    globalAlpha: 1,
    font: "",
    textBaseline: "",
    textAlign: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    lineJoin: "",
    miterLimit: 0,
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale(sx: number) {
      // Il renderer chiama `scale` solo quando l'animazione lo chiede.
      reg.scale = sx;
    },
    beginPath() {},
    rect() {},
    fill() {},
    // Larghezza finta ma coerente: serve solo a far andare a capo il testo.
    measureText(t: string) {
      return { width: t.length * 10 };
    },
    strokeText() {},
    fillText(text: string, x: number, y: number) {
      reg.alpha = (ctx as unknown as { globalAlpha: number }).globalAlpha;
      reg.righe.push({ text, x, y });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, reg };
};

const cuoci = (o: TextOverlay, istante: number): Registrazione => {
  const { ctx, reg } = contestoFinto();
  // `animate = true`: e' quello che fa l'esportazione. A `false` disegnerebbe
  // a regime, che e' il comportamento vecchio.
  drawTextOverlay(ctx, o, 1920, 1080, istante, true);
  return reg;
};

const FRAME_H = 1080;

describe("i fotogrammi cotti agli istanti del piano", () => {
  it("⚠️ con «fade» l'opacita' CRESCE lungo la rampa d'ingresso", () => {
    const o = newTextOverlay({ text: "Ciao", start: 0, end: 4, animation: "fade" });
    const { segmenti } = segmentiOverlay([o], { fps: 12 });
    const inRampa = segmenti.filter((s) => s.istante < 0.35);
    assert.ok(inRampa.length >= 2, `servono almeno due campioni nella rampa (${inRampa.length})`);

    const alfe = inRampa.map((s) => cuoci(o, s.istante).alpha);
    for (let i = 1; i < alfe.length; i += 1) {
      assert.ok(
        alfe[i] > alfe[i - 1],
        `l'opacita' doveva crescere: ${alfe.map((a) => a.toFixed(3)).join(" → ")}`,
      );
    }
    // E il primo campione NON e' gia' a regime: se lo fosse, l'animazione
    // sarebbe di nuovo persa e questa prova passerebbe per il motivo sbagliato.
    assert.ok(alfe[0] < 0.95, `il primo fotogramma e' gia' a regime (${alfe[0]})`);
  });

  it("il tratto centrale e' a regime: opacita' piena, nessuna scala", () => {
    const o = newTextOverlay({ text: "Ciao", start: 0, end: 4, animation: "pop" });
    const { segmenti } = segmentiOverlay([o], { fps: 12 });
    const centro = segmenti.find((s) => s.end - s.start > 2);
    assert.ok(centro, "manca il tratto fermo");
    const reg = cuoci(o, centro.istante);
    assert.equal(reg.alpha, o.opacity);
    assert.equal(reg.scale, 1);
  });

  it("con «pop» la SCALA cambia lungo la rampa, non solo l'opacita'", () => {
    const o = newTextOverlay({ text: "Ciao", start: 0, end: 4, animation: "pop" });
    const { segmenti } = segmentiOverlay([o], { fps: 12 });
    const primo = segmenti[0];
    const reg = cuoci(o, primo.istante);
    assert.ok(reg.scale < 1, `la scala doveva essere ridotta, e' ${reg.scale}`);
    assert.ok(reg.scale > 0.5, "una scala troppo piccola sarebbe un salto, non un'animazione");
  });

  it("con «rise» il testo e' PIU' IN BASSO all'inizio e sale", () => {
    const o = newTextOverlay({ text: "Ciao", start: 0, end: 4, animation: "rise", y: 0.5 });
    const { segmenti } = segmentiOverlay([o], { fps: 12 });
    const rampa = segmenti.filter((s) => s.istante < 0.35).slice(0, 2);
    assert.equal(rampa.length, 2);
    const y0 = cuoci(o, rampa[0].istante).righe[0].y;
    const y1 = cuoci(o, rampa[1].istante).righe[0].y;
    assert.ok(y0 > y1, `entrando il testo deve salire: ${y0} → ${y1}`);
    // E arriva al suo posto: a regime la y e' quella del punto di ancoraggio.
    const centro = segmenti.find((s) => s.end - s.start > 2);
    assert.ok(centro, "manca il tratto fermo");
    const yFermo = cuoci(o, centro.istante).righe[0].y;
    assert.ok(Math.abs(yFermo - 0.5 * FRAME_H) < 40, `a regime doveva essere al centro: ${yFermo}`);
  });

  it("in uscita l'opacita' CALA, invece di sparire di colpo", () => {
    const o = newTextOverlay({ text: "Ciao", start: 0, end: 4, animation: "fade" });
    const { segmenti } = segmentiOverlay([o], { fps: 12 });
    const uscita = segmenti.filter((s) => s.istante > 3.65);
    assert.ok(uscita.length >= 2, `servono almeno due campioni in uscita (${uscita.length})`);
    const alfe = uscita.map((s) => cuoci(o, s.istante).alpha);
    for (let i = 1; i < alfe.length; i += 1) {
      assert.ok(alfe[i] < alfe[i - 1], `doveva calare: ${alfe.map((a) => a.toFixed(3)).join(" → ")}`);
    }
  });

  it("⚠️ nessun fotogramma cotto e' trasparente: sarebbe un testo che sparisce", () => {
    // E' il motivo per cui l'istante sta nel MEZZO del segmento e non sul bordo.
    for (const animazione of ["fade", "rise", "pop"] as const) {
      const o = newTextOverlay({ text: "Ciao", start: 1, end: 5, animation: animazione });
      for (const s of segmentiOverlay([o], { fps: 12 }).segmenti) {
        const reg = cuoci(o, s.istante);
        assert.ok(
          reg.righe.length > 0,
          `${animazione}: niente disegnato all'istante ${s.istante}`,
        );
        assert.ok(reg.alpha > 0.01, `${animazione}: fotogramma trasparente a ${s.istante}`);
      }
    }
  });

  it("«none» resta identico a se' stesso: un fotogramma solo, e basta cosi'", () => {
    const o = newTextOverlay({ text: "Ciao", start: 0, end: 4, animation: "none" });
    const { segmenti } = segmentiOverlay([o]);
    assert.equal(segmenti.length, 1);
    assert.equal(cuoci(o, segmenti[0].istante).alpha, o.opacity);
  });
});
