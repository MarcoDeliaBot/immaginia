import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ acceptDownloads: true });
const page = await context.newPage();
let ok = true;
const errors = [];
const check = (condition, label) => {
  console.log(`${condition ? "PASS" : "FAIL"} · ${label}`);
  if (!condition) ok = false;
};
page.on("pageerror", (error) => errors.push(String(error)));

try {
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.getByRole("button", { name: "Planner", exact: true }).click();
  await page.getByTestId("planner-studio").waitFor({ state: "visible" });
  check(await page.getByTestId("planner-preview").isVisible(), "anteprima estetica visibile");
  await page.getByTestId("planner-profile-kdp").click();
  await page.getByTestId("planner-next").click();
  check((await page.getByTestId("planner-format").inputValue()).startsWith("kdp-"), "il profilo KDP limita i formati");
  await page.getByTestId("planner-next").click();
  check(await page.getByText(/KDP profile|profilo KDP/i).isVisible(), "controllo KDP spiega la rimozione dei link");
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    page.getByTestId("planner-generate").click(),
  ]);
  check(download.suggestedFilename().endsWith(".pdf"), `PDF generato nel worker (${download.suggestedFilename()})`);
  check(errors.length === 0, `nessun errore JavaScript (${errors.length})`);
} catch (error) {
  check(false, String(error).slice(0, 180));
} finally {
  await browser.close();
}

console.log(ok ? "\n✅ PLANNER STUDIO OK" : "\n❌ PLANNER STUDIO FALLITO");
process.exit(ok ? 0 : 1);
