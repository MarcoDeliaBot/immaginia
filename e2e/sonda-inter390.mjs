import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 390, height: 900 } });
await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60000 });
await p.waitForTimeout(500);
const coppie = await p.evaluate(() => {
  const fit = document.querySelector('[data-testid="bottone-zoom-fit"]');
  const footer = fit?.closest("footer");
  const blocchi = [];
  for (const el of [footer, ...footer.children]) {
    blocchi.push(...[...el.children].map((c) => ({
      el: c,
      nome: `${c.tagName.toLowerCase()}[${c.getAttribute("data-testid") ?? c.className.slice(0, 40)}]`,
    })));
  }
  const fuori = [];
  for (let i = 0; i < blocchi.length; i += 1) {
    for (let j = i + 1; j < blocchi.length; j += 1) {
      const a = blocchi[i], bb = blocchi[j];
      if (a.el.contains(bb.el) || bb.el.contains(a.el)) continue;
      const ra = a.el.getBoundingClientRect();
      const rb = bb.el.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 2 && h > 2) fuori.push(`${a.nome} ↔ ${bb.nome} (${Math.round(w)}×${Math.round(h)})`);
    }
  }
  return fuori;
});
console.log(coppie.join("\n") || "nessuna");
await b.close();
