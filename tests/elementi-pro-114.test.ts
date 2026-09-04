// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 114 — GLI ELEMENTI PRO RESTANO PRO, TRANCHE 0.
//
// Tre criteri, tre famiglie di prova:
//  1. la MARCA: applicare un template Pro mette immaginiaPro su ogni oggetto
//     (radice e pagine multi-pagina #35); senza daTemplatePro nessuna marca
//     nuova (zero migrazioni: i dati esistenti non si toccano);
//  2. i VINCOLI: senza puoAprire gli oggetti marcati si bloccano
//     (lockMovement/lockScaling/lockRotation/hasControls), con puoAprire no;
//  3. il CANC: cancellazioneConsentita dice no per gli oggetti Pro di chi
//     non ha puoAprire.
// Più la sopravvivenza: immaginiaPro è dentro JSON_KEYS (il meccanismo di
// casa per le proprietà custom) — rotura: tolta dall'elenco, la prova
// «sopravvive» arrossisce col nome.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applicaVincoliPro,
  cancellazioneConsentita,
} from "../src/features/editor/utils/elementi-pro";
import { JSON_KEYS } from "../src/features/editor/serialization-keys";

const TPL = JSON.stringify({
  objects: [{ type: "Rect", width: 100, height: 50 }, { type: "Circle", radius: 25 }],
});
const TPL_PAGINE = JSON.stringify({
  pages: [
    { objects: [{ type: "Rect" }] },
    { objects: [{ type: "Circle" }, { type: "Rect" }] },
  ],
});

describe("la marca dei template Pro (tranche 0)", () => {
  it("daTemplatePro mette immaginiaPro su ogni oggetto", () => {
    const out = JSON.parse(applicaVincoliPro(TPL, true, true));
    assert.ok(out.objects.every((o: any) => o.immaginiaPro === true));
  });
  it("anche nelle pagine multi-pagina (#35)", () => {
    const out = JSON.parse(applicaVincoliPro(TPL_PAGINE, true, true));
    for (const p of out.pages) {
      assert.ok(p.objects.every((o: any) => o.immaginiaPro === true));
    }
  });
  it("senza daTemplatePro nessuna marca nuova (zero migrazioni: i dati esistenti non si toccano)", () => {
    const out = JSON.parse(applicaVincoliPro(TPL, true, false));
    assert.ok(out.objects.every((o: any) => o.immaginiaPro === undefined));
  });
  it("json marcio passa com'è (niente incidenti)", () => {
    assert.equal(applicaVincoliPro("{rotto", false, true), "{rotto");
  });
});

describe("i vincoli per chi non ha puoAprire", () => {
  it("oggetto Pro + puoAprire false → bloccato ma visibile e selezionabile", () => {
    const json = applicaVincoliPro(
      JSON.stringify({ objects: [{ type: "Rect", immaginiaPro: true }] }),
      false,
      false,
    );
    const o = JSON.parse(json).objects[0];
    assert.equal(o.lockMovementX, true);
    assert.equal(o.lockMovementY, true);
    assert.equal(o.lockScalingX, true);
    assert.equal(o.lockScalingY, true);
    assert.equal(o.lockRotation, true);
    assert.equal(o.hasControls, false);
    assert.equal(o.editable, false);
  });
  it("chi ha puoAprire non riceve vincoli", () => {
    const json = applicaVincoliPro(
      JSON.stringify({ objects: [{ type: "Rect", immaginiaPro: true }] }),
      true,
      false,
    );
    const o = JSON.parse(json).objects[0];
    assert.equal(o.lockMovementX, undefined);
    assert.equal(o.lockRotation, undefined);
  });
  it("gli oggetti senza marca non si toccano (zero migrazioni)", () => {
    const json = applicaVincoliPro(
      JSON.stringify({ objects: [{ type: "Rect" }] }),
      false,
      false,
    );
    const o = JSON.parse(json).objects[0];
    assert.equal(o.lockMovementX, undefined);
  });
});

describe("il Canc rispetta la bandierina", () => {
  it("cancellazioneConsentita: Pro senza puoAprire → no", () => {
    assert.equal(cancellazioneConsentita({ immaginiaPro: true }, false), false);
    assert.equal(cancellazioneConsentita({ immaginiaPro: true }, true), true);
    assert.equal(cancellazioneConsentita({}, false), true);
  });
});

describe("la bandierina sopravvive alla serializzazione", () => {
  it("immaginiaPro è dentro JSON_KEYS (il meccanismo di casa)", () => {
    assert.ok(JSON_KEYS.includes("immaginiaPro"), "immaginiaPro non è in JSON_KEYS");
  });
});
