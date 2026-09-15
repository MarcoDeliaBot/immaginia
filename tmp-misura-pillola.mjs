import { chromium } from "playwright";
const b = await chromium.launch();
for (const [w, h, nome] of [[1440, 900, "1440"], [778, 700, "778"], [390, 800, "390"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("https://www.immaginia.com/it_it", { waitUntil: "load", timeout: 90000 });
  await p.waitForSelector(".pillola-tema", { timeout: 30000 }).catch(() => {});
  const m = await p.evaluate(() => {
    const pill = document.querySelector(".pillola-tema");
    const posto = document.querySelector(".pillola-tema-posto");
    const cta = document.querySelector('[data-od-id="nav-cta"]') || document.querySelector('a[href*="dashboard"]');
    const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect(); return { x: Math.round(x.x), w: Math.round(x.width) }; };
    return { pill: r(pill), posto: r(posto), cta: r(cta) };
  }).catch((e) => String(e).slice(0, 100));
  console.log(nome, JSON.stringify(m));
  await p.close();
}
await b.close();
