import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(`${BASE_URL}/sign-in`, { waitUntil: "load" });
await p.locator('input[type="email"]').fill("gemello-1.prova-340@immaginia.test");
await p.locator('input[type="password"]').first().fill("Prova340!Ricevuta#2026");
await p.locator('button[type="submit"]').first().click();
await p.waitForURL("**/dashboard", { timeout: 30000 }).catch(() => {});
await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
await p.waitForFunction(() => !!window.__ed, { timeout: 90000 });
await p.locator('[data-testid="sidebar-shapes"]').click();
await p.waitForSelector('[data-testid="elements-home"]', { timeout: 30000 });
const esito = await p.evaluate(() => {
  const aside = document.querySelector("aside");
  const base = () => aside.scrollWidth;
  const fuori = [];
  const biseca = (el, via, profondita) => {
    if (profondita > 8) return;
    const figli = [...el.children];
    if (figli.length < 2) return;
    // nascondi la seconda metà
    const meta = figli.slice(Math.ceil(figli.length / 2));
    meta.forEach((f) => (f.style.display = "none"));
    let sw = base();
    if (sw <= 361) {
      // la colpevole sta nella seconda metà: ripristina e scendi lì
      meta.forEach((f) => (f.style.display = ""));
      for (const f of meta) {
        f.style.display = "none";
        sw = base();
        if (sw > 361) {
          fuori.push(`${via}/${f.tagName.toLowerCase()}[${f.getAttribute("data-testid") ?? "-"}] sw=${sw} cls=${String(f.className).slice(0, 80)}`);
          f.style.display = "";
          biseca(f, via + "/" + (f.getAttribute("data-testid") ?? f.tagName.toLowerCase()), profondita + 1);
          return;
        }
        f.style.display = "";
      }
      return;
    }
    // la colpevole sta nella prima metà (o in entrambe): ripristina e scendi lì
    meta.forEach((f) => (f.style.display = ""));
    const prima = figli.slice(0, Math.floor(figli.length / 2));
    for (const f of prima) {
      f.style.display = "none";
      sw = base();
      if (sw > 361) {
        fuori.push(`${via}/${f.tagName.toLowerCase()}[${f.getAttribute("data-testid") ?? "-"}] sw=${sw} cls=${String(f.className).slice(0, 80)}`);
        f.style.display = "";
        biseca(f, via + "/" + (f.getAttribute("data-testid") ?? f.tagName.toLowerCase()), profondita + 1);
        return;
      }
      f.style.display = "";
    }
  };
  biseca(aside, "aside", 0);
  return { swFinale: base(), fuori };
});
console.log("scrollWidth finale:", esito.swFinale);
console.log(esito.fuori.join("\n") || "ramo non isolato");
await b.close();
