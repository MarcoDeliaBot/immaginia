import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const sorgente = readFileSync(
  "src/features/editor/components/shape-sidebar.tsx",
  "utf8",
);

describe("libreria creativa: il valore esistente non resta nascosto", () => {
  it("offre il collage dalla home Elementi e apre il pannello completo", () => {
    const inizio = sorgente.indexOf('data-testid="cat-card-collage"');
    const fine = sorgente.indexOf('data-testid="cat-card-qr"', inizio);
    assert.ok(inizio > 0);
    assert.ok(fine > inizio);

    const card = sorgente.slice(inizio, fine);
    assert.ok(card.includes('onChangeActiveTool("frames")'));
    assert.ok(card.includes('t("collage.title")'));
    assert.ok(card.includes("LayoutGrid"));
  });

  it("dichiara la dimensione delle famiglie senza duplicare i cataloghi", () => {
    assert.ok(sorgente.includes('count: "12k+"'));
    assert.ok(sorgente.includes("count: String(STICKERS.length)"));
    assert.ok(sorgente.includes("count: String(FRAME_CATALOG.length)"));
    assert.ok(sorgente.includes('count: "3"'));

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
