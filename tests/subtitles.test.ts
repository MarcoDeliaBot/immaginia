import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  checkCues,
  cueAt,
  distributeText,
  formatTimecode,
  normalizeCues,
  parseSubtitles,
  parseTimecode,
  toSrt,
  toVtt,
  wrapCueText,
} from "../src/lib/subtitles";

describe("tempi", () => {
  it("legge i due formati: virgola (SRT) e punto (VTT)", () => {
    assert.equal(parseTimecode("00:00:01,500"), 1.5);
    assert.equal(parseTimecode("00:00:01.500"), 1.5);
    assert.equal(parseTimecode("01:02:03,000"), 3723);
  });

  it("accetta anche la forma corta mm:ss usata a mano", () => {
    assert.equal(parseTimecode("01:30.5"), 90.5);
  });

  it("rifiuta ciò che non è un tempo, invece di leggerlo come zero", () => {
    for (const bad of ["", "ciao", "00:99:00,000", "00:00:61,000", "1"]) {
      assert.equal(parseTimecode(bad), null, bad);
    }
  });

  it("scrive i tempi nel formato giusto per ciascun file", () => {
    assert.equal(formatTimecode(1.5, ","), "00:00:01,500");
    assert.equal(formatTimecode(1.5, "."), "00:00:01.500");
    assert.equal(formatTimecode(3723.25, ","), "01:02:03,250");
  });

  it("l'arrotondamento dei millesimi non produce 1000ms", () => {
    assert.equal(formatTimecode(1.9999, ","), "00:00:02,000");
  });

  it("un tempo negativo diventa zero, non un orario assurdo", () => {
    assert.equal(formatTimecode(-4, ","), "00:00:00,000");
  });
});

describe("lettura di un file", () => {
  const srt = [
    "1",
    "00:00:00,000 --> 00:00:02,000",
    "Buongiorno a tutti",
    "",
    "2",
    "00:00:02,000 --> 00:00:04,500",
    "Oggi parliamo di <i>Immaginia</i>",
    "e di sottotitoli",
    "",
  ].join("\n");

  it("legge un SRT completo, testo su più righe compreso", () => {
    const cues = parseSubtitles(srt);
    assert.equal(cues.length, 2);
    assert.equal(cues[1].text, "Oggi parliamo di Immaginia\ne di sottotitoli");
    assert.equal(cues[1].end, 4.5);
  });

  it("legge un VTT con intestazione e tempi col punto", () => {
    const cues = parseSubtitles("WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nCiao\n");
    assert.equal(cues.length, 1);
    assert.equal(cues[0].start, 1);
  });

  it("i ritorni a capo di Windows non rompono la lettura", () => {
    const cues = parseSubtitles(srt.replace(/\n/g, "\r\n"));
    assert.equal(cues.length, 2);
    assert.equal(cues[0].text, "Buongiorno a tutti");
  });

  it("una riga rovinata salta, il resto del file resta utile", () => {
    const cues = parseSubtitles(
      "1\n00:00:00,000 --> boh\nPersa\n\n2\n00:00:05,000 --> 00:00:06,000\nSalva\n",
    );
    assert.equal(cues.length, 1);
    assert.equal(cues[0].text, "Salva");
  });

  it("un sottotitolo senza testo non viene creato", () => {
    assert.equal(parseSubtitles("00:00:01,000 --> 00:00:02,000\n\n").length, 0);
  });

  it("andata e ritorno: quello che scrivo lo rileggo identico", () => {
    const cues = parseSubtitles(srt);
    assert.deepEqual(
      parseSubtitles(toSrt(cues)).map((cue) => [cue.start, cue.end, cue.text]),
      cues.map((cue) => [cue.start, cue.end, cue.text]),
    );
    assert.deepEqual(
      parseSubtitles(toVtt(cues)).map((cue) => [cue.start, cue.end, cue.text]),
      cues.map((cue) => [cue.start, cue.end, cue.text]),
    );
  });

  it("il VTT esce con la sua intestazione, altrimenti nessun lettore lo apre", () => {
    assert.ok(toVtt(parseSubtitles(srt)).startsWith("WEBVTT"));
  });

  it("l'SRT numera progressivamente da 1", () => {
    const out = toSrt(parseSubtitles(srt));
    assert.ok(out.startsWith("1\n"));
    assert.ok(out.includes("\n2\n"));
  });
});

