import assert from "node:assert/strict";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — I TEMI DELLE TABELLE SI MISURANO (terza tranche).
//
// Un tema di tabella è testo su fondo pieno: se il rapporto di contrasto
// scende sotto 4,5:1 la tabella resta bellissima e illeggibile, e non c'è
// nessun errore che lo dica. Qui si misura, tema per tema.
//
// ⚠️ CON IL CONTROLLO POSITIVO, come pretende `CLAUDE.md`: bianco su nero deve
// dare 21,00 e #767676 su bianco 4,54. Una sonda del contrasto che non li
// riproduce sta rispondendo con numeri inventati — è successo davvero l'8/8,
// leggendo `oklch(...)` come se fosse RGB.
// ─────────────────────────────────────────────────────────────────────────────

import {
  STILE_PREDEFINITO,
  TEMI_TABELLA,
  contrasto,
  schiarisci,
  stileDaBrandKit,
  temaTabella,
  testoLeggibileSu,
} from "../src/features/editor/tables-stili";

test("154: il controllo positivo della sonda del contrasto", () => {
  assert.equal(Math.round(contrasto("#FFFFFF", "#000000") * 100) / 100, 21);
  assert.equal(Math.round(contrasto("#767676", "#FFFFFF") * 100) / 100, 4.54);
  assert.equal(contrasto("#FFFFFF", "#FFFFFF"), 1, "due colori uguali non hanno contrasto");
});

test("154: ogni tema regge i 4,5:1 su intestazione, celle e righe alterne", () => {
  assert.ok(TEMI_TABELLA.length >= 5, "meno di cinque temi non è una scelta");
  for (const tema of TEMI_TABELLA) {
    const s = tema.stile;
    const misure: [string, number][] = [
      ["intestazione", contrasto(s.intestazioneTesto, s.intestazioneSfondo)],
      ["celle", contrasto(s.cellaTesto, s.cellaSfondo)],
      ["righe alterne", contrasto(s.cellaTesto, s.cellaAlterna)],
    ];
    for (const [dove, valore] of misure)
      assert.ok(valore >= 4.5, `tema ${tema.id}: ${dove} a ${valore.toFixed(2)}:1, sotto 4,5`);
    // Il bordo non è testo, ma non è nemmeno decorazione: è la griglia, cioè
    // ciò che rende una tabella una tabella. 1,5:1 è il minimo perché una
    // linea sottile si veda; dove i bordi PORTANO la struttura da soli — il
    // tema «minimo», che non ha né fondo né zebra — se ne pretendono 3.
    const minimoDelBordo = tema.stile.bordi === "orizzontali" && !tema.stile.zebra ? 3 : 1.5;
    const bordoSuFondo = contrasto(s.bordo, s.cellaSfondo);
    assert.ok(
      bordoSuFondo >= minimoDelBordo,
      `tema ${tema.id}: il bordo sta a ${bordoSuFondo.toFixed(2)}:1 sul fondo, sotto ${minimoDelBordo}`,
    );
    assert.ok(
      contrasto(s.bordo, s.cellaAlterna) >= 1.4,
      `tema ${tema.id}: il bordo sparisce sulle righe alterne`,
    );
  }
});

test("154: i temi hanno identità distinte e si trovano per id", () => {
  const id = TEMI_TABELLA.map((x) => x.id);
  assert.equal(new Set(id).size, id.length);
  assert.equal(temaTabella("viola")!.stile, STILE_PREDEFINITO);
  assert.equal(temaTabella("inesistente"), undefined);
  for (const tema of TEMI_TABELLA)
    assert.ok(tema.nomeChiave.startsWith("table.tema."), `${tema.id}: il nome non è tradotto`);
});

test("154: il Brand Kit sceglie il testo col conto, non per convenzione", () => {
  // Giallo canarino: il bianco sopra sarebbe illeggibile, e un tema costruito
  // «bianco su primario» lo produrrebbe senza accorgersene.
  const giallo = stileDaBrandKit(["#FFE600"]);
  assert.equal(giallo.intestazioneTesto, "#0F172A");
  assert.ok(contrasto(giallo.intestazioneTesto, giallo.intestazioneSfondo) >= 4.5);

  const bluNotte = stileDaBrandKit(["#1B2A4A", "#C1440E"]);
  assert.equal(bluNotte.intestazioneTesto, "#FFFFFF");
  assert.ok(contrasto(bluNotte.intestazioneTesto, bluNotte.intestazioneSfondo) >= 4.5);
  assert.ok(contrasto(bluNotte.cellaTesto, bluNotte.cellaAlterna) >= 4.5);

  // Senza colori nel Brand Kit non si inventa niente: si resta sul predefinito.
  assert.equal(stileDaBrandKit([]).intestazioneSfondo, STILE_PREDEFINITO.intestazioneSfondo);
});

test("154: schiarire e leggere un colore reggono anche l'input sporco", () => {
  assert.equal(schiarisci("#000000", 1), "#FFFFFF");
  assert.equal(schiarisci("#808080", 0), "#808080");
  assert.equal(schiarisci("#fff", 0), "#FFFFFF", "la forma corta a tre cifre si legge");
  assert.equal(testoLeggibileSu("non-un-colore"), "#FFFFFF", "il caso prudente è il nero come fondo");
});
