// Verifica che i nuovi font (ondata #F3) si applichino nell'editor e che il CSS
// self-hosted li renda disponibili (document.fonts.load li trova).
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage();
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });
  const NEW = ["Bangers", "Alegreya", "IBM Plex Mono", "Kaushan Script", "Heebo"];
  for (const fam of NEW) {
    const res = await p.evaluate(async (family) => {
      const ed = window.__ed;
      ed.addText?.(family);
      const c = ed.canvas;
      const txt = c.getObjects().reverse().find((o) => o.type && o.type.includes("text"));
      c.setActiveObject(txt);
      ed.changeFontFamily(family);
      // aspetta il caricamento reale del font self-hosted
      try { await document.fonts.load(`16px "${family}"`); } catch {}
      return {
        applied: txt.fontFamily === family,
        available: document.fonts.check(`16px "${family}"`),
      };
    }, fam);
    check(res.applied && res.available, `"${fam}": applicato=${res.applied}, disponibile=${res.available}`);
  }
} catch (e) { check(false, "eccezione: " + String(e)); }
finally { await b.close(); }
console.log(ok ? "\n✅ NEW FONTS OK" : "\n❌ NEW FONTS FALLITO");
process.exit(ok ? 0 : 1);
