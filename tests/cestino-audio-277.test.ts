import assert from "node:assert/strict";
import test from "node:test";

import { creaCestinoAudio } from "../src/features/video/cestino-audio";
import { riattaccaAudio, type TracciaAudio } from "../src/features/durata/audio";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 3 (277) — RIMUOVERE NON È CANCELLARE, E ORA NON È PERDERE.
//
// La scena: due metà di un taglio (stesso assetId, id diversi), la persona
// rimuove UNA metà e poi preme «Annulla». Il documento della cronologia
// riporta DUE tracce: i byte devono tornare per assetId anche dal CESTINO.
// ─────────────────────────────────────────────────────────────────────────────

const traccia = (id: string, assetId: string, start: number): TracciaAudio => ({
  id,
  assetId,
  name: `${id}.wav`,
  start,
  trimIn: 0,
  trimOut: 2,
  volume: 0.8,
  fadeIn: 0,
  fadeOut: 0,
});

const vivoDi = (t: TracciaAudio) => ({
  traccia: t,
  file: new File([], "x.wav"),
  url: `blob:${t.id}`,
  durataSorgente: 4,
});

test("il cestino tiene i vivi in ordine di rimozione", () => {
  const cestino = creaCestinoAudio();
  assert.equal(cestino.conta(), 0);
  const a = vivoDi(traccia("a", "asset-uno", 0));
  const b = vivoDi(traccia("b", "asset-uno", 2));
  cestino.metti(a);
  cestino.metti(b);
  assert.equal(cestino.conta(), 2);
  const lista = cestino.lista<typeof a>();
  assert.deepEqual(
    lista.map((v) => v.traccia.id),
    ["a", "b"],
  );
  assert.equal(lista[0].url, "blob:a");
});

test("rimuovi → annulla: la traccia rimossa torna DAL CESTINO con i suoi byte", () => {
  const cestino = creaCestinoAudio();
  // la sessione dopo la rimozione: nessun vivo in stato, il vivo INTERO
  // (traccia + file + url) nel cestino
  cestino.metti(vivoDi(traccia("a-uno", "asset-uno", 0)));
  const vivi: ReturnType<typeof vivoDi>[] = [];
  // il documento dell'ANNULLA nomina la traccia: il pool è vivi + cestino
  const attaccate = riattaccaAudio(
    [traccia("a-uno", "asset-uno", 0)],
    [...vivi, ...cestino.lista<ReturnType<typeof vivoDi>>()],
  );
  assert.equal(attaccate.length, 1);
  assert.equal(attaccate[0].url, "blob:a-uno");
  assert.equal(attaccate[0].durataSorgente, 4);
});

test("le due metà di un taglio tornano entrambe dal cestino", () => {
  const cestino = creaCestinoAudio();
  const sx = traccia("a-uno", "asset-uno", 1);
  const dx = traccia("a-due", "asset-uno", 3);
  cestino.metti(vivoDi(sx));
  cestino.metti(vivoDi(dx));
  const attaccate = riattaccaAudio(
    [sx, dx],
    cestino.lista<ReturnType<typeof vivoDi>>(),
  );
  assert.equal(attaccate.length, 2);
  assert.deepEqual(
    attaccate.map((a) => a.traccia.id),
    ["a-uno", "a-due"],
  );
});

test("il cestino è solo un candidato: il documento comanda", () => {
  const cestino = creaCestinoAudio();
  cestino.metti(vivoDi(traccia("persa", "asset-uno", 0)));
  // il documento NON nomina la traccia cestinata: non torna da solo
  const attaccate = riattaccaAudio(
    [],
    cestino.lista<ReturnType<typeof vivoDi>>(),
  );
  assert.deepEqual(attaccate, []);
});
