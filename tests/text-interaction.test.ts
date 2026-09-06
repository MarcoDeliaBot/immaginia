import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fabric } from "fabric";
import { JSON_KEYS } from "../src/features/editor/serialization-keys";
import { caricaJsonSenzaCongelare, enliveniSenzaCongelare } from "../src/features/editor/utils/carica-async";
import { campiInterazioneRemoti, installaSerializzazioneTesto, recuperaInterazioneTesto } from "../src/features/editor/utils/text-interaction";

const pippo = () => ({ type: "textbox", text: "pippo", editable: true, selectable: false, hasControls: false, left: 383.54, top: 442.91 });

describe("testi rimasti non selezionabili", () => {
  it("recupera la firma osservata, senza cambiare testo, geometria o input", () => {
    const prima = pippo();
    assert.deepEqual(recuperaInterazioneTesto(prima), { ...prima, selectable: true, hasControls: true });
    assert.equal(prima.selectable, false);
  });
  for (const vincolo of [
    { locked: true }, { immaginiaPro: true }, { editable: false }, { evented: false },
    { isPageBackground: true }, { isWatermark: true }, { excludeFromExport: true },
    { name: "label" }, { connector: {} }, { attachedTo: "forma" },
    { type: "rect" }, { type: "text" }, { hasControls: true }, { selectable: true },
  ]) it(`conserva il vincolo ${JSON.stringify(vincolo)}`, () => {
    const o = { ...pippo(), ...vincolo };
    assert.equal(recuperaInterazioneTesto(o), o);
  });

  for (const stringa of [false, true]) it(`caricamento ${stringa ? "stringa" : "oggetto"}: ripara solo i testi autonomi`, async () => {
    const figlio = pippo();
    const clipPath = pippo();
    const json = { objects: [pippo(), { type: "group", objects: [figlio] }], clipPath };
    let caricato: any;
    await caricaJsonSenzaCongelare({ loadFromJSON(j: any, cb: () => void) { caricato = j; cb(); } }, stringa ? JSON.stringify(json) : json);
    assert.equal(caricato.objects[0].selectable, true);
    assert.equal(caricato.objects[1].objects[0].selectable, false);
    assert.equal(caricato.clipPath.selectable, false);
    assert.equal("selectable" in json.objects[0] && json.objects[0].selectable, false);
  });

  it("anche gli oggetti ricreati dalla collaborazione passano dal recupero", async () => {
    const [o] = await enliveniSenzaCongelare([pippo()], { enliven: async (payload) => payload });
    assert.equal(o.selectable, true);
    assert.equal(o.hasControls, true);
  });
});

describe("serializzazione durante la digitazione", () => {
  it("usa le proprietà precedenti senza cambiare il testo vivo; installazione idempotente", () => {
    installaSerializzazioneTesto();
    const serializzatore = fabric.Object.prototype.toObject;
    installaSerializzazioneTesto();
    assert.equal(fabric.Object.prototype.toObject, serializzatore);
    // Il serializzatore base è quello reale; il ciclo completo Textbox viene
    // provato nel browser con digitazione e round trip dell'editor.
    const o = Object.assign(new fabric.Rect({ width: 200, height: 80 }), {
      type: "textbox", editable: true, isEditing: true, selectable: false, hasControls: false,
      _savedProps: { selectable: true, hasControls: true, lockMovementX: false, lockMovementY: false },
    });
    const json = o.toObject(JSON_KEYS);
    assert.equal(json.selectable, true);
    assert.equal(json.hasControls, true);
    assert.equal(o.selectable, false);
    assert.equal(o.hasControls, false);
    assert.equal(o.isEditing, true);
    o._savedProps.hasControls = false;
    assert.equal(o.toObject(JSON_KEYS).hasControls, false, "non inventa maniglie per chi non le aveva");
    o.isEditing = false;
    assert.equal(o.toObject(JSON_KEYS).selectable, false, "_savedProps residuo fuori dall'editing è ignorato");
  });

  it("rettangoli e oggetti di servizio conservano le proprietà", () => {
    installaSerializzazioneTesto();
    const o = new fabric.Rect({ name: "clip", selectable: false, hasControls: false });
    assert.equal(o.toObject(JSON_KEYS).selectable, false);
    assert.equal(o.toObject(JSON_KEYS).hasControls, false);
  });

  it("una risposta remota non modifica le proprietà temporanee mentre si scrive", () => {
    const testo = Object.assign(new fabric.Rect(), { isEditing: true });
    const remoto = { selectable: true, hasControls: true, text: "testo remoto", left: 25 };
    assert.deepEqual(campiInterazioneRemoti(testo, remoto), { text: "testo remoto", left: 25 });
    assert.equal(remoto.selectable, true);
    testo.isEditing = false;
    assert.deepEqual(campiInterazioneRemoti(testo, remoto), remoto);
  });
});
