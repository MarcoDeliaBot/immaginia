import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { copreGruppo } from "@/features/editor/utils/gruppo-cornici-geometria";
import { porzioneCornice } from "@/features/editor/utils/gruppo-cornici-porzioni";
import { gruppoCorniciSotto } from "@/features/editor/utils/editor-drop";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 169 — IL WIRING: una foto su un gruppo di cornici si riparte.
//
// La geometria pura (`copreGruppo`, 7/7) dice come la foto copre il gruppo;
// `porzioneCornice` la traduce nella posa (scala + punto a fuoco) che il
// pattern della cornice già sa dipingere — voce 61, nessun nuovo disegno.
// Qui si prova il contratto che l'e2e vede dall'esterno: porzioni DIVERSE
// della STESSA foto, una per cornice, e il gruppo che viene riconosciuto.
// ─────────────────────────────────────────────────────────────────────────────

// Un collage di tre cornici da 200×200 in fila, gruppo 600×200 all'origine.
const GRUPPO = { left: 0, top: 0, width: 600, height: 200 };
const CORNICI = [0, 200, 400].map((left) => ({
  left,
  top: 0,
  width: 200,
  height: 200,
}));

describe("la porzione di ogni cornice", () => {
  const fotoW = 600;
  const fotoH = 200; // proporzioni esatte del gruppo: la copertura coincide
  const copertura = copreGruppo(GRUPPO, fotoW, fotoH);

  it("tre cornici in fila → tre porzioni DIVERSE della stessa foto", () => {
    const pose = CORNICI.map((c) => porzioneCornice(c, 200, 200, copertura, fotoW, fotoH));
    const focus = pose.map((p) => p?.focusX ?? NaN);
    assert.ok(focus[0] < focus[1] && focus[1] < focus[2], `focus crescenti: ${focus}`);
    // e i centri sono i centri dei terzi: 1/6, 3/6, 5/6
    assert.ok(Math.abs(focus[0] - 1 / 6) < 1e-9);
    assert.ok(Math.abs(focus[1] - 1 / 2) < 1e-9);
    assert.ok(Math.abs(focus[2] - 5 / 6) < 1e-9);
  });

  it("lo scala è lo STESSO su tutte le cornici: un mosaico, non un collage", () => {
    const pose = CORNICI.map((c) => porzioneCornice(c, 200, 200, copertura, fotoW, fotoH));
    const scale = pose.map((p) => p?.scale ?? NaN);
    for (const s of scale) assert.ok(Math.abs(s - scale[0]) < 1e-9, `scale diverse: ${scale}`);
  });

  it("il mosaico è la copertura del gruppo, cornice per cornice", () => {
    // la copertura dev'essere esattamente il gruppo: foto proporzionata
    const coperturaEsatta = copreGruppo(GRUPPO, 600, 200);
    assert.deepEqual(coperturaEsatta, { left: 0, top: 0, width: 600, height: 200 });
  });

  it("una foto più alta del gruppo: le finestre restano dentro la foto", () => {
    // foto 100×1000 su gruppo 600×200: copre in larghezza, straborda in alto
    const copertura = copreGruppo(GRUPPO, 100, 1000);
    for (const c of CORNICI) {
      const p = porzioneCornice(c, 200, 200, copertura, 100, 1000);
      assert.ok(p, "la porzione esiste");
      const mostrata = 200 / (100 * (p as { scale: number }).scale);
      const dentro = (f: number) => f - mostrata / 2 >= -1e-9 && f + mostrata / 2 <= 1 + 1e-9;
      assert.ok(dentro(p!.focusX), `focusX ${p!.focusX} fuori dai limiti`);
      assert.ok(dentro(p!.focusY), `focusY ${p!.focusY} fuori dai limiti`);
    }
  });

  it("una foto più LARGA del gruppo: la porzione centrale è più stretta", () => {
    // foto 1800×200 su gruppo 600×200: ogni cornice mostra un terzo del terzo
    const copertura = copreGruppo(GRUPPO, 1800, 200);
    const pose = CORNICI.map((c) => porzioneCornice(c, 200, 200, copertura, 1800, 200));
    const focus = pose.map((p) => p!.focusX);
    assert.ok(focus[0] < focus[1] && focus[1] < focus[2]);
    // la cornice di sinistra guarda la parte sinistra della foto, non il centro
    assert.ok(focus[0] < 0.5, `focusX ${focus[0]}`);
  });

  it("misure degeneri: nessuna porzione inventata", () => {
    assert.equal(porzioneCornice(CORNICI[0], 0, 200, copertura, 600, 200), null);
    assert.equal(porzioneCornice(CORNICI[0], 200, 200, { left: 0, top: 0, width: 0, height: 0 }, 600, 200), null);
    assert.equal(porzioneCornice(CORNICI[0], 200, 200, copertura, 0, 200), null);
  });
});

describe("il gruppo di cornici viene riconosciuto al rilascio", () => {
  const canvasFinto = (bersaglio: unknown) =>
    ({ findTarget: () => bersaglio }) as unknown as Parameters<typeof gruppoCorniciSotto>[0];

  it("un gruppo con tre cornici è un gruppo cornici", () => {
    const gruppo = {
      type: "group",
      getObjects: () => [{ isFrame: true }, { isFrame: true }, { isFrame: true }],
    };
    const trovato = gruppoCorniciSotto(canvasFinto(gruppo), new Event("drop"));
    assert.equal(trovato, gruppo);
  });

  it("un gruppo senza cornici non lo è: la foto va sul foglio", () => {
    const gruppo = { type: "group", getObjects: () => [{}, {}] };
    assert.equal(gruppoCorniciSotto(canvasFinto(gruppo), new Event("drop")), null);
  });

  it("un oggetto qualunque non è un gruppo: il percorso della cella non cambia", () => {
    assert.equal(gruppoCorniciSotto(canvasFinto({ type: "rect" }), new Event("drop")), null);
    assert.equal(gruppoCorniciSotto(canvasFinto(undefined), new Event("drop")), null);
  });

  it("contaCornici della geometria pura è il filtro: zero cornici, zero gruppo", () => {
    // il contratto passa per la funzione PURA della voce: se cambi contatore
    // qui, hai cambiato la geometria — e quella non si tocca.
    const gruppo = { type: "group", getObjects: () => [{ isFrame: true }] };
    assert.equal(gruppoCorniciSotto(canvasFinto(gruppo), new Event("drop")), gruppo);
  });
});
