import assert from "node:assert/strict";
import test from "node:test";

import {
  applicaStile,
  autorizza,
  descriviLicenza,
  estraiPalette,
  estraStile,
  estraiSpaziature,
  remixa,
} from "../src/features/editor/utils/stile-remix";
import type { ProgettoLeggero } from "../src/features/editor/utils/stile-remix";

const progettoEsempio: ProgettoLeggero = {
  sfondo: "#FFF5F7",
  oggetti: [
    { tipo: "titolo", testo: "Festa!", fontFamily: "Playfair", fontSize: 64, fontWeight: 700, fill: "#D9333F" },
    { tipo: "corpo", testo: "sabato alle 18", fontFamily: "Inter", fontSize: 18, fill: "#4A3038" },
    { tipo: "corpo", testo: "porta un dolce", fontFamily: "Inter", fontSize: 18, fill: "#4A3038" },
    { tipo: "forma", fill: "#FF8FA3", x: 0, y: 500, altezza: 100 },
    { tipo: "immagine", fill: "#FF8FA3", raggio: 12, bordo: 0, filtro: "caldo", x: 0, y: 620, altezza: 200 },
  ],
};

test("149: l'estrazione è deterministica — stessa tela, stesso stile", () => {
  const a = estraStile(progettoEsempio, "anna", "compleanno");
  const b = estraStile(progettoEsempio, "anna", "compleanno");
  assert.deepEqual(a, b);
  // il colore più usato è davanti (#4A3038 appare due volte + #FF8FA3 due volte: pareggio, vince l'alfabeto)
  assert.equal(a.palette[0], "#4a3038");
  assert.equal(a.tipografia.titolo.famiglia, "Playfair");
  assert.equal(a.tipografia.corpo.famiglia, "Inter");
  assert.equal(a.trattamentoImmagini.filtro, "caldo");
});

test("149: i permessi nascono CHIUSI e un privato non si applica fuori", () => {
  const stile = estraStile(progettoEsempio, "anna", "compleanno");
  assert.equal(stile.permessi.condivisibile, false);
  assert.equal(stile.permessi.remixabile, false);
  assert.throws(
    () => applicaStile({ sfondo: "#FFFFFF", oggetti: [] }, stile, "bruno"),
    /non è condiviso/,
    "bruno non può usare lo stile privato di anna",
  );
  // ma l'autrice può sempre applicarlo a sé
  const proprio = applicaStile({ sfondo: "#FFFFFF", oggetti: [] }, stile, "anna");
  assert.ok(proprio.stileApplicato);
});

test("149: condividere e remixare sono permessi SEPARATI", () => {
  const base = estraStile(progettoEsempio, "anna", "compleanno");
  const soloCondiviso = autorizza(base, { condivisibile: true, remixabile: false });
  // bruno può applicarlo…
  const diBruno = applicaStile({ sfondo: "#FFFFFF", oggetti: [] }, soloCondiviso, "bruno");
  assert.ok(diBruno.stileApplicato);
  // …ma non può derivarne uno nuovo con il suo nome
  assert.throws(
    () => remixa(soloCondiviso, { palette: ["#000000"] }, "bruno", "stile-di-bruno"),
    /non è remixabile/,
  );
});

test("149: l'applicazione è deterministica e NON tocca il progetto di partenza", () => {
  const stile = autorizza(estraStile(progettoEsempio, "anna", "compleanno"), {
    condivisibile: true,
    remixabile: true,
  });
  const destinazione: ProgettoLeggero = {
    sfondo: "#FFFFFF",
    oggetti: [
      { tipo: "titolo", testo: "Cena", fontFamily: "Arial", fontSize: 30, fill: "#000000" },
      { tipo: "corpo", testo: "venerdì", fontFamily: "Arial", fontSize: 14, fill: "#111111" },
    ],
  };
  const prima = JSON.parse(JSON.stringify(destinazione));
  const a = applicaStile(destinazione, stile, "bruno");
  const b = applicaStile(destinazione, stile, "bruno");
  assert.deepEqual(a, b, "due applicazioni dello stesso stile danno lo stesso risultato");
  assert.deepEqual(destinazione, prima, "il progetto di arrivo resta com'era: se ne torna uno nuovo");
  assert.equal(a.oggetti[0]!.fontFamily, "Playfair");
  assert.equal(a.oggetti[0]!.fontSize, 64);
  assert.equal(a.oggetti[0]!.fill, "#4a3038");
  assert.equal(a.oggetti[1]!.fontFamily, "Inter");
});

test("149: il remix allunga la catena e l'attribuzione resta visibile", () => {
  const base = autorizza(estraStile(progettoEsempio, "anna", "compleanno"), {
    condivisibile: true,
    remixabile: true,
  });
  const derivato = remixa(base, { palette: ["#101010", "#F5F5F5"] }, "bruno", "notturno");
  assert.equal(derivato.provenienza.autore, "bruno");
  assert.equal(derivato.provenienza.catena.length, 2);
  assert.equal(derivato.provenienza.catena[0]!.autore, "anna");
  assert.equal(derivato.provenienza.catena[1]!.autore, "bruno");
  assert.deepEqual(derivato.palette, ["#101010", "#F5F5F5"]);
  assert.equal(derivato.tipografia.titolo.famiglia, "Playfair", "ciò che non cambia si eredita");
});

test("149: le spaziature si misurano dai vuoti, e senza posizioni non si inventano", () => {
  const misurate = estraiSpaziature([
    { y: 0, altezza: 100 },
    { y: 116, altezza: 50 },
    { y: 246, altezza: 50 },
  ]);
  assert.equal(misurate.unita, 16);
  assert.equal(misurate.ritmo, 5, "il vuoto grande (166→246) è 5 volte l'unità");
  const senzaPosizioni = estraiSpaziature([]);
  assert.deepEqual(senzaPosizioni, { unita: 16, ritmo: 2 });
});

test("149: la licenza si legge a parole, prima di cliccare", () => {
  const base = estraStile(progettoEsempio, "anna", "compleanno");
  assert.match(descriviLicenza(base), /privato/);
  const derivato = remixa(
    autorizza(base, { condivisibile: true, remixabile: true }),
    {},
    "bruno",
    "notturno",
  );
  assert.match(descriviLicenza(derivato), /remixabile/);
});
