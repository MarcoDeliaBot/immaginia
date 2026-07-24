import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const failures = [];
const report = [];

const check = (label, actual, maximum, unit = "") => {
  const ok = actual <= maximum;
  report.push(`${ok ? "PASS" : "FAIL"} · ${label}: ${actual}${unit} / ${maximum}${unit}`);
  if (!ok) failures.push(label);
};

const walk = (directory) =>
  readdirSync(directory)
    .flatMap((entry) => {
      const absolute = path.join(directory, entry);
      return statSync(absolute).isDirectory() ? walk(absolute) : [absolute];
    });

const sourceFiles = walk(path.join(root, "src")).filter((file) =>
  /\.(ts|tsx)$/.test(file),
);
const source = sourceFiles.map((file) => readFileSync(file, "utf8")).join("\n");
const count = (pattern) => source.match(pattern)?.length ?? 0;
const lines = (relativePath) =>
  readFileSync(path.join(root, relativePath), "utf8").split(/\r?\n/).length;

check("asserzioni TypeScript `as any`", count(/\bas any\b/g), 287);
check("soppressioni TypeScript `@ts-ignore`", count(/@ts-ignore/g), 0);
check("disabilitazioni ESLint", count(/eslint-disable/g), 46);
check(
  "dimensione use-editor.ts",
  lines("src/features/editor/hooks/use-editor.ts"),
  3_587,
  " righe",
);
check(
  "dimensione properties-panel.tsx",
  lines("src/features/editor/components/properties-panel.tsx"),
  1_178,
  " righe",
);
check(
  "dimensione API social.ts",
  lines("src/app/api/[[...route]]/social.ts"),
  1_733,
  " righe",
);
check(
  "dimensione API admin.ts",
  lines("src/app/api/[[...route]]/admin.ts"),
  1_476,
  " righe",
);

const projectsApi = readFileSync(
  path.join(root, "src/app/api/[[...route]]/projects.ts"),
  "utf8",
).replace(/\r\n/g, "\n");
const dashboardListStart = projectsApi.indexOf(
  '  .get(\n    "/",\n    verifyAuth(),',
);
const dashboardListEnd = projectsApi.indexOf(
  '  .patch(\n    "/:id",',
  dashboardListStart,
);
const dashboardList =
  dashboardListStart >= 0 && dashboardListEnd > dashboardListStart
    ? projectsApi.slice(dashboardListStart, dashboardListEnd)
    : "";
if (!dashboardList) {
  failures.push("contratto lista progetti");
  report.push("FAIL · contratto lista progetti: route dashboard non individuata");
} else if (/\.select\(\s*\)/.test(dashboardList)) {
  failures.push("payload lista progetti");
  report.push("FAIL · payload lista progetti: select completa rilevata");
} else {
  report.push("PASS · payload lista progetti: selezione esplicita e leggera");
}
if (
  dashboardList.includes("pg_input_is_valid") &&
  dashboardList.includes("ELSE 1")
) {
  report.push(
    "PASS · lista progetti: JSON vuoto o corrotto non abbatte la dashboard",
  );
} else {
  failures.push("resilienza JSON lista progetti");
  report.push(
    "FAIL · lista progetti: manca la validazione prima del cast jsonb",
  );
}

const manifestPath = path.join(
  root,
  ".next/server/app/editor/[projectId]/page_client-reference-manifest.js",
);
if (!existsSync(manifestPath)) {
  failures.push("manifest prestazioni");
  report.push("FAIL · manifest prestazioni: eseguire `npm run build` prima del budget");
} else {
  const manifestText = readFileSync(manifestPath, "utf8");
  const marker = '["/editor/[projectId]/page"]=';
  const markerIndex = manifestText.indexOf(marker);
  if (markerIndex < 0) {
    failures.push("manifest editor");
    report.push("FAIL · manifest editor non riconosciuto");
  } else {
    const manifest = JSON.parse(
      manifestText.slice(markerIndex + marker.length),
    );
    const chunks = [
      ...new Set(
        Object.values(manifest.clientModules).flatMap(
          (module) => module.chunks ?? [],
        ),
      ),
    ];
    let rawBytes = 0;
    let gzipBytes = 0;
    for (const chunk of chunks) {
      const chunkPath = path.join(root, ".next", chunk);
      if (!existsSync(chunkPath)) continue;
      const bytes = readFileSync(chunkPath);
      rawBytes += bytes.length;
      gzipBytes += gzipSync(bytes).length;
    }
    check("JavaScript iniziale editor (raw)", rawBytes, 1_400_000, " B");
    check("JavaScript iniziale editor (gzip)", gzipBytes, 430_000, " B");
  }
}

console.log(report.join("\n"));
if (failures.length) {
  console.error(`\nBudget superati: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\nBudget di qualità e prestazioni rispettati.");
