import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { parseOpenHolidaysSubdivisions } from "../src/features/planner/planner-calendar";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("123: l'elenco delle suddivisioni arriva coi nomi nella lingua chiesta", () => {
  const elenco = parseOpenHolidaysSubdivisions(
    [
      {
        code: "IT-25",
        shortName: "Toscana",
        name: [
          { language: "IT", text: "Toscana" },
          { language: "EN", text: "Tuscany" },
        ],
      },
      {
        code: "IT-52",
        shortName: "Toscana",
        name: [{ language: "EN", text: "Tuscany" }],
      },
    ],
    "it-IT",
  );
  assert.equal(elenco.length, 2);
  assert.equal(elenco[0]!.code, "IT-25");
  assert.equal(elenco[0]!.name, "Toscana");
  // senza la lingua chiesta, il nome inglese; senza niente, il corto
  assert.equal(elenco[1]!.name, "Tuscany");
});

test("123: codici sporiti fuori, elenco senza nomi fuori, cap a 200", () => {
  const sporco = [
    { code: "sbagliato", name: [{ language: "IT", text: "x" }] },
    { code: "IT-25", name: [] , shortName: "" }, // niente nomi: non serve
    { code: "IT-25", name: [{ language: "IT", text: "Toscana" }] }, // doppione
    "non-un-oggetto",
    ...Array.from({ length: 250 }, (_, i) => ({
      code: `IT-${String(i).padStart(2, "0")}`,
      shortName: `Regione ${i}`,
    })),
  ];
  const elenco = parseOpenHolidaysSubdivisions(sporco, "it");
  // il cap taglia l'array a 200 PRIMA dei filtri: restano 196 generate
  // valide + l'esplicita IT-25 = 197; il duplicato IT-25 fra le generate ne
  // toglie una: 195. Il cap comanda, la spazzatura no
  assert.equal(elenco.length, 195);
  assert.ok(elenco.every((s) => /^[A-Z]{2}-[A-Z0-9-]{1,20}$/.test(s.code)));
});

test("123: il selettore della UI è VIVO e la rotta esiste", () => {
  const ui = leggi("src/features/planner/planner-calendar-settings.tsx");
  assert.match(ui, /fetchPlannerSubdivisions/);
  // VOCE 123: l'etichetta vive nel dizionario (non più un ternario it/en);
  // la guardia controlla la chiave usata e il testo italiano nel dizionario it.
  assert.match(ui, /planner\.calendario\.tuttoIlPaese/);
  const dizionarioIt = leggi("src/lib/i18n/it.ts");
  assert.match(dizionarioIt, /Tutto il paese \(solo nazionali\)/);
  // non c'è più lo stub spento
  assert.doesNotMatch(ui, /Non ancora disponibile nel selettore/);
  assert.match(ui, /subdivisions\.map\(/);

  const rotta = leggi("src/app/api/[[...route]]/planner-calendar.ts");
  assert.match(rotta, /\/subdivisions/);
  assert.match(rotta, /Subdivisions/);
  assert.match(rotta, /parseOpenHolidaysSubdivisions/);
});
