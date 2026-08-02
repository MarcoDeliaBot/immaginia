import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MIN_ELEMENT_DUR,
  assignLanes,
  laneCount,
  PX_PER_SEC_MAX,
  PX_PER_SEC_MIN,
  clipSpans,
  describeTracks,
  formatRuler,
  moveOverlay,
  pxToTime,
  resizeOverlay,
  rulerStep,
  snapPoints,
  snapTime,
  timeToPx,
  timelineWidth,
} from "../src/features/video/timeline-model";
import { newTextOverlay, type VideoClip } from "../src/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// Una timeline è fatta di conversioni fra secondi e pixel. Sono le cose che si
// sbagliano di mezzo pixel e che nessuno nota finché due elementi non si
// sovrappongono. Qui si misurano, invece di guardarle.
// ─────────────────────────────────────────────────────────────────────────────

const clip = (id: string, dur: number, kind: "video" | "image" = "image"): VideoClip => ({
  id,
  kind,
  assetId: id,
  name: id,
  mediaDur: dur,
  start: 0,
  end: dur,
  imgDur: dur,
  filter: "none",
  muted: false,
  fade: false,
  rotate: 0,
  volume: 1,
});

describe("secondi e pixel", () => {
  it("andata e ritorno non perdono niente", () => {
    for (const px of [10, 60, 240]) {
      assert.equal(pxToTime(timeToPx(3.25, px), px), 3.25);
    }
  });

  it("con zoom zero non si divide per zero", () => {
    assert.equal(pxToTime(100, 0), 0);
  });
});

describe("dove cade ogni clip sul montaggio", () => {
  it("le clip si incatenano senza buchi né sovrapposizioni", () => {
    const spans = clipSpans([clip("a", 2), clip("b", 3), clip("c", 1)]);
    assert.deepEqual(
      spans.map((s) => [s.start, s.end]),
      [
        [0, 2],
        [2, 5],
        [5, 6],
      ],
    );
  });

  it("un montaggio vuoto non produce campate", () => {
    assert.deepEqual(clipSpans([]), []);
  });

  it("con una transizione le due barre si sovrappongono, ed è voluto", () => {
    // ⚠️ La sovrapposizione NON è un difetto della timeline: due clip unite da
    // una dissolvenza da 1 s vivono davvero quel secondo insieme, e vederle
    // accavallate è l'unico modo di capirlo a occhio. Se un giorno le barre
    // tornassero a incatenarsi, la timeline mostrerebbe un montaggio più lungo
    // di quello che esce dal file.
    const b = { ...clip("b", 3), transition: { tipo: "dissolvenza" as const, durata: 1 } };
    const spans = clipSpans([clip("a", 2), b, clip("c", 1)]);
    assert.deepEqual(
      spans.map((s) => [s.start, s.end]),
      [
        [0, 2],
        [1, 4], // comincia a 1: un secondo prima che «a» finisca
        [4, 5],
      ],
    );
  });

  it("la durata mostrata dalla timeline è quella del montaggio, non la somma", () => {
    const b = { ...clip("b", 3), transition: { tipo: "nero" as const, durata: 1 } };
    const spans = clipSpans([clip("a", 2), b]);
    assert.equal(spans[spans.length - 1].end, 4); // 2 + 3 − 1, non 5
  });
});

describe("aggancio agli stacchi", () => {
  const clips = [clip("a", 2), clip("b", 3)];

  it("i punti notevoli sono gli stacchi, la testina, lo zero e la fine", () => {
    const punti = snapPoints(clips, 4.5, 5);
    assert.deepEqual(punti, [0, 2, 4.5, 5]);
  });

  it("un bordo vicino si aggancia, uno lontano no", () => {
    const punti = snapPoints(clips, 99, 5);
    // a 60 px/s, 0,1 s = 6 px: dentro la soglia di 8
    const vicino = snapTime(2.1, punti, 60);
    assert.equal(vicino.time, 2, "si aggancia allo stacco");
    assert.equal(vicino.snapped, 2);

    const lontano = snapTime(2.5, punti, 60);
    assert.equal(lontano.time, 2.5, "resta dov'è");
    assert.equal(lontano.snapped, null);
  });

  it("la soglia è in PIXEL, quindi lo zoom cambia cosa si aggancia", () => {
    const punti = snapPoints(clips, 99, 5);
    // Stesso scarto di 0,1 s: a zoom basso è a un pixel, a zoom alto è lontano.
    assert.equal(snapTime(2.1, punti, 8).snapped, 2, "a zoom basso aggancia");
    assert.equal(snapTime(2.1, punti, 240).snapped, null, "a zoom alto no");
  });

  it("senza punti notevoli non aggancia e non cade", () => {
    const r = snapTime(1.23, [], 60);
    assert.equal(r.time, 1.23);
    assert.equal(r.snapped, null);
  });
});

describe("spostare un testo nel tempo", () => {
  it("la durata non cambia", () => {
    const o = newTextOverlay({ start: 2, end: 5 });
    const r = moveOverlay(o, 1.5, 20);
    assert.equal(r.start, 3.5);
    assert.equal(r.end - r.start, 3, "durata invariata");
  });

  it("non si può portare prima dell'inizio", () => {
    const o = newTextOverlay({ start: 1, end: 3 });
    const r = moveOverlay(o, -10, 20);
    assert.equal(r.start, 0, "si ferma a zero");
    assert.equal(r.end, 2, "e la durata resta");
  });

  it("non sparisce oltre la fine del montaggio", () => {
    const o = newTextOverlay({ start: 1, end: 3 });
    const r = moveOverlay(o, 999, 10);
    assert.ok(r.start <= 10, `resta raggiungibile (${r.start})`);
  });
});

