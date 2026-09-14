import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { filtraPerFonte, righeDa, type RigaImport } from "../src/app/admin/import-licenze/vista";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 296-r (LETTERA 395): LA LISTA ADMIN DELLE IMPORT CON LICENZA.
//
// Il sorvegliante (291) scrive licenza, fonte e URL: la console li mostra a
// chi governa, col filtro per fonte. Qui si provano il filtro (puro), la
// normalizzazione delle righe, e le guardie della pagina (sorgente).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

const riga = (nome: string, spdx: string, fonte: string): RigaImport => ({
  chiave: nome,
  nome,
  spdx,
  fonte,
  url: `https://esempio.invalid/${nome}`,
  email: "",
  updatedAt: "2026-09-14",
});

const RIGHE = [
  riga("Cartello mercato", "MIT", "yft-design di prova"),
  riga("Poster elemento", "CC0-1.0", "export elementor di prova"),
  riga("Mercato del sabato", "CC-BY-4.0", "post gutenberg di prova"),
];

describe("395: il filtro per fonte", () => {
  test("cerca per sottostringa, senza distinzione di maiuscole", () => {
    const v = filtraPerFonte(RIGHE, "YFT");
    assert.equal(v.length, 1);
    assert.equal(v[0]?.spdx, "MIT");
    assert.equal(filtraPerFonte(RIGHE, "elementor").length, 1);
  });

  test("fonte vuota: tutte le righe, nell'ordine", () => {
    assert.deepEqual(filtraPerFonte(RIGHE, "").length, 3);
    assert.deepEqual(filtraPerFonte(RIGHE, "   ").map((r) => r.nome), RIGHE.map((r) => r.nome));
  });

  test("nessuna corrispondenza: elenco vuoto, non un errore", () => {
    assert.deepEqual(filtraPerFonte(RIGHE, "canva"), []);
  });
});

describe("395: le righe del database si normalizzano", () => {
  test("il jsonb della licenza diventa spdx/fonte/url a testo", () => {
    const [r] = righeDa([
      {
        chiave: "p1", nome: "Cartello", spdx: "MIT", fonte: "yft-design",
        url: "https://esempio.invalid/a.yft", email: "a@b.it", updatedAt: "2026-09-14 10:00",
      },
    ]);
    assert.equal(r?.spdx, "MIT");
    assert.equal(r?.fonte, "yft-design");
    assert.equal(r?.url, "https://esempio.invalid/a.yft");
  });

  test("i campi mancanti non esplodono: stringa vuota", () => {
    const [r] = righeDa([{ chiave: "p2", nome: "senza licenza visibile" }]);
    assert.equal(r?.spdx, "");
    assert.equal(r?.url, "");
  });
});

describe("395: la pagina è sorvegliata e legge solo le import con licenza", () => {
  const sorgente = readFileSync(
    path.join(RADICE, "src", "app", "admin", "import-licenze", "page.tsx"),
    "utf8",
  );

  test("la guardia dei ruoli è quella della console", () => {
    assert.ok(sorgente.includes('new Set(["admin", "superuser"])'));
    assert.ok(sorgente.includes("protectServer"));
  });

  test("la query legge solo i template CON licenza dichiarata", () => {
    assert.match(sorgente, /"isTemplate" = true AND p\."licenza" IS NOT NULL/);
    // licenza, fonte e url escono dal jsonb della licenza
    for (const campo of ["spdx", "fonte", "url"]) {
      assert.ok(sorgente.includes(`p."licenza"->>'${campo}'`), campo);
    }
  });

  test("sola lettura: la pagina non scrive niente", () => {
    assert.ok(!sorgente.includes("INSERT INTO") && !sorgente.includes("UPDATE "));
  });
});

describe("395: la preview /dev monta la STESSA vista", () => {
  const preview = readFileSync(
    path.join(RADICE, "src", "app", "dev", "import-licenze-preview", "page.tsx"),
    "utf8",
  );
  test("la preview importa la vista del pannello admin, non una copia", () => {
    assert.ok(
      preview.includes('from "@/app/admin/import-licenze/vista"'),
      "la vista è quella vera",
    );
  });
});
