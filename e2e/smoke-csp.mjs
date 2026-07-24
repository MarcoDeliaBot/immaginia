// Verifica che la CSP non rompa l'app: nessuna violazione CSP su landing ed
// editor, e le pagine renderizzano.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage();
const cspViolations = [];
p.on("console", (m) => {
  const t = m.text();
  if (/violates the following Content Security Policy|Content Security Policy directive/i.test(t)) cspViolations.push(t);
});
let ok = true;
const check = (c, l) => { console.log(`${c?"PASS":"FAIL"} · ${l}`); if(!c) ok=false; };
try {
  // 1) LANDING
  await p.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForTimeout(2500);
  const landingText = await p.evaluate(() => document.body.innerText.length);
  check(landingText > 200, `landing renderizza (testo ${landingText} char)`);
  // il CSS/JS di Next deve essere applicato: cerchiamo un elemento con stile
  const styled = await p.evaluate(() => {
    const el = document.querySelector('a,button');
    return el ? getComputedStyle(el).cursor : "";
  });
  check(!!styled, `stili applicati (cursor: ${styled})`);

  // 2) EDITOR (demo) — deve caricare senza violazioni; su prod __ed non è esposto
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForTimeout(4000);
  const editorHasCanvas = await p.evaluate(() => !!document.querySelector("canvas"));
  check(editorHasCanvas, "editor: il canvas è presente (script non bloccati)");
  // un font self-hosted deve essere disponibile (font-src 'self')
  const fontOk = await p.evaluate(async () => {
    try { await document.fonts.load('16px "Poppins"'); return document.fonts.check('16px "Poppins"'); } catch { return false; }
  });
  check(fontOk, "font self-hosted caricato (font-src ok)");

  check(cspViolations.length === 0, `nessuna violazione CSP (${cspViolations.length})`);
  if (cspViolations.length) console.log("VIOLAZIONI:\n" + cspViolations.slice(0,6).join("\n"));
} catch(e){ check(false, "eccezione: "+String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok?"\n✅ CSP OK":"\n❌ CSP PROBLEMI"); process.exit(ok?0:1);
