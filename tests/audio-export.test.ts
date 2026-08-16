import assert from "node:assert/strict";
import test from "node:test";

import {
  comandiConversioneAudio,
  conversioneRiuscita,
  estensioneAudio,
  mimeAudio,
  nomeUscitaAudio,
  riconosceFormatoAudio,
} from "../src/lib/video/audio-export";

test("158: i comandi RICODIFICANO davvero, non copiano il contenitore", () => {
  const mp3 = comandiConversioneAudio("mp3", "dentro.mp4", "audio.mp3");
  // niente -acodec copy: quella era la bugia della voce
  assert.ok(!mp3.includes("copy"));
  assert.ok(mp3.includes("libmp3lame"));
  assert.ok(mp3.includes("-vn"));

  const wav = comandiConversioneAudio("wav", "dentro.webm", "audio.wav");
  assert.ok(!wav.includes("copy"));
  assert.ok(wav.includes("pcm_s16le"));
  assert.ok(wav.includes("-vn"));
});

test("158: estensione, mime e nome di uscita seguono il formato", () => {
  assert.equal(estensioneAudio("mp3"), "mp3");
  assert.equal(estensioneAudio("wav"), "wav");
  assert.equal(mimeAudio("mp3"), "audio/mpeg");
  assert.equal(mimeAudio("wav"), "audio/wav");
  assert.equal(nomeUscitaAudio("mp3"), "audio.mp3");
  assert.equal(nomeUscitaAudio("wav"), "audio.wav");
});

test("158: il riconoscitore legge i BYTE, non il nome del file", () => {
  const testaWav = new Uint8Array(44);
  testaWav.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  testaWav.set([0x57, 0x41, 0x56, 0x45], 8); // WAVE
  assert.equal(riconosceFormatoAudio(testaWav), "wav");

  const conId3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00]);
  assert.equal(riconosceFormatoAudio(conId3), "mp3");

  const frameSync = new Uint8Array([0xff, 0xfb, 0x90, 0x00]);
  assert.equal(riconosceFormatoAudio(frameSync), "mp3");

  // un contenitore copiato (.m4a/AAC) NON è nessuno dei due formati
  const m4a = new Uint8Array(64).fill(0);
  m4a.set([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70], 0); // ftyp
  assert.equal(riconosceFormatoAudio(m4a), null);
  assert.equal(riconosceFormatoAudio(new Uint8Array(100).fill(1)), null);
});

test("158: la promessa della pagina — byte coerenti col formato chiesto", () => {
  const wav = new Uint8Array(200);
  wav.set([0x52, 0x49, 0x46, 0x46], 0);
  wav.set([0x57, 0x41, 0x56, 0x45], 8);
  assert.equal(conversioneRiuscita("wav", wav), true);
  assert.equal(conversioneRiuscita("mp3", wav), false); // chiesto mp3, uscito wav
  assert.equal(conversioneRiuscita("wav", new Uint8Array(10)), false); // vuoto
});