describe("cambiare la durata da un bordo", () => {
  it("tirando l'inizio l'altro bordo resta fermo", () => {
    const o = newTextOverlay({ start: 2, end: 6 });
    const r = resizeOverlay(o, "start", 3);
    assert.equal(r.start, 3);
    assert.equal(r.end, 6, "la fine non si muove");
  });

  it("tirando la fine l'inizio resta fermo", () => {
    const o = newTextOverlay({ start: 2, end: 6 });
    const r = resizeOverlay(o, "end", 9);
    assert.equal(r.start, 2);
    assert.equal(r.end, 9);
  });

  it("un elemento non può diventare più corto del minimo afferrabile", () => {
    const o = newTextOverlay({ start: 2, end: 6 });
    const daInizio = resizeOverlay(o, "start", 5.99);
    assert.ok(
      daInizio.end - daInizio.start >= MIN_ELEMENT_DUR - 1e-9,
      `resta afferrabile (${(daInizio.end - daInizio.start).toFixed(3)}s)`,
    );
    const daFine = resizeOverlay(o, "end", 2.01);
    assert.ok(daFine.end - daFine.start >= MIN_ELEMENT_DUR - 1e-9);
  });

  it("l'inizio non va sotto zero nemmeno tirandolo forte", () => {
    const o = newTextOverlay({ start: 1, end: 4 });
    assert.equal(resizeOverlay(o, "start", -5).start, 0);
  });
});

describe("le tracce", () => {
  it("ci sono sempre tutte e tre, anche vuote", () => {
    const t = describeTracks([], [], false);
    assert.deepEqual(
      t.map((x) => x.kind),
      ["video", "text", "audio"],
    );
    assert.deepEqual(
      t.map((x) => x.count),
      [0, 0, 0],
      "una traccia vuota si mostra comunque: se comparisse solo quando ha qualcosa dentro, nessuno scoprirebbe che esiste",
    );
  });

  it("contano quello che contengono", () => {
    const t = describeTracks([clip("a", 1)], [newTextOverlay(), newTextOverlay()], true);
    assert.deepEqual(
      t.map((x) => x.count),
      [1, 2, 1],
    );
  });
});

describe("righello", () => {
  it("il passo cresce quando si riduce lo zoom, così i numeri non si toccano", () => {
    const stretto = rulerStep(PX_PER_SEC_MIN);
    const largo = rulerStep(PX_PER_SEC_MAX);
    assert.ok(stretto > largo, `${stretto}s a zoom basso contro ${largo}s a zoom alto`);
  });

  it("due tacche non stanno mai a meno di 60 px", () => {
    for (const px of [8, 20, 60, 120, 240]) {
      assert.ok(
        timeToPx(rulerStep(px), px) >= 60,
        `a ${px}px/s le tacche restano leggibili`,
      );
    }
  });

  it("l'etichetta mostra i decimi solo quando servono", () => {
    assert.equal(formatRuler(65, 8), "1:05");
    assert.match(formatRuler(65, 240), /1:05\.0/);
  });
});

describe("larghezza della pista", () => {
  it("c'è sempre margine oltre la fine, o l'ultimo elemento resta incollato al bordo", () => {
    assert.ok(timelineWidth(10, 60) > timeToPx(10, 60));
  });

  it("un montaggio vuoto ha comunque una pista visibile", () => {
    assert.ok(timelineWidth(0, 60) >= 240);
  });
});

describe("corsie: due testi sovrapposti non stanno sulla stessa riga", () => {
  const el = (id: string, start: number, end: number) => ({ id, start, end });

  it("elementi che non si toccano restano tutti sulla prima corsia", () => {
    const l = assignLanes([el("a", 0, 2), el("b", 2, 4), el("c", 4, 6)]);
    assert.deepEqual([...l.values()], [0, 0, 0]);
    assert.equal(laneCount(l), 1, "una riga basta");
  });

  it("tre testi che si accavallano finiscono su tre corsie", () => {
    // È il caso della prima schermata: tre titoli impilati su una riga sola,
    // uno sopra l'altro, e non si capiva quale barra si stesse afferrando.
    const l = assignLanes([el("a", 0, 4), el("b", 1.5, 6.5), el("c", 3, 8)]);
    assert.equal(new Set(l.values()).size, 3, "tre corsie distinte");
    assert.equal(laneCount(l), 3);
  });

  it("una corsia si riusa appena si libera", () => {
    const l = assignLanes([el("a", 0, 2), el("b", 1, 3), el("c", 2.5, 4)]);
    assert.equal(l.get("a"), 0);
    assert.equal(l.get("b"), 1);
    assert.equal(l.get("c"), 0, "«c» comincia dopo la fine di «a»: ne riprende la corsia");
  });

  it("l'assegnazione è deterministica: le barre non saltano di riga", () => {
    const dati = [el("c", 3, 8), el("a", 0, 4), el("b", 1.5, 6.5)];
    const primo = assignLanes(dati);
    const secondo = assignLanes([...dati].reverse());
    assert.deepEqual([...primo.entries()].sort(), [...secondo.entries()].sort());
  });

  it("senza testi resta comunque una riga, o la traccia sparirebbe", () => {
    assert.equal(laneCount(assignLanes([])), 1);
  });
});
