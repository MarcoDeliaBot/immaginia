import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

import { animaFotoClip, keyframesReel } from "@/features/video/generatore-reel";
import { espressioneFFmpeg, soloPanoramica } from "@/features/video/keyframe";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 22 — L'ONESTÀ DELL'INGRESSO «ANIMA» (collaudo del 15/9).
//
// La lettera: «esportabile dalla pipeline che esiste già» e «l'etichetta non
// deve far credere che la foto prenda vita». Le controprove qui sotto fissano
// LE DUE VERITÀ su cui l'interfaccia è costruita:
//
//  1. il PAN dei keyframe del reel atraversa l'unico esportatore che esiste
//     (il `crop` di catena-filtri.ts) — per questo resta premibile;
//  2. lo ZOOM cambia la MISURA del ritaglio, e `crop` valuta `w`/`h` una volta
//     sola (voce 6): nessun movimento nel file — per questo il bottone è
//     disabilitato e lo dice.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const I18N = join(QUI, "..", "src", "lib", "i18n");

describe("22: il pan è esportabile dalla pipeline esistente", () => {
  for (const [nome, sorg, cornice] of [
    ["foto orizzontale su reel 9:16", 16 / 9, 9 / 16],
    ["foto verticale 2:3 su reel 9:16", 2 / 3, 9 / 16],
    ["foto panoramica su cornice 16:9", 2.35, 16 / 9],
  ] as Array<[string, number, number]>) {
    it(`${nome}: espressioneFFmpeg non è null, solo movimento di posizione`, () => {
      const kf = animaFotoClip("pan", 3, sorg, cornice);
      assert.equal(kf.length, 2);
      assert.equal(soloPanoramica(kf, 1920, 1080), true, "misura costante = esprimibile");
      const espressione = espressioneFFmpeg(kf, 1920, 1080);
      assert.ok(espressione, "la catena ffmpeg riceve un crop animato");
      assert.match(espressione!, /^crop=/);
    });
  }

  it("una foto più stretta della cornice non ha strada: il pan ha ampiezza zero", () => {
    // Il motivo per cui il bottone pan si disabilita su queste foto: i due
    // keyframe coincidono (x: 0 → 1 - 1), e l'esportatore torna null.
    const kf = animaFotoClip("pan", 3, 0.45, 9 / 16);
    assert.equal(kf[0].v.x, kf[1].v.x, "nessuna strada da percorrere");
    assert.equal(espressioneFFmpeg(kf, 1920, 1080), null);
  });
});

describe("22: lo zoom non è esprimibile — il perché del bottone disabilitato", () => {
  it("zoom-in e zoom-out cambiano la misura: crop non li sa cucire", () => {
    for (const [movimento, kf] of [
      ["zoom-in", animaFotoClip("zoom-in", 3, 16 / 9, 9 / 16)],
      ["zoom-out", keyframesReel("zoom-out", 3, 16 / 9, 9 / 16)],
    ] as Array<[string, ReturnType<typeof animaFotoClip>]>) {
      assert.equal(soloPanoramica(kf, 1920, 1080), false, `${movimento}: la misura cambia`);
      assert.equal(espressioneFFmpeg(kf, 1920, 1080), null, `${movimento}: nessuna espressione`);
    }
  });
});

describe("22: le parole oneste sono in tutte le lingue dei dizionari", () => {
  const files = readdirSync(I18N).filter((f) => f.endsWith(".ts"));

  it("36 file portano le tre chiavi dell'onestà", () => {
    const conNota = files.filter((f) =>
      readFileSync(join(I18N, f), "utf8").includes("video.anima.nota"));
    assert.equal(conNota.length, 36, "i dizionari con la nota: " + conNota.join(","));
    for (const f of conNota) {
      const testo = readFileSync(join(I18N, f), "utf8");
      assert.ok(testo.includes("video.anima.zoom.attesa"), `${f}: manca la chiave dello zoom`);
      assert.ok(testo.includes("video.anima.pan.attesa"), `${f}: manca la chiave del pan`);
    }
  });

  it("en.ts non le ha: le chiavi video vivono nella superficie estratta (en-video.ts)", () => {
    const en = readFileSync(join(I18N, "en.ts"), "utf8");
    assert.ok(!en.includes("video.anima.nota"), "en.ts non deve gonfiarsi: la nota sta in en-video.ts");
  });
});
