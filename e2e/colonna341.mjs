import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const suffisso = process.argv[2] ?? "prima";
const b = await chromium.launch({ args: ["--no-sandbox"] });
for (const [larghezza, tema] of [["1440", "giorno"], ["1440", "notte"], ["390", "giorno"], ["390", "notte"]]) {
  const ctx = await b.newContext({
    viewport: { width: Number(larghezza), height: larghezza === "390" ? 844 : 900 },
    colorScheme: tema === "notte" ? "dark" : "light",
  });
  await ctx.addInitScript(([tema]) => {
    try { localStorage.setItem("immaginia.tema", tema); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
  }, [tema]);
  await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
  const pg = await ctx.newPage();
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  const colonna = pg.locator('[data-testid="editor-sidebar"]');
  await colonna.screenshot({ path: `/home/immaginia/prove/341/colonna-${suffisso}-${larghezza}-${tema}.png` });
  await ctx.close();
}
await b.close();
console.log("colonna scattata:", suffisso);
