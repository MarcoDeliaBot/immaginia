import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chunksToCues,
  transcriptionEstimate,
  type SpeechChunk,
} from "../src/lib/subtitles-transcribe";

const chunk = (start: number, end: number | null, text: string): SpeechChunk => ({
  timestamp: [start, end],
  text,
});

describe("da parlato a sottotitoli", () => {
  it("un pezzo diventa un sottotitolo con i suoi tempi", () => {
    const cues = chunksToCues({ chunks: [chunk(0.5, 2.5, "Benvenuto in Immaginia")] });
    assert.equal(cues.length, 1);
    assert.equal(cues[0].start, 0.5);
    assert.equal(cues[0].end, 2.5);
    assert.equal(cues[0].text, "Benvenuto in Immaginia");
  });

  it("i pezzi vuoti non diventano sottotitoli invisibili", () => {
    const cues = chunksToCues({
      chunks: [chunk(0, 1, "   "), chunk(1, 2, "Ciao")],
    });
    assert.equal(cues.length, 1);
    assert.equal(cues[0].text, "Ciao");
  });

  it("se manca la fine si usa l'inizio del pezzo successivo", () => {
    const cues = chunksToCues({
      chunks: [chunk(0, null, "Primo"), chunk(3, 5, "Secondo")],
    });
    assert.equal(cues[0].end, 3);
  });

  it("se manca la fine sull'ultimo pezzo si stima, e non resta a zero", () => {
    const cues = chunksToCues({ chunks: [chunk(10, null, "Ultima frase del video")] });
    assert.ok(cues[0].end > cues[0].start, "durata nulla");
    assert.ok(cues[0].end - cues[0].start >= 0.7);
  });

  it("la stima non sfora la fine del video", () => {
    const cues = chunksToCues({
      chunks: [chunk(9.5, null, "Una frase piuttosto lunga da leggere tutta intera")],
      totalDuration: 10,
    });
    assert.ok(cues[0].end <= 10.001, `${cues[0].end}`);
  });

  it("un pezzo lunghissimo viene diviso in più sottotitoli", () => {
    const lungo =
      "Prima frase del discorso. Seconda frase del discorso. " +
      "Terza frase che continua ancora. Quarta frase per chiudere il ragionamento.";
    const cues = chunksToCues({ chunks: [chunk(0, 12, lungo)], maxChars: 60 });
    assert.ok(cues.length >= 2, `diviso in ${cues.length}`);
    for (const cue of cues) {
      const lunghezza = cue.text.replace(/\n/g, " ").length;
      assert.ok(lunghezza <= 60, `${lunghezza}: ${cue.text}`);
    }
  });

  it("dividendo, il tempo copre l'intervallo originale senza buchi", () => {
    const lungo = "Uno due tre. Quattro cinque sei. Sette otto nove. Dieci undici dodici.";
    const cues = chunksToCues({ chunks: [chunk(0, 12, lungo)], maxChars: 30 });
    assert.equal(cues[0].start, 0);
    assert.ok(Math.abs(cues[cues.length - 1].end - 12) < 0.01);
    for (let i = 1; i < cues.length; i++) {
      assert.ok(cues[i].start >= cues[i - 1].end - 0.001, "buco fra due sottotitoli");
    }
  });

  it("una parola lunghissima senza punteggiatura viene comunque spezzata", () => {
    const cues = chunksToCues({
      chunks: [chunk(0, 10, "parola ".repeat(40))],
      maxChars: 40,
    });
    assert.ok(cues.length > 1);
  });

  it("il testo esce già mandato a capo su due righe", () => {
    const cues = chunksToCues({
      chunks: [chunk(0, 5, "Oggi vediamo come si scrivono i sottotitoli in Immaginia")],
    });
    assert.ok(cues[0].text.includes("\n"), cues[0].text);
    assert.ok(cues[0].text.split("\n").length <= 2);
  });

  it("i sottotitoli non si sovrappongono mai fra loro", () => {
    const cues = chunksToCues({
      chunks: [chunk(0, 5, "Primo pezzo"), chunk(3, 8, "Secondo pezzo sovrapposto")],
    });
    for (let i = 1; i < cues.length; i++) {
      assert.ok(cues[i].start >= cues[i - 1].end - 0.001);
    }
  });

  it("senza pezzi non inventa sottotitoli", () => {
    assert.deepEqual(chunksToCues({ chunks: [] }), []);
  });

  it("tempi assurdi non producono sottotitoli assurdi", () => {
    const cues = chunksToCues({
      chunks: [
        { timestamp: [Number.NaN as never, Number.NaN as never], text: "Strano" },
      ],
    });
    for (const cue of cues) {
      assert.ok(Number.isFinite(cue.start) && Number.isFinite(cue.end));
      assert.ok(cue.end > cue.start);
    }
  });
});

describe("attesa dichiarata prima di cominciare", () => {
  it("dice quanto pesa il modello e quanto ci vorrà", () => {
    const stima = transcriptionEstimate(120);
    assert.ok(stima.downloadMB > 0);
    assert.ok(stima.minutes >= 1);
  });

  it("un video più lungo richiede più tempo", () => {
    assert.ok(transcriptionEstimate(600).minutes > transcriptionEstimate(60).minutes);
  });
});
