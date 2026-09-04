// ─────────────────────────────────────────────────────────────────────────────
// LA MAPPA DEL PRIMO CARICO (incarico 115).
//
// Copia il MODO di `scripts/check-quality-budgets.mjs` (che non si tocca: è
// dei tetti) di individuare i chunk iniziali di una rotta: legge
// `.next/app-build-manifest.json` (`pages[rotta]`, solo `.js`) e somma raw e
// gzip di ogni file su disco. Qui invece del totale stampa i SINGOLI chunk
// per peso: la mappa è l'elenco dei chunk, con i byte raw e gzip di ciascuno.
// Serve la build già fatta da `test:warnings`/`test:budgets` — non costruisce
// nulla da solo.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, statSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";

const root = process.cwd();
const manifest = JSON.parse(
  readFileSync(path.join(root, ".next", "app-build-manifest.json"), "utf8"),
);

const rotte = {
  editor: "/editor/[projectId]/page",
  dashboard: "/(dashboard)/dashboard/page",
};

// il differito dell'editor (next/dynamic dell'Editor) come fa il cancello:
// react-loadable-manifest.json, chiave cercata per nome (separatori diversi
// fra Windows e Linux)
const loadable = JSON.parse(
  readFileSync(path.join(root, ".next", "react-loadable-manifest.json"), "utf8"),
);
const chiaveEditor = Object.keys(loadable).find(
  (k) => k.includes("projectId") && k.includes("editor") && k.includes("components/editor"),
);
const differiti = chiaveEditor ? (loadable[chiaveEditor].files ?? loadable[chiaveEditor]) : [];

const stampa = (nome, rotta, extra = []) => {
  const files = [...new Set([...(manifest.pages?.[rotta] ?? []), ...extra])].filter((f) => f.endsWith(".js"));
  const righe = [];
  let totRaw = 0;
  let totGz = 0;
  for (const f of files) {
    const p = path.join(root, ".next", f);
    if (!existsSync(p)) continue;
    const b = readFileSync(p);
    const raw = b.length;
    const gz = gzipSync(b).length;
    totRaw += raw;
    totGz += gz;
    righe.push({ f: path.basename(f), raw, gz });
  }
  console.log(`\n== ${nome} (${rotta}): ${files.length} chunk, raw ${totRaw}, gzip ${totGz}`);
  for (const r of righe.sort((a, b) => b.gz - a.gz)) {
    console.log(`  ${String(r.gz).padStart(7)} gz · ${String(r.raw).padStart(7)} raw · ${r.f}`);
  }
  return { totRaw, totGz };
};

const editor = stampa("EDITOR (iniziali + differito)", rotte.editor, differiti);
const dashboard = stampa("DASHBOARD", rotte.dashboard);
console.log(
  `\nMARGINI DI OGGI: editor raw ${1690000 - editor.totRaw} · editor gzip ${518000 - editor.totGz} (negativo = fuori tetto) · dashboard raw ${725000 - dashboard.totRaw}`,
);
