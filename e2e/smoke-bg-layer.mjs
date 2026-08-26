// Verifica il livello "Sfondo" nel pannello Livelli (Marco 23/7).
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });
  // sfondo navy come nell'esempio Canva + un rettangolo VERO (non il workspace)
  await p.evaluate(() => {
    const ed = window.__ed;
    ed.addRectangle?.();
    const c = ed.canvas;
    const r = c.getObjects().find((o) => o.type === "rect" && o.name !== "clip");
    if (r) { r.set({ fill: "#e11d48" }); }
    ed.changeBackground?.("#0a2a52"); // navy sul workspace
    c.discardActiveObject(); c.requestRenderAll();
    // riseleziona il rettangolo per far comparire la floating toolbar
    if (r) c.setActiveObject(r);
    c.requestRenderAll();
  });
  await p.waitForTimeout(500);
  // apri il pannello Livelli con la scorciatoia Alt+1
  await p.keyboard.press("Alt+1");
  await p.waitForSelector('[data-testid="layers-list"]', { timeout: 15000 });
  await p.waitForSelector('[data-testid="layer-background"]', { timeout: 10000 });
  check(true, "riga Sfondo presente nel pannello Livelli");
  // lo swatch riflette il navy del workspace
  const bgColor = await p.evaluate(() => {
    const row = document.querySelector('[data-testid="layer-background"]');
    const sw = row?.querySelector("div[style]");
    return sw ? getComputedStyle(sw).backgroundColor : null;
  });
  check(!!bgColor && /10,\s*42,\s*82/.test(bgColor), `swatch riflette il navy dello sfondo (${bgColor})`);
  // screenshot del pannello Livelli con la riga Sfondo
  await scattoDiagnostico(p, { path: "e2e/_bg-layer.png" });
  // click sullo sfondo → apre le impostazioni sfondo
  await p.locator('[data-testid="layer-background"]').click();
  await p.waitForTimeout(500);
  const wentToSettings = await p.evaluate(() =>
    document.body.innerText.toLowerCase().includes("background") ||
    document.body.innerText.toLowerCase().includes("sfondo"));
  check(wentToSettings, "click sullo sfondo apre le impostazioni sfondo");
  console.log("screenshot: e2e/_bg-layer.png");

  // ── L'IMMAGINE DI SFONDO NON SI TOCCA (7/8, Marco) ────────────────────────
  // «quando l'immagine è impostata come sfondo non può essere toccata o
  // spostata, come fa Canva».
  // ⚠️ Misurato il 7/8 PRIMA di correggere: `selectable: true`, `evented:
  // true`, `hasControls: true`. Sono quelli i tre numeri che dimostravano il
  // difetto.
  // ⚠️ Nella stessa misura avevo scritto anche «e un `set({left})` la
  // spostava»: vero, ma NON era una prova di niente — in Fabric `set` scrive
  // sempre la proprieta', anche su un oggetto bloccato. Resta scritto perche'
  // e' il tipo di dato che sembra confermare la diagnosi e non la conferma.
  const PNG =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAF0lEQVR42mP8z8BQz0AEYBxVSF+FAAsvBAP8CIeJAAAAAElFTkSuQmCC";
  await p.evaluate((u) => window.__ed.setBackgroundImage(u), PNG);
  await p.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.isPageBackground),
    { timeout: 10000 },
  );

  // ⚠️ IL PUNTO SU CUI MISURARE NON E' IL CENTRO DEL FOGLIO, ed e' un difetto
  // che ha preso il collaudo (7/8). Al centro c'e' il rettangolo rosso che
  // questa suite crea all'inizio: cliccando li' si prende LUI, quindi «il clic
  // non ha preso lo sfondo» risultava vero anche con lo sfondo sbloccato.
  // Rompendo il blocco apposta, quei controlli restavano verdi — cioe'
  // passavano per il motivo sbagliato, che e' peggio di non averli.
  // Si misura in un punto **dentro il foglio e lontano dal rettangolo**: li'
  // sotto c'e' solo lo sfondo, quindi la risposta parla di lui.
  const punto = await p.evaluate(() => {
    const c = window.__ed.canvas;
    const foglio = c.getObjects().find((o) => o.name === "clip");
    const r = foglio.getBoundingRect(true);
    const zoom = c.getZoom();
    const vt = c.viewportTransform;
    // al 12% dall'angolo in alto a sinistra del foglio
    const x = r.left + r.width * 0.12;
    const y = r.top + r.height * 0.12;
    return {
      scenaX: x,
      scenaY: y,
      schermoX: x * zoom + vt[4] + c._offset.left,
      schermoY: y * zoom + vt[5] + c._offset.top,
    };
  });

  const m = await p.evaluate((pt) => {
    const c = window.__ed.canvas;
    const bg = c.getObjects().find((o) => o.isPageBackground);
    // `selectable: false` da solo non basterebbe — e' `evented` che decide se
    // il mouse lo vede. Si chiede a Fabric, invece di dedurlo dai flag.
    const bersaglio = c.findTarget({ clientX: pt.schermoX, clientY: pt.schermoY }, false);
    return {
      // ⚠️ Il contenimento si calcola dal rettangolo, non con
      // `new fabric.Point`: `window.fabric` puo' non essere esposto, e una
      // prova che si schianta su una dipendenza sua non misura niente.
      copertoSoloDalloSfondo: (() => {
        const r = bg.getBoundingRect(true);
        return (
          pt.scenaX >= r.left &&
          pt.scenaX <= r.left + r.width &&
          pt.scenaY >= r.top &&
          pt.scenaY <= r.top + r.height
        );
      })(),
      selectable: bg.selectable === true,
      evented: bg.evented === true,
      controlli: bg.hasControls === true,
      bloccato: bg.lockMovementX === true && bg.lockMovementY === true,
      bersaglioELoSfondo: bersaglio === bg,
    };
  }, punto);
  check(!m.selectable, `la foto di sfondo non e' selezionabile (selectable=${m.selectable})`);
  check(!m.evented, `il mouse non la vede (evented=${m.evented})`);
  check(!m.controlli, `non ha le maniglie (hasControls=${m.controlli})`);
  check(m.bloccato, "porta comunque i blocchi di movimento (cintura e bretelle)");
  // ⚠️ CONTROLLO POSITIVO PRIMA DEL NEGATIVO: se il punto scelto non fosse
  // nemmeno sopra la foto, «il clic non prende lo sfondo» sarebbe vero e non
  // vorrebbe dire niente. Prima si verifica che li' sotto lo sfondo ci sia.
  check(m.copertoSoloDalloSfondo, "il punto scelto e' davvero sopra la foto di sfondo");
  check(!m.bersaglioELoSfondo, "e cliccandolo il mouse NON prende lo sfondo");

  // ⚠️ IL TRASCINAMENTO VERO, COL MOUSE. La prima stesura provava a spostarla
  // con `set({left})` ed era una prova sbagliata: in Fabric `set` scrive sempre
  // la proprieta', i `lock*` valgono per l'interazione. Cosi' falliva su un
  // codice giusto. Quello che Marco ha chiesto — «non può essere toccata o
  // spostata» — riguarda il mouse, quindi si misura col mouse.
  const primaDelTrascinamento = await p.evaluate(
    () => window.__ed.canvas.getObjects().find((o) => o.isPageBackground).left,
  );
  await p.mouse.move(punto.schermoX, punto.schermoY);
  await p.mouse.down();
  await p.mouse.move(punto.schermoX + 150, punto.schermoY + 90, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(300);
  const dopoIlTrascinamento = await p.evaluate(() => {
    const c = window.__ed.canvas;
    const bg = c.getObjects().find((o) => o.isPageBackground);
    return { left: bg.left, attivo: c.getActiveObject() === bg };
  });
  check(
    Math.abs(dopoIlTrascinamento.left - primaDelTrascinamento) < 1,
    `trascinando sopra la foto (dove non c'e' altro) NON si muove (${primaDelTrascinamento} -> ${dopoIlTrascinamento.left})`,
  );
  check(!dopoIlTrascinamento.attivo, "e non viene nemmeno selezionata dal trascinamento");

  // ⚠️ SOPRAVVIVE AL RICARICAMENTO, ed e' il controllo che vale piu' di tutti:
  // `selectable` e `evented` NON viaggiano nel JSON. Senza la normalizzazione
  // al caricamento il blocco varrebbe solo nella sessione in cui hai messo la
  // foto, e riaprendo il progetto domani tornerebbe trascinabile — un difetto
  // che provando subito dopo aver scritto il codice non si vede.
  const dopoRicarica = await p.evaluate(async () => {
    const ed = window.__ed;
    const json = JSON.stringify(ed.canvas.toJSON(["isPageBackground", "name"]));
    ed.loadJson(json);
    await new Promise((r) => setTimeout(r, 1200));
    const bg = ed.canvas.getObjects().find((o) => o.isPageBackground);
    if (!bg) return { trovato: false };
    return { trovato: true, selectable: bg.selectable === true, evented: bg.evented === true };
  });
  check(dopoRicarica.trovato, "dopo il ricaricamento la foto di sfondo c'e' ancora");
  check(
    dopoRicarica.trovato && !dopoRicarica.selectable && !dopoRicarica.evented,
    `e resta bloccata anche dopo il ricaricamento (selectable=${dopoRicarica.selectable}, evented=${dopoRicarica.evented})`,
  );

  // ── NON COMPARE DUE VOLTE NEI LIVELLI ─────────────────────────────────────
  // Prima stava sia nell'elenco normale sia nella riga «Sfondo» in fondo, e
  // dall'elenco la si poteva trascinare davanti al disegno.
  await p.keyboard.press("Alt+1");
  await p.waitForSelector('[data-testid="layers-list"]', { timeout: 15000 });
  const righeSfondo = await p.evaluate(() => {
    const lista = document.querySelector('[data-testid="layers-list"]');
    return (lista?.innerText || "").split(/\r?\n/).filter((r) => /^\s*Sfondo/i.test(r)).length;
  });
  check(righeSfondo <= 1, `la foto non compare come livello normale (righe «Sfondo»: ${righeSfondo})`);

  // ── E SI PUO' TOGLIERE ────────────────────────────────────────────────────
  // ⚠️ Senza questa via d'uscita il blocco sarebbe una trappola: chi mette una
  // foto per sbaglio non potrebbe piu' levarla, perche' il clic le passa
  // attraverso.
  await p.locator('[data-testid="layer-background"]').click();
  await p.waitForSelector('[data-testid="bg-photo-remove"]', { timeout: 10000 });
  check(true, "il pannello Sfondo offre di togliere la foto");
  await p.locator('[data-testid="bg-photo-remove"]').click();
  await p.waitForFunction(
    () => !window.__ed.canvas.getObjects().some((o) => o.isPageBackground),
    { timeout: 10000 },
  );
  check(true, "e premendolo la foto di sfondo se ne va davvero");
} catch (e) { check(false, "eccezione: " + String(e).slice(0,200)); }
finally { await b.close(); }
console.log(ok ? "\n✅ BG LAYER OK" : "\n❌ BG LAYER FALLITO");
process.exit(ok ? 0 : 1);
