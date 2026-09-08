import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
const ok=[],ko=[]; const check=(c,m)=>{(c?ok:ko).push(m);console.log(c?"  ✅":"  ❌",m);};
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
await p.addInitScript(() => { try { localStorage.setItem("immaginia.lang","it"); } catch {} });
await p.goto(`${BASE_URL}/demo`, { waitUntil:"domcontentloaded", timeout:60000 });
await p.waitForSelector('[data-testid="sidebar-aiuto"]', { timeout:45000 });
await p.click('[data-testid="sidebar-aiuto"]');
await p.click('[data-testid="aiuto-tutorial"]');
await p.waitForSelector('[data-testid="help-panel"]', { timeout:5000 });
check(await p.locator('[data-testid="help-fab"]').count() === 0, "nessun pulsante viola flottante: l'aiuto si apre dal menu laterale");
const nTopics = await p.locator('[data-testid="help-list"] button').count();
check(nTopics >= 10, `pannello aperto con ${nTopics} argomenti`);
// ricerca
await p.fill('[data-testid="help-search"]', "colore");
await p.waitForTimeout(300);
check(await p.locator('[data-testid="help-topic-colors"]').count() === 1 && await p.locator('[data-testid="help-list"] button').count() <= 3, "ricerca 'colore' filtra sull'argomento colori");
// apri un argomento
await p.click('[data-testid="help-topic-colors"]');
await p.waitForSelector('[data-testid="help-detail"]', { timeout:5000 });
check(await p.locator('[data-testid="assist-demo"]').count() === 1, "demo animata mostrata");
check((await p.locator('[data-testid="help-detail"] ol li').count()) >= 2, "passi scritti (lista numerata)");
check(await p.locator('[data-testid="help-listen"]').count() === 1, "bottone 'Ascolta' (voce) presente");
check(/riempimento|Bordo|colore/i.test(await p.textContent('[data-testid="help-detail"]')), "i passi parlano di colore/bordo");
// ascolta → stato parla
await p.click('[data-testid="help-listen"]');
await p.waitForTimeout(400);
check(/Ferma|Ascolta/.test(await p.textContent('[data-testid="help-listen"]')), "il bottone voce reagisce al click");
// indietro
await p.click('[data-testid="help-back"]');
await p.waitForSelector('[data-testid="help-list"]', { timeout:5000 });
check(await p.locator('[data-testid="help-list"]').count() === 1, "«Indietro» torna all'elenco");
// screenshot elenco + dettaglio
await p.fill('[data-testid="help-search"]', "");
await p.waitForTimeout(200);
await scattoDiagnostico(p, { path:"e2e/out-help-list.png", clip:{x:1030,y:70,width:370,height:600} });
await p.click('[data-testid="help-topic-remove-bg"]');
await p.waitForSelector('[data-testid="help-detail"]');
await p.waitForTimeout(500);
await scattoDiagnostico(p, { path:"e2e/out-help-detail.png", clip:{x:1030,y:70,width:370,height:600} });
console.log(`\n═══ ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length){ console.log("FALLITI:", ko.join(" | ")); process.exitCode=1; }
await b.close();
