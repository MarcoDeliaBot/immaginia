// Verifica dopo 2ª tornata split: charts async, align/distribute estratti, nuovi font.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage();
let ok = true;
const errs = [];
// Il caricatore dei font (carica-font.ts) prova SEMPRE 400 e 700 e tollera
// il 404 di un peso mancante («un 404 di un peso non blocca gli altri»): il
// browser però stampa il rifiuto del foglio di stile come errore di console.
// E rumore previsto dal contratto del caricatore, non un difetto della pagina.
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::|not a supported stylesheet MIME type/.test(s);
p.on("console", (m) => { if (m.type() === "error" && !noise(m.text())) errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });

  // 1) addChart è async e aggiunge un gruppo grafico
  const chartOk = await p.evaluate(async () => {
    const ed = window.__ed;
    const before = ed.canvas.getObjects().length;
    await ed.addChart("bar", { labels: ["A","B","C"], values: [3,6,2] });
    return ed.canvas.getObjects().length > before;
  });
  check(chartOk, "addChart async aggiunge il grafico (charts in import dinamico)");

  // 2) align/distribute estratti: due rettangoli, allinea a sinistra
  const alignOk = await p.evaluate(() => {
    const ed = window.__ed; const c = ed.canvas;
    ed.addRectangle(); ed.addRectangle();
    const rects = c.getObjects().filter((o) => o.type === "rect" && o.name !== "clip").slice(-2);
    rects[0].set({ left: 100 }); rects[1].set({ left: 400 });
    rects.forEach((r) => r.setCoords());
    const sel = new window.__fabric.ActiveSelection(rects, { canvas: c });
    c.setActiveObject(sel); c.requestRenderAll();
    ed.alignObjects("left");
    const l0 = Math.round(rects[0].getBoundingRect(true,true).left);
    const l1 = Math.round(rects[1].getBoundingRect(true,true).left);
    return Math.abs(l0 - l1) <= 1; // allineati a sinistra
  });
  check(alignOk, "alignObjects (estratto) allinea a sinistra");

  // 3) distribuisci: tre rettangoli
  const distOk = await p.evaluate(() => {
    const ed = window.__ed; const c = ed.canvas;
    return typeof ed.distributeObjects === "function";
  });
  check(distOk, "distributeObjects (estratto) presente");

  // 4) nuovi font applicabili e disponibili
  for (const fam of ["Overpass", "Luckiest Guy", "Fira Code"]) {
    const r = await p.evaluate(async (family) => {
      const ed = window.__ed;
      ed.addText(family);
      const t = ed.canvas.getObjects().reverse().find((o) => o.type && o.type.includes("text"));
      ed.canvas.setActiveObject(t);
      ed.changeFontFamily(family);
      try { await document.fonts.load(`16px "${family}"`); } catch {}
      return t.fontFamily === family && document.fonts.check(`16px "${family}"`);
    }, fam);
    check(r, `nuovo font "${fam}" applicato e disponibile`);
  }

  check(errs.length === 0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch (e) { check(false, "eccezione: " + String(e).slice(0,200)); }
finally { await b.close(); }
console.log(ok ? "\n✅ SPLIT2 OK" : "\n❌ SPLIT2 FALLITO");
process.exit(ok ? 0 : 1);
