import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// I CATALOGHI GRANDI ESCONO DAL CHUNK CONDIVISO DEI TIPI (peso editor).
//
// `editor/types.ts` è importato in modo EAGER da `use-editor` (parser, chiavi di
// serializzazione, default sincroni): tutto ciò che vive lì finisce nel chunk
// contato "editor-open" (8139). Fin qui portava con sé tre cataloghi a runtime
// — `fonts`, `filters`, `colors` — e `import * as material from "material-colors"`,
// il cui OGGETTO INTERO (tutte le sfumature, non le 18 usate) veniva impacchettato
// in un chunk contato (5889). Ma quei cataloghi servono SOLO a pannelli dedicati:
//  · fonts   → font-sidebar.tsx    (caricata con import() differito)
//  · filters → filter-sidebar.tsx  (idem)
//  · colors  → color-picker.tsx
// e `JSON_KEYS` serve a use-editor/pages/history/clipboard/serializzazione.
//
// Questa prova è STRUTTURALE (ispeziona il sorgente, non il browser) e fissa il
// confine vero: i tipi restano magri, i cataloghi vivono in moduli stretti che i
// loro pannelli importano DIRETTAMENTE (non via `editor/types` né un barrel), la
// palette material è risolta in letterali (nessuna dipendenza material-colors),
// e i valori/ordine sono preservati esattamente. La riduzione in byte del chunk
// contato la misura il budget-gate; qui si blinda la STRUTTURA che la rende vera.
// ─────────────────────────────────────────────────────────────────────────────

const read = (p: string) => readFileSync(p, "utf8");
const TYPES = "src/features/editor/types.ts";

// I 18 valori material.<x>["500"] risolti in letterali, + "transparent".
const COLORS_ATTESI = [
  "#f44336", "#e91e63", "#9c27b0", "#673ab7", "#3f51b5", "#2196f3",
  "#03a9f4", "#00bcd4", "#009688", "#4caf50", "#8bc34a", "#cddc39",
  "#ffeb3b", "#ffc107", "#ff9800", "#ff5722", "#795548", "#607d8b",
  "transparent",
];

const FILTERS_ATTESI = [
  "none", "polaroid", "sepia", "kodachrome", "contrast", "brightness",
  "greyscale", "brownie", "vintage", "technicolor", "pixelate", "invert",
  "blur", "sharpen", "emboss", "removecolor", "blacknwhite", "vibrance",
  "blendcolor", "huerotate", "resize", "saturation", "gamma",
  "duotone-viola", "duotone-fucsia", "duotone-oro",
  // voce 112-t1 (LETTERA-407): «Ritratto morbido» — blur leggero + calore
  "ritratto-morbido",
];

// ── 1) [struttura] types.ts non porta più material-colors né i cataloghi ─────
test("[struttura] editor/types.ts non importa material-colors e non definisce i cataloghi", () => {
  const t = read(TYPES);
  assert.doesNotMatch(t, /from\s*"material-colors"/, "nessun import runtime di material-colors nei tipi");
  assert.doesNotMatch(t, /^export const fonts\s*=/m, "il catalogo fonts non deve stare nei tipi");
  assert.doesNotMatch(t, /^export const filters\s*=/m, "il catalogo filters non deve stare nei tipi");
  assert.doesNotMatch(t, /^export const colors\s*=/m, "il catalogo colors non deve stare nei tipi");
  assert.doesNotMatch(t, /^export const JSON_KEYS\s*=/m, "JSON_KEYS non deve stare nei tipi");
});

