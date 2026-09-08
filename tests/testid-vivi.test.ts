// ─────────────────────────────────────────────────────────────────────────────
// LA GUARDIA DEI TESTID VIVI (incarico 47, parte C — le prove che mentono).
//
// Una prova che cerca [data-testid="x"] e trova il vuoto non protegge niente:
// insegna a ignorare il rosso. Questa guardia, girando coi cancelli:
//   1. estrae ogni testid CERCATO dalle prove (e2e/*.mjs, tests/*.test.ts);
//   2. lo risolve contro src/: definizione statica, prefisso dinamico
//      (`p-${…}`), letterale nel testo, o la regola del manifest dei plugin
//      (i pannelli prendono `sidebar-${id}` da editor-plugin-manifest.ts);
//   3. se un testid cercato non esiste da nessuna parte → ROSSO, col nome
//      della prova e del testid.
//
// L'ELENCO CONSENSITO (TESTID_CONSENSITI) è la lista delle coppie
// (prova, testid) che cercano il vuoto DI PROPOSITO o in modo non
// verificabile staticamente, ognuna con la sua ragione:
//   · assert-assenza: la prova pretende che l'elemento NON ci sia (voce 274
//     ha tolto il bottone; la prova lo sorveglia perché non torni);
//   · costruito-in-prova: il testid è assemblato a runtime da valori concreti
//     presenti nel file stesso (il placeholder `${…}` non è un testid);
//   · condizionale: la prova verifica la presenza prima di usare il selettore.
// Se una voce dell'elenco non serve più, si toglie: un permesso che sopravvive
// alla sua chiave è peggio di nessun permesso.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { describe, it } from "node:test";
import path from "node:path";

const RADICE = path.resolve(import.meta.dirname, "..");
const QUESTO_FILE = "tests/testid-vivi.test.ts";

const walk = (dir: string, estensioni: string[], acc: string[] = []): string[] => {
  for (const nome of readdirSync(dir)) {
    const p = path.join(dir, nome);
    if (statSync(p).isDirectory()) {
      if (nome === "node_modules" || nome.startsWith(".next")) continue;
      walk(p, estensioni, acc);
    } else if (estensioni.some((e) => nome.endsWith(e))) acc.push(p);
  }
  return acc;
};

const fileProva = [
  ...walk(path.join(RADICE, "e2e"), [".mjs"]),
  ...walk(path.join(RADICE, "tests"), [".test.ts"]),
].filter((f) => path.relative(RADICE, f).replace(/\\/g, "/") !== QUESTO_FILE);
const fileSrc = walk(path.join(RADICE, "src"), [".ts", ".tsx", ".html"]);

