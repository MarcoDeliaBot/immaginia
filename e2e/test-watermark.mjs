// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { scattoDiagnostico } from "./e2e-base.mjs";
import {
  apriEditorReale,
  pretendiNessunaInattesa,
  PROGETTO_E2E,
} from "./editor-reale.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 940 },
  acceptDownloads: true,
});
const page = await context.newPage();
const externalRequests = [];
const consoleIssues = [];
page.on("request", (request) => {
  const url = new URL(request.url());
  if (url.hostname !== "localhost") externalRequests.push(request.url());
});
page.on("console", (message) => {
  if (["warning", "error"].includes(message.type())) consoleIssues.push(message.text());
});
page.on("pageerror", (error) => console.error("  browser error:", error.message));
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Watermark Test", email: "watermark@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

const registroEditor = await apriEditorReale(page);
// ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
// conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
// inattesa arriva durante la suite, non al suo avvio.
await pretendiNessunaInattesa(registroEditor);
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
await page.locator('[data-testid="sidebar-settings"]').click();
await page.locator('[data-testid="watermark-panel"]').waitFor();
check(
  await page.locator('[data-testid="watermark-panel"]').isVisible(),
  "la filigrana vive nelle Impostazioni senza una nuova voce nel rail",
);
check(
  (await page.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.isWatermark).length)) === 0,
  "nessuna filigrana viene applicata automaticamente",
);

externalRequests.length = 0;
await page.locator('[data-testid="watermark-text"]').fill("CLIENT PROOF");
await page.locator('[data-testid="watermark-color"]').fill("#dd3300");
await page.locator('[data-testid="watermark-opacity"]').fill("25");
await page.locator('[data-testid="watermark-opacity"]').press("Enter");
await page.locator('[data-testid="watermark-angle"]').fill("-35");
await page.locator('[data-testid="watermark-angle"]').press("Enter");
await page.locator('[data-testid="watermark-apply"]').click();
await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.isWatermark));

const exportOnly = await page.evaluate(() => {
  const watermark = window.__ed.canvas.getObjects().find((o) => o.isWatermark);
  const children = watermark.getObjects?.() ?? [];
  return {
    count: window.__ed.canvas.getObjects().filter((o) => o.isWatermark).length,
    mode: watermark.watermarkMode,
    kind: watermark.watermarkKind,
    visible: watermark.visible,
    selectable: watermark.selectable,
    opacity: watermark.opacity,
    childCount: children.length,
    angles: [...new Set(children.map((child) => child.angle))],
    colors: [...new Set(children.map((child) => child.fill))],
    hasWatermark: window.__ed.hasWatermark(),
  };
});
check(
  exportOnly.count === 1 && exportOnly.mode === "export" && exportOnly.visible === false && exportOnly.selectable === false,
  "la modalità Solo esportazione conserva il master pulito",
);
check(
  exportOnly.kind === "text" && exportOnly.childCount > 4 && exportOnly.angles.includes(-35) && exportOnly.colors.includes("#dd3300") && Math.abs(exportOnly.opacity - 0.25) < 0.001,
  "testo ripetuto, colore, opacità e angolo diventano proprietà reali",
);

const directCanvas = await page.evaluate(() => {
  const ed = window.__ed;
  const ws = ed.getWorkspace();
  return ed.canvas.toDataURL({
    format: "png",
    left: ws.left,
    top: ws.top,
    width: ws.width,
    height: ws.height,
  });
});

const analyzePng = async (buffer) =>
  page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let warm = 0;
    let blue = 0;
    let sampled = 0;
    for (let i = 0; i < pixels.length; i += 16) {
      if (pixels[i] > pixels[i + 1] + 12 && pixels[i + 1] > pixels[i + 2]) warm += 1;
      if (pixels[i + 2] > pixels[i] + 18 && pixels[i + 2] > pixels[i + 1] + 8) blue += 1;
      sampled += 1;
    }
    return { warmPct: warm / sampled, bluePct: blue / sampled, width: canvas.width, height: canvas.height };
  }, buffer.toString("base64"));

const directStats = await page.evaluate(async (dataUrl) => {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let warm = 0;
  let sampled = 0;
  for (let i = 0; i < pixels.length; i += 16) {
    if (pixels[i] > pixels[i + 1] + 12 && pixels[i + 1] > pixels[i + 2]) warm += 1;
    sampled += 1;
  }
  return warm / sampled;
}, directCanvas);
check(directStats < 0.0001, "la filigrana export-only non viene disegnata nel canvas di lavoro");

