import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";
import { CODICI_LINGUA } from "../src/lib/i18n/lingue";
import { OPERAZIONI_CARE } from "../src/features/ai/quota";
import { FONT_PAIRINGS } from "../src/features/editor/utils/font-pairings";
import {
  numeriImmaginia,
  sezioneNumeriVeri,
} from "../src/features/marketing/numeri-veri-home";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 436 — I NUMERI VERI SULLA HOME (voce 25).
//
// La regola della voce: un numero gonfiato fa perdere anche quelli veri.
// Qui si prova che i quattro numeri del blocco ESCONO DALLE FONTI (le stesse
// di MISURA-415), che la sezione non contiene nessuna cifra scritta a mano e
// che cambiare la fonte in prova cambia il numero mostrato.
// ─────────────────────────────────────────────────────────────────────────────

test("i quattro numeri sono quelli delle fonti, contati allo stesso modo della misura 415", () => {
  const n = numeriImmaginia();
  assert.equal(n.template, BUILTIN_TEMPLATES.length, `template: ${n.template} = BUILTIN_TEMPLATES.length`);
  assert.equal(n.lingue, CODICI_LINGUA.length, `lingue: ${n.lingue} = CODICI_LINGUA.length`);
  assert.equal(n.coppie, FONT_PAIRINGS.length, `coppie: ${n.coppie} = FONT_PAIRINGS.length`);
  assert.equal(n.operazioni, OPERAZIONI_CARE.length, `operazioni: ${n.operazioni} = OPERAZIONI_CARE.length`);
  // e sono numeri sensati (una fonte vuota è un problema del prodotto, non
  // del blocco: qui si vuole vedere che non sono zeri di comodo)
  assert.ok(n.template > 0 && n.lingue > 0 && n.coppie > 0 && n.operazioni > 0);
});

test("controllo positivo: cambia la fonte in prova → cambia il numero mostrato", () => {
  const base = numeriImmaginia();
  const curato = numeriImmaginia({ coppie: 200, template: 999 });
  assert.equal(curato.coppie, 200, "la fonte sostituita vince sul valore calcolato");
  assert.equal(curato.template, 999);
  // le fonti NON sostituite restano quelle vere
  assert.equal(curato.lingue, base.lingue, "le fonti non toccate restano al loro posto");
  // e le fonti vere non sono state toccate dalla prova
  assert.equal(FONT_PAIRINGS.length, base.coppie);
});

test("la sezione renderizza i numeri dalla fonte e nessuna cifra scritta a mano", () => {
  const numeriFinti = { template: 111, lingue: 222, coppie: 333, operazioni: 444 };
  const html = sezioneNumeriVeri("it", numeriFinti);
  // i numeri mostrati sono quelli PASSATI, non altri
  for (const valore of [111, 222, 333, 444]) {
    assert.ok(html.includes(String(valore)), `il numero ${valore} è nella sezione`);
  }
  // zero cifre scritte a mano: i valori veri di oggi non compaiono se la fonte
  // li sostituisce — è la prova che il JSX non li conosce
  for (const proibito of [`>${BUILTIN_TEMPLATES.length}<`, `>${CODICI_LINGUA.length}<`, `>${FONT_PAIRINGS.length}<`, `>${OPERAZIONI_CARE.length}<`]) {
    assert.ok(!html.includes(proibito), `nessuna cifra scritta a mano (${proibito})`);
  }
  // le etichette it/en esistono davvero nei due dizionari
  const it = readFileSync("src/lib/i18n/it.ts", "utf8");
  const en = readFileSync("src/lib/i18n/en.ts", "utf8");
  for (const chiave of ["home.numeri.titolo", "home.numeri.template", "home.numeri.lingue", "home.numeri.coppie", "home.numeri.operazioni"]) {
    assert.ok(it.includes(`"${chiave}"`), `it ha ${chiave}`);
    assert.ok(en.includes(`"${chiave}"`), `en ha ${chiave}`);
  }
});

test("it ed en: stessi numeri, parole diverse", () => {
  const numeri = numeriImmaginia();
  const ita = sezioneNumeriVeri("it", numeri);
  const ing = sezioneNumeriVeri("en", numeri);
  assert.match(ita, /template modificabili/, "l'etichetta italiana c'è");
  assert.match(ing, /ready-to-edit templates/, "l'etichetta inglese c'è");
  assert.match(ita, /I numeri di Immaginia/);
  assert.match(ing, /Immaginia in numbers/);
  // il numero è lo stesso nelle due lingue: traduce le parole, non i fatti
  const numero = String(numeri.template);
  assert.ok(ita.includes(numero) && ing.includes(numero));
});
