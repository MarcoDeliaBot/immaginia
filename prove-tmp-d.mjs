import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const info = [];
p.on("console", (m) => { if (m.type() === "error") info.push("CONSOLE " + m.text().slice(0, 180)); });
p.on("pageerror", (e) => info.push("PAGEERROR " + String(e).slice(0, 250)));
p.on("response", (r) => { if (r.status() >= 400) info.push(r.status() + " " + r.url().replace(BASE_URL, "")); });
await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
for (const s of [10, 20, 40, 60]) {
  await p.waitForTimeout((s === 10 ? 10 : s - [10, 20, 40, 60][[10, 20, 40, 60].indexOf(s) - 1]) * 1000);
  const ed = await p.evaluate(() => !!window.__ed).catch(() => "doc morta");
  console.log(`${s}s __ed: ${ed}`);
  if (ed === true) break;
}
console.log(info.slice(0, 12).join("\n"));
await p.screenshot({ path: "/home/immaginia/prove/202/sonda-demo.png" });
await b.close();
