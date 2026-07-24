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
  // apri Elementi
  await p.locator('[data-testid="sidebar-shapes"]').click();
  await p.waitForTimeout(500);
  // cerca i button
  const search = p.locator('[data-testid="shapes-search"]');
  await search.fill("button");
  await p.waitForSelector('[data-button-id]', { timeout: 10000 });
  check(true, "sezione Bottoni visibile dopo ricerca button");
  // apri il menu del primo button
  const card = p.locator('[data-button-id]').first().locator("xpath=..");
  await card.hover();
  await card.locator('[data-testid="element-menu-trigger"]').click({ force: true });
  await p.waitForSelector('[data-testid="element-menu-popover"]', { timeout: 8000 });
  check(true, "menu '...' aperto");
  // tag mostrati
  const tagCount = await p.locator('[data-testid="element-menu-popover"] span').count();
  check(tagCount > 0, `tag mostrati nel menu (${tagCount})`);
  const hasSimilar = await p.locator('[data-testid="element-menu-similar"]').count();
  const hasReport = await p.locator('[data-testid="element-menu-report"]').count();
  check(hasSimilar > 0 && hasReport > 0, "voci 'Trova simili' e 'Segnala' presenti");
  // click Trova simili → cambia la ricerca
  await p.locator('[data-testid="element-menu-similar"]').click();
  await p.waitForTimeout(400);
  const q = await search.inputValue();
  check(q && q && q !== "button", `'Trova simili' ha cambiato la ricerca (ora: ${q})`);
  check(errs.length===0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch(e){ check(false, "eccezione: "+String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok?"\n✅ ELEM MENU OK":"\n❌ ELEM MENU FALLITO"); process.exit(ok?0:1);
