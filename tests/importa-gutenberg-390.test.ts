import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { traduciGutenberg } from "../src/lib/server/importa-gutenberg";

// ─────────────────────────────────────────────────────────────────────────────
// 390 — IL TRADUTTORE GUTENBERG → FABRIC, puro (idioma 255/291 esteso).
//
// I blocchi parse_blocks di WordPress diventano oggetti del foglio: il testo
// sopravvive, le immagini rispettano la legge https, i contenitori non
// divorano i figli, ciò che non mappa si salta e si dice.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = JSON.parse(
  readFileSync(path.join(QUI, "fixtures", "gutenberg", "post-base.json"), "utf8"),
);

describe("390: la fixture Gutenberg si traduce", () => {
  const r = traduciGutenberg(FIXTURE, { larghezza: 1080 });
  const foglio = JSON.parse(r.json) as {
    objects: Array<{ type: string; text?: string; src?: string; fill?: string; name?: string }>;
  };

  test("il testo di heading e paragraph sopravvive, spogliato da tag ed entità", () => {
    assert.ok(foglio.objects.some((o) => o.text === "Il mercato del sabato"));
    assert.ok(
      foglio.objects.some((o) => o.text === 'Ogni sabato, dalle 8 alle 13, il "piazzale" diventa un mercato.'),
      "le entità HTML si decodificano",
    );
  });

  test("i figli di «columns» non si divorano: si impilano a larghezza piena, e si dice", () => {
    assert.ok(foglio.objects.some((o) => o.text === "Frutta e verdura"));
    assert.ok(foglio.objects.some((o) => o.text === "Formaggi e miele"));
    assert.ok(r.avvisi.some((a) => a.includes("columns") && a.includes("larghezza piena")));
  });

  test("l'immagine https esce dall'HTML del blocco e resta tale", () => {
    const immagine = foglio.objects.find((o) => o.type === "image");
    assert.equal(immagine?.src, "https://esempio.invalid/mercato.jpg");
  });

  test("il bottone è fondo + scritta, come dalla 255", () => {
    const fondo = foglio.objects.find((o) => o.name === "bottone");
    assert.equal(fondo?.fill, "#2563eb", "il colore esadecimale di style.color passa");
    assert.ok(foglio.objects.some((o) => o.text === "Vieni a trovarci"));
  });

  test("la citazione arriva come testo", () => {
    assert.ok(foglio.objects.some((o) => o.text?.includes("la città che si incontra")));
  });

  test("il blocco sconosciuto si salta e si dice", () => {
    assert.ok(r.avvisi.some((a) => a.includes("acf/sondaggio-mercato")));
  });

  test("l'altezza si calcola dall'impilamento", () => {
    assert.ok(r.height >= 50 && r.height <= 8000);
  });
});

describe("390: ciò che non mappa non si immagina", () => {
  test("immagine http → segnaposto; lista → righe con il punto; separatore e spazio", () => {
    const r = traduciGutenberg(
      [
        { blockName: "core/image", attrs: {}, innerHTML: '<img src="http://insicuro/x.png">', innerBlocks: [], innerContent: [] },
        { blockName: "core/list", attrs: {}, innerHTML: "", innerBlocks: [
          { blockName: "core/list-item", attrs: {}, innerHTML: "<li>Mele</li>", innerBlocks: [], innerContent: [] },
          { blockName: "core/list-item", attrs: {}, innerHTML: "<li>Pere</li>", innerBlocks: [], innerContent: [] },
        ], innerContent: [] },
        { blockName: "core/spacer", attrs: { height: 120 }, innerHTML: "", innerBlocks: [], innerContent: [] },
        { blockName: "core/separator", attrs: {}, innerHTML: "<hr>", innerBlocks: [], innerContent: [] },
      ],
      { larghezza: 1080 },
    );
    const foglio = JSON.parse(r.json) as {
      objects: Array<{ type: string; name?: string; text?: string; height?: number; fill?: string }>;
    };
    assert.ok(foglio.objects.every((o) => o.type !== "image"), "nessuno src non https");
    assert.ok(foglio.objects.some((o) => o.name === "segnaposto-immagine"));
    assert.ok(foglio.objects.some((o) => o.text === "• Mele\n• Pere"), "l'elenco diventa righe");
    assert.ok(foglio.objects.some((o) => o.name === "spazio" && o.height === 120));
    assert.ok(foglio.objects.some((o) => o.name === "separatore"));
  });

  test("i colori di palette (slug WordPress) non diventano colori inventati", () => {
    const r = traduciGutenberg(
      [{ blockName: "core/paragraph", attrs: { content: "testo", backgroundColor: "vivid-red", textColor: "pale-cyan" }, innerHTML: "", innerBlocks: [], innerContent: [] }],
      { larghezza: 1080 },
    );
    const foglio = JSON.parse(r.json) as { objects: Array<{ fill?: string }> };
    const paragrafo = foglio.objects[0]!;
    assert.equal(paragrafo.fill, "#111111", "senza esadecimale resta il colore nostro");
  });

  test("l'HTML libero non muore: il testo che contiene si salva", () => {
    const r = traduciGutenberg(
      [{ blockName: null, attrs: {}, innerHTML: "<p>testo <b>classico</b></p>", innerBlocks: [], innerContent: ["<p>testo <b>classico</b></p>"] }],
      { larghezza: 1080 },
    );
    const foglio = JSON.parse(r.json) as { objects: Array<{ text?: string }> };
    assert.equal(foglio.objects[0]?.text, "testo classico");
  });
});

describe("390: i rifiuti e le misure", () => {
  test("senza blocchi non passa: il motivo lo dice", () => {
    assert.throws(() => traduciGutenberg([], { larghezza: 1080 }), /non ha una lista di blocchi/);
    assert.throws(() => traduciGutenberg({ content: [] }, { larghezza: 1080 }), /non ha una lista di blocchi/);
    assert.throws(() => traduciGutenberg(null, { larghezza: 1080 }), /non ha una lista di blocchi/);
  });

  test("la forma { blocks: [...] } di WordPress REST si accetta pure", () => {
    const r = traduciGutenberg(
      { blocks: [{ blockName: "core/paragraph", attrs: { content: "cioà" }, innerHTML: "", innerBlocks: [], innerContent: [] }] },
      { larghezza: 1080 },
    );
    assert.ok(r.height >= 50);
  });

  test("un post di soli blocchi non traducibili è un rifiuto onesto, non un foglio vuoto", () => {
    assert.throws(
      () => traduciGutenberg(
        [{ blockName: "acf/qualcosa", attrs: {}, innerHTML: "", innerBlocks: [], innerContent: [] }],
        { larghezza: 1080 },
      ),
      /nessun blocco traducibile/,
    );
  });
});
