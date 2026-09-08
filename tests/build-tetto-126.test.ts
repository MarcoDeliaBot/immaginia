import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// UN TETTO, DICHIARATO IN UN PUNTO SOLO (voce 195, incarico 126)
//
// `npm run build` era `next build` nudo e moriva per heap; il tetto esisteva
// ma solo dentro `test:warnings`. Ora `build.mjs` lo IMPORTA dal cancello —
// non lo copia: questa prova inchioda che il numero del flag e il numero del
// cancello sono LO STESSO numero, perché lo stesso import li porta. Se un
// giorno qualcuno scrive un secondo tetto, questa prova non lo vede: ma la
// forma della cura non lascia posto dove metterlo.
//
// Importare `build.mjs` NON lancia la build: il guard di esecuzione (invocato
// direttamente vs importato) è la prima cosa che questa prova verifica —
// importarlo qui, in mezzo a centinaia di prove, e trovarlo al lavoro
// sarebbe una build rubata alla suite.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

test("importare build.mjs non lancia la build", async () => {
  const avvisi: string[] = [];
  const consoleLog = console.log;
  console.log = (m: unknown) => { avvisi.push(String(m)); };
  try {
    await import("../scripts/build.mjs");
  } finally {
    console.log = consoleLog;
  }
  assert.ok(
    avvisi.some((m) => m.includes("la build non parte da qui")),
    `l'import ha fatto partire qualcosa (o non ha detto di no): ${avvisi.join(" | ")}`,
  );
});

test("il flag del build è il tetto del cancello: lo stesso numero, per import", async () => {
  const { comandoBuild } = await import("../scripts/build.mjs");
  const { TETTO_HEAP_BUILD_MB } = await import("../scripts/check-build-warnings.mjs");
  const { argomenti } = comandoBuild();
  assert.ok(
    argomenti.includes(`--max-old-space-size=${TETTO_HEAP_BUILD_MB}`),
    `il flag non legge il tetto del cancello (${TETTO_HEAP_BUILD_MB}): ${argomenti[0]}`,
  );
  assert.ok(argomenti.at(-1) === "build", "non è una build di next");
  // Il tetto resta quello dichiarato dal cancello: il valore è di Marco, e sta
  // in UN file. Questa riga non lo copia: lo richiama.
  assert.equal(typeof TETTO_HEAP_BUILD_MB, "number");
});

test("Vercel esegue next build NUDO, e il tetto vive solo in build:tetto", () => {
  // La sutura della fusione (4/9): il cancello del registro pretende
  // `build === "next build"` — il deploy di produzione non passa da un
  // involucro nostro. Il tetto della voce 195 resta disponibile in LOCALE
  // come `build:tetto`: stesso script, stesso UNICO numero (importato dal
  // cancello, mai copiato).
  const pkg = JSON.parse(readFileSync(join(RADICE, "package.json"), "utf8"));
  assert.equal(pkg.scripts.build, "next build");
  assert.equal(pkg.scripts["build:tetto"], "node scripts/build.mjs");
  const altri = Object.entries<string>(pkg.scripts).filter(
    ([k, v]) => k !== "build:tetto" && /scripts\/build\.mjs/.test(v),
  );
  assert.deepEqual(altri, [], `build.mjs citato da troppi script: ${altri.map(([k]) => k).join(", ")}`);
});

test("lo staging locale passa dal build col tetto e conserva l'ambiente E2E", () => {
  const staging = readFileSync(join(RADICE, "scripts/staging.mjs"), "utf8");
  assert.ok(staging.includes('await run(["run", "build:tetto"])'));
  assert.ok(!staging.includes('await run(["run", "build"])'),
    "lo staging non deve tornare al build senza tetto");
  assert.match(staging, /NEXT_PUBLIC_E2E:\s*"true"/);
  assert.match(staging, /spawn\(npm, args, \{\s*env,/,
    "il costruttore riceve lo stesso ambiente del server e delle prove");
});
