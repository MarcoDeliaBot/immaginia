import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage();
let ok = true; const errs = [];
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::/.test(s);
p.on("console", (m) => { if (m.type()==="error" && !noise(m.text())) errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
const check = (c,l)=>{console.log(`${c?"PASS":"FAIL"} · ${l}`); if(!c) ok=false;};
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil:"domcontentloaded", timeout:45000 });
  await p.waitForFunction(()=>!!window.__ed, { timeout:45000 });
  const r = await p.evaluate(() => {
    const ed = window.__ed; const c = ed.canvas;
    const before = c.getObjects().length;
    ed.addButtonElement("solid-red");        // rect singolo
    ed.addButtonElement("gradient-green");   // gradiente
    ed.addButtonElement("outline-ghost");    // outline
    ed.addButtonElement("arrow-dark");       // gruppo con freccia
    ed.addButtonElement("arrow-circle");     // gruppo con cerchio+freccia
    const objs = c.getObjects();
    const added = objs.length - before;
    const buttons = objs.filter((o)=>o.name==="button");
    // il gradiente: il rect deve avere fill oggetto (Gradient)
    const grad = buttons.find((o)=> (o.type==="rect" && o.fill && typeof o.fill==="object"));
    // la freccia: un gruppo con >1 figli
    const grp = buttons.find((o)=> o.type==="group");
    return { added, nButtons: buttons.length, hasGradient: !!grad, hasGroup: !!grp };
  });
  check(r.added === 5, `5 button aggiunti (aggiunti: ${r.added})`);
  check(r.nButtons === 5, `5 oggetti name="button" (${r.nButtons})`);
  check(r.hasGradient, "un button ha fill gradiente");
  check(r.hasGroup, "i button con freccia sono gruppi");
  check(errs.length===0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch(e){ check(false, "eccezione: "+String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok?"\n✅ BUTTONS OK":"\n❌ BUTTONS FALLITO"); process.exit(ok?0:1);