// ── i testid CERCATI ──
const R_CERCA = [
  /\[data-testid=`([^`$]*)\$\{/g, // prefisso in template literal
  /\[data-testid\^="([^"]+)"\]/g, // selettore starts-with
  /\[data-testid="([^"]+)"\]/g,
  /\[data-testid='([^']+)'\]/g,
  /getByTestId\(\s*["'`]([^"'`]+)["'`]\s*\)/g,
];

/** Il testid è un segnaposto costruito a runtime dalla prova stessa. */
const costruitoInProva = (testid: string) =>
  testid.includes("${") ||
  !testid.trim() ||
  // un testid vero è minuscolo-con-trattini: il resto è un frammento di
  // concatenazione (« + t + ») che la prova assembla a runtime
  !/^[a-z][a-z0-9-]*$/.test(testid);

const cercati = new Map<string, Set<string>>(); // prova → testid
for (const f of fileProva) {
  const prova = path.relative(RADICE, f).replace(/\\/g, "/");
  const testo = readFileSync(f, "utf8");
  for (const r of R_CERCA) {
    r.lastIndex = 0;
    let m;
    while ((m = r.exec(testo))) {
      const testid = m[1];
      if (!testid || costruitoInProva(testid)) continue;
      const insieme = cercati.get(prova) ?? cercati.set(prova, new Set<string>()).get(prova)!;
      insieme.add(testid);
    }
  }
}

// ── i testid DEFINITI in src ──
const definitiEsatti = new Set<string>();
const definitiPrefissi = new Set<string>();
const fileSrcTesto = [];
const R_DEF_DOPPIO = /data-testid="([^"`$]+)"/g;
const R_DEF_SINGOLO = /data-testid='([^'`$]+)'/g;
const R_DEF_GRAFFE = /data-testid=\{"([^"`$]+)"\}/g;
const R_DEF_PREFISSO = /(?:data-)?[tT]est[Ii][dD]=\{`([a-z][a-z0-9-]*)\$\{/g;

for (const f of fileSrc) {
  const testo = readFileSync(f, "utf8");
  fileSrcTesto.push(testo);
  for (const r of [R_DEF_DOPPIO, R_DEF_SINGOLO, R_DEF_GRAFFE]) {
    r.lastIndex = 0;
    let m;
    while ((m = r.exec(testo))) definitiEsatti.add(m[1]);
  }
  R_DEF_PREFISSO.lastIndex = 0;
  let m;
  while ((m = R_DEF_PREFISSO.exec(testo))) definitiPrefissi.add(m[1]);
}
const testoSrc = fileSrcTesto.join("\n");

// ── la regola del manifest dei plugin: `sidebar-${id}` con id vero ──
const percorsoManifest = path.join(
  RADICE,
  "src",
  "features",
  "editor",
  "plugins",
  "editor-plugin-manifest.ts",
);
const idManifest = new Set(
  [...readFileSync(percorsoManifest, "utf8").matchAll(/id: "([^"]+)"/g)].map((m) => m[1]),
);
const sidebarVivo = (testid: string) =>
  testid.startsWith("sidebar-") && idManifest.has(testid.slice("sidebar-".length));

// ── l'elenco consensito ──
const TESTID_CONSENSITI = {
  "e2e/test-help.mjs": [
    { testid: "help-fab", motivo: "assert-assenza: P11 di Marco, 8/9, rimuove il pulsante viola flottante; aiuto dal menu della colonna sinistra" },
  ],
  "e2e/test-dock.mjs": [
    { testid: "bottone-scorciatoie", motivo: "assert-assenza: la tastiera esce dalla barra in basso (7/9, ordine di Marco), la prova la sorveglia perché non torni" },
  ],
  "e2e/test-shortcuts.mjs": [
    { testid: "shortcuts-open", motivo: "assert-assenza: voce 274 ha tolto il bottone, la prova lo sorveglia" },
  ],
  "e2e/test-sc-menu-274.mjs": [
    { testid: "shortcuts-open", motivo: "assert-assenza: voce 274" },
  ],
  "e2e/test-tool-pages.mjs": [
    { testid: "clone-stamp-panel", motivo: "assert-assenza: lo strumento da selezione non si apre da un link" },
  ],
  "e2e/test-card-actions.mjs": [
    { testid: "sidebar-create", motivo: "assert-assenza: le azioni rapide non devono creare" },
  ],
  "e2e/test-editor-plugins.mjs": [
    { testid: "rail-toggle-settings", motivo: "assert-assenza nel contesto della prova" },
    { testid: "sidebar-frames", motivo: "assert-assenza nel contesto della prova" },
  ],
  "e2e/smoke-barra-account.mjs": [
    { testid: "sidebar-qr", motivo: "assert-assenza: la barra non deve aprire il pannello QR" },
  ],
  "e2e/test-planner-studio.mjs": [
    { testid: "export-planner-studio", motivo: "assert-assenza: l'export esce dal dialogo, non dallo studio" },
    { testid: "planner-profile-kdp", motivo: "composizione `planner-profile-${profile}` in planner-studio-dialog.tsx" },
  ],
  "e2e/test-video-text.mjs": [
    { testid: "video-res", motivo: "condizionale: la prova conta i selettori prima di usarli" },
  ],
  "e2e/smoke-template-192.mjs": [
    { testid: "templates-grid", motivo: "condizionale: ripiego interno con .catch nel file" },
  ],
  "e2e/smoke-confronto-versioni.mjs": [
    { testid: "confronto-lato-dopo-tela", motivo: "composizione `${testId}-tela` in confronto-versioni.tsx" },
  ],
  "e2e/smoke-forme-testo.mjs": [
    { testid: "shape-onda", motivo: "composizione `shape-${s.value}` in property-sections.tsx" },
  ],
  "e2e/test-forme-188.mjs": [
    { testid: "shape-scintilla", motivo: "composizione `shape-${s.value}` in property-sections.tsx" },
    { testid: "shape-freccia-curva", motivo: "composizione `shape-${s.value}` in property-sections.tsx" },
    { testid: "basic-triangle-down", motivo: "composizione `basic-${id}` in shape-sidebar.tsx" },
    { testid: "frames-section", motivo: "assert-assenza: la voce 188 ha tolto la vista cornici duplicata, la prova vigila che non torni" },
  ],
  "e2e/smoke-filtri-premi.mjs": [
    { testid: "carta-c", motivo: "composizione `carta-${carta.id}` in board-view.tsx" },
  ],
  "e2e/smoke-modifica-grafici.mjs": [
    { testid: "chart-edit-color-0", motivo: "composizione `chart-edit-color-${indice}` in chart-sidebar.tsx" },
  ],
  "e2e/test-analytics.mjs": [
    { testid: "admin-user-project-list-u1", motivo: "composizione `admin-user-project-list-${u.id}` in admin-sections.tsx" },
  ],
  "e2e/test-reputation.mjs": [
    { testid: "brief-b", motivo: "selettore starts-with su `brief-${brief.id}` in reputazione-client.tsx" },
  ],
  "e2e/e2e-cornici-74.mjs": [
    { testid: "frames-section", motivo: "assert-assenza: la voce 188 ha tolto la vista cornici duplicata, la prova vigila che non torni" },
  ],
  "e2e/test-cornici-74.mjs": [
    { testid: "frames-section", motivo: "assert-assenza: la voce 188 ha tolto la vista cornici duplicata, la prova vigila che non torni" },
  ],
};

const consensiti = new Map<string, string>();
for (const [chiave, voci] of Object.entries(TESTID_CONSENSITI)) {
  for (const { testid, motivo } of voci) consensiti.set(`${chiave}·${testid}`, motivo);
}
const consenso = (prova: string, testid: string): string | null =>
  consensiti.get(`${prova}·${testid}`) ?? null;

// ── la risoluzione ──
const vivi = (testid: string): string | null => {
  if (definitiEsatti.has(testid)) return "definito";
  if ([...definitiPrefissi].some((p) => testid.startsWith(p))) return "prefisso definito";
  if (new RegExp(`["'\`]${testid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`).test(testoSrc))
    return "letterale in src";
  if (testid.length >= 8 && testoSrc.includes(testid)) return "letterale (composizione) in src";
  if (sidebarVivo(testid)) return "pannello del manifest";
  return null;
};

describe("la guardia dei testid vivi (incarico 47)", () => {
  it("ogni testid cercato dalle prove esiste in src (o è nell'elenco consensito)", () => {
    const morti = [];
    for (const [prova, testids] of [...cercati.entries()].sort()) {
      for (const testid of [...testids].sort()) {
        const esito = vivi(testid);
        if (esito) continue;
        const motivo = consenso(prova, testid);
        if (motivo) continue;
        morti.push(`${prova} cerca «${testid}» e in src non esiste`);
      }
    }
    assert.deepEqual(morti, [], `testid cercati e inesistenti:\n  ${morti.join("\n  ")}`);
  });

  it("l'elenco consensito nomina solo coppie che le prove cercano davvero", () => {
    // un permesso che sopravvive alla sua chiave è un buco invisibile
    const cercateOggi = new Set();
    for (const [prova, testids] of cercati) {
      for (const testid of testids) cercateOggi.add(`${prova}·${testid}`);
    }
    const dormienti = [...consensiti.keys()].filter((k) => !cercateOggi.has(k));
    assert.deepEqual(
      dormienti,
      [],
      `voci dell'elenco consensito che non corrispondono a nessuna ricerca:\n  ${dormienti.join("\n  ")}`,
    );
  });
});
