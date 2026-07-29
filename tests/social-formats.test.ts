// Le misure dei social, controllate una a una contro la tabella di riferimento.
//
// Perche' questa prova esiste. Il 29/7 avevo scritto, in roadmap, che «le misure
// vanno verificate, non ricordate» — e poi ho spostato l'elenco che c'era senza
// controllarlo. Marco ha mandato una tabella 2026 e mancavano TREDICI formati,
// piu' uno sbagliato (copertina Facebook 820x312, vecchia di anni).
//
// Una misura sbagliata non da' errore da nessuna parte: si scopre a
// pubblicazione fatta, quando la foto e' gia' tagliata. Quindi il posto giusto
// per accorgersene e' qui.
//
// Fonte: apconsulting.net, «Dimensioni delle immagini per i social» (2026).
import assert from "node:assert/strict";
import { test } from "node:test";

import { RETI_SOCIAL, formaDi, idFormato } from "../src/lib/social-formats";

/** rete → "LxA" attesi. Se cambia una misura, si cambia QUI e si vede subito. */
const ATTESI: Record<string, string[]> = {
  ig: ["1080x1080", "1080x1350", "1080x566", "1080x1920", "320x320"],
  tiktok: ["1080x1920"],
  yt: ["1280x720", "2560x1440"],
  fb: ["1200x1200", "1200x630", "1080x1350", "1080x1920", "851x315", "170x170"],
  wa: ["1080x1920"],
  pin: ["1000x1500"],
  x: ["1080x1080", "1600x900", "1080x1350", "1500x500", "400x400"],
  li: ["1200x1200", "1200x627", "627x1200", "1584x396", "1128x191", "400x400"],
};

const misure = (id: string) =>
  (RETI_SOCIAL.find((r) => r.id === id)?.formati ?? []).map((f) => `${f.w}x${f.h}`);

for (const [rete, attese] of Object.entries(ATTESI)) {
  test(`${rete}: le misure sono quelle della tabella di riferimento`, () => {
    assert.deepEqual(misure(rete), attese);
  });
}

test("la copertina Facebook NON e' piu' quella vecchia (820x312)", () => {
  // Il difetto vero trovato da Marco: la misura era vecchia di anni e nessuno
  // se n'era accorto perche' un JPEG di 820x312 si carica benissimo — viene
  // solo sgranato e ritagliato.
  assert.ok(!misure("fb").includes("820x312"), "820x312 e' la copertina di anni fa");
  assert.ok(misure("fb").includes("851x315"));
});

test("ogni rete che ha una foto profilo ce l'ha davvero", () => {
  for (const rete of ["ig", "fb", "x", "li"]) {
    const quadrati = (RETI_SOCIAL.find((r) => r.id === rete)?.formati ?? []).filter(
      (f) => f.w === f.h && f.w <= 400,
    );
    assert.ok(quadrati.length >= 1, `${rete} non ha la foto profilo`);
  }
});

test("nessun formato duplicato dentro la stessa rete", () => {
  for (const rete of RETI_SOCIAL) {
    const ids = rete.formati.map((f) => idFormato(rete, f));
    assert.equal(new Set(ids).size, ids.length, `${rete.id} ha due formati identici`);
  }
});

test("l'identificatore distingue la stessa etichetta su reti diverse", () => {
  // «Foto profilo» compare su quattro reti con quattro misure: se l'id non le
  // distinguesse, React ne disegnerebbe una sola e le altre sparirebbero in
  // silenzio.
  const profili = RETI_SOCIAL.flatMap((r) =>
    r.formati.filter((f) => f.key === "social.f.profilo").map((f) => idFormato(r, f)),
  );
  assert.ok(profili.length >= 4);
  assert.equal(new Set(profili).size, profili.length);
});

test("le forme sono dedotte giuste", () => {
  assert.equal(formaDi({ key: "np.f.igpost", w: 1080, h: 1080 }), "quadrato");
  assert.equal(formaDi({ key: "np.f.igstory", w: 1080, h: 1920 }), "verticale");
  assert.equal(formaDi({ key: "np.f.xpost", w: 1600, h: 900 }), "orizzontale");
  // 1080x1350 e' verticale, non quadrato: la soglia del 5% non deve inghiottirlo.
  assert.equal(formaDi({ key: "np.f.igvert", w: 1080, h: 1350 }), "verticale");
});
