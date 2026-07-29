// ANTEPRIME DEI LIVELLI COL FOGLIO "SPORCO" (29/7 — Marco: «non vedo le
// anteprime nei livelli»).
//
// Basta UN'immagine venuta da un altro dominio senza permesso perche' il
// browser vieti la lettura dei pixel su TUTTO il foglio: `toDataURL` fallisce
// per ogni oggetto, e le anteprime spariscono in blocco. Qui si riproduce
// esattamente quella condizione e si verifica che le immagini abbiano comunque
// la loro miniatura.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const fallite=[]; const check=(c,m)=>{console.log(c?"  OK":"  FAIL",m); if(!c) fallite.push(m);};
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:["--no-sandbox"] });
const pg = await b.newPage({ viewport:{width:1500,height:950} });
const j=(x)=>(r)=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(x)});
await pg.route("**/api/auth/session**", j({})); await pg.route("**/api/subscriptions/**", j({data:{active:true}})); await pg.route("**/api/admin/me**", j({role:"user"}));
// Un dominio finto che serve un'immagine SENZA intestazione CORS: e' la
// condizione che sporca il foglio.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAFklEQVQIW2P8z8DwnwEJMDIwMDAgCwEAJAoDAcqQqPYAAAAASUVORK5CYII=","base64");
await pg.route("https://esterno.example/**", (r) => r.fulfill({ status:200, contentType:"image/png", body: png }));
try {
  await pg.goto(`${BASE_URL}/demo`,{waitUntil:"domcontentloaded",timeout:60000});
  await pg.waitForFunction(()=>Boolean(window.__ed&&window.__fabric),undefined,{timeout:45000});
  await pg.evaluate(()=>new Promise((ok)=>{
    const c=window.__ed.canvas, f=window.__fabric;
    f.Image.fromURL("https://esterno.example/foto.png",(img)=>{
      img.set({left:80,top:80,scaleX:200,scaleY:200});
      c.add(img); c.setActiveObject(img);
      c.fire("selection:created",{selected:[img]}); c.requestRenderAll(); ok(1);
    });  // SENZA crossOrigin: e' cosi' che un'immagine sporca il foglio
  }));
  await pg.waitForTimeout(900);
  const sporco = await pg.evaluate(()=>{ try { window.__ed.canvas.toDataURL(); return false; } catch { return true; }});
  check(sporco, "il foglio e' davvero 'sporco' (altrimenti la prova non prova niente)");
  await pg.locator('[data-testid="ft-position"]').click();
  await pg.locator('[data-testid="ft-show-layers"]').click();
  await pg.waitForSelector('[data-testid="layer-row"]',{timeout:10000});
  await pg.waitForTimeout(600);
  const conMiniatura = await pg.$$eval('[data-testid="layer-thumb"]', (n)=>n.filter(e=>e.querySelector("img")).length);
  check(conMiniatura >= 1, `l'immagine ha comunque la sua anteprima (${conMiniatura})`);
} catch(e){ check(false,"eccezione: "+String(e).slice(0,160)); } finally { await b.close(); }
console.log(fallite.length?`\n❌ ${fallite.length} falliti`:"\n✅ ANTEPRIME OK");
process.exit(fallite.length?1:0);
