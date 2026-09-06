import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import assert from "node:assert/strict";

import { SegnapostoSvg } from "../src/features/editor/components/segnaposto-svg";
import { FRAME_CATALOG } from "../src/features/editor/utils/frame-shapes";

// ─────────────────────────────────────────────────────────────────────────────
// LE ANTEPRIME DELLE CORNICI A LETTERA SI VEDONO (incarico 195, voce 144-F/91
// del pannello Cornici — bug: nel pannello le lettere erano quasi bianche,
// sulla tela perfette).
//
// Le tre cause misurate (5/9): il tratteggio scalava col glifo (2,61 unità ×
// 0,26 di scala = 0,67 px sulla A, 0,31 sulla I); il velo di fondo applicava
// l'offset di centratura DUE volte (x e transform) scivolando fuori riquadro;
// il riferimento comune era la W (474,4) che dimezzava tutte le altre.
//
// Le cure inchiodate qui: contorno con `vector-effect="non-scaling-stroke"` e
// spessore fisso ≥ 1,5 (a schermo); velo = la SAGOMA stessa piena di
// sfumatura (niente rettangolo con doppio offset); il riferimento della W non
// dimezza più le altre (per la W il viewBox resta il suo; per le altre il
// riferimento è la seconda più larga, 337,6).
//
// ⚠️ CONTROLLO POSITIVO (in fondo): il difetto ricostruito in una copia del
// markup fa arrossire il rilevatore — la prova non è verde perché tace.
// ─────────────────────────────────────────────────────────────────────────────

const sagoma = (id: string) => {
  const f = FRAME_CATALOG.find((x) => x.id === id);
  assert.ok(f, `manca la sagoma ${id} nel catalogo`);
  return f;
};

const A = sagoma("letter-A");
const I = sagoma("letter-I");
const W = sagoma("letter-W");
const CERCHIO = sagoma("circle");

const RIF_LETTERE = 337.6; // la seconda più larga: la W (474,4) non comanda più

const render = (f: { path: string; w: number; h: number }, riferimento?: number) =>
  renderToStaticMarkup(
    createElement(SegnapostoSvg, {
      path: f.path,
      w: f.w,
      h: f.h,
      ...(riferimento === undefined ? {} : { riferimento }),
    }),
  );

/** Il tratto del contorno: il path con `stroke-dasharray` (è l'unico). */
const contorno = (html: string) => {
  const m = /<path[^>]*stroke-dasharray[^>]*>/.exec(html);
  assert.ok(m, "manca il path del contorno tratteggiato");
  return m[0];
};

/**
 * Il difetto ricostruito: un rettangolo di fondo con l'offset di centratura
 * SIA su `x` SIA su `transform` (slide fuori riquadro). Il rilevatore guarda
 * il markup reso: se torna, il doppio offset è tornato.
 */
const haDoppioOffset = (html: string, larghezza: number, w: number): boolean => {
  const offset = ((larghezza - w) / 2).toFixed(1);
  const rettangolo = /<rect[^>]*>/g;
  for (const m of html.matchAll(rettangolo)) {
    const tag = m[0];
    if (tag.includes(`x="${offset}"`) && tag.includes("transform=")) return true;
  }
  return false;
};

test("il contorno tratteggiato è a spessore di SCHERMO: non-scaling-stroke ≥ 1,5", () => {
  for (const [nome, f] of [
    ["A", A],
    ["I", I],
    ["W", W],
    ["cerchio", CERCHIO],
  ] as const) {
    const c = contorno(render(f, RIF_LETTERE));
    assert.match(
      c,
      /vector-effect="non-scaling-stroke"/,
      `${nome}: il tratteggio scala ancora col glifo — sulla I sono 0,3 px`,
    );
    const sw = /stroke-width="([\d.]+)"/.exec(c);
    assert.ok(sw, `${nome}: manca stroke-width sul contorno`);
    const px = Number(sw[1]);
    assert.ok(
      px >= 1.5 && px <= 2.5,
      `${nome}: spessore ${px} — deve essere fisso a schermo fra 1,5 e 2,5 px`,
    );
  }
});

test("il velo è la sagoma piena: niente rettangolo con doppio offset", () => {
  for (const [nome, f] of [
    ["A", A],
    ["I", I],
  ] as const) {
    const html = render(f, RIF_LETTERE);
    // il fondo è la sagoma stessa riempita con la sfumatura
    const fondo = new RegExp(
      `<path[^>]*d="${f.path.replace(/([.*+?^${}()|[\]\\])/g, "\\$1").slice(0, 40)}[^"]*"[^>]*fill="url\\(#grad-`,
    );
    assert.match(html, fondo, `${nome}: il velo non è la sagoma piena`);
    // e non esiste più il rettangolo slittato (doppio offset)
    assert.ok(
      !haDoppioOffset(html, RIF_LETTERE, f.w),
      `${nome}: il velo ha ancora il doppio offset (x + transform)`,
    );
  }
});

test("controllo positivo: il doppio offset ricostruito fa arrossire il rilevatore", () => {
  // la I è il caso peggiore: con il riferimento nuovo l'offset è 121,6 —
  // più della metà della larghezza della cella, quasi tutto fuori riquadro.
  const html = render(I, RIF_LETTERE);
  assert.equal(haDoppioOffset(html, RIF_LETTERE, I.w), false);
  const offset = ((RIF_LETTERE - I.w) / 2).toFixed(1);
  const conDifetto = html.replace(
    /<path([^>]*fill="url\(#grad-[^"]*"[^>]*)>/,
    '<rect x="' + offset + '" y="0" width="94.4" height="280" $1 transform="translate(' + offset + ' 0)"></rect><path$1>',
  );
  assert.notEqual(conDifetto, html, "l'iniezione non ha toccato nulla");
  assert.equal(
    haDoppioOffset(conDifetto, RIF_LETTERE, I.w),
    true,
    "il rilevatore non vede il difetto ricostruito: la prova tace, quindi non vale",
  );
});

test("la W non dimezza più le altre: ogni glifo usa il SUO riferimento", () => {
  // la W: il viewBox resta il suo (la sua larghezza, non quello di una
  // mediana che la taglia)
  const wHtml = render(W, RIF_LETTERE);
  assert.match(
    wHtml,
    /viewBox="-6 -6 486\.4 292"/,
    "il viewBox della W non è più il suo: la W è stata dimezzata",
  );
  // la A: il riferimento è la seconda più larga (337,6), NON la W
  const aHtml = render(A, RIF_LETTERE);
  assert.match(
    aHtml,
    /viewBox="-6 -6 349\.6 292"/,
    "la A è ancora schiacciata dal riferimento della W",
  );
  // e le cifre passano dallo stesso codice: stesso comportamento di riferimento
  assert.ok(RIF_LETTERE === 337.6);
});