// ── 2) [struttura+valori] i moduli stretti esistono, puri, con i valori esatti ─
test("[struttura] JSON_KEYS vive in un modulo puro di sole chiavi", async () => {
  const src = read("src/features/editor/serialization-keys.ts");
  assert.doesNotMatch(src, /from\s*"material-colors"/);
  assert.doesNotMatch(src, /from\s*"fabric"/, "il modulo chiavi deve restare puro (niente fabric)");
  const mod = await import("../src/features/editor/serialization-keys");
  assert.ok(Array.isArray(mod.JSON_KEYS), "JSON_KEYS deve essere un array");
  // 57 dal 17/8 (voce 139): `chartOptions` — assi, legenda, etichette, titoli e
  // colori di un grafico. Senza, un grafico riaperto tornerebbe alla vista
  // predefinita e nessun errore lo direbbe.
  // 59 dal 24/8 (voce 187): `framePlaceholder` — il segnaposto rigenera al
  // resize anche dopo la riapertura del progetto.
  // 60 dal 25/8 (voce 154): `tabella` — il MODELLO della tabella (colonne,
  // righe, celle, unioni). I rettangoli e i testi li serializza Fabric da
  // solo; senza questa chiave la tabella riaperta si VEDE uguale ma smette
  // di essere un dato: al primo undo il modello spariva in silenzio
  // (misurato su e2e/test-tabelle.mjs il 25/8, commit 60f036af).
  // 58 dal 20/8 (voce 189): `textWidthBeforeShape` — la larghezza del riquadro
  // prima che la forma del testo lo allargasse. Senza, togliendo la forma dopo
  // un salvataggio il riquadro resterebbe largo per sempre, e la scritta non
  // tornerebbe mai sulle sue righe.
  // 61 dal 4/9 (voce 293, incarico 114): `immaginiaPro` — la bandierina dei
  // contenuti nati da un template Pro (tranche 0): senza, un oggetto Pro
  // riaperto perde il vincolo e un free lo muove (misura della lettera 114).
  // ⚠️ Questo numero è una TRAPPOLA VOLUTA: aggiungere una chiave deve
  // costringere qualcuno a scrivere perché. Alzarlo senza la riga di sopra
  // sarebbe zittire il controllo invece di rispondergli.
  // 64 dal 12/9 (incarico 239): `catalogId` porta il marchio del catalogo
  // sulle forme — il francobollo dentellato se lo rilegge a fine gesto per
  // ricomporsi. 63 dal 6/9: `campaignBinding` conserva il legame con le righe
  // del CSV;
  // `workflowData` conserva ipotesi/ID delle varianti e provenienza delle foto.
  assert.equal(mod.JSON_KEYS.length, 64, "conteggio chiavi di serializzazione inatteso");
  assert.ok(mod.JSON_KEYS.includes("campaignBinding"));
  assert.ok(mod.JSON_KEYS.includes("workflowData"));
  assert.equal(new Set(mod.JSON_KEYS).size, mod.JSON_KEYS.length, "chiavi duplicate");
  for (const k of ["objectId", "adjust", "textShape", "textTexture", "textMesh", "barcodeConfig", "diagramShape", "baseFontSize", "fitFontSize", "isWatermark", "watermarkKind", "chartOptions", "tabella"]) {
    assert.ok(mod.JSON_KEYS.includes(k), `manca la chiave ${k}`);
  }
});

test("[struttura] colors vive in un modulo stretto con palette in letterali (niente material-colors)", async () => {
  const src = read("src/features/editor/catalogs/colors.ts");
  // colors.ts e un modulo literal PURO: non ha alcun import, quindi non puo
  // dipendere da material-colors (il cui namespace prima viveva nei tipi ed
  // era contato). Il nome material-colors puo comparire solo nel commento
  // storico del modulo, non in un import a runtime.
  const haImport = src.split(String.fromCharCode(10)).some((l) => l.trim().startsWith("import"));
  assert.equal(haImport, false, "il modulo colors deve restare un literal puro, senza import");
  const mod = await import("../src/features/editor/catalogs/colors");
  assert.deepEqual(mod.colors, COLORS_ATTESI, "valori/ordine colori non preservati");
});

test("[struttura+valori] filters vive in un modulo stretto, valori e ordine esatti", async () => {
  const mod = await import("../src/features/editor/catalogs/filters");
  assert.deepEqual(mod.filters, FILTERS_ATTESI, "valori/ordine filtri non preservati");
});

