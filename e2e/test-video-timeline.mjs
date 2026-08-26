// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — LA TIMELINE MULTI-TRACCIA (28/7).
//
// Prima il montaggio era un ELENCO di schede: le clip in fila, e i testi da
// nessuna parte — avevano un tempo che si poteva solo digitare in due caselle,
// senza vedere dove cadesse rispetto alle immagini.
//
// Questa prova verifica che il tempo sia diventato SPAZIO: tre tracce, una
// barra per ogni testo, il trascinamento che cambia l'istante, i bordi che
// cambiano la durata, lo zoom che cambia la scala e la testina che segue.
// Misura le POSIZIONI in pixel, non l'esistenza degli elementi: una barra che
// c'è ma non si muove sarebbe verde in un test scritto male.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (c, m) => (c ? pass(m) : fail(m));

const BASE = process.env.E2E_BASE_URL || `${BASE_URL}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await page.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});
const errori = [];
page.on("console", (m) => { if (m.type() === "error") errori.push(m.text()); });
page.on("pageerror", (e) => errori.push(String(e)));

await page.goto(`${BASE}/video`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });
await page.evaluate(() => { try { localStorage.removeItem("immaginia.video.project"); } catch {} });
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });

console.log("— le tre tracce ci sono, anche vuote —");
check(await page.locator('[data-testid="video-tracks"]').isVisible(), "la timeline è visibile");
for (const t of ["video", "text", "audio"]) {
  check(
    (await page.locator(`[data-testid="track-${t}"]`).count()) === 1,
    `traccia «${t}» presente`,
  );
}
const vuotoTesti = await page.locator('[data-testid="track-text"]').textContent();
check(
  /aggiungi un testo/i.test(vuotoTesti ?? ""),
  "una traccia vuota spiega cosa ci va, invece di essere solo vuota",
);

console.log("— un testo compare come barra sulla traccia —");
await page.click('[data-testid="video-add-text"]');
await page.waitForSelector('[data-testid="video-text-panel"]', { timeout: 8000 });
const barre = page.locator('[data-testid^="tl-text-"]').filter({ hasNot: page.locator("nothing") });
const idTesto = await page.evaluate(() => {
  const el = document.querySelector('[data-testid^="tl-text-"]:not([data-testid$="-start"]):not([data-testid$="-end"])');
  return el ? el.getAttribute("data-testid").replace("tl-text-", "") : null;
});
check(Boolean(idTesto), `il testo ha una barra sulla timeline (${idTesto})`);

const barra = page.locator(`[data-testid="tl-text-${idTesto}"]`);
const geom = async () => {
  const b = await barra.boundingBox();
  return { x: Math.round(b.x), w: Math.round(b.width) };
};
const leggiTempo = async () => ({
  start: parseFloat(await page.inputValue('[data-testid="video-text-start"]')),
  end: parseFloat(await page.inputValue('[data-testid="video-text-end"]')),
});

const g0 = await geom();
const t0 = await leggiTempo();
check(g0.w > 20, `la barra ha una larghezza proporzionale alla durata (${g0.w}px per ${(t0.end - t0.start).toFixed(1)}s)`);

console.log("— trascinare la barra sposta il testo NEL TEMPO —");
await page.mouse.move(g0.x + g0.w / 2, (await barra.boundingBox()).y + 12);
await page.mouse.down();
await page.mouse.move(g0.x + g0.w / 2 + 180, (await barra.boundingBox()).y + 12, { steps: 20 });
await page.mouse.up();
await page.waitForTimeout(350);
const t1 = await leggiTempo();
const g1 = await geom();
check(t1.start > t0.start + 1, `l'istante di comparsa è cambiato (${t0.start} → ${t1.start.toFixed(2)}s)`);
check(
  Math.abs((t1.end - t1.start) - (t0.end - t0.start)) < 0.05,
  `la durata non è cambiata trascinando (${(t1.end - t1.start).toFixed(2)}s)`,
);
check(g1.x > g0.x + 100, `e la barra si è mossa davvero (${g0.x} → ${g1.x}px)`);

console.log("— i bordi cambiano la durata, non la posizione —");
const bordoDx = page.locator(`[data-testid="tl-text-${idTesto}-end"]`);
const bb = await bordoDx.boundingBox();
await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
await page.mouse.down();
await page.mouse.move(bb.x + 120, bb.y + bb.height / 2, { steps: 16 });
await page.mouse.up();
await page.waitForTimeout(350);
const t2 = await leggiTempo();
check(t2.end > t1.end + 1, `la fine si è spostata (${t1.end.toFixed(2)} → ${t2.end.toFixed(2)}s)`);
check(
  Math.abs(t2.start - t1.start) < 0.05,
  `l'inizio è rimasto fermo (${t2.start.toFixed(2)}s)`,
);

