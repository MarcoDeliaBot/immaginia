import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const sorgente = readFileSync(
  "src/features/editor/components/shape-sidebar.tsx",
  "utf8",
);
const dato = readFileSync(
  "src/features/editor/data/ordine-elementi.ts",
  "utf8",
);

describe("libreria creativa: il valore esistente non resta nascosto", () => {
  it("offre il collage dalla home Elementi e apre il pannello completo", () => {
    // Voce 299 (incarico 202): la home è a righe — la voce «collage» sta nel
    // DATO (ordine-elementi.ts) e il gesto sta nella riga del pannello.
    const inizio = dato.indexOf('id: "collage"');
    const fine = dato.indexOf('id: "qr"', inizio);
    assert.ok(inizio > 0);
    assert.ok(fine > inizio);

    const voce = dato.slice(inizio, fine);
    assert.ok(voce.includes("cat-card-collage"));
    assert.ok(voce.includes("collage.title"));
    assert.ok(voce.includes('vediTutto: "frames"'));

    // la riga del pannello apre lo strumento vero, con la vista giusta
    assert.ok(sorgente.includes('voce.id === "collage"'));
    assert.ok(sorgente.includes('__corniciVista = "collage"'));
    assert.ok(sorgente.includes("LayoutGrid"));
  });

  it("dichiara la dimensione delle famiglie senza duplicare i cataloghi", () => {
    // Voce 299: le righe non ripetono i numeri a mano — le anteprime della
    // striscia cornici dichiarano la dimensione col catalogo, senza duplicarlo.
    assert.ok(sorgente.includes('count: "12k+"'));
    assert.ok(sorgente.includes("count: String(STICKERS.length)"));
    assert.ok(sorgente.includes("FRAME_CATALOG.slice(0, 6)"));
    assert.ok(sorgente.includes('count: "9"'));

    // Le tre librerie restano differite: la nuova presentazione non deve
    // trascinare dodicimila icone nel primo pacchetto dell'editor.
    assert.ok(sorgente.includes('import("react-icons/tb")'));
    assert.ok(sorgente.includes('import("react-icons/bs")'));
    assert.ok(sorgente.includes('import("react-icons/md")'));
  });

  it("non sostituisce il motore: il pannello conserva collage e riempimento", () => {
    const frame = readFileSync(
      "src/features/editor/components/frame-sidebar.tsx",
      "utf8",
    );
    assert.ok(frame.includes('data-testid="collage-section"'));
    assert.ok(frame.includes("COLLAGE_LAYOUTS"));
    assert.ok(frame.includes("fillEmptyFrames"));
  });
});
