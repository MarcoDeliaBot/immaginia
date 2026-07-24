// Verifica che le funzioni di export estratte funzionino: ogni save* deve
// avviare un download senza errori JS.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const ctx = await b.newContext({ acceptDownloads: true });
const p = await ctx.newPage();
let ok = true;
const errs = [];
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::/.test(s);
p.on("console", (m) => { if (m.type() === "error" && !noise(m.text())) errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

async function expectDownload(label, fn) {
  try {
    const [dl] = await Promise.all([
      p.waitForEvent("download", { timeout: 12000 }),
      p.evaluate(fn),
    ]);
    const name = dl.suggestedFilename();
    check(!!name, `${label} → download "${name}"`);
  } catch (e) {
    check(false, `${label} → ${String(e).slice(0, 80)}`);
  }
}

try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });
  await p.evaluate(() => {
    const ed = window.__ed;
    ed.addText?.("Export test");
    ed.addRectangle?.();
  });
  await p.waitForTimeout(400);
  await expectDownload("savePng", () => window.__ed.savePng("test"));
  await expectDownload("saveJpg", () => window.__ed.saveJpg("test"));
  await expectDownload("saveSvg", () => window.__ed.saveSvg("test"));
  await expectDownload("savePngTransparent", () => window.__ed.savePngTransparent("test"));
  await expectDownload("savePdf", () => window.__ed.savePdf("test", "standard"));
  check(errs.length === 0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch (e) { check(false, "eccezione: " + String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok ? "\n✅ EXPORT OK" : "\n❌ EXPORT FALLITO");
process.exit(ok ? 0 : 1);
