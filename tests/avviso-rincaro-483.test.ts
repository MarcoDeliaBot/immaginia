// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO DEL RINCARO SI VEDA (voce 102, lettera 483).
//
// Il calcolo esisteva dal 17/8 ed era provato (`tests/preavviso.test.ts`);
// ciò che mancava era la SUPERFICE. Qui si prova la superficie, renderizzata
// in Node (renderToStaticMarkup, la stessa forma della 181): con un preavviso
// finto l'avviso mostra LA DATA e IL PREZZO NUOVO; senza preavviso non mostra
// NIENTE — nessun segnaposto, nessuna scatola vuota. È la differenza fra
// «l'avviso c'è» e «il criterio 102 è verde».
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  AvvisoRincaro,
  type EtichetteAvviso,
} from "../src/features/prezzi/avviso-rincaro";

const ETICHETTE: EtichetteAvviso = {
  titolo: "Il prezzo cambierà presto",
  riga: "Dal {data} il prezzo del tuo piano passerà da {vecchio} a {nuovo}.",
};

const PREAVVISO_FINTO = {
  attuale: 590,
  prossimo: 890,
  quando: "2027-03-15T00:00:00.000Z",
  giorni: 12,
  dovuto: true,
};

describe("l'avviso del rincaro (lettera 483)", () => {
  it("con un preavviso mostra la data e i DUE prezzi", () => {
    const html = renderToStaticMarkup(
      createElement(AvvisoRincaro, {
        preavviso: PREAVVISO_FINTO,
        etichette: ETICHETTE,
        lingua: "it",
      }),
    );
    assert.ok(
      html.includes("avviso-rincaro"),
      "l'avviso ha il suo segno in pagina",
    );
    assert.ok(html.includes("Il prezzo cambierà presto"), "manca il titolo");
    assert.ok(html.includes("15 marzo 2027"), `manca la data (${html.match(/Dal [^<]*/)?.[0] ?? "?"})`);
    assert.ok(html.includes("5,90"), "manca il prezzo attuale");
    assert.ok(html.includes("8,90"), "manca il prezzo nuovo");
  });

  it("senza preavviso non mostra NIENTE", () => {
    const html = renderToStaticMarkup(
      createElement(AvvisoRincaro, {
        preavviso: null,
        etichette: ETICHETTE,
        lingua: "it",
      }),
    );
    assert.equal(html, "", `ci sia un avviso vuoto: "${html}"`);
  });

  it("i prezzi parlano in euro del listino, non in centesimi grezzi", () => {
    const html = renderToStaticMarkup(
      createElement(AvvisoRincaro, {
        preavviso: { ...PREAVVISO_FINTO, prossimo: 8900, attuale: 5900 },
        etichette: ETICHETTE,
        lingua: "it",
      }),
    );
    assert.ok(html.includes("59"), "manca il 59");
    assert.ok(html.includes("89"), "manca l'89");
    assert.ok(!html.includes("5900"), "i centesimi grezzi non compaiono");
    assert.ok(!html.includes("8900"), "i centesimi grezzi non compaiono");
  });

  it("la data la parla la lingua del chiamante", () => {
    const html = renderToStaticMarkup(
      createElement(AvvisoRincaro, {
        preavviso: PREAVVISO_FINTO,
        etichette: {
          titolo: "Your price is changing soon",
          riga: "From {data} your plan's price will change from {vecchio} to {nuovo}.",
        },
        lingua: "en",
      }),
    );
    assert.ok(
      html.includes("March 15, 2027"),
      `la data non è in inglese (${html.match(/From [^<]*/)?.[0] ?? "?"})`,
    );
  });
});
