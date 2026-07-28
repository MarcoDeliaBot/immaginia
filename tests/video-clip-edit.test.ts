import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  alFotogramma,
  durataClip,
  durataFotogramma,
  indiceAllIstante,
  ridimensionaClip,
  spostaNellaSequenza,
  type ClipTagliabile,
} from "../src/features/video/clip-edit";

// ─────────────────────────────────────────────────────────────────────────────
// Il taglio di una clip e' la funzione dove gli errori non si vedono subito:
// si accumulano. Un arrotondamento fatto su due estremi invece che sul delta
// sposta ogni taglio di qualche millisecondo, e dopo cinque tagli le meta' non
// ricompongono piu' la sorgente. In export diventa un fotogramma nero.
//
// Per questo si misura, e si misura l'INVARIANTE, non l'aspetto.
// ─────────────────────────────────────────────────────────────────────────────

const FPS = 30;
const F = 1 / 30;

const video = (p: Partial<ClipTagliabile> = {}): ClipTagliabile => ({
  kind: "video",
  mediaDur: 10,
  start: 2,
  end: 8,
  imgDur: 3,
  ...p,
});

const immagine = (p: Partial<ClipTagliabile> = {}): ClipTagliabile => ({
  kind: "image",
  mediaDur: 0,
  start: 0,
  end: 0,
  imgDur: 3,
  ...p,
});

describe("allineamento al fotogramma", () => {
  it("porta al fotogramma piu' vicino, non al precedente", () => {
    // Troncare farebbe scivolare indietro ogni trascinamento di mezzo
    // fotogramma, e su venti aggiustamenti si accumula in un ritardo visibile.
    assert.ok(Math.abs(alFotogramma(0.02, FPS) - F) < 1e-9, "0,02s → 1 fotogramma");
    assert.equal(alFotogramma(0.01, FPS), 0, "0,01s → 0, e' piu' vicino");
  });

  it("una frequenza assurda non fa dividere per zero", () => {
    assert.ok(Number.isFinite(durataFotogramma(0)));
    assert.ok(Number.isFinite(alFotogramma(1, 0)));
  });
});

describe("tagliare un video: l'invariante", () => {
  it("la durata piu' i due tagli ricompone SEMPRE la sorgente", () => {
    // È l'invariante centrale. Si verifica su una lunga sequenza di tagli,
    // perche' il difetto che previene e' cumulativo: un solo taglio non lo
    // mostrerebbe.
    let c = video({ mediaDur: 10.037, start: 0, end: 10.037 });
    const deltas = [0.13, -0.07, 0.21, -0.33, 0.05, 0.44, -0.19, 0.02];
    for (let i = 0; i < deltas.length; i++) {
      const lato = i % 2 === 0 ? "inizio" : "fine";
      const r = ridimensionaClip({ clip: c, lato, deltaSec: deltas[i], fps: FPS });
      c = { ...c, start: r.start, end: r.end };
      const ricomposta = c.start + (c.end - c.start) + (c.mediaDur - c.end);
      assert.ok(
        Math.abs(ricomposta - c.mediaDur) < 1e-9,
        `dopo ${i + 1} tagli la sorgente si ricompone (scarto ${(ricomposta - c.mediaDur).toExponential(2)})`,
      );
    }
  });

  it("non si puo' tagliare prima dell'inizio della sorgente", () => {
    const r = ridimensionaClip({ clip: video({ start: 2 }), lato: "inizio", deltaSec: -99, fps: FPS });
    assert.equal(r.start, 0);
    assert.equal(r.limitato, true, "e l'interfaccia deve saperlo");
  });

  it("non si puo' allungare oltre la fine della sorgente", () => {
    const r = ridimensionaClip({ clip: video({ end: 8, mediaDur: 10 }), lato: "fine", deltaSec: 99, fps: FPS });
    assert.equal(r.end, 10);
    assert.equal(r.limitato, true);
  });

  it("il vincolo della sorgente vince sull'allineamento al fotogramma", () => {
    // La sorgente quasi mai finisce su un fotogramma esatto. Se l'arrotondamento
    // avesse la precedenza, la clip sforerebbe di una frazione — e in export
    // quella frazione e' un fotogramma nero.
    const c = video({ mediaDur: 10.017, end: 9.9 });
    const r = ridimensionaClip({ clip: c, lato: "fine", deltaSec: 5, fps: FPS });
    assert.ok(r.end <= c.mediaDur + 1e-9, `non sfora la sorgente (${r.end} <= ${c.mediaDur})`);
    assert.equal(r.end, 10.017, "si ferma esattamente sulla fine vera");
  });

  it("una clip non si puo' ridurre sotto un fotogramma", () => {
    const daInizio = ridimensionaClip({ clip: video(), lato: "inizio", deltaSec: 99, fps: FPS });
    assert.ok(daInizio.end - daInizio.start >= F - 1e-9, "restano almeno 1/30 di secondo");
    const daFine = ridimensionaClip({ clip: video(), lato: "fine", deltaSec: -99, fps: FPS });
    assert.ok(daFine.end - daFine.start >= F - 1e-9);
  });

  it("tirando un estremo l'ALTRO non si muove", () => {
    const c = video();
    const a = ridimensionaClip({ clip: c, lato: "inizio", deltaSec: 0.5, fps: FPS });
    assert.equal(a.end, c.end, "la fine resta ferma");
    const b = ridimensionaClip({ clip: c, lato: "fine", deltaSec: -0.5, fps: FPS });
    assert.equal(b.start, c.start, "l'inizio resta fermo");
  });

  it("uno spostamento minuscolo non muove niente, invece di produrre valori sporchi", () => {
    const c = video();
    const r = ridimensionaClip({ clip: c, lato: "fine", deltaSec: 0.001, fps: FPS });
    assert.equal(r.end, c.end);
  });

  it("il risultato cade su un fotogramma quando il vincolo non interferisce", () => {
    const c = video({ start: 0, end: 5, mediaDur: 100 });
    const r = ridimensionaClip({ clip: c, lato: "fine", deltaSec: 0.517, fps: FPS });
    const fotogrammi = r.end / F;
    assert.ok(Math.abs(fotogrammi - Math.round(fotogrammi)) < 1e-6, `finisce su un fotogramma (${r.end})`);
  });
});