const [pngDownload] = await Promise.all([
  page.waitForEvent("download"),
  page.evaluate(() => window.__ed.savePng("watermark-export-only")),
]);
const pngStats = await analyzePng(await readFile(await pngDownload.path()));
check(
  pngStats.width === PROGETTO_E2E.width &&
    pngStats.height === PROGETTO_E2E.height &&
    pngStats.warmPct > 0.002,
  `il PNG esportato contiene davvero la filigrana (${pngStats.width}×${pngStats.height}, ${(pngStats.warmPct * 100).toFixed(2)}% pixel colorati)`,
);
check(
  (await page.evaluate(() => window.__ed.canvas.getObjects().find((o) => o.isWatermark)?.visible)) === false,
  "dopo l'export la visibilità del master viene ripristinata",
);

const [svgDownload] = await Promise.all([
  page.waitForEvent("download"),
  page.evaluate(() => window.__ed.saveSvg("watermark-vector")),
]);
const svg = await readFile(await svgDownload.path(), "utf8");
check(svg.includes("CLIENT PROOF"), "anche l'SVG include la filigrana export-only");

const savedExportJson = await page.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["isWatermark", "watermarkMode", "watermarkKind"])),
);
const parsedExportJson = JSON.parse(savedExportJson);
const serializedWatermark = parsedExportJson.objects.find((object) => object.isWatermark);
check(
  serializedWatermark?.watermarkMode === "export" && serializedWatermark?.visible === false,
  "modalità e visibilità persistono nel JSON del progetto",
);

await page.evaluate(() => window.__ed.onUndo());
await page.waitForFunction(() => !window.__ed.canvas.getObjects().some((o) => o.isWatermark));
check(!await page.evaluate(() => window.__ed.hasWatermark()), "un solo Annulla rimuove l'intera filigrana");
await page.evaluate(() => window.__ed.onRedo());
await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.isWatermark));
check(await page.evaluate(() => window.__ed.hasWatermark()), "Ripeti ripristina l'intera filigrana");

await page.evaluate((json) => window.__ed.loadJson(json), savedExportJson);
await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.isWatermark));
check(
  (await page.evaluate(() => {
    const watermark = window.__ed.canvas.getObjects().find((o) => o.isWatermark);
    return watermark.watermarkMode === "export" && watermark.visible === false;
  })),
  "la riapertura conserva la filigrana export-only senza sporcare il master",
);

await page.locator('[data-testid="watermark-kind-text"]').click();
await page.locator('[data-testid="watermark-mode-design"]').click();
if (await page.locator('[data-testid="watermark-repeat"]').getAttribute("aria-checked") === "true") {
  await page.locator('[data-testid="watermark-repeat"]').click();
}
await page.locator('[data-testid="watermark-text"]').fill("© IMMAGINIA");
await page.locator('[data-testid="watermark-apply"]').click();
await page.waitForFunction(() => {
  const marks = window.__ed.canvas.getObjects().filter((o) => o.isWatermark);
  return marks.length === 1 && marks[0].watermarkMode === "design";
});
const designMark = await page.evaluate(() => {
  const mark = window.__ed.canvas.getObjects().find((o) => o.isWatermark);
  return {
    count: window.__ed.canvas.getObjects().filter((o) => o.isWatermark).length,
    visible: mark.visible,
    selectable: mark.selectable,
    childCount: mark.getObjects?.().length ?? 0,
  };
});
check(
  designMark.count === 1 && designMark.visible && designMark.selectable,
  "la modalità Nel design crea un normale livello visibile e modificabile",
);
check(designMark.childCount === 1, "la ripetizione può essere disattivata per un singolo marchio");

await page.locator('[data-testid="watermark-kind-logo"]').click();
const invalidSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>');
await page.locator('[data-testid="watermark-logo-input"]').setInputFiles({
  name: "unsafe.svg",
  mimeType: "image/svg+xml",
  buffer: invalidSvg,
});
check(
  await page.locator('p[role="alert"]').isVisible() && await page.locator('[data-testid="watermark-apply"]').isDisabled(),
  "un logo non raster o oltre i limiti viene bloccato prima dell'import",
);

