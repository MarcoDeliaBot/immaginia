import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  ATTESA_BASE_MS,
  ATTESA_MAX_MS,
  prossimaAttesa,
} from "../scripts/backoff-foto-258.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// IL BACKOFF DELLA SONDA DELLE FOTO (voce 258, cura 192), PROVATO A SECCO.
//
// La storia misurata: 24 giri a ritmo FISSO di 15' (~6 ore) senza mai vedere
// la finestra anonima di ZeroGPU riaprirsi — il metronomo non la anticipa.
// La cura: attesa base 15' che RADDOPPIA a ogni finestra chiusa di fila, tetto
// 2 ore, reset al primo progresso. Questa prova fa ZERO sleep: il ritmo è una
// funzione pura di (mancanti prima, mancanti dopo, finestre chiuse finora) e
// la sequenza si verifica a secco, come si verifica una tabella.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI_SCRIPT = () =>
  readFileSync(new URL("../scripts/foto-template-258.mjs", import.meta.url), "utf8");

test("numeri dichiarati: base 15 minuti, tetto 2 ore", () => {
  assert.equal(ATTESA_BASE_MS, 900_000);
  assert.equal(ATTESA_MAX_MS, 7_200_000);
});

test("finestre chiuse di fila: 15' → 30' → 60' → 120', poi il tetto tiene", () => {
  // il giro produce zero foto nuove (dopo === prima): la finestra è chiusa
  let chiusi = 0;
  const attese: number[] = [];
  for (let giro = 0; giro < 8; giro++) {
    const passo = prossimaAttesa(5, 5, chiusi);
    chiusi = passo.chiusi;
    attese.push(passo.attesa);
  }
  assert.deepEqual(attese, [
    900_000, // base
    1_800_000, // raddoppio: 30'
    3_600_000, // raddoppio: 60'
    7_200_000, // raddoppio: 120' — qui si tocca il tetto
    7_200_000, // il tetto tiene: niente esponenziale scriteriato
    7_200_000,
    7_200_000,
    7_200_000,
  ]);
});

test("al primo progresso la coda torna alla base, non resta lunga", () => {
  // quattro finestre chiuse di fila hanno portato l'attesa al tetto…
  const chiusoQuattroVolte = prossimaAttesa(5, 5, 3);
  assert.equal(chiusoQuattroVolte.attesa, ATTESA_MAX_MS);
  // …poi una foto nuova (5 → 4 mancanti) dice che la finestra è aperta: reset
  const segnoDiVita = prossimaAttesa(5, 4, chiusoQuattroVolte.chiusi);
  assert.equal(segnoDiVita.chiusi, 0);
  assert.equal(segnoDiVita.attesa, ATTESA_BASE_MS);
});

test("base e tetto sono parametri, non costanti sepolte", () => {
  // una sonda più paziente: base 10', tetto 30'
  const passi = [prossimaAttesa(3, 3, 0, 600_000, 1_800_000)];
  passi.push(prossimaAttesa(3, 3, passi[0].chiusi, 600_000, 1_800_000));
  passi.push(prossimaAttesa(3, 3, passi[1].chiusi, 600_000, 1_800_000));
  assert.deepEqual(
    passi.map((p) => p.attesa),
    [600_000, 1_200_000, 1_800_000], // 10' → 20' → tetto 30'
  );
});

test("lo script usa la funzione provata, il metronomo a pausa fissa è sparito", () => {
  const script = LEGGI_SCRIPT();
  assert.ok(
    script.includes("prossimaAttesa(prima, restano, chiusi"),
    "ritenta() deve decidere l'attesa con prossimaAttesa, non con una costante",
  );
  assert.ok(
    !script.includes("PAUSA_MS"),
    "la pausa fissa del metronomo non deve più esistere nello script",
  );
  assert.ok(
    script.includes('from "./backoff-foto-258.mjs"'),
    "il ritmo deve venire dal modulo unico provato, non da una copia",
  );
});
