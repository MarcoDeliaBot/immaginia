// Prove del MULTI-BRAND (30/7).
//
// La regola che conta e' una sola, e non e' ovvia: **quale kit vince** quando
// l'editor chiede «i colori del brand». Con un kit per persona la domanda non
// esisteva; con piu' kit, rispondere «il primo che torna dal database» vuol dire
// rispondere «uno a caso» — e i colori del selettore cambierebbero da soli fra
// una sessione e l'altra, senza che nessuno capisca perche'.
import assert from "node:assert/strict";
import { test } from "node:test";

import { MAX_KIT, puoAggiungere, scegliAttivo } from "../src/features/brand/brand-kit";

const kit = (id: string, extra: Record<string, unknown> = {}) => ({ id, ...extra });

test("vince quello marcato attivo, ovunque sia nell'elenco", () => {
  const righe = [kit("a"), kit("b", { attivo: true }), kit("c")];
  assert.equal(scegliAttivo(righe)?.id, "b");
});

test("l'attivo vince anche sul piu' recente", () => {
  // Se non fosse cosi', modificare un kit lo renderebbe attivo per effetto
  // collaterale: cambiare brand dev'essere un gesto.
  const righe = [
    kit("vecchio", { attivo: true, updatedAt: "2026-01-01T00:00:00Z" }),
    kit("nuovo", { updatedAt: "2026-07-30T00:00:00Z" }),
  ];
  assert.equal(scegliAttivo(righe)?.id, "vecchio");
});

test("senza nessun attivo vince il piu' recente", () => {
  // Succede cancellando l'attivo: meglio promuovere qualcuno che lasciare
  // l'editor senza colori del brand senza che nessuno l'abbia scelto.
  const righe = [
    kit("a", { updatedAt: "2026-02-01T00:00:00Z" }),
    kit("b", { updatedAt: "2026-07-01T00:00:00Z" }),
    kit("c", { updatedAt: "2026-03-01T00:00:00Z" }),
  ];
  assert.equal(scegliAttivo(righe)?.id, "b");
});

test("senza attivo e senza date vince il primo, ma NON si lancia", () => {
  assert.equal(scegliAttivo([kit("solo")])?.id, "solo");
  assert.equal(scegliAttivo([kit("x"), kit("y")])?.id, "x");
});

test("una data illeggibile non fa sparire il kit", () => {
  // Un `updatedAt` rotto renderebbe `NaN` il confronto: senza guardia
  // l'ordinamento diventa imprevedibile e si torna a «uno a caso».
  const righe = [kit("rotto", { updatedAt: "non-una-data" }), kit("buono", { updatedAt: "2026-07-30T00:00:00Z" })];
  const scelto = scegliAttivo(righe);
  assert.ok(scelto, "qualcuno viene scelto comunque");
  assert.ok(["rotto", "buono"].includes(String(scelto.id)));
});

test("un elenco vuoto risponde «non lo so», non un kit inventato", () => {
  assert.equal(scegliAttivo([]), null);
  assert.equal(scegliAttivo(null), null);
  assert.equal(scegliAttivo(undefined), null);
});

test("il tetto sui kit e' dichiarato e si puo' chiedere PRIMA di riempire", () => {
  // Far compilare un kit e rifiutarlo al salvataggio e' il modo piu' fastidioso
  // di comunicare un limite.
  //
  // ⚠️ IL NUMERO E' FISSATO APPOSTA, e non e' una copia da tenere allineata: e'
  // uno spillo perche' cambiarlo sia una DECISIONE e non un effetto collaterale.
  // Il tetto tecnico e' anche l'allocazione del piano Ultra (`KIT_PER_PIANO`),
  // quindi muoverlo muove il listino — e il listino scrive il numero a mano,
  // perche' importarlo costerebbe 1.245 byte al pacchetto dell'editor (misurato
  // il 5/8). Chi alza questa riga deve alzare anche quella, e a pretenderlo e'
  // `tests/prezzi-verita.test.ts`, che importa entrambi e li confronta.
  //
  // 12 -> 15 il 5/8, su domanda di Marco. Verificato prima che dodici non fosse
  // un vincolo: le uniche dipendenze sono quattro `.limit(MAX_KIT)`.
  assert.equal(MAX_KIT, 15);
  assert.equal(puoAggiungere(0), true);
  assert.equal(puoAggiungere(MAX_KIT - 1), true);
  assert.equal(puoAggiungere(MAX_KIT), false);
  assert.equal(puoAggiungere(MAX_KIT + 5), false);
});
