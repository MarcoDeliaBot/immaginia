// Prove della VELOCITÀ DELLE CLIP (30/7).
//
// Il difetto che queste prove esistono per impedire non è un errore a schermo:
// è un audio che scivola rispetto all'immagine. Si nota dopo aver esportato,
// cioè dopo aver aspettato qualche minuto, ed è la ragione per cui la parte
// aritmetica sta fuori dalla pagina e si misura qui.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  VELOCITA,
  VELOCITA_MAX,
  VELOCITA_MIN,
  durataConVelocita,
  espressioneAtempo,
  etichettaVelocita,
  filtriAtempo,
  filtroSetpts,
  normalizzaVelocita,
  sorgenteDaLocale,
  velocitaAlterata,
} from "../src/features/video/clip-speed";

// ═══ LA VELOCITÀ RESA SICURA ══════════════════════════════════════════════

test("una velocità mancante vale 1: i progetti di ieri non hanno il campo", () => {
  assert.equal(normalizzaVelocita(undefined), 1);
  assert.equal(normalizzaVelocita(null), 1);
});

test("ZERO NON PASSA: una durata divisa per zero blocca timeline ed export", () => {
  assert.equal(normalizzaVelocita(0), 1);
  assert.equal(normalizzaVelocita(-2), 1);
  assert.equal(normalizzaVelocita(NaN), 1);
  assert.equal(normalizzaVelocita(Infinity), 1);
});

test("i valori fuori scala si riportano dentro invece di essere rifiutati", () => {
  assert.equal(normalizzaVelocita(100), VELOCITA_MAX);
  assert.equal(normalizzaVelocita(0.01), VELOCITA_MIN);
});

test("tutti i valori offerti dall'interfaccia sopravvivono alla normalizzazione", () => {
  for (const v of VELOCITA) assert.equal(normalizzaVelocita(v), v);
});

test("solo 1 non altera niente", () => {
  assert.equal(velocitaAlterata(1), false);
  assert.equal(velocitaAlterata(undefined), false);
  assert.equal(velocitaAlterata(2), true);
  assert.equal(velocitaAlterata(0.5), true);
});

// ═══ LA DURATA SUL MONTAGGIO ══════════════════════════════════════════════

test("a 2× una clip di dieci secondi ne dura cinque", () => {
  assert.equal(durataConVelocita(10, 2), 5);
});

test("a 0.5× ne dura venti", () => {
  assert.equal(durataConVelocita(10, 0.5), 20);
});

test("a velocità naturale la durata è il taglio, esatta", () => {
  assert.equal(durataConVelocita(7.25, 1), 7.25);
  assert.equal(durataConVelocita(7.25, undefined), 7.25);
});

test("mai una durata nulla: una barra di zero pixel non si afferra più", () => {
  assert.ok(durataConVelocita(0, 4) >= 0.05);
  assert.ok(durataConVelocita(0.01, 4) >= 0.05);
});

// ═══ DOVE GUARDARE DENTRO LA SORGENTE ═════════════════════════════════════

test("al secondo 3 di una clip a 2× si vede il secondo 6 della sorgente", () => {
  assert.equal(sorgenteDaLocale(0, 3, 2), 6);
});

test("il taglio d'ingresso si somma sempre, qualunque sia la velocità", () => {
  assert.equal(sorgenteDaLocale(10, 3, 2), 16);
  assert.equal(sorgenteDaLocale(10, 3, 1), 13);
  assert.equal(sorgenteDaLocale(10, 4, 0.5), 12);
});

test("l'ANDATA E RITORNO torna al punto di partenza", () => {
  // E' l'invariante che tiene insieme anteprima e timeline: se la conversione
  // non e' reversibile, la testina e il video si allontanano a ogni fotogramma.
  for (const v of VELOCITA) {
    for (const locale of [0, 0.4, 3, 9.75]) {
      const sorgente = sorgenteDaLocale(5, locale, v);
      const ritorno = (sorgente - 5) / v;
      assert.ok(Math.abs(ritorno - locale) < 1e-9, `v=${v} locale=${locale}`);
    }
  }
});

test("la fine della clip cade esatta sulla fine del taglio", () => {
  // Una clip tagliata 4→10 (sei secondi) a 3× dura due secondi sul montaggio, e
  // al secondo 2 deve trovarsi esattamente al secondo 10 della sorgente. Se
  // avanza, l'ultimo fotogramma e' quello della clip dopo.
  const durata = durataConVelocita(10 - 4, 3);
  assert.equal(sorgenteDaLocale(4, durata, 3), 10);
});

// ═══ LA RIGA DI FFMPEG ════════════════════════════════════════════════════

test("a velocità naturale non si aggiunge nessun filtro", () => {
  assert.equal(filtroSetpts(1), null);
  assert.equal(espressioneAtempo(1), null);
  assert.deepEqual(filtriAtempo(1), []);
});

test("setpts è l'inverso della velocità", () => {
  assert.equal(filtroSetpts(2), "setpts=0.500000*PTS");
  assert.equal(filtroSetpts(0.5), "setpts=2.000000*PTS");
});

test("ATEMPO NON SUPERA MAI 2 NÉ SCENDE SOTTO 0.5: fuori, ffmpeg fallisce", () => {
  // E' la trappola vera: la riga non da' un errore leggibile, il segmento non
  // nasce e l'export muore su «conversione fallita».
  for (const v of [...VELOCITA, 0.3, 1.7, 3.3, 4]) {
    for (const f of filtriAtempo(v)) {
      assert.ok(f >= 0.5 - 1e-9 && f <= 2 + 1e-9, `v=${v} → atempo=${f}`);
    }
  }
});

test("la catena moltiplicata ridà la velocità richiesta", () => {
  for (const v of [...VELOCITA, 0.3, 1.7, 3.3]) {
    const catena = filtriAtempo(v);
    if (!catena.length) continue;
    const prodotto = catena.reduce((a, b) => a * b, 1);
    assert.ok(Math.abs(prodotto - v) < 1e-6, `v=${v} → ${catena.join("*")} = ${prodotto}`);
  }
});

test("4× diventa due atempo, non uno impossibile", () => {
  assert.equal(espressioneAtempo(4), "atempo=2,atempo=2");
});

test("0.25× diventa due atempo al minimo", () => {
  assert.equal(espressioneAtempo(0.25), "atempo=0.5,atempo=0.5");
});

test("nessun atempo=1 inutile in coda alla catena", () => {
  // Ogni passaggio ricampiona: uno che non fa niente costa qualita' gratis.
  for (const v of [...VELOCITA, 0.3, 3.3]) {
    for (const f of filtriAtempo(v)) assert.notEqual(f, 1);
  }
});

test("velocità sane restano un solo filtro", () => {
  assert.equal(espressioneAtempo(1.5), "atempo=1.5");
  assert.equal(espressioneAtempo(0.5), "atempo=0.5");
  assert.equal(espressioneAtempo(2), "atempo=2");
});

// ═══ L'ETICHETTA ══════════════════════════════════════════════════════════

test("l'etichetta è breve e senza zeri inutili", () => {
  assert.equal(etichettaVelocita(2), "2×");
  assert.equal(etichettaVelocita(0.5), "0.5×");
  assert.equal(etichettaVelocita(1.5), "1.5×");
  assert.equal(etichettaVelocita(undefined), "1×");
});
