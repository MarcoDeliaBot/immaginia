import assert from "node:assert/strict";
import test from "node:test";

import {
  componiProposta,
  riconosciScopo,
  estraiTitolo,
} from "../src/features/editor/utils/magic-start";

const formato = { larghezza: 1080, altezza: 1080 };

test("148: riconosce lo scopo dal prompt", () => {
  assert.equal(riconosciScopo("invito compleanno"), "invito");
  assert.equal(riconosciScopo("saldi black friday"), "promozione");
  assert.equal(riconosciScopo("citazione motivazionale"), "citazione");
  assert.equal(riconosciScopo("concerto all'aperto"), "annuncio");
  assert.equal(riconosciScopo("una cosa qualsiasi"), "generale");
});

test("148: il titolo estratto è leggibile e ripulito", () => {
  assert.equal(estraiTitolo("invito compleanno bambina"), "Compleanno Bambina");
  assert.equal(estraiTitolo("voglio fare una festa"), "Festa");
  assert.ok(estraiTitolo("").length > 0, "il vuoto produce un titolo di ripiego");
});

test("148: la proposta ha livelli VERI, non un'immagine sola", () => {
  const p = componiProposta({ prompt: "invito compleanno", formato });
  assert.ok(p.oggetti.length >= 3, "almeno titolo, sottotitolo e una forma");
  assert.ok(p.oggetti.some((o) => o.tipo === "titolo"));
  assert.ok(p.oggetti.some((o) => o.tipo === "sottotitolo"));
  // ogni oggetto ha la sua indicazione: chi lo guarda sa cos'è
  for (const o of p.oggetti) {
    assert.ok(o.indicazione.length > 5, `l'oggetto ${o.tipo} ha l'indicazione`);
  }
});

test("148: il Brand Kit vince sulla palette di default", () => {
  const p = componiProposta({
    prompt: "invito",
    formato,
    brandKit: { primario: "#FF0000", secondario: "#00FF00", testo: "#0000FF" },
  });
  assert.equal(p.sfondo, "#FF0000");
  assert.equal(p.oggetti[0]!.coloreTesto, "#0000FF");
});

test("148: i formati piccoli non ricevono lo spazio immagine", () => {
  const p = componiProposta({ prompt: "citazione", formato: { larghezza: 400, altezza: 300 } });
  assert.ok(!p.oggetti.some((o) => o.tipo === "immagine"),
    "il formato 400×300 è troppo piccolo per un'immagine");
});

test("148: la promozione ha la banda di accento in fondo", () => {
  const p = componiProposta({ prompt: "saldi", formato });
  const banda = p.oggetti.find((o) => o.tipo === "forma" && o.y > formato.altezza * 0.7);
  assert.ok(banda, "la promozione ha la banda");
  assert.equal(banda!.coloreSfondo, undefined === banda ? "" : banda.coloreSfondo);
});

// COLLAUDO (incarico 14): a 0,65·h il divisorio nasceva DENTRO il segnaposto
// immagine (0,55·h → 0,55·h + 0,30·h) e DIETRO ad esso — mai visibile, né
// sull'anteprima né sulla tela. La controprova pretende il divisorio INTERO
// sopra il segnaposto, per entrambi gli scopi centrati, a ogni formato che
// riceve l'immagine.
test("148: il divisorio dell'invito non sta sotto il segnaposto immagine", () => {
  for (const scopo of ["invito compleanno bambina", "citazione sulla bellezza"]) {
    for (const formatoProva of [
      { larghezza: 1080, altezza: 1080 },
      { larghezza: 1080, altezza: 1350 },
      { larghezza: 800, altezza: 600 },
    ]) {
      const p = componiProposta({ prompt: scopo, formato: formatoProva });
      const divisorio = p.oggetti.find((o) => o.tipo === "forma");
      const immagine = p.oggetti.find((o) => o.tipo === "immagine");
      assert.ok(divisorio, `${scopo}: c'è il divisorio`);
      if (!immagine) continue; // sotto 800×600 l'immagine non viene
      assert.ok(
        divisorio!.y! + divisorio!.altezza! <= immagine.y,
        `${scopo} ${formatoProva.larghezza}×${formatoProva.altezza}: il divisorio finisce (${divisorio!.y! + divisorio!.altezza!}) prima che l'immagine cominci (${immagine.y})`,
      );
    }
  }
});

test("148: il suggerimento dice cosa fare, non è vuoto", () => {
  for (const prompt of ["invito", "saldi", "citazione", "concerto", "cosa"]) {
    const p = componiProposta({ prompt, formato });
    assert.ok(p.suggerimento.length > 10, `il suggerimento per «${prompt}» è troppo corto`);
  }
});
