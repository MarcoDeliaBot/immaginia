import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { jsPDF } from "jspdf";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const pdf = new jsPDF({ unit: "pt", format: "a4" });
pdf.setFillColor(124, 58, 237);
pdf.rect(0, 0, 595, 842, "F");
pdf.setTextColor(255, 255, 255);
pdf.setFontSize(42);
pdf.text("IMMAGINIA PDF", 70, 150);
pdf.addPage();
pdf.text("PAGINA DUE", 70, 150);
const pdfBuffer = Buffer.from(pdf.output("arraybuffer"));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await context.newPage();
const requests = [];
page.on("console", (message) => {
  if (message.type() === "error" && message.text().includes("PDF import failed")) {
    console.error("  · browser:", message.text());
  }
});
page.on("pageerror", (error) => console.error("  · pageerror:", error.message));
page.on("request", (request) => requests.push(request.url()));
await page.route("https://cdn.jsdelivr.net/**", (route) => route.abort());
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "PDF Test", email: "pdf@test.local" },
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

await page.goto(`${BASE_URL}/demo`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForFunction(() => Boolean(window.__ed), undefined, {
  timeout: 45_000,
});

const worker = await page.request.get(
  `${BASE_URL}/pdfjs/pdf.worker.min.mjs`,
);
const library = await page.request.get(
  `${BASE_URL}/pdfjs/pdf.min.mjs`,
);
check(library.ok(), "la libreria PDF è servita dal dominio Immaginia");
check(
  (await library.body()).byteLength > 300_000,
  "la libreria locale è integra, non un placeholder",
);
check(worker.ok(), "il worker PDF è servito dal dominio Immaginia");
check(
  (await worker.body()).byteLength > 1_000_000,
  "il worker locale è integro, non un placeholder",
);

await page.locator('[data-testid="navbar-import"]').click();
const [chooser] = await Promise.all([
  page.waitForEvent("filechooser"),
  page.locator('[data-testid="navbar-import-pdf"]').click(),
]);
await chooser.setFiles({
  name: "immaginia-due-pagine.pdf",
  mimeType: "application/pdf",
  buffer: pdfBuffer,
});

await page.waitForFunction(
  () => window.__ed.canvas.getObjects().some((object) => object.type === "image"),
  undefined,
  { timeout: 45_000 },
);
const result = await page.evaluate(() => {
  const image = window.__ed.canvas
    .getObjects()
    .find((object) => object.type === "image");
  return {
    images: window.__ed.canvas
      .getObjects()
      .filter((object) => object.type === "image").length,
    source: image?.getSrc?.() || "",
    width: image?.width || 0,
    height: image?.height || 0,
    body: document.body.innerText,
  };
});
check(result.images === 1, "la prima pagina entra nel canvas come immagine");
check(
  result.source.startsWith("data:image/png;base64,"),
  "la pagina è stata renderizzata davvero in PNG",
);
check(
  result.width > 1000 && result.height > 1000,
  "il rendering mantiene una risoluzione adatta all'editing",
);
check(
  /(?:Pagina 1 di|Page 1 of) 2/.test(result.body),
  "il messaggio conserva il conteggio pagine in italiano o inglese",
);
check(
  requests.some((url) => url.includes("/pdfjs/pdf.worker.min.mjs")),
  "PDF.js usa il worker locale durante il rendering",
);
check(
  !requests.some((url) => url.includes("cdn.jsdelivr.net")),
  "l'import non contatta più jsDelivr",
);

await context.close();
await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Import PDF self-hosted: ${total - failures.length}/${total} verifiche superate`);
