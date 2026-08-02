import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FPS_MINIMO,
  MAX_TESTI,
  segmentiOverlay,
  testiDaCuocere,
} from "@/features/video/overlay-segments";
import { TEXT_ANIM_DUR, newTextOverlay, type TextOverlay } from "@/features/video/types";
import { animationAt } from "@/features/video/text-layout";

const testo = (p: Partial<TextOverlay> = {}) => newTextOverlay(p);

describe("quali testi si cuociono", () => {
  it("salta quelli vuoti e quelli senza durata", () => {
    const scelti = testiDaCuocere([
      testo({ text: "Buono", start: 0, end: 2 }),
      testo({ text: "   ", start: 0, end: 2 }),
      testo({ text: "Istantaneo", start: 1, end: 1 }),
    ]);
    assert.equal(scelti.length, 1);
    assert.equal(scelti[0].text, "Buono");
  });
});

describe("i segmenti da cuocere", () => {
  it("un testo senza animazione e' UN fotogramma solo", () => {
    const { segmenti } = segmentiOverlay([
      testo({ text: "Fermo", start: 1, end: 4, animation: "none" }),
    ]);
    assert.equal(segmenti.length, 1);
    assert.equal(segmenti[0].start, 1);
    assert.equal(segmenti[0].end, 4);
  });

  it("un testo animato ha le due rampe campionate e il centro fermo", () => {
    const { segmenti, fps } = segmentiOverlay(
      [testo({ text: "Anima", start: 0, end: 4, animation: "fade" })],
      { fps: 10 },
    );
    // 0,35 s di rampa a 10 fps ≈ 3 campioni per lato, piu' il tratto fermo.
    assert.ok(segmenti.length >= 6, `troppo pochi segmenti: ${segmenti.length}`);
    assert.ok(segmenti.length <= 14, `troppi segmenti: ${segmenti.length}`);
    assert.equal(fps, 10);

    // Il tratto fermo e' UNO e copre il centro: e' il pezzo che non cambia.
    const centrale = segmenti.find((s) => s.start > 0.3 && s.end < 3.7);
    assert.ok(centrale, "manca il tratto fermo centrale");
    assert.ok(
      centrale.end - centrale.start > 2.5,
      `il tratto fermo dovrebbe essere lungo, e' ${centrale.end - centrale.start}`,
    );
  });

  it("i segmenti coprono la vita del testo senza buchi e senza sovrapporsi", () => {
    const { segmenti } = segmentiOverlay([
      testo({ text: "Uno", start: 0.5, end: 3.5, animation: "rise" }),
    ]);
    assert.equal(segmenti[0].start, 0.5);
    assert.equal(segmenti[segmenti.length - 1].end, 3.5);
    for (let i = 1; i < segmenti.length; i += 1) {
      assert.equal(
        segmenti[i].start,
        segmenti[i - 1].end,
        "fra due segmenti non ci deve essere ne' buco ne' sovrapposizione",
      );
    }
  });

  it("⚠️ l'istante cotto sta nel MEZZO del segmento, mai sul bordo", () => {
    // Sul primo bordo di una rampa l'opacita' vale zero: cuocere li' darebbe
    // un fotogramma trasparente, cioe' un testo che sparisce nel file.
    const o = testo({ text: "Anima", start: 0, end: 4, animation: "fade" });
    const { segmenti } = segmentiOverlay([o], { fps: 10 });
    for (const s of segmenti) {
      assert.ok(s.istante > s.start && s.istante < s.end, "istante sul bordo");
      const a = animationAt(o, s.istante, 1080).alpha;
      assert.ok(a > 0, `alpha zero all'istante ${s.istante}`);
    }
  });

  it("il buco fra due testi lontani non produce fotogrammi", () => {
    const { segmenti } = segmentiOverlay(
      [
        testo({ text: "Primo", start: 0, end: 1, animation: "none" }),
        testo({ text: "Secondo", start: 10, end: 11, animation: "none" }),
      ],
      { fps: 10 },
    );
    assert.equal(segmenti.length, 2, "fra 1 s e 10 s non si vede niente");
    assert.equal(segmenti[0].end, 1);
    assert.equal(segmenti[1].start, 10);
  });

  it("due testi sovrapposti si cuociono INSIEME, non uno per volta", () => {
    // E' la ragione per cui il conto dipende dall'animazione e non dai testi:
    // un fotogramma porta tutto quello che si vede in quell'istante.
    const { segmenti } = segmentiOverlay(
      [
        testo({ text: "A", start: 0, end: 3, animation: "none" }),
        testo({ text: "B", start: 0, end: 3, animation: "none" }),
      ],
      { fps: 10 },
    );
    assert.equal(segmenti.length, 1);
  });

  it("una comparsa brevissima non fa accavallare ingresso e uscita", () => {
    const breve = testo({ text: "Lampo", start: 0, end: 0.2, animation: "pop" });
    const { segmenti } = segmentiOverlay([breve], { fps: 30 });
    assert.ok(segmenti.length >= 1);
    for (const s of segmenti) {
      assert.ok(s.start >= 0 && s.end <= 0.2 + 1e-6, "un segmento esce dalla vita del testo");
    }
    assert.ok(TEXT_ANIM_DUR > 0.2, "questa prova ha senso solo se la rampa e' piu' lunga del testo");
  });
});

describe("i tetti, e il fatto che si dichiarano", () => {
  it("abbassa la cadenza invece di troncare, e lo dice", () => {
    const molti = Array.from({ length: 30 }, (_, i) =>
      testo({ text: `T${i}`, start: i * 0.5, end: i * 0.5 + 2, animation: "pop" }),
    );
    const esito = segmentiOverlay(molti, { fps: 30, maxSegmenti: 60 });
    assert.ok(esito.segmenti.length <= 60 || esito.fps === FPS_MINIMO);
    assert.equal(esito.ridotto, true, "la riduzione dev'essere dichiarata");
    assert.ok(esito.fps < 30, `la cadenza doveva scendere, e' ${esito.fps}`);
  });

  it("non dichiara una riduzione che non c'e' stata", () => {
    const esito = segmentiOverlay([testo({ text: "Solo", start: 0, end: 2 })]);
    assert.equal(esito.ridotto, false);
    assert.equal(esito.esclusi, 0);
  });

  it("oltre il tetto sui testi dice QUANTI ne restano fuori", () => {
    const troppi = Array.from({ length: MAX_TESTI + 3 }, (_, i) =>
      testo({ text: `T${i}`, start: i, end: i + 1, animation: "none" }),
    );
    const esito = segmentiOverlay(troppi);
    assert.equal(esito.esclusi, 3);
  });

  it("nessun testo, nessun segmento — e nessun errore", () => {
    const esito = segmentiOverlay([]);
    assert.deepEqual(esito.segmenti, []);
    assert.equal(esito.ridotto, false);
  });
});
