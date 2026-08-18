import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// CABLAGGIO DEGLI EFFETTI, sul codice vero (voce 95). La logica off-thread vive
// in un modulo DIFFERITO (`effetto-preset`), raggiunto da `use-editor` con
// import(); il contratto si verifica DENTRO `applicaEffettoPreset`, e `use-editor`
// deve solo DELEGARE (ritornando la Promise), senza logica ne' applyFilters.
// ─────────────────────────────────────────────────────────────────────────────

const leggiRaw = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");
const leggi = (f: string) => senzaCommenti(leggiRaw(f));
const corpo = (src: string, da: string, a: string | null) => {
  const i = src.indexOf(da);
  if (i < 0) return "";
  const j = a === null ? -1 : src.indexOf(a, i + da.length);
  return src.slice(i, j < 0 ? undefined : j);
};

const IMPORT_DINAMICO = /await import\(\s*"@\/features\/editor\/utils\/filtri-fuori-thread"\s*\)/;
const soddisfaContratto = (b: string): boolean =>
  /async/.test(b) &&
  IMPORT_DINAMICO.test(b) &&
  /return applicaFiltriFuoriThread\(|esito = await applicaFiltriFuoriThread\(/.test(b) &&
  /getActiveObjects\(\)[\s\S]*?type === "image"/.test(b) &&
  /getActiveObject\(\)/.test(b) &&
  /costruisciCatenaFiltri\(/.test(b) &&
  /save\(\)/.test(b) &&
  !/applyFilters\(/.test(b);

// il blocco VERO del runner: la funzione `applicaEffettoPreset` (modulo differito).
const bloccoRunner = () => corpo(leggi("src/features/editor/utils/effetto-preset.ts"), "export const applicaEffettoPreset", null);

describe("filtri-cablaggio: runner nel modulo differito, use-editor delega", () => {
  it("1. la UI (filter-sidebar) AWAIT editor?.changeImageFilter, senza reimplementare stati/pixel", () => {
    const c = corpo(leggi("src/features/editor/components/filter-sidebar.tsx"), "const applicaEffetto", "return (");
    assert.ok(/await editor\?\.changeImageFilter\(/.test(c));
    for (const v of ["corsaSincronaVisibile", "avviaElaborazioneBloccante", "cediUnFrame", "completaElaborazione", "erroreElaborazione", "applyFilters", "applicaFiltriFuoriThread"]) {
      assert.ok(!c.includes(v), `la UI non deve contenere ${v}`);
    }
  });

  it("2. applicaEffettoPreset (modulo DIFFERITO) soddisfa il contratto off-thread", () => {
    const b = bloccoRunner();
    assert.ok(b.length > 0, "trovo applicaEffettoPreset");
    assert.ok(/async/.test(b), "async");
    assert.ok(IMPORT_DINAMICO.test(b), "import() dinamico ESATTO del runner");
    // ⚠️ Dal 18/8 il runner gira DENTRO l'imbuto del confronto (voce 114):
    // il suo esito esce dalla chiusura e la funzione torna quello. La riga
    // letterale e' cambiata, la promessa che sale no.
    assert.ok(
      /return applicaFiltriFuoriThread\(|esito = await applicaFiltriFuoriThread\(/.test(b),
      "RITORNA l'esito del runner (Promise<EsitoFiltro>), anche dentro l'imbuto del confronto",
    );
    if (/esito = await applicaFiltriFuoriThread\(/.test(b)) {
      assert.ok(/return esito;/.test(b), "l'esito catturato dal confronto risale al chiamante");
    }
    assert.ok(/getActiveObjects\(\)[\s\S]*?type === "image"/.test(b), "immagini selezionate");
    assert.ok(/getActiveObject\(\)/.test(b), "ancora attiva");
    assert.ok(/costruisciCatenaFiltri\(/.test(b), "builder prepare-only");
    assert.ok(!/applyFilters\(/.test(b), "niente pixel sul thread");
    assert.ok(/save\(\)/.test(b), "salvataggio al runner");
    assert.ok(soddisfaContratto(b), "contratto completo");
  });

  it("2-thin. use-editor.changeImageFilter DELEGA (import() effetto-preset, ritorna, niente logica/pixel)", () => {
    const src = leggi("src/features/editor/hooks/use-editor.ts");
    const b = corpo(src, "changeImageFilter:", "changeImageAdjust:");
    assert.ok(b.length > 0);
    assert.ok(/import\(\s*"@\/features\/editor\/utils\/effetto-preset"\s*\)\s*\.then\(/.test(b), "import() dinamico di effetto-preset");
    assert.ok(/m\.applicaEffettoPreset\(canvas, save, value\)/.test(b), "delega ad applicaEffettoPreset");
    assert.ok(!/applyFilters\(/.test(b), "niente applyFilters nel blocco");
    assert.ok(!/applicaFiltriFuoriThread\(/.test(b), "il runner non si chiama qui: si delega");
  });

  it("2b. GLOBALE: effetto-preset raggiunge il runner SOLO con import() (nessun import statico)", () => {
    const src = leggi("src/features/editor/utils/effetto-preset.ts");
    const statici = [...src.matchAll(/^import\s+(?!type\b)[^\n]*filtri-fuori-thread[^\n]*$/gm)];
    assert.equal(statici.length, 0, "nessun import STATICO del runner");
    assert.ok(IMPORT_DINAMICO.test(src));
  });

  it("2c. MUTAZIONE: runner FUORI dalla funzione non soddisfa il contratto del blocco", () => {
    const finto = senzaCommenti(`
export const applicaEffettoPreset = async (canvas, save, value) => {
  const immagini = canvas.getActiveObjects().forEach((o) => { o.filterName = value; rebuildImageFilters(o); });
  canvas.renderAll();
};
export const altrove = async () => {
  const { applicaFiltriFuoriThread } = await import("@/features/editor/utils/filtri-fuori-thread");
  const ancora = canvas.getActiveObject();
  const immagini = canvas.getActiveObjects().filter((o) => o.type === "image");
  costruisciCatenaFiltri(immagini[0]);
  return applicaFiltriFuoriThread({ salva: () => save() });
};
`);
    const b = corpo(finto, "export const applicaEffettoPreset", "export const altrove");
    assert.ok(!soddisfaContratto(b), "un runner spostato FUORI dalla funzione NON deve passare");
    assert.ok(soddisfaContratto(finto), "sul file intero l'inganno passerebbe: ecco perche' si guarda la funzione");
  });

  it("2d. MUTAZIONE: import + chiamata SENZA return NON soddisfa (sarebbe Promise<void>)", () => {
    const finto = senzaCommenti(`
export const applicaEffettoPreset = async (canvas, save, value) => {
  const ancora = canvas.getActiveObject();
  const immagini = canvas.getActiveObjects().filter((o) => o.type === "image");
  const { applicaFiltriFuoriThread } = await import("@/features/editor/utils/filtri-fuori-thread");
  applicaFiltriFuoriThread({ salva: () => save() });
  costruisciCatenaFiltri(immagini[0]);
};
`);
    const b = corpo(finto, "export const applicaEffettoPreset", null);
    assert.ok(/applicaFiltriFuoriThread\(/.test(b), "chiama il runner");
    assert.ok(!/return applicaFiltriFuoriThread\(/.test(b), "ma non lo ritorna");
    assert.ok(!soddisfaContratto(b), "senza return il contratto FALLISCE");
  });

  it("3. costruisciCatenaFiltri NON applica i pixel; rebuildImageFilters (wrapper) si'", () => {
    const src = leggi("src/features/editor/utils/editor-object-helpers.ts");
    const prepare = corpo(src, "export const costruisciCatenaFiltri", "export const rebuildImageFilters");
    assert.ok(prepare.length > 0);
    assert.ok(!/applyFilters\(/.test(prepare), "prepare NON applica i pixel");
    assert.ok(/image\.filters = /.test(prepare), "prepare assegna la catena");
    const wrapper = corpo(src, "export const rebuildImageFilters", "\n};");
    assert.ok(/applyFilters\(/.test(wrapper), "il wrapper sincrono applica i pixel");
  });
});
