import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { urlFotoCampagna } from "../src/app/(marketing)/foto-campagna-per-lingua";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 25 (199) — LA FOTO DELLA CAMPAGNA PER LINGUA.
//
// Funzione pura: vince la foto DEL mercato, poi la comune, altrimenti niente
// (niente layer). E la pagina scrive la variabile --foto-campagna (prova
// strutturale sul sorgente, come la 181): senza quella variabile la cura non
// arriva al CSS e il controllo positivo la becca.
// ─────────────────────────────────────────────────────────────────────────────

test("199: vince la foto del mercato quando esiste", () => {
  const url = urlFotoCampagna("it_it", (u) => u === "/hero-campaign-it_it.png");
  assert.equal(url, "/hero-campaign-it_it.png");
});

test("199: senza foto per mercato, la comune", () => {
  const url = urlFotoCampagna("it_it", (u) => u === "/hero-campaign.png");
  assert.equal(url, "/hero-campaign.png");
});

test("199: senza nessuna foto, niente layer (null)", () => {
  assert.equal(urlFotoCampagna("it_it", () => false), null);
});

test("199: la pagina scrive la variabile --foto-campagna (prova strutturale)", () => {
  const QUI = new URL("../", import.meta.url);
  const sorgente = readFileSync(new URL("../src/app/(marketing)/localized-landing.tsx", import.meta.url), "utf8");
  assert.match(sorgente, /urlFotoCampagna\(/);
  assert.match(sorgente, /--foto-campagna/);
  const css = readFileSync(new URL("../src/app/(marketing)/immaginia-landing.css", import.meta.url), "utf8");
  assert.match(css, /var\(--foto-campagna,\s*url\('\/hero-campaign\.png'\)\)/);
  void QUI;
});
