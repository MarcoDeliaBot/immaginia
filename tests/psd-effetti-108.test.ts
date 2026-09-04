// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 108 — L'OMBRA E IL BORDO DEL TESTO DIVENTANO EFFETTI DI LIVELLO.
//
// Tre testi → costruisciPsd → writePsd → readPsd (stesso ag-psd 31):
//  · ombra (offsetX 4, offsetY 4, blur 6, rgba(0,0,0,0.5)) → effects.dropShadow
//    con distance ≈ 5,66 e angle 45 (atan2 con la Y del canvas);
//  · bordo 2px #ff0000 → effects.stroke, size 2, colore rosso, position outside;
//  · senza niente → NESSUN effects.
// Più l'uguaglianza: un documento senza effetti produce byte identici prima e
// dopo la cura (i nodi senza ombra/bordo seguono esattamente la strada di prima).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  costruisciPsd,
  testoDi,
  type NodoLivello,
} from "../src/features/editor/utils/psd-export";
import { writePsd, readPsd } from "ag-psd";

const nodoTesto = (soprascritti: Partial<NodoLivello["testo"]> = {}): NodoLivello => ({
  nome: "Testo",
  sinistra: 20,
  alto: 30,
  larghezza: 300,
  altezza: 60,
  opacita: 1,
  visibile: true,
  testo: {
    contenuto: "Ciao",
    font: "Anton",
    dimensione: 48,
    colore: { r: 26, g: 21, b: 51 },
    ...soprascritti,
  },
});

const roundTrip = (nodi: NodoLivello[]) => {
  const buffer = writePsd(costruisciPsd(nodi, 800, 600), {
    generateThumbnail: false,
    invalidateTextLayers: false,
  });
  return readPsd(buffer, { skipCompositeImageData: true, skipThumbnail: true });
};

describe("gli effetti di livello del testo (voce 29, incarico 108)", () => {
  it("l'ombra diventa effects.dropShadow: distanza 5,66 e angolo 45", () => {
    const letto = roundTrip([
      nodoTesto({
        ombra: { colore: { r: 0, g: 0, b: 0 }, opacita: 0.5, distanza: 5.66, angolo: 45, size: 6 },
      }),
    ]);
    const effetti = letto.children?.[0].effects;
    assert.ok(effetti?.dropShadow?.length, "dropShadow manca nel PSD riletto");
    const ombra = effetti.dropShadow[0];
    assert.equal(ombra.distance?.value, 5.66);
    assert.equal(ombra.angle, 45);
    assert.equal(ombra.size?.value, 6);
    assert.equal(ombra.opacity, 0.5);
  });
  it("il bordo diventa effects.stroke: size 2, rosso, outside", () => {
    const letto = roundTrip([
      nodoTesto({ bordo: { colore: { r: 255, g: 0, b: 0 }, spessore: 2 } }),
    ]);
    const stroke = letto.children?.[0].effects?.stroke?.[0];
    assert.ok(stroke, "stroke manca nel PSD riletto");
    assert.equal(stroke.size?.value, 2);
    assert.equal((stroke.color as { r: number }).r, 255);
    assert.equal(stroke.position, "outside");
  });
  it("il testo senza effetti NON ha effects", () => {
    const letto = roundTrip([nodoTesto()]);
    assert.equal(letto.children?.[0].effects, undefined);
  });
});

describe("uguaglianza: chi non ha effetti non cambia un byte", () => {
  it("il buffer di un documento senza effetti è identico ai nodi ripuliti", () => {
    const conChiavi = nodoTesto();
    // «prima della cura»: gli stessi nodi dove ombra/bordo non esistono
    const senza = { ...conChiavi, testo: { ...conChiavi.testo!, ombra: undefined, bordo: undefined } };
    const prima = writePsd(costruisciPsd([senza], 800, 600), { generateThumbnail: false, invalidateTextLayers: false });
    const dopo = writePsd(costruisciPsd([nodoTesto()], 800, 600), { generateThumbnail: false, invalidateTextLayers: false });
    assert.deepEqual(new Uint8Array(dopo), new Uint8Array(prima));
  });
});

describe("l'estrazione da Fabric (testoDi)", () => {
  it("ombra rgba(0,0,0,0.5) con offset 4/4 e blur 6 → distanza 5,66, angolo 45, opacità 0,5", () => {
    const d = testoDi({
      text: "ombra",
      fontFamily: "Anton",
      fontSize: 48,
      fill: "#000000",
      shadow: { color: "rgba(0,0,0,0.5)", blur: 6, offsetX: 4, offsetY: 4 },
    } as never);
    assert.deepEqual(d?.ombra, {
      colore: { r: 0, g: 0, b: 0 },
      opacita: 0.5,
      distanza: 5.66,
      angolo: 45,
      size: 6,
    });
  });
  it("stroke 2px #ff0000 → bordo; strokeWidth 0 → niente", () => {
    const con = testoDi({ text: "b", stroke: "#ff0000", strokeWidth: 2 } as never);
    assert.deepEqual(con?.bordo, { colore: { r: 255, g: 0, b: 0 }, spessore: 2 });
    const senza = testoDi({ text: "b", stroke: "#ff0000", strokeWidth: 0 } as never);
    assert.equal(senza?.bordo, undefined);
  });
});