// Lo zoom si misura PRIMA di ridurre il testo al minimo: una barra gia' al
// minimo e' bloccata a 18px e non si allargherebbe — il rosso sarebbe della
// prova, non del prodotto.
console.log("— lo zoom cambia la scala —");
const primaZoom = (await barra.boundingBox()).width;
await page.click('[data-testid="timeline-zoom-in"]');
await page.waitForTimeout(300);
const dopoZoom = (await barra.boundingBox()).width;
check(dopoZoom > primaZoom * 1.2, `ingrandendo la barra si allarga (${Math.round(primaZoom)} → ${Math.round(dopoZoom)}px)`);
await page.click('[data-testid="timeline-zoom-out"]');
await page.waitForTimeout(300);
check(
  (await barra.boundingBox()).width < dopoZoom,
  "e riducendo torna stretta",
);

console.log("— un testo non può diventare più corto del minimo afferrabile —");
const bordoSx = page.locator(`[data-testid="tl-text-${idTesto}-start"]`);
const bs = await bordoSx.boundingBox();
await page.mouse.move(bs.x + bs.width / 2, bs.y + bs.height / 2);
await page.mouse.down();
await page.mouse.move(bs.x + 4000, bs.y + bs.height / 2, { steps: 20 });
await page.mouse.up();
await page.waitForTimeout(350);
const t3 = await leggiTempo();
check(
  t3.end - t3.start >= 0.19,
  `resta afferrabile invece di sparire (${(t3.end - t3.start).toFixed(2)}s)`,
);

console.log("— il righello sposta la testina —");
const righello = await page.locator('[data-testid="timeline-ruler"]').boundingBox();
const testinaPrima = (await page.locator('[data-testid="timeline-playhead"]').boundingBox()).x;
await page.mouse.click(righello.x + 220, righello.y + righello.height / 2);
await page.waitForTimeout(350);
const testinaDopo = (await page.locator('[data-testid="timeline-playhead"]').boundingBox()).x;
check(Math.abs(testinaDopo - testinaPrima) > 40, `cliccando il righello la testina si sposta (${Math.round(testinaPrima)} → ${Math.round(testinaDopo)}px)`);

console.log("— la barra si può usare da tastiera —");
await barra.focus();
const primaFrecce = (await leggiTempo()).start;
await page.keyboard.press("ArrowRight");
await page.keyboard.press("ArrowRight");
await page.waitForTimeout(300);
const dopoFrecce = (await leggiTempo()).start;
check(dopoFrecce > primaFrecce, `le frecce spostano il testo senza mouse (${primaFrecce.toFixed(2)} → ${dopoFrecce.toFixed(2)}s)`);

console.log("— selezione condivisa fra timeline e pannello —");
await page.click('[data-testid="video-text-delete"]');
await page.waitForTimeout(300);
check(
  (await page.locator('[data-testid^="tl-text-"]').count()) === 0,
  "eliminando il testo la sua barra sparisce dalla timeline",
);


console.log("— tagliare una CLIP col mouse (28/7) —");
// Il difetto segnalato da Marco: «non si puo' regolare manualmente con il mouse
// la durata». Qui si misura che trascinando la maniglia la durata CAMBI, e che
// il vincolo la fermi invece di lasciarla sforare.
await page.setInputFiles('[data-testid="video-add"] input[type=file]', {
  name: "foto.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"),
});
await page.waitForSelector('[data-testid="video-clip"]', { timeout: 15000 });
await page.waitForTimeout(600);

const idClip = await page.evaluate(() => {
  const el = document.querySelector('[data-testid="video-clip"]');
  return el?.getAttribute("aria-label") ?? null;
});
const barraClip = page.locator('[data-testid="video-clip"]').first();
const larghezzaPrima = (await barraClip.boundingBox()).width;
check(larghezzaPrima > 0, `la clip ha una barra sulla traccia Video (${Math.round(larghezzaPrima)}px, ${idClip})`);

const manigliaFine = page.locator('[data-testid$="-fine"][data-testid^="clip-trim-"]').first();
check((await manigliaFine.count()) === 1, "la barra ha la maniglia di taglio a destra");

const mf = await manigliaFine.boundingBox();
await page.mouse.move(mf.x + mf.width / 2, mf.y + mf.height / 2);
await page.mouse.down();
for (let i = 1; i <= 10; i++) {
  await page.mouse.move(mf.x + i * 16, mf.y + mf.height / 2);
}
await page.mouse.up();
await page.waitForTimeout(400);
const larghezzaDopo = (await barraClip.boundingBox()).width;
check(
  larghezzaDopo > larghezzaPrima + 60,
  `trascinando la maniglia la clip si allunga davvero (${Math.round(larghezzaPrima)} → ${Math.round(larghezzaDopo)}px)`,
);

