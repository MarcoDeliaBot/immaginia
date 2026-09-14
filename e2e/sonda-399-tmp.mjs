import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto(`${BASE_URL}/it_it/onesta`, { waitUntil: "networkidle", timeout: 60_000 });
const stato = await pg.evaluate(() => {
  const li = document.querySelector(".onesta-elenco > li");
  const li2 = document.querySelectorAll(".onesta-elenco > li")[1];
  const corpo = getComputedStyle(document.body);
  const cs = li ? getComputedStyle(li) : null;
  const tema = document.documentElement.getAttribute("data-tema");
  return {
    tema,
    bodyBg: corpo.backgroundColor,
    bodyColor: corpo.color,
    cardBg: cs?.backgroundColor,
    cardBorder: cs?.borderColor,
    cardColor: cs?.color,
    contaLi: document.querySelectorAll(".onesta-elenco > li").length,
    dark: document.documentElement.classList.contains("dark"),
  };
});
console.log(JSON.stringify(stato, null, 2));
await pg.screenshot({ path: "/home/immaginia/prove/399/onesta-prima-chiaro-1440.png", fullPage: false });
await browser.close();