const logoDataUrl = await page.evaluate(() => {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 16;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(0, 0, 24, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(8, 3, 8, 10);
  return canvas.toDataURL("image/png");
});
await page.locator('[data-testid="watermark-logo-input"]').setInputFiles({
  name: "brand.png",
  mimeType: "image/png",
  buffer: Buffer.from(logoDataUrl.split(",")[1], "base64"),
});
await page.locator('[data-testid="watermark-mode-export"]').click();
if (await page.locator('[data-testid="watermark-repeat"]').getAttribute("aria-checked") === "false") {
  await page.locator('[data-testid="watermark-repeat"]').click();
}
await page.locator('[data-testid="watermark-apply"]').click();
await page.waitForFunction(() => {
  const mark = window.__ed.canvas.getObjects().find((o) => o.isWatermark);
  return mark?.watermarkKind === "logo" && mark?.watermarkMode === "export";
});
const logoMark = await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const mark = canvas.getObjects().find((o) => o.isWatermark);
  const json = JSON.stringify(canvas.toJSON(["isWatermark", "watermarkMode", "watermarkKind"]));
  return {
    count: canvas.getObjects().filter((o) => o.isWatermark).length,
    type: mark.type,
    patternRepeat: mark.fill?.repeat,
    hasPatternSource: Boolean(mark.fill?.source),
    visible: mark.visible,
    jsonLength: json.length,
    embeddedImages: (json.match(/data:image\/png/g) ?? []).length,
  };
});
console.log("  · logo runtime:", JSON.stringify(logoMark));
check(
  logoMark.count === 1 && logoMark.type === "rect" && logoMark.patternRepeat === "repeat" && logoMark.hasPatternSource && logoMark.visible === false,
  "il logo ripetuto usa una singola texture locale, non decine di immagini",
);
check(
  logoMark.jsonLength < 500_000 && logoMark.embeddedImages <= 2,
  `il progetto resta compatto (${logoMark.jsonLength} byte, ${logoMark.embeddedImages} immagine incorporata)`,
);

const [initialLogoDownload] = await Promise.all([
  page.waitForEvent("download"),
  page.evaluate(() => window.__ed.savePng("watermark-logo-initial")),
]);
const initialLogoStats = await analyzePng(await readFile(await initialLogoDownload.path()));
check(
  initialLogoStats.bluePct > 0.002,
  `il logo ripetuto viene renderizzato nel primo file (${(initialLogoStats.bluePct * 100).toFixed(2)}% pixel blu)`,
);

const savedLogoJson = await page.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["isWatermark", "watermarkMode", "watermarkKind"])),
);
await page.evaluate((json) => window.__ed.loadJson(json), savedLogoJson);
await page.waitForFunction(() => {
  const mark = window.__ed.canvas.getObjects().find((o) => o.isWatermark);
  const source = mark?.fill?.source;
  return (
    mark?.watermarkKind === "logo" &&
    Boolean(source) &&
    (source.naturalWidth ?? source.width ?? 0) > 0 &&
    source.complete !== false
  );
});
check(
  await page.evaluate(() => {
    const objects = window.__ed.canvas.getObjects();
    const mark = window.__ed.canvas.getObjects().find((o) => o.isWatermark);
    return (
      mark?.watermarkMode === "export" &&
      mark?.visible === false &&
      mark?.fill?.repeat === "repeat" &&
      objects.indexOf(mark) === objects.length - 1
    );
  }),
  "salvataggio e riapertura conservano pattern, modalità e livello superiore",
);

const [logoDownload] = await Promise.all([
  page.waitForEvent("download"),
  page.evaluate(() => window.__ed.savePng("watermark-logo")),
]);
const logoPngStats = await analyzePng(await readFile(await logoDownload.path()));
check(
  logoPngStats.bluePct > 0.002,
  `il logo ripetuto resta renderizzato dopo la riapertura (${(logoPngStats.bluePct * 100).toFixed(2)}% pixel blu)`,
);

if (process.env.E2E_SCREENSHOT) {
  await scattoDiagnostico(page, { path: process.env.E2E_SCREENSHOT });
}

await page.locator('[data-testid="watermark-remove"]').click();
await page.waitForFunction(() => !window.__ed.canvas.getObjects().some((o) => o.isWatermark));
check(!await page.evaluate(() => window.__ed.hasWatermark()), "la filigrana si può rimuovere senza toccare il resto del design");
check(externalRequests.length === 0, "testo e logo vengono elaborati localmente, senza upload o CDN");
check(
  !consoleIssues.some((message) => /warning|uncontrolled|controlled input|maximum update/i.test(message)),
  "il pannello non introduce warning React nel browser",
);

console.log(`Filigrana creativa: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error("Fallimenti:", failures.join(" | "));
  process.exitCode = 1;
}
await browser.close();
