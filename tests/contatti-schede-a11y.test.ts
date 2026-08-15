// ─────────────────────────────────────────────────────────────────────────────
// LE DUE SCHEDE DI /contatti SONO SCHEDE VERE (voce 36, 15/8).
//
// ── IL DIFETTO CHE QUESTE PROVE HANNO TROVATO ──
// «Ricevute» e «Inviate» erano due `<button>` con un attributo `data-attiva`.
// Quale delle due fosse aperta si capiva **soltanto dal colore**: niente
// `role="tab"`, niente `aria-selected`, niente legame fra la scheda e il
// pannello che comanda. Chi non vede il gradiente non ha modo di sapere che
// cosa sta guardando, e `data-attiva` è un attributo che le tecnologie
// assistive non leggono — serviva alle prove, non alle persone.
//
// E non c'era tastiera: in una barra di schede le frecce spostano la scheda
// attiva, Home e End vanno agli estremi, e nella sequenza di Tab la barra
// occupa UNA sola fermata (fuoco mobile). Con due bottoni normali si arrivava
// a entrambi con Tab e non succedeva niente con le frecce.
//
// ── LE DUE METÀ ──
//  · COMPORTAMENTALE puro — `prossimaScheda` è la tastiera ridotta a funzione:
//    prende un tasto e dice dove va il fuoco. Si prova senza DOM e senza
//    browser, ed è dove vive la logica vera.
//  · RESA — il componente viene reso davvero (`renderToStaticMarkup`) e si
//    leggono gli attributi che escono. Non è una regola letta dal sorgente:
//    è l'HTML che il componente produce.
//
// ⚠️ Nessun browser in questo ciclo: che il fuoco si SPOSTI davvero è provato
// sul modello, non su un DOM vivo. Il legame fra modello e componente è che il
// componente non contiene altra logica di tastiera che la chiamata a
// `prossimaScheda` — cosa che la prova di resa non può garantire da sola.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  SCHEDE_CONTATTI,
  SchedeContatti,
  prossimaScheda,
} from "../src/features/social/schede-contatti";

// ⚠️ Vedi la nota in `contatti-predefinito.test.ts`: con `"jsx": "preserve"` la
// trasformazione classica cerca `React` fra le globali al momento della resa.
(globalThis as unknown as { React: typeof React }).React = React;

// ─────────────────────────────────────────────────────────────────────────────
// METÀ COMPORTAMENTALE — la tastiera come funzione pura
// ─────────────────────────────────────────────────────────────────────────────

test("[comportamentale] le frecce girano, Home e End vanno agli estremi", () => {
  assert.equal(prossimaScheda("ArrowRight", 0, 2), 1);
  assert.equal(prossimaScheda("ArrowRight", 1, 2), 0, "a destra dall'ultima si torna alla prima");
  assert.equal(prossimaScheda("ArrowLeft", 1, 2), 0);
  assert.equal(prossimaScheda("ArrowLeft", 0, 2), 1, "a sinistra dalla prima si va all'ultima");
  assert.equal(prossimaScheda("Home", 1, 2), 0);
  assert.equal(prossimaScheda("End", 0, 2), 1);
});

test("[comportamentale] gli altri tasti non spostano niente", () => {
  // ⚠️ Il controllo negativo: una funzione che risponde sempre un numero
  // ruberebbe Tab, Invio e la scrittura. `null` vuol dire «non è mia».
  for (const tasto of ["Tab", "Enter", " ", "a", "ArrowUp", "Escape"]) {
    assert.equal(
      prossimaScheda(tasto, 0, 2),
      null,
      `«${tasto}» non deve essere intercettato dalla barra delle schede`,
    );
  }
});

test("[comportamentale] con una barra vuota non si va da nessuna parte", () => {
  assert.equal(prossimaScheda("ArrowRight", 0, 0), null);
});

// ─────────────────────────────────────────────────────────────────────────────
// METÀ DI RESA — l'HTML che esce davvero dal componente
// ─────────────────────────────────────────────────────────────────────────────

const rendi = (attiva: "ricevute" | "inviate") =>
  renderToStaticMarkup(
    createElement(SchedeContatti, {
      attiva,
      onCambia: () => {},
      conteggi: { ricevute: 3, inviate: 1 },
      etichette: { ricevute: "Ricevute", inviate: "Inviate" },
    }),
  );

test("[resa] controllo positivo: il componente rende davvero due schede", () => {
  const html = rendi("ricevute");
  assert.ok(html.length > 100, `reso solo ${html.length} caratteri: la sonda legge il vuoto`);
  assert.equal(SCHEDE_CONTATTI.length, 2);
  assert.equal((html.match(/role="tab"/g) ?? []).length, 2);
});

test("[resa] c'è una barra di schede, e le schede sono schede", () => {
  const html = rendi("ricevute");
  assert.match(html, /role="tablist"/, "manca la barra: role=tablist");
  assert.match(html, /role="tab"/, "i bottoni non sono schede: manca role=tab");
});

test("[resa] lo stato attivo NON è solo il colore: aria-selected lo dice", () => {
  const html = rendi("ricevute");
  assert.equal(
    (html.match(/aria-selected="true"/g) ?? []).length,
    1,
    "deve esserci esattamente una scheda selezionata",
  );
  assert.equal(
    (html.match(/aria-selected="false"/g) ?? []).length,
    1,
    "le schede non selezionate devono dirlo, non tacere",
  );
  // E cambia davvero quando cambia la scheda attiva: se fosse una costante,
  // la prova qui sopra sarebbe verde con l'attributo scritto a mano.
  const altra = rendi("inviate");
  assert.notEqual(
    html.indexOf('aria-selected="true"'),
    altra.indexOf('aria-selected="true"'),
    "aria-selected non segue la scheda attiva",
  );
});

test("[resa] ogni scheda comanda il suo pannello: aria-controls punta a un id", () => {
  const html = rendi("ricevute");
  const controlli = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(controlli.length, 2, "ogni scheda deve dichiarare il pannello che comanda");
  assert.equal(new Set(controlli).size, 2, "due schede non possono comandare lo stesso pannello");

  const idScheda = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(idScheda.length, 2, "ogni scheda deve avere un id, per farsi nominare dal pannello");
});

test("[resa] il fuoco è mobile: nella sequenza di Tab la barra è UNA fermata", () => {
  const html = rendi("ricevute");
  assert.equal(
    (html.match(/tabindex="0"/gi) ?? []).length,
    1,
    "solo la scheda attiva sta nella sequenza di Tab",
  );
  assert.equal(
    (html.match(/tabindex="-1"/gi) ?? []).length,
    1,
    "le altre schede si raggiungono con le frecce, non con Tab",
  );
});
