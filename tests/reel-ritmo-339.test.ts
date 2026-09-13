// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DI RITMO DEI REEL SI PROVANO (voce 4 — incarico 339).
//
// La tabella input → storyboard della ricevuta, scritta come prove: tre casi
// reali (testo lungo, testo corto, sei foto) più le leggi che non si negoziano
// — il clamp delle durate, il rapporto del ritaglio, la coerenza dei tempi con
// `montaggio()` di transizioni.ts (ANTEPRIMA E FILE NON DEVONO DIVERGERE).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { clipReelDa, keyframesReel, overlayReelDa, RAPPORTO_REEL } from "@/features/video/generatore-reel";
import {
  DISSOLVENZA,
  DURATA_BASE_TESTO,
  DURATA_FOTO,
  DURATA_MAX_TESTO,
  LIMITE_FRASE,
  spezzaTesto,
  durataScena,
  storyboardDaFoto,
  storyboardDaTesto,
  tempiScene,
} from "@/features/video/regole-ritmo";
import { montaggio } from "@/features/video/transizioni";

const TESTO_LUNGO =
  "Il mare di notte non è nero. " +
  "È un mosaico di riflessi che si rompono sulla scogliera. " +
  "Chi lo guarda a lungo impara a aspettare.";

const TESTO_CORTO = "Ciao.";

