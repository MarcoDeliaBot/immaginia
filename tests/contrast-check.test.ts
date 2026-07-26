import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  checkContrast,
  contrastRatio,
  isLargeText,
  luminance,
  parseColor,
} from "../src/features/editor/utils/contrast-check";

const NERO: [number, number, number] = [0, 0, 0];
const BIANCO: [number, number, number] = [255, 255, 255];

describe("lettura dei colori", () => {
  it("legge le forme che Fabric produce davvero", () => {
    assert.deepEqual(parseColor("#000000"), NERO);
    assert.deepEqual(parseColor("#FFF"), BIANCO);
    assert.deepEqual(parseColor("  #FfFfFf  "), BIANCO);
    assert.deepEqual(parseColor("rgb(255, 0, 0)"), [255, 0, 0]);
    assert.deepEqual(parseColor("rgba(0,128,255,0.5)"), [0, 128, 255]);
    assert.deepEqual(parseColor("#ff000080"), [255, 0, 0]); // con alfa in coda
  });

  it("su ciò che non è un colore non inventa niente", () => {
    // Un riempimento a motivo (una foto dentro la forma) o un gradiente: qui
    // il controllo deve tacere, non tirare a indovinare.
    for (const brutto of ["", "url(#pattern)", "linear-gradient(...)", null, 42, {}]) {
      assert.equal(parseColor(brutto), null, String(brutto));
    }
  });
});

describe("rapporto di contrasto", () => {
  it("nero su bianco è 21, il massimo possibile", () => {
    assert.equal(Math.round(contrastRatio(NERO, BIANCO)), 21);
  });

  it("un colore con se stesso è 1", () => {
    assert.equal(contrastRatio(NERO, NERO), 1);
    assert.equal(contrastRatio(BIANCO, BIANCO), 1);
  });

  it("non dipende dall'ordine: è un rapporto, non una sottrazione", () => {
    assert.equal(contrastRatio(NERO, BIANCO), contrastRatio(BIANCO, NERO));
  });

  it("la correzione gamma c'è: senza, i colori scuri passerebbero per chiari", () => {
    // Con una luminanza lineare (sbagliata) il grigio 128 darebbe 0,5.
    const l = luminance([128, 128, 128]);
    assert.ok(l > 0.2 && l < 0.23, `luminanza ${l}`);
  });
});

describe("quando un testo è «grande» secondo WCAG", () => {
  it("24px normale, 19px in grassetto", () => {
    assert.ok(isLargeText(24, false));
    assert.ok(!isLargeText(23, false));
    assert.ok(isLargeText(19, true));
    assert.ok(!isLargeText(18, true));
  });
});

describe("il verdetto", () => {
  it("nero su bianco è il massimo", () => {
    const v = checkContrast({ color: "#000", background: "#fff", fontSizePx: 16 })!;
    assert.equal(v.level, "AAA");
    assert.equal(v.ratio, 21);
  });

  it("grigio chiaro su bianco viene bocciato, e si dice cosa fare", () => {
    // È il caso reale: il grigio «elegante» che nessuno riesce a leggere.
    const v = checkContrast({ color: "#aaaaaa", background: "#ffffff", fontSizePx: 16 })!;
    assert.equal(v.level, "insufficiente");
    assert.match(v.messaggio, /Scurisci il testo/);
    assert.match(v.messaggio, /24px/, "si suggerisce anche di ingrandirlo");
  });

  it("lo stesso grigio, ma grande, può bastare: la soglia scende", () => {
    const piccolo = checkContrast({ color: "#949494", background: "#fff", fontSizePx: 16 })!;
    const grande = checkContrast({ color: "#949494", background: "#fff", fontSizePx: 40 })!;
    assert.equal(piccolo.soglia, 4.5);
    assert.equal(grande.soglia, 3);
    assert.equal(piccolo.level, "insufficiente");
    assert.notEqual(grande.level, "insufficiente");
  });

  it("il grassetto abbassa la soglia già a 19px", () => {
    const normale = checkContrast({ color: "#949494", background: "#fff", fontSizePx: 20 })!;
    const grassetto = checkContrast({
      color: "#949494",
      background: "#fff",
      fontSizePx: 20,
      bold: true,
    })!;
    assert.equal(normale.soglia, 4.5);
    assert.equal(grassetto.soglia, 3);
  });

  it("un messaggio bocciato dice sempre il numero che serve", () => {
    const v = checkContrast({ color: "#cccccc", background: "#ffffff", fontSizePx: 14 })!;
    assert.match(v.messaggio, /4\.5:1/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Il caso in cui TACERE è la risposta giusta: sopra una fotografia il colore
// di fondo non esiste come valore unico. Dire «va bene» guardandone uno sarebbe
// peggio che non dire niente.
// ─────────────────────────────────────────────────────────────────────────────
describe("quando non ci si pronuncia", () => {
  it("su un fondo che non è un colore pieno non si dà giudizio", () => {
    assert.equal(
      checkContrast({ color: "#000", background: "url(#pattern)", fontSizePx: 16 }),
      null,
    );
    assert.equal(
      checkContrast({ color: "#000", background: undefined, fontSizePx: 16 }),
      null,
    );
  });

  it("nemmeno quando è il TESTO a non avere un colore leggibile", () => {
    assert.equal(
      checkContrast({ color: null, background: "#fff", fontSizePx: 16 }),
      null,
    );
  });
});
