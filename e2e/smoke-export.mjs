// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// Verifica che le funzioni di export estratte funzionino: ogni save* deve
// avviare un download senza errori JS.
import { chromium } from "playwright";
import { launchOptions } from "./smoke-env.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";
const b = await chromium.launch(launchOptions);
const ctx = await b.newContext({ acceptDownloads: true });
const p = await ctx.newPage();
let ok = true;
const errs = [];
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::/.test(s);
p.on("console", (m) => { if (m.type() === "error" && !noise(m.text())) errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

async function expectDownload(label, fn) {
  try {
    const [dl] = await Promise.all([
      p.waitForEvent("download", { timeout: 12000 }),
      p.evaluate(fn),
    ]);
    const name = dl.suggestedFilename();
    check(!!name, `${label} → download "${name}"`);
  } catch (e) {
    check(false, `${label} → ${String(e).slice(0, 80)}`);
  }
}

try {
  const registroEditor = await apriEditorReale(p);
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });
  await p.evaluate(() => {
    const ed = window.__ed;
    ed.addText?.("Export test");
    ed.addRectangle?.();
  });
  await p.waitForTimeout(400);
  // WEBP PER PRIMO, E NON E' UN CAPRICCIO D'ORDINE (29/7, voce 2g).
  // Dal ponte pigro il modulo di export arriva al PRIMO uso: quindi la prima
  // chiamata della sessione e' l'unica che attraversa il caricamento. E webp
  // e' anche l'unica che RESTITUISCE un valore — `false` se il browser non sa
  // produrlo — letto dalla barra per mostrare l'avviso. Se il ponte tornasse
  // una promessa non attesa, quel controllo leggerebbe sempre "vero" e
  // l'avviso non uscirebbe mai: un difetto che nessun errore segnala.
  await expectDownload("saveWebp (primo uso: carica il modulo)", () =>
    window.__ed.saveWebp("test"),
  );
  const esitoWebp = await p.evaluate(async () => await window.__ed.saveWebp("test2"));
  check(esitoWebp === true, `saveWebp torna un valore vero e proprio (${esitoWebp})`);
  await expectDownload("savePng", () => window.__ed.savePng("test"));
  await expectDownload("saveJpg", () => window.__ed.saveJpg("test"));
  await expectDownload("saveSvg", () => window.__ed.saveSvg("test"));
  await expectDownload("savePngTransparent", () => window.__ed.savePngTransparent("test"));
  await expectDownload("savePdf", () => window.__ed.savePdf("test", "standard"));
  check(errs.length === 0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch (e) { check(false, "eccezione: " + String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok ? "\n✅ EXPORT OK" : "\n❌ EXPORT FALLITO");
process.exit(ok ? 0 : 1);
