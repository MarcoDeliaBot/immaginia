import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  argomentiMix,
  dividiTraccia,
  durataTraccia,
  fineTraccia,
  filtroUscita,
  MIN_DURATA_AUDIO,
  type TracciaAudio,
} from "../src/features/durata/audio";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165 — IL TAGLIO IN MEZZO (tranche 1).
// La traccia di prova: parte a 1 s dalla timeline, taglio sorgente 0–4 s
// (dura 4), volume 0,8, dissolvenze 1 s in entrata e in uscita, con crediti
// (musica libera Openverse, voce 238). Il taglio di prova: al secondo 3.
// ─────────────────────────────────────────────────────────────────────────────

const traccia: TracciaAudio = {
  id: "a-uno",
  assetId: "asset-uno",
  name: "canzone.wav",
  start: 1,
  trimIn: 0,
  trimOut: 4,
  volume: 0.8,
  fadeIn: 1,
  fadeOut: 1,
  crediti: "Musica di Qualcuno",
  licenza: "CC BY 4.0",
};

describe("dividiTraccia (voce 165, incarico 211)", () => {
  test("le due metà sommano la durata di prima", () => {
    const taglio = dividiTraccia(traccia, 3);
    assert.ok(taglio, "il taglio al centro non è null");
    const [sx, dx] = taglio;
    assert.equal(durataTraccia(sx) + durataTraccia(dx), durataTraccia(traccia));
  });

  test("la destra comincia dove finisce la sinistra", () => {
    const [sx, dx] = dividiTraccia(traccia, 3)!;
    assert.equal(fineTraccia(sx), dx.start);
  });

  test("il taglio nella SORGENTE: la destra riparte da dove la sinistra si ferma", () => {
    const [sx, dx] = dividiTraccia(traccia, 3)!;
    assert.equal(sx.trimIn, 0);
    assert.equal(sx.trimOut, 2);
    assert.equal(dx.trimIn, 2);
    assert.equal(dx.trimOut, 4);
  });

  test("fuori dai bordi (entro MIN) → null", () => {
    assert.ok(MIN_DURATA_AUDIO > 0);
    assert.equal(dividiTraccia(traccia, 1 + MIN_DURATA_AUDIO), null, "inizio + MIN non basta");
    assert.equal(dividiTraccia(traccia, 5 - MIN_DURATA_AUDIO), null, "fine − MIN non basta");
    assert.equal(dividiTraccia(traccia, 1), null, "l'inizio stesso non è un taglio");
    assert.equal(dividiTraccia(traccia, 5), null, "la fine stessa non è un taglio");
  });

  test("le dissolvenze ripartono: l'entrata resta a sinistra, l'uscita va a destra", () => {
    const [sx, dx] = dividiTraccia(traccia, 3)!;
    assert.equal(sx.fadeIn, 1);
    assert.equal(sx.fadeOut, 0);
    assert.equal(dx.fadeIn, 0);
    assert.equal(dx.fadeOut, 1);
  });

  test("crediti, licenza, assetId, volume e nome viaggiano in entrambe", () => {
    const [sx, dx] = dividiTraccia(traccia, 3)!;
    for (const metà of [sx, dx]) {
      assert.equal(metà.assetId, traccia.assetId);
      assert.equal(metà.volume, traccia.volume);
      assert.equal(metà.name, traccia.name);
      assert.equal(metà.crediti, traccia.crediti);
      assert.equal(metà.licenza, traccia.licenza);
    }
    assert.notEqual(dx.id, sx.id, "la destra ha un id nuovo");
    assert.equal(sx.id, traccia.id, "la sinistra conserva l'id (è lei che resta selezionata)");
  });

  test("con trimOut a zero conta la durataSorgente, se il chiamante la sa", () => {
    const scura: TracciaAudio = { ...traccia, trimIn: 0, trimOut: 0 };
    const taglio = dividiTraccia(scura, 2, 4);
    assert.ok(taglio, "con la durata del file il taglio esiste");
    const [sx, dx] = taglio!;
    assert.equal(durataTraccia(sx) + durataTraccia(dx), 4);
  });

  test("CONTROLLO POSITIVO: la destra che ripartisse da trimIn originale sbaglierebbe la somma", () => {
    // La regola è «trimIn = taglio»: chi lasciasse alla destra il trimIn di
    // partenza le darebbe TUTTA la coda della sorgente, e le durate non
    // sommerebbero più. Questa asserzione documenta l'errore che la funzione
    // non deve fare: la destra riparte dal taglio, la somma torna.
    const [sx, dx] = dividiTraccia(traccia, 3)!;
    const dxSbagliata = { ...dx, trimIn: traccia.trimIn };
    assert.notEqual(
      durataTraccia(sx) + durataTraccia(dxSbagliata),
      durataTraccia(traccia),
    );
  });
});

describe("argomentiMix (voce 165, incarico 211)", () => {
  test("con una traccia coincide con gli argomenti di oggi (righe 2209-2216)", () => {
    const args = argomentiMix([traccia], ["music.mp3"]);
    assert.deepEqual(args, [
      "-i", "music.mp3",
      "-filter_complex",
      `${filtroUscita(traccia, 1)};[0:a][a${traccia.id}]amix=inputs=2:duration=first:dropout_transition=0[a]`,
      "-map", "0:v",
      "-map", "[a]",
    ]);
  });

  test("con due tracce: due -i, filtri in catena e amix=inputs=3", () => {
    const destra = { ...traccia, id: "a-due", start: 3, trimIn: 2 };
    const args = argomentiMix(
      [traccia, destra],
      ["music-1.mp3", "music-1.mp3"],
    );
    assert.equal(args.filter((a) => a === "-i").length, 2, "due -i (le metà condividono il file)");
    const filtro = args[args.indexOf("-filter_complex") + 1];
    assert.match(filtro, /amix=inputs=3:duration=first:dropout_transition=0\[a\]/);
    assert.match(filtro, /\[0:a\]\[aa-uno\]\[aa-due\]amix/);
    assert.ok(filtro.includes(filtroUscita(traccia, 1)), "il filtro della prima traccia c'è");
    assert.ok(filtro.includes(filtroUscita(destra, 2)), "il filtro della seconda traccia c'è");
  });
});
