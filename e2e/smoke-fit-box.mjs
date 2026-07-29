// Adatta il riquadro (29/7) + formati raggruppati per social (voce 2k).
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const fallite=[]; const check=(c,m)=>{console.log(c?"  OK":"  FAIL",m); if(!c) fallite.push(m);};
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:["--no-sandbox"] });
const pg = await b.newPage({ viewport:{width:1500,height:950} });
const j=(x)=>(r)=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(x)});
await pg.route("**/api/auth/session**", j({})); await pg.route("**/api/subscriptions/**", j({data:{active:true}})); await pg.route("**/api/admin/me**", j({role:"user"}));
try {
  await pg.goto(`${BASE_URL}/demo`,{waitUntil:"domcontentloaded",timeout:60000});
  await pg.waitForFunction(()=>Boolean(window.__ed&&window.__fabric),undefined,{timeout:45000});
  // Immagine 4x4 con UN SOLO pixel opaco: il riquadro deve stringersi tantissimo.
  await pg.evaluate(()=>new Promise((ok)=>{
    const c=document.createElement("canvas"); c.width=40; c.height=40;
    const x=c.getContext("2d"); x.fillStyle="rgba(255,0,0,1)"; x.fillRect(10,10,8,8);
    window.__fabric.Image.fromURL(c.toDataURL(),(img)=>{
      img.set({left:100,top:100,scaleX:5,scaleY:5});
      window.__ed.canvas.add(img); window.__ed.canvas.setActiveObject(img);
      window.__ed.canvas.fire("selection:created",{selected:[img]});
      window.__ed.canvas.requestRenderAll(); ok(1);
    });
  }));
  await pg.waitForTimeout(700);
  const prima = await pg.evaluate(()=>{const o=window.__ed.canvas.getActiveObject();
    return {w:Math.round(o.width),h:Math.round(o.height),l:Math.round(o.left),t:Math.round(o.top)};});
  check(prima.w===40, `si parte con il riquadro pieno (${prima.w}×${prima.h})`);
  await pg.locator('[data-testid="ft-fit-box"]').click();
  await pg.waitForTimeout(1200);
  const dopo = await pg.evaluate(()=>{const o=window.__ed.canvas.getActiveObject();
    return {w:Math.round(o.width),h:Math.round(o.height),l:Math.round(o.left),t:Math.round(o.top)};});
  check(dopo.w===8 && dopo.h===8, `il riquadro si stringe sul contenuto (${dopo.w}×${dopo.h})`);
  // il soggetto NON si deve muovere: 10px di margine × scala 5 = 50
  check(dopo.l===prima.l+50 && dopo.t===prima.t+50, `il soggetto resta dov'era (${dopo.l},${dopo.t})`);
  // ── 2k ──
  await pg.locator('[data-testid="navbar-new"]').click();
  await pg.waitForTimeout(1200);
  const reti = await pg.evaluate(()=>[...document.querySelectorAll("h3")].map(e=>e.textContent.trim()));
  check(reti.includes("Instagram") && reti.includes("TikTok") && reti.includes("LinkedIn"),
    `i formati sono raggruppati per social (${reti.slice(0,6).join(", ")})`);
} catch(e){ check(false,"eccezione: "+String(e).slice(0,160)); } finally { await b.close(); }
console.log(fallite.length?`\n❌ ${fallite.length} falliti`:"\n✅ RIQUADRO + FORMATI OK");
process.exit(fallite.length?1:0);