describe("tagliare un'immagine", () => {
  it("tirando la fine si allunga, tirando l'inizio si accorcia", () => {
    // Il segno del delta va INTERPRETATO: il mouse va a destra in entrambi i
    // casi, ma il significato e' opposto.
    assert.ok(ridimensionaClip({ clip: immagine(), lato: "fine", deltaSec: 1, fps: FPS }).imgDur > 3);
    assert.ok(ridimensionaClip({ clip: immagine(), lato: "inizio", deltaSec: 1, fps: FPS }).imgDur < 3);
  });

  it("non scende sotto un fotogramma", () => {
    const r = ridimensionaClip({ clip: immagine(), lato: "fine", deltaSec: -99, fps: FPS });
    assert.ok(r.imgDur >= F - 1e-9);
    assert.equal(r.limitato, true);
  });

  it("ha comunque un tetto: senza, un'immagine crescerebbe all'infinito", () => {
    const r = ridimensionaClip({ clip: immagine(), lato: "fine", deltaSec: 99999, fps: FPS, maxDurata: 60 });
    assert.equal(r.imgDur, 60);
    assert.equal(r.limitato, true);
  });

  it("i tagli del video restano intatti su un'immagine", () => {
    const c = immagine({ start: 1, end: 2 });
    const r = ridimensionaClip({ clip: c, lato: "fine", deltaSec: 1, fps: FPS });
    assert.equal(r.start, 1);
    assert.equal(r.end, 2);
  });
});

describe("durata della clip", () => {
  it("un video la ricava dai tagli, un'immagine dalla sua durata", () => {
    assert.equal(durataClip(video({ start: 2, end: 8 })), 6);
    assert.equal(durataClip(immagine({ imgDur: 4 })), 4);
  });

  it("tagli invertiti non producono una durata negativa", () => {
    assert.equal(durataClip(video({ start: 8, end: 2 })), 0);
  });
});

describe("riordinare la sequenza", () => {
  const ids = ["a", "b", "c", "d"];

  it("sposta e ricompatta senza perdere nessuno", () => {
    assert.deepEqual(spostaNellaSequenza(ids, "a", 2), ["b", "c", "a", "d"]);
    assert.deepEqual(spostaNellaSequenza(ids, "d", 0), ["d", "a", "b", "c"]);
  });

  it("un indice fuori scala si porta al bordo invece di rompere", () => {
    assert.deepEqual(spostaNellaSequenza(ids, "a", 99), ["b", "c", "d", "a"]);
    assert.deepEqual(spostaNellaSequenza(ids, "d", -5), ["d", "a", "b", "c"]);
  });

  it("spostare dove si e' gia' non cambia niente", () => {
    assert.equal(spostaNellaSequenza(ids, "b", 1), ids, "torna proprio lo stesso elenco");
  });

  it("un identificativo inesistente non tocca l'elenco", () => {
    assert.equal(spostaNellaSequenza(ids, "zz", 0), ids);
  });
});

describe("dove cade il rilascio", () => {
  it("il cambio scatta a META' della clip vicina, non appena la si sfiora", () => {
    // Con il confronto sull'inizio invece che sul centro, il riordino
    // scatterebbe al primo pixel e sarebbe nervoso da usare.
    const durate = [2, 2, 2];
    assert.equal(indiceAllIstante(durate, 0.9), 0, "prima di meta' della prima");
    assert.equal(indiceAllIstante(durate, 1.1), 1, "dopo meta' della prima");
    assert.equal(indiceAllIstante(durate, 3.1), 2);
  });

  it("oltre la fine si finisce in coda", () => {
    assert.equal(indiceAllIstante([2, 2], 99), 1);
  });

  it("una sequenza vuota non fa cadere il calcolo", () => {
    assert.equal(indiceAllIstante([], 5), 0);
  });
});
