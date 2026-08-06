import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { controllaAssegnazione } from "../src/lib/server/assegna-piano";

// ─────────────────────────────────────────────────────────────────────────────
// ASSEGNARE UN PIANO A MANO (voce 66 — chiesta il 3/8, ritrovata il 6/8)
//
// ⚠️ QUESTA VOCE È NATA DA UN BUCO CHE NESSUN CONTROLLO VEDEVA: la tabella
// `piano_assegnato` esisteva, la migrazione la creava e `abbonamento.ts` la
// LEGGEVA — ma nessuna riga del progetto ci scriveva dentro. Metà struttura,
// con la porta murata, e invisibile finché `BETA_OPEN_ACCESS` rende tutti Ultra.
// L'ultima prova qui sotto esiste per impedire che quel buco si riapra.
//
// Le prove stanno sulla parte pura: le tre regole (piano valido, motivo
// obbligatorio, scadenza nel futuro) si provano senza database e senza rete.
// ─────────────────────────────────────────────────────────────────────────────

const ORA = Date.UTC(2026, 7, 6, 12, 0, 0); // 6 agosto 2026, mezzogiorno

test("i tre piani veri passano, qualunque altra parola no", () => {
  for (const piano of ["gratis", "pro", "ultra"]) {
    assert.equal(
      controllaAssegnazione({ piano, motivo: "beta tester", scadeIl: null }, ORA).ok,
      true,
      `«${piano}» dovrebbe essere valido`,
    );
  }
  // ⚠️ Il database non valida `piano`: è `text`. Se non filtrasse questa
  // funzione, un refuso scriverebbe una riga che `abbonamento.ts` scarta in
  // silenzio — e chi l'ha scritta crederebbe di aver regalato qualcosa.
  for (const brutto of ["Pro", "premium", "ULTRA", "", "gratis "]) {
    assert.equal(
      controllaAssegnazione({ piano: brutto, motivo: "x y z", scadeIl: null }, ORA).errore,
      "piano-sconosciuto",
      `«${brutto}» non dovrebbe passare`,
    );
  }
});

test("il motivo è obbligatorio, e uno spazio non è un motivo", () => {
  const senza = (motivo: string) =>
    controllaAssegnazione({ piano: "pro", motivo, scadeIl: null }, ORA).errore;
  assert.equal(senza(""), "motivo-mancante");
  assert.equal(senza("   "), "motivo-mancante");
  assert.equal(senza("ok"), "motivo-mancante", "due lettere non spiegano niente");
  assert.equal(
    controllaAssegnazione({ piano: "pro", motivo: "vinto il concorso", scadeIl: null }, ORA).ok,
    true,
  );
});

test("una scadenza già passata non si accetta in silenzio", () => {
  const ieri = new Date(ORA - 24 * 3_600_000);
  const domani = new Date(ORA + 24 * 3_600_000);
  assert.equal(
    controllaAssegnazione({ piano: "ultra", motivo: "beta tester", scadeIl: ieri }, ORA).errore,
    "scadenza-nel-passato",
  );
  // Il confine esatto conta: «scade adesso» è già scaduto.
  assert.equal(
    controllaAssegnazione({ piano: "ultra", motivo: "beta tester", scadeIl: new Date(ORA) }, ORA)
      .errore,
    "scadenza-nel-passato",
  );
  assert.equal(
    controllaAssegnazione({ piano: "ultra", motivo: "beta tester", scadeIl: domani }, ORA).ok,
    true,
  );
  // Nessuna scadenza = per sempre, ed è legittimo (un collaboratore).
  assert.equal(
    controllaAssegnazione({ piano: "ultra", motivo: "collaboratore", scadeIl: null }, ORA).ok,
    true,
  );
});

test("«gratis» è un'assegnazione, non una cancellazione", () => {
  // Togliere un regalo si fa scrivendo `gratis`: la riga vecchia resta, con chi
  // l'aveva dato e perché. Se questa smettesse di passare, l'unico modo di
  // revocare sarebbe cancellare — e sparirebbe la traccia insieme al regalo.
  assert.equal(
    controllaAssegnazione({ piano: "gratis", motivo: "revoca del regalo", scadeIl: null }, ORA).ok,
    true,
  );
});

test("la porta di scrittura esiste davvero: la tabella non è più di sola lettura", () => {
  // ⚠️ È LA PROVA CHE IMPEDISCE AL BUCO DI RIAPRIRSI. Dal 3/8 al 6/8 la tabella
  // `piano_assegnato` era letta da `abbonamento.ts` e scritta da NESSUNO: la
  // struttura sembrava completa e non lo era. Un controllo sui tipi non poteva
  // accorgersene — mancava del codice, non ce n'era di sbagliato.
  const url = (p: string) => new URL(p, import.meta.url);
  const lib = readFileSync(url("../src/lib/server/assegna-piano.ts"), "utf8");
  const rotta = readFileSync(url("../src/app/api/[[...route]]/admin-piani.ts"), "utf8");
  const mount = readFileSync(url("../src/app/api/[[...route]]/route.ts"), "utf8");
  const cella = readFileSync(url("../src/app/admin/admin-piano-cell.tsx"), "utf8");

  assert.ok(
    /\.insert\(\s*pianiAssegnati\s*\)/.test(lib),
    "nessuna scrittura su `pianiAssegnati`: la tabella è di nuovo di sola lettura",
  );
  assert.ok(rotta.includes("assegnaPiano"), "la rotta non chiama la scrittura");
  assert.ok(rotta.includes("allowAdminSuper"), "la rotta non è riservata al superuser");
  assert.ok(
    mount.includes('.route("/admin/piani"'),
    "la rotta esiste ma non è montata: nessuno può chiamarla",
  );
  assert.ok(
    cella.includes("obbligatorio"),
    "il pannello non chiede più il motivo: il registro diventa illeggibile",
  );
});