describe("ordine e sovrapposizioni", () => {
  const cue = (id: string, start: number, end: number, text = "x") => ({ id, start, end, text });

  it("riordina i sottotitoli inseriti alla rinfusa", () => {
    const cues = normalizeCues([cue("b", 5, 6), cue("a", 1, 2)]);
    assert.deepEqual(cues.map((c) => c.id), ["a", "b"]);
  });

  it("due sottotitoli sovrapposti non restano insieme sullo schermo", () => {
    const cues = normalizeCues([cue("a", 0, 5), cue("b", 3, 7)]);
    assert.equal(cues[0].end, 3);
    assert.equal(cues[1].start, 3);
  });

  it("scarta i tempi impossibili invece di mostrarli a zero", () => {
    assert.equal(normalizeCues([cue("a", 5, 5), cue("b", 9, 2)]).length, 0);
  });

  it("un testo vuoto non è un sottotitolo", () => {
    assert.equal(normalizeCues([cue("a", 0, 2, "   ")]).length, 0);
  });

  it("cueAt trova il sottotitolo dell'istante, e nulla nei buchi", () => {
    const cues = [cue("a", 0, 2, "uno"), cue("b", 3, 5, "due")];
    assert.equal(cueAt(cues, 1)?.text, "uno");
    assert.equal(cueAt(cues, 2.5), null);
    assert.equal(cueAt(cues, 3)?.text, "due");
    assert.equal(cueAt(cues, 5), null); // la fine è esclusa: non resta appeso
  });
});

describe("leggibilità", () => {
  it("segnala un sottotitolo troppo veloce da leggere", () => {
    const warnings = checkCues([
      { id: "a", start: 0, end: 1, text: "Una frase davvero lunga da leggere in un solo secondo" },
    ]);
    assert.ok(warnings.some((w) => w.kind === "fast"));
  });

  it("segnala un lampo di mezzo decimo di secondo", () => {
    const warnings = checkCues([{ id: "a", start: 0, end: 0.2, text: "Ciao" }]);
    assert.ok(warnings.some((w) => w.kind === "short"));
  });

  it("segnala più di due righe", () => {
    const warnings = checkCues([{ id: "a", start: 0, end: 8, text: "a\nb\nc" }]);
    assert.ok(warnings.some((w) => w.kind === "lines"));
  });

  it("segnala un sottotitolo che inizia dopo la fine del video", () => {
    const warnings = checkCues([{ id: "a", start: 30, end: 32, text: "Fuori" }], 20);
    assert.ok(warnings.some((w) => w.kind === "outside"));
  });

  it("un sottotitolo scritto bene non genera avvisi", () => {
    assert.deepEqual(checkCues([{ id: "a", start: 0, end: 3, text: "Ciao a tutti" }], 60), []);
  });

  it("ogni avviso spiega il problema a parole", () => {
    for (const warning of checkCues([{ id: "a", start: 0, end: 0.2, text: "Ciao" }])) {
      assert.ok(warning.message.length > 15, warning.message);
    }
  });
});

describe("distribuzione di un copione", () => {
  const script =
    "Benvenuto in Immaginia. Qui crei grafiche senza pagare nulla. " +
    "I sottotitoli si scrivono una volta sola e li esporti dove vuoi.";

  it("divide il copione e riempie esattamente l'intervallo", () => {
    const cues = distributeText({ text: script, start: 0, end: 12 });
    assert.ok(cues.length >= 2);
    assert.equal(cues[0].start, 0);
    assert.ok(Math.abs(cues[cues.length - 1].end - 12) < 0.001);
  });

  it("i sottotitoli generati non si sovrappongono", () => {
    const cues = distributeText({ text: script, start: 2, end: 14 });
    for (let i = 1; i < cues.length; i++) {
      assert.ok(cues[i].start >= cues[i - 1].end - 0.001);
    }
  });

  it("un intervallo nullo non produce sottotitoli fantasma", () => {
    assert.deepEqual(distributeText({ text: script, start: 5, end: 5 }), []);
    assert.deepEqual(distributeText({ text: "  ", start: 0, end: 5 }), []);
  });

  it("una frase lunghissima viene spezzata, non lasciata intera", () => {
    const cues = distributeText({ text: "parola ".repeat(60), start: 0, end: 30, maxChars: 40 });
    assert.ok(cues.every((cue) => cue.text.length <= 40));
  });
});

describe("impaginazione del testo", () => {
  it("manda a capo su due righe equilibrate", () => {
    const wrapped = wrapCueText("Oggi vediamo come si scrivono i sottotitoli in Immaginia", 30);
    const lines = wrapped.split("\n");
    assert.equal(lines.length, 2);
    assert.ok(Math.abs(lines[0].length - lines[1].length) <= 12, wrapped);
  });

  it("un testo corto resta su una riga sola", () => {
    assert.equal(wrapCueText("Ciao", 42), "Ciao");
  });
});
