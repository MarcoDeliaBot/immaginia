// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRASSEGNO «2 MESI GRATIS» VIVE SOLO SULL'ANNUALE (#147).
//
// Il difetto era netto e su una pagina che vende: il badge `prezzi-sconto-annuale`
// si rendeva SEMPRE, anche col selettore su «Mensile», dove promette un vantaggio
// che non c'è. La correzione lo lega al periodo. Questa prova lo dimostra ai due
// estremi, e non a parole:
//
//  · sull'annuale il badge è nel DOM, col suo `data-testid`, col numero preso
//    dalla fonte unica del listino e con la coda `sr-only` che dice a chi ascolta
//    a quale periodo si riferisce;
//  · sul mensile il componente rende il VUOTO assoluto — stringa vuota: niente
//    testo, niente elemento, niente annuncio per il lettore di schermo, niente
//    spazio riservato nella riga.
//
// ⚠️ IL NUMERO NON SI SCRIVE QUI. Si deriva con `mesiRegalati` dalla stessa
// coppia di prezzi che usa la pagina (`LISTINO.pro.primoAnno`): un secondo posto
// dove scrivere «2» sarebbe un secondo posto dove sbagliarlo.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// ⚠️ `tsconfig.json` dichiara `jsx: "preserve"`: dentro Next è Next a
// trasformare il JSX (runtime automatico), e i componenti non importano React.
// Fuori da Next il transpilatore delle prove usa il runtime classico e cerca
// `React.createElement` in scope globale — qui glielo si mette, come già fa
// `tests/pagine-collegate.test.ts`.
(globalThis as unknown as { React: unknown }).React = React;

import { BadgeScontoAnnuale } from "@/app/(marketing)/prezzi/badge-sconto-annuale";
import { LISTINO, mesiRegalati } from "@/features/prezzi/listino";

// La stessa coppia di prezzi che la pagina passa a `mesiRegalati` a vendite spente.
const MESI = mesiRegalati(LISTINO.pro.primoAnno.mensile, LISTINO.pro.primoAnno.annuale);

test("badge annuale: è nel DOM, col numero dalla fonte e con la coda accessibile", () => {
  const html = renderToStaticMarkup(
    createElement(BadgeScontoAnnuale, { annuale: true, mesiGratis: MESI }),
  );
  assert.notEqual(html, "");
  assert.match(html, /data-testid="prezzi-sconto-annuale"/);
  assert.ok(html.includes(`${MESI} mesi gratis`), `atteso "${MESI} mesi gratis" in: ${html}`);
  // La semantica accessibile: la coda esiste, è marcata `sr-only` e nomina il periodo.
  assert.match(html, /class="sr-only"> scegliendo il pagamento annuale<\/span>/);
});

test("badge annuale: il numero è quello canonico del listino (2 mesi)", () => {
  // Se il listino o la formula si spostassero, questa riga se ne accorge.
  assert.equal(MESI, 2);
});

test("badge mensile: assenza completa dal DOM — niente testo, elemento o annuncio", () => {
  const html = renderToStaticMarkup(
    createElement(BadgeScontoAnnuale, { annuale: false, mesiGratis: MESI }),
  );
  assert.equal(html, "");
  assert.doesNotMatch(html, /mesi gratis/);
  assert.doesNotMatch(html, /prezzi-sconto-annuale/);
  assert.doesNotMatch(html, /scegliendo il pagamento annuale/);
});
