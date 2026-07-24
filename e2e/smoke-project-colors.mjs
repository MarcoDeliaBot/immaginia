import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
let ok = true; const errs = [];
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::/.test(s);
p.on("console", (m) => { if (m.type()==="error" && !noise(m.text())) errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
const check = (c,l)=>{console.log(`${c?"PASS":"FAIL"} · ${l}`); if(!c) ok=false;};
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil:"domcontentloaded", timeout:45000 });
  await p.waitForFunction(()=>!!window.__ed, { timeout:45000 });
  // colori distinti nel progetto
  const colors = await p.evaluate(() => {
    const ed = window.__ed; const c = ed.canvas;
    ed.changeBackground?.("#0a2a52");
    ed.addRectangle?.(); let r = c.getObjects().find(o=>o.type==="rect"&&o.name!=="clip"); r && r.set({fill:"#e11d48"});
    ed.addCircle?.(); let ci = c.getObjects().find(o=>o.type==="circle"); ci && ci.set({fill:"#22c55e"});
    ed.addText?.("Ciao"); let t = c.getObjects().reverse().find(o=>o.type&&o.type.includes("text")); t && t.set({fill:"#f59e0b"});
    c.discardActiveObject(); c.requestRenderAll();
    return ed.getProjectColors();
  });
  check(Array.isArray(colors) && colors.length >= 3, `getProjectColors raccoglie i colori (${colors.length}: ${colors.slice(0,6).join(", ")})`);
  check(colors.includes("#0a2a52") && colors.includes("#e11d48"), "include lo sfondo navy e il rosso del rettangolo");
  // apri il picker fill: seleziona un oggetto poi toolbar-fill
  await p.evaluate(() => { const ed=window.__ed; const o=ed.canvas.getObjects().find(x=>x.type==="rect"&&x.name!=="clip"); ed.canvas.setActiveObject(o); ed.canvas.requestRenderAll(); });
  await p.waitForTimeout(400);
  await p.locator('[data-testid="toolbar-fill"]').click();
  await p.waitForSelector('[data-testid="project-colors"]', { timeout: 8000 });
  const swatches = await p.locator('[data-project-color]').count();
  check(swatches >= 3, `sezione "Colori del progetto" con swatch (${swatches})`);
  // clic su uno swatch cambia il fill
  await p.locator('[data-project-color="#22c55e"]').first().click();
  await p.waitForTimeout(300);
  const fill = await p.evaluate(() => { const o = window.__ed.canvas.getActiveObject(); return o && o.get("fill"); });
  check(fill === "#22c55e", `clic sullo swatch applica il colore (fill: ${fill})`);
  check(errs.length===0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch(e){ check(false, "eccezione: "+String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok?"\n✅ PROJECT COLORS OK":"\n❌ PROJECT COLORS FALLITO"); process.exit(ok?0:1);
