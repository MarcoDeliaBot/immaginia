import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formattaIstante,
  puntiAudio,
  snapPoints,
  snapTime,
} from "../src/features/video/timeline-model";
import { type VideoClip } from "../src/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 2 (incarico 244) — LA CALAMITA IMPARA I BORDI DELL'AUDIO.
//
// Fino alla 211 la barra audio si agganciava a zero, testina e stacchi delle
// CLIP: mai ai bordi delle ALTRE tracce audio. Qui si misura la matematica
// pura: i punti che le tracce portano, la fusione senza doppioni, l'etichetta
// m:ss.d che accompagna il trascinamento.
// ─────────────────────────────────────────────────────────────────────────────

const clip = (id: string, dur: number): VideoClip => ({
  id,
  kind: "image",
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

describe("la calamita sulle tracce audio (244)", () => {
  it("i punti sono l'inizio e la fine delle ALTRE tracce, non i propri", () => {
    const punti = puntiAudio(
      [
        { id: "a", start: 1, durata: 3 },
        { id: "b", start: 6, durata: 2 },
      ],
      "a",
    );
    assert.deepEqual(punti, [6, 8]);
  });

  it("una traccia di durata zero porta solo il proprio inizio", () => {
    assert.deepEqual(puntiAudio([{ id: "b", start: 6, durata: 0 }], "x"), [6]);
  });

  it("la traccia trascinata non si aggancia a sé stessa (controllo positivo)", () => {
    // Senza l'esclusione, la barra «a» vedrebbe il proprio inizio fra i punti
    // e si incollerebbe a sé stessa al primo movimento: la prova chiede che
    // una traccia esclusa non lasci nessun punto.
    assert.deepEqual(
      puntiAudio([{ id: "a", start: 1, durata: 3 }], "a"),
      [],
    );
  });

  it("i punti delle tracce fondono coi punti notevoli, ordinati e senza doppioni", () => {
    const clips = [clip("a", 2), clip("b", 3)];
    // i punti notevoli delle clip sono 0, 2, 5 (più testina 99); gli extra
    // portano il 5 in doppio e il 6 doppio: il Set deve spazzarli via.
    const punti = snapPoints(clips, 99, 5, [5, 6, 6, 8]);
    assert.deepEqual(punti, [0, 2, 5, 6, 8, 99]);
  });

  it("a 5 px dal bordo dell'altra traccia si aggancia", () => {
    const punti = snapPoints([clip("a", 2)], 99, 5, [6, 8]);
    const s = snapTime(5.95, punti, 60);
    assert.equal(s.time, 6, "si aggancia al bordo dell'altra traccia");
    assert.equal(s.snapped, 6);
  });
});

describe("l'etichetta del tempo sulla barra (244)", () => {
  it("m:ss.d, i decimi anche sopra il minuto", () => {
    assert.equal(formattaIstante(0), "0:00.0");
    assert.equal(formattaIstante(65.2), "1:05.2");
  });

  it("il pareggio dei decimi va per eccesso (logica di fmtT, spostata identica)", () => {
    // La lettera scriveva «formattaIstante(65.25) = "1:05.2"»; misurato in
    // node, (5.25).toFixed(1) = "5.3" — toFixed al pareggio sceglie il numero
    // più grande. La cura SPOSTA la logica di fmtT senza ritoccarla, quindi
    // la prova misura quello che fmtT ha sempre stampato: "1:05.3".
    assert.equal(formattaIstante(65.25), "1:05.3");
  });
});