test("[struttura+valori] fonts vive in un modulo stretto, valori preservati", async () => {
  const mod = await import("../src/features/editor/catalogs/fonts");
  assert.ok(Array.isArray(mod.fonts));
  // voce 37, tranche 2: 312 famiglie curate; lettera 451: +3 Noto Sans CJK
  // (JP/KR/SC, categoria «mondo») = 315
  assert.equal(mod.fonts.length, 315, "conteggio famiglie font inatteso");
  assert.equal(new Set(mod.fonts).size, mod.fonts.length, "font duplicati");
  assert.equal(mod.fonts[0], "Arial", "primo font non preservato (ordine)");
  for (const f of ["Space Grotesk", "Fraunces", "Bebas Neue", "Lucida Console"]) {
    assert.ok(mod.fonts.includes(f), `manca il font ${f}`);
  }
});

// ── 3) [struttura] i pannelli importano i cataloghi dai moduli stretti ───────
test("[struttura] font-sidebar importa fonts dal modulo stretto, non da editor/types", () => {
  const s = read("src/features/editor/components/font-sidebar.tsx");
  assert.match(s, /\{[^}]*\bfonts\b[^}]*\}\s*from\s*"@\/features\/editor\/catalogs\/fonts"/, "font-sidebar deve importare fonts dal catalogo stretto");
  assert.doesNotMatch(s, /\{[^}]*\bfonts\b[^}]*\}\s*from\s*"@\/features\/editor\/types"/, "font-sidebar non deve prendere fonts dai tipi");
});

test("[struttura] filter-sidebar importa filters dal modulo stretto, non da editor/types", () => {
  const s = read("src/features/editor/components/filter-sidebar.tsx");
  assert.match(s, /\{[^}]*\bfilters\b[^}]*\}\s*from\s*"@\/features\/editor\/catalogs\/filters"/);
  assert.doesNotMatch(s, /\{[^}]*\bfilters\b[^}]*\}\s*from\s*"@\/features\/editor\/types"/);
});

test("[struttura] color-picker importa colors dal modulo stretto, non da editor/types", () => {
  const s = read("src/features/editor/components/color-picker.tsx");
  assert.match(s, /\{[^}]*\bcolors\b[^}]*\}\s*from\s*"@\/features\/editor\/catalogs\/colors"/);
  assert.doesNotMatch(s, /\{[^}]*\bcolors\b[^}]*\}\s*from\s*"@\/features\/editor\/types"/);
});

// ── 4) [struttura] i consumatori di serializzazione prendono JSON_KEYS dal modulo puro
const CONSUMATORI_JSON_KEYS = [
  "src/features/editor/hooks/use-editor.ts",
  "src/features/editor/hooks/use-clipboard.ts",
  "src/features/editor/hooks/use-load-state.ts",
  "src/features/editor/hooks/use-history.ts",
  "src/features/editor/utils/editor-palette.ts",
  "src/features/editor/utils/project-envelope.ts",
  "src/features/editor/utils/pages.ts",
  "src/features/editor/utils/editor-pdf-export.ts",
  "src/features/editor/utils/editor-bulk.ts",
  "src/features/editor/utils/editor-exporters.ts",
  "src/features/editor/utils/editor-shape-factories.ts",
  "src/features/editor/utils/editor-commands.ts",
];

for (const f of CONSUMATORI_JSON_KEYS) {
  test(`[struttura] ${f} importa JSON_KEYS dal modulo puro, non da editor/types`, () => {
    const s = read(f);
    assert.match(s, /\{[^}]*\bJSON_KEYS\b[^}]*\}\s*from\s*"@\/features\/editor\/serialization-keys"/, "JSON_KEYS deve venire dal modulo puro");
    assert.doesNotMatch(s, /\{[^}]*\bJSON_KEYS\b[^}]*\}\s*from\s*"@\/features\/editor\/types"/, "JSON_KEYS non deve venire dai tipi (ricrea il chunk condiviso)");
  });
}