// e tirando indietro si accorcia, fermandosi al minimo invece di sparire.
//
// I movimenti sono SINGOLI, non `{ steps: N }`: la forma con `steps` si
// impianta su questa pagina, perche' ogni movimento provoca un ridisegno e
// Playwright accoda i passi senza lasciare respiro al thread. Misurato a passi
// singoli: 12 ms l'uno, e il taglio funziona. Cambia il modo di muovere il
// mouse, non cio' che si verifica: le asserzioni sotto sono le stesse.
const mf2 = await manigliaFine.boundingBox();
await page.mouse.move(mf2.x + mf2.width / 2, mf2.y + mf2.height / 2);
await page.mouse.down();
for (let i = 1; i <= 14; i++) {
  await page.mouse.move(mf2.x - i * 30, mf2.y + mf2.height / 2);
}
await page.mouse.up();
await page.waitForTimeout(400);
const larghezzaMin = (await barraClip.boundingBox()).width;
check(larghezzaMin < larghezzaDopo, `e tirando indietro si accorcia (${Math.round(larghezzaDopo)} → ${Math.round(larghezzaMin)}px)`);
check(larghezzaMin > 0, "la clip non sparisce: resta afferrabile");


console.log("— riordinare le clip trascinandole (28/7) —");
await page.setInputFiles('[data-testid="video-add"] input[type=file]', {
  name: "seconda.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"),
});
await page.waitForFunction(() => document.querySelectorAll('[data-testid="video-clip"]').length === 2, null, { timeout: 15000 });
await page.waitForTimeout(500);

const ordine = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="video-clip"]')].map((e) => e.getAttribute("aria-label")),
  );
const prima = await ordine();
check(prima.length === 2, `due clip sulla traccia (${prima.join(" , ")})`);

// Un CLIC SECCO AL CENTRO deve selezionare e basta. E' il difetto che il menu
// compatto ha risolto: prima al centro c'erano i quattro comandi, e cliccare in
// mezzo a una clip la spostava.
const seconda = page.locator('[data-testid="video-clip"]').nth(1);
await seconda.click();
await page.waitForTimeout(350);
check(
  JSON.stringify(await ordine()) === JSON.stringify(prima),
  "un clic al centro seleziona e basta: non riordina",
);

// il trascinamento vero
const b2 = await seconda.boundingBox();
await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2);
await page.mouse.down();
for (let i = 1; i <= 12; i++) {
  await page.mouse.move(b2.x + b2.width / 2 - i * 20, b2.y + b2.height / 2);
}
check(
  await page.locator('[data-testid="clip-drop-indicator"]').isVisible(),
  "durante il trascinamento si vede DOVE cadra'",
);
await page.mouse.up();
await page.waitForTimeout(500);

const dopo = await ordine();
check(
  JSON.stringify(dopo) !== JSON.stringify(prima),
  `l'ordine e' cambiato (${prima.join(" , ")} → ${dopo.join(" , ")})`,
);
check(dopo.length === 2, "e nessuna clip si e' persa per strada");
check(
  (await page.locator('[data-testid="clip-drop-indicator"]').isVisible()) === false,
  "al rilascio l'indicatore sparisce",
);
check(
  await page.evaluate(() => document.body.style.userSelect === ""),
  "e la pagina torna selezionabile: il blocco dura solo il gesto",
);

// Il menu si apre DENTRO lo schermo. La timeline sta in fondo alla pagina:
// aprendolo sempre verso il basso, i comandi finivano oltre il bordo.
await page.locator('[data-testid="video-clip"]').first().hover();
await page.locator('[data-testid="clip-menu"]').first().click();
await page.waitForTimeout(300);
const box = await page.locator('[data-testid="clip-menu-panel"]').boundingBox();
const alto = await page.evaluate(() => window.innerHeight);
check(
  box !== null && box.y >= 0 && box.y + box.height <= alto,
  `il menu sta tutto dentro lo schermo (${Math.round(box?.y ?? -1)}–${Math.round((box?.y ?? 0) + (box?.height ?? 0))} su ${alto})`,
);
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

console.log("— console —");
const bloccanti = errori.filter((e) => !/favicon|manifest|404|Failed to load resource/i.test(e));
check(bloccanti.length === 0, `nessun errore bloccante (${bloccanti.length})${bloccanti[0] ? " — " + bloccanti[0].slice(0, 110) : ""}`);

await scattoDiagnostico(page, { path: "e2e/out-video-timeline.png", fullPage: false });
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exitCode = 1;
}
await browser.close();
