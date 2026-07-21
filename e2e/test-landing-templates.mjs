import path from "node:path";
import { chromium } from "playwright";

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
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const response = await page.goto("http://localhost:3000/", {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
check(response?.status() === 200, "la landing pubblica risponde");

const section = page.locator("#template");
await section.waitFor({ state: "visible", timeout: 20_000 });
const bodyText = (await page.locator("body").textContent()) || "";
check(!bodyText.includes("4.000"), "rimosso il claim inventato 4.000+ template");
check(
  /\d+ modelli reali, gratuiti e modificabili/.test(
    (await section.locator("h2").textContent()) || "",
  ),
  "il titolo comunica il conteggio reale",
);
check(
  (await section.locator(".tpl").count()) === 8,
  "la vetrina mostra otto template reali",
);
check(
  (await section.locator(".thumb.real img").count()) === 8,
  "ogni card usa una vera miniatura, non un gradiente finto",
);
await page.waitForFunction(() =>
  Array.from(document.querySelectorAll("#template .thumb.real img")).every(
    (image) => image.complete && image.naturalWidth > 0,
  ),
);
check(
  await section.locator(".thumb.real img").evaluateAll((images) =>
    images.every((image) => image.naturalWidth > 0 && image.naturalHeight > 0),
  ),
  "tutte le otto miniature sono caricate e leggibili",
);
check(
  (await section.locator(".cap small").count()) === 8,
  "ogni template dichiara le dimensioni reali",
);
check(
  (await section.locator(".tpl").first().getAttribute("href")) === "/sign-up",
  "da sloggato un template porta alla registrazione",
);
const html = await page.content();
check(
  !/#template[\s\S]*data:image\//.test(html),
  "la landing non incorpora miniature base64 pesanti nell'HTML",
);

const screenshotPath = path.join(
  process.env.TEMP || process.env.TMP || "/tmp",
  "immaginia-landing-templates.png",
);
await section.scrollIntoViewIfNeeded();
await page.waitForTimeout(600);
await section.screenshot({ path: screenshotPath });
console.log(`  · tavola controllo visivo: ${screenshotPath}`);

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(
  `Landing template: ${total - failures.length}/${total} verifiche superate`,
);
