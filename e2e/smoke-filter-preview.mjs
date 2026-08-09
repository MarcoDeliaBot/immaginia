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

  // ── L'ANTEPRIMA NON RITAGLIA PIU' (9/8 — Marco) ───────────────────────────
  // Il riquadro e' 48x48 e la foto e' 1:3: con `object-cover` il browser
  // riempiva il quadrato buttando via i due terzi dell'altezza, e di un
  // effetto si vedeva una fascia. Non si guarda la CLASSE, si guardano i
  // PIXEL DIPINTI: si fotografa il riquadro, lo si ridecodifica nel browser e
  // si leggono due punti. L'angolo deve essere fondo e il centro foto — col
  // ritaglio l'angolo sarebbe foto anche lui, ed e' il controllo negativo.
  await pg.evaluate(()=>new Promise((ok)=>{
    const c=window.__ed.canvas, f=window.__fabric;
    const cv=document.createElement("canvas"); cv.width=300; cv.height=900;
    const x=cv.getContext("2d");
    const g=x.createLinearGradient(0,0,0,900);
    g.addColorStop(0,"#ff0000"); g.addColorStop(0.5,"#c800c8"); g.addColorStop(1,"#0000ff");
    x.fillStyle=g; x.fillRect(0,0,300,900);
    f.Image.fromURL(cv.toDataURL("image/png"),(img)=>{
      img.set({left:420,top:120,scaleX:0.3,scaleY:0.3});
      c.add(img); c.setActiveObject(img);
      c.fire("selection:created",{selected:[img]}); c.requestRenderAll(); ok(1);
    });
  }));
  await pg.waitForTimeout(1200);
  const scatto = await pg.locator('[data-testid="filter-preview"]').first().screenshot();
  const px = await pg.evaluate(async (b64)=>{
    const im=new Image(); im.src=`data:image/png;base64,${b64}`; await im.decode();
    const cv=document.createElement("canvas");
    cv.width=im.naturalWidth; cv.height=im.naturalHeight;
    const x=cv.getContext("2d"); x.drawImage(im,0,0);
    const a=(px,py)=>[...x.getImageData(px,py,1,1).data].slice(0,3);
    // Il bordo sinistro a meta' altezza, non l'angolo: gli angoli sono
    // arrotondati e sotto ci si vede quello che sta dietro.
    return { l:cv.width, h:cv.height, bordo:a(5, cv.height>>1), centro:a(cv.width>>1, cv.height>>1) };
  }, scatto.toString("base64"));
  const neutro=(c)=>Math.max(...c)-Math.min(...c)<=14 && Math.min(...c)>=225;
  const acceso=(c)=>Math.max(...c)-Math.min(...c)>40;
  check(neutro(px.bordo),
    `il bordo del riquadro e' FONDO, non foto (${px.bordo}) — col ritaglio ci sarebbe la foto`);
  check(acceso(px.centro), `e al centro c'e' la foto (${px.centro})`);
} catch(e){ check(false,"eccezione: "+String(e).slice(0,160)); } finally { await b.close(); }
console.log(fallite.length?`\n❌ ${fallite.length} falliti`:"\n✅ ANTEPRIME EFFETTI OK");
process.exit(fallite.length?1:0);