describe("le regole di ritmo del reel (voce 4 — 339)", () => {
  it("il testo si spezza su blocchi, frasi e lunghezza", () => {
    assert.deepEqual(spezzaTesto("Ciao. Come stai?\n\nBene."), [
      "Ciao.",
      "Come stai?",
      "Bene.",
    ]);
    const lunghissima = spezzaTesto("parola ".repeat(40).trim());
    for (const pezzo of lunghissima) {
      assert.ok(pezzo.length <= LIMITE_FRASE, `pezzo troppo lungo: ${pezzo.length}`);
    }
  });

  it("le durate: lettura, pavimento, tetto", () => {
    assert.equal(durataScena(""), DURATA_BASE_TESTO);
    assert.equal(durataScena("Ciao."), DURATA_BASE_TESTO + 0.075 * 5);
    assert.equal(durataScena("a".repeat(200)), DURATA_MAX_TESTO);
    assert.equal(durataScena("a".repeat(30)), DURATA_BASE_TESTO + 0.075 * 30);
  });

  it("testo lungo: tre frasi → tre scene, ritmo e alternanza", () => {
    const sb = storyboardDaTesto(TESTO_LUNGO);
    assert.equal(sb.scene.length, 3);
    assert.equal(sb.formato, "9:16");
    sb.scene.forEach((scena, i) => {
      assert.equal(scena.testo, spezzaTesto(TESTO_LUNGO)[i]);
      assert.equal(scena.movimento, i % 2 === 0 ? "zoom-out" : "zoom-in");
      assert.equal(scena.fondo?.da, ["#1E1B4B", "#0B1220", "#3B0764"][i]);
      assert.ok(scena.durata >= DURATA_BASE_TESTO && scena.durata <= DURATA_MAX_TESTO);
    });
  });

  it("testo corto: una parola → una scena sola", () => {
    const sb = storyboardDaTesto(TESTO_CORTO);
    assert.equal(sb.scene.length, 1);
    assert.equal(sb.scene[0].durata, durataScena(TESTO_CORTO));
  });

  it("sei foto → sei scene uguali, movimento alternato, nessun testo", () => {
    const sb = storyboardDaFoto(6);
    assert.equal(sb.scene.length, 6);
    for (const scena of sb.scene) {
      assert.equal(scena.durata, DURATA_FOTO);
      assert.equal(scena.testo, null);
      assert.equal(scena.fondo, null);
    }
    assert.equal(sb.scene[0].movimento, "zoom-in");
    assert.equal(sb.scene[1].movimento, "pan");
    // la durata totale toglie le dissolvenze: n scene vivono 0,5 s in sovrapposizione
    assert.ok(
      Math.abs(sb.durataTotale - (6 * DURATA_FOTO - 5 * DISSOLVENZA)) < 1e-9,
      `durata totale ${sb.durataTotale}`,
    );
  });

  it("i tempi dello storyboard COINCIDONO con montaggio() (una sola verità)", () => {
    const sb = storyboardDaTesto(TESTO_LUNGO);
    const tempi = tempiScene(sb);
    const voci = montaggio(
      sb.scene.map((scena) => ({
        durata: scena.durata,
        transition: { tipo: "dissolvenza" as const, durata: DISSOLVENZA },
      })),
    );
    tempi.forEach((t, i) => {
      assert.ok(Math.abs(t.start - voci[i].start) < 1e-9, `start scena ${i}`);
      assert.ok(Math.abs(t.end - voci[i].end) < 1e-9, `end scena ${i}`);
    });
  });

  it("il testo cade dentro la sua scena", () => {
    const sb = storyboardDaTesto(TESTO_LUNGO);
    const overlay = overlayReelDa(sb);
    const tempi = tempiScene(sb);
    assert.equal(overlay.length, 3);
    overlay.forEach((o, i) => {
      assert.equal(o.testo, sb.scene[i].testo);
      assert.equal(o.start, tempi[i].start);
      assert.equal(o.end, tempi[i].end);
    });
    assert.equal(overlayReelDa(storyboardDaFoto(6)).length, 0);
  });

  it("il movimento: le durate sono nel tempo locale e il clamping resta dentro", () => {
    const kf = keyframesReel("zoom-in", 2.6, 9 / 16);
    assert.equal(kf.length, 2);
    assert.equal(kf[0].t, 0);
    assert.equal(kf[1].t, 2.6);
    for (const k of kf) {
      assert.ok(k.v.w > 0 && k.v.w <= 1, "larghezza fuori dal fotogramma");
      assert.ok(k.v.h > 0 && k.v.h <= 1, "altezza fuori dal fotogramma");
      assert.ok(k.v.x >= 0 && k.v.x + k.v.w <= 1 + 1e-9);
      assert.ok(k.v.y >= 0 && k.v.y + k.v.h <= 1 + 1e-9);
    }
  });

  it("il ritaglio ha SEMPRE il rapporto del fotogramma, su qualunque foto", () => {
    for (const rapporto of [16 / 9, 1, 4 / 3, 9 / 16, 0.75, 2.35]) {
      for (const movimento of ["zoom-in", "zoom-out", "pan"] as const) {
        const kf = keyframesReel(movimento, 2, rapporto);
        for (const k of kf) {
          // (w della sorgente) / (h della sorgente) deve dare 9/16
          const rapportoCrop = (k.v.w * rapporto) / k.v.h;
          assert.ok(
            Math.abs(rapportoCrop - RAPPORTO_REEL) < 0.02,
            `ritaglio deformato: rapporto sorgente ${rapporto}, crop ${rapportoCrop}`,
          );
        }
      }
    }
  });

  it("le clip del generatore portano la dissolvenza e i testi dello storyboard", () => {
    const sb = storyboardDaTesto(TESTO_LUNGO);
    const clip = clipReelDa(sb, [9 / 16, 16 / 9, 1]);
    assert.equal(clip.length, 3);
    clip.forEach((c, i) => {
      assert.equal(c.transition.tipo, "dissolvenza");
      assert.equal(c.transition.durata, DISSOLVENZA);
      assert.equal(c.durata, sb.scene[i].durata);
      assert.equal(c.testo, sb.scene[i].testo);
    });
  });
});

describe("il cablaggio del reel (voce 4 — 339)", () => {
  const leggi = (percorso: string) =>
    readFileSync(new URL(`../${percorso}`, import.meta.url), "utf8");
  const senzaCommenti = (sorgente: string) =>
    sorgente
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("\n")
      .filter((riga) => !/^\s*(\/\/|\*)/.test(riga))
      .join("\n");

  it("il dialog usa le regole per percorso reale", () => {
    const s = senzaCommenti(leggi("src/features/video/reel-dialog.tsx"));
    assert.match(s, /from "\.\/regole-ritmo"/);
    assert.match(s, /storyboardDaTesto/);
    assert.match(s, /storyboardDaFoto/);
  });

  it("la pagina Studio Video monta il dialog e riempie la timeline", () => {
    const s = senzaCommenti(leggi("src/app/video/page.tsx"));
    assert.match(s, /from "@\/features\/video\/reel-dialog"/);
    assert.match(s, /clipReelDa/);
    assert.match(s, /overlayReelDa/);
    assert.match(s, /data-testid="reel-apri"/);
  });
});
