// ANTEPRIME DEGLI EFFETTI (29/7 — Marco: «negli effetti non ci sono le
// anteprime»). Prima c'era solo il nome: «kodachrome» o «brownie» non dicono
// niente a chi non li ha mai visti, e si finiva per provarli a uno a uno sul
// disegno vero. Le anteprime usano i filtri del BROWSER, quindi funzionano
// anche sulle immagini che non ci e' permesso leggere.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const fallite=[]; const check=(c,m)=>{console.log(c?"  OK":"  FAIL",m); if(!c) fallite.push(m);};
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:["--no-sandbox"] });
const pg = await b.newPage({ viewport:{width:1500,height:950} });
const j=(x)=>(r)=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(x)});
await pg.route("**/api/auth/session**", j({})); await pg.route("**/api/subscriptions/**", j({data:{active:true}})); await pg.route("**/api/admin/me**", j({role:"user"}));
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAFklEQVQIW2P8z8DwnwEJMDIwMDAgCwEAJAoDAcqQqPYAAAAASUVORK5CYII=","base64");
await pg.route("https://esterno.example/**", (r)=>r.fulfill({status:200,contentType:"image/png",body:png}));
try {
  await pg.goto(`${BASE_URL}/demo`,{waitUntil:"domcontentloaded",timeout:60000});
  await pg.waitForFunction(()=>Boolean(window.__ed&&window.__fabric),undefined,{timeout:45000});
  // Immagine ESTERNA e senza permesso: il foglio resta "sporco", ed e' il caso
  // in cui le anteprime calcolate sui pixel non potrebbero esistere.
  await pg.evaluate(()=>new Promise((ok)=>{
    const c=window.__ed.canvas, f=window.__fabric;
    f.Image.fromURL("https://esterno.example/f.png",(img)=>{
      img.set({left:100,top:100,scaleX:150,scaleY:150});
      c.add(img); c.setActiveObject(img);
      c.fire("selection:created",{selected:[img]}); c.requestRenderAll(); ok(1);
    });
  }));
  await pg.waitForTimeout(700);
  const sporco = await pg.evaluate(()=>{ try{ window.__ed.canvas.toDataURL(); return false; } catch { return true; }});
  check(sporco, "il foglio e' 'sporco': e' il caso difficile");
  await pg.locator('[data-testid="ft-filters"]').click();
  await pg.waitForTimeout(1200);
  const n = await pg.locator('[data-testid="filter-preview"]').count();
  check(n >= 10, `ogni effetto mostra la sua anteprima (${n})`);
  const diversi = await pg.$$eval('[data-testid="filter-preview"]', (im)=>
    new Set(im.map((e)=>getComputedStyle(e).filter)).size);
  check(diversi >= 8, `le anteprime sono davvero DIVERSE fra loro (${diversi} filtri distinti)`);
} catch(e){ check(false,"eccezione: "+String(e).slice(0,160)); } finally { await b.close(); }
console.log(fallite.length?`\n❌ ${fallite.length} falliti`:"\n✅ ANTEPRIME EFFETTI OK");
process.exit(fallite.length?1:0);
