import assert from "node:assert/strict";
import { it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

import { SelettoreTema } from "../src/components/tema/selettore-tema";
import { SCELTE_TEMA } from "../src/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRATTO DELLA PILLOLA DELLA HOME (voce 132-C, lettera 376/379).
//
// La pillola è il SelettoreTema montato con `pittura="css"` (lo stato scelto
// lo dipinge il foglio leggendo `data-scelta-tema`, non React), ordine
// «Automatico · Chiaro · Scuro» e la parola-icone del riferimento di Marco.
// Qui si congela il comportamento del COMPONENTE: gruppo di radio, una voce
// sola accesa, frecce che spostano la scelta, ordine e icone su richiesta.
// ─────────────────────────────────────────────────────────────────────────────

const ETICHETTE = { gruppo: "Aspetto", giorno: "Chiaro", notte: "Scuro", sistema: "Automatico" };

const rendering = (props: Record<string, unknown>): string =>
  renderToStaticMarkup(
    createElement(SelettoreTema, { valore: "sistema", onCambia: () => {}, etichette: ETICHETTE, ...props }),
  );

it("la pillola è un gruppo di radio con le tre scelte del motore", () => {
  const html = rendering({});
  assert.ok(html.includes('role="radiogroup"'), "manca il radiogroup");
  assert.equal(html.split('role="radio"').length - 1, 3, "le scelte non sono tre");
  for (const scelta of SCELTE_TEMA) {
    assert.ok(html.includes(`data-scelta="${scelta}"`), `manca ${scelta}`);
  }
});

it("una voce sola è accesa, ed è quella del valore", () => {
  const html = rendering({ valore: "notte" });
  assert.equal(html.split('aria-checked="true"').length - 1, 1, "più di una voce accesa");
  const bottoneNotte = html.match(/<button[^>]*data-scelta="notte"[^>]*>/)?.[0] ?? "";
  assert.ok(bottoneNotte.includes('aria-checked="true"'), "la voce notte non è quella accesa");
});

it("l'ordine si cambia: la pillola della home mette «sistema» per prima", () => {
  const html = rendering({ ordine: ["sistema", "giorno", "notte"] });
  const primo = html.indexOf('data-scelta="sistema"');
  const secondo = html.indexOf('data-scelta="giorno"');
  const terzo = html.indexOf('data-scelta="notte"');
  assert.ok(primo < secondo && secondo < terzo, "l'ordine Auto·☀·☾ non è rispettato");
});

it("con `iconaSu` la voce disegna l'icona e mette la parola in aria-label", () => {
  const html = rendering({ iconaSu: ["giorno", "notte"] });
  // «Automatico» resta parola visibile; Chiaro e Scuro diventano svg con nome
  assert.ok(html.includes(">Automatico</button>"), "la prima voce ha perso la parola");
  const sole = html.match(/<svg[^>]*aria-hidden="true"/g)?.length ?? 0;
  assert.ok(sole >= 2, `le due icone non ci sono (trovate ${sole})`);
  assert.ok(html.includes('aria-label="Chiaro"'), "manca l'aria-label di Chiaro");
  assert.ok(html.includes('aria-label="Scuro"'), "manca l'aria-label di Scuro");
});

it("il tabindex è mobile: una voce sola è raggiungibile con Tab", () => {
  const html = rendering({ valore: "giorno" });
  assert.equal(html.split('tabindex="0"').length - 1, 1, "il Tab si ferma più di una volta");
});

it("pittura css: il colore non è scritto da React (lo dà il foglio ospite)", () => {
  const html = rendering({ pittura: "css" });
  assert.ok(!html.includes("bg-primary"), "la pittura css emette classi tailwind");
  assert.ok(!html.includes("text-primary-foreground"), "la pittura css emette classi tailwind");
});

it("il segnaposto esiste nel template della home, nel topnav", () => {
  const template = readFileSync(
    join(process.cwd(), "src", "app", "(marketing)", "_landing.html"),
    "utf8",
  );
  assert.ok(template.includes('data-pillola-tema="posto"'), "manca il posto della pillola");
  const topnav = template.slice(template.indexOf('class="topnav"'), template.indexOf("</header>"));
  assert.ok(topnav.includes("pillola-tema-posto"), "il posto non è nel topnav");
});
