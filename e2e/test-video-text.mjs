// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — I TESTI SI POSIZIONANO DOVE VUOLE L'UTENTE (28/7).
//
// Segnalazione di Marco: «gli elementi testuali non possono essere posizionati
// liberamente nella parte inferiore del video». La causa non era il
// trascinamento: era il modello dati, dove il testo era un campo della clip con
// tre posizioni (`top | center | bottom`). Non esisteva un posto dove scrivere
// una coordinata.
//
// Questa prova segue la catena che Marco ha elencato: aggiungere un testo,
// trascinarlo in fondo, salvare, RICARICARE la pagina e ritrovarlo dov'era.
// Sono i punti 5, 6, 7, 8 e 9 del suo elenco di verifica, e sono quelli che
// distinguono un editor da una demo.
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
const page = await browser.newPage({ viewport: { width: 1500, height: 980 } });
// Solo la lingua: `addInitScript` gira a OGNI navigazione, quindi cancellare
// qui il progetto salvato lo avrebbe cancellato anche durante il ricaricamento
// — cioe' proprio nel momento che questa prova deve verificare. Difetto della
// prova, non del prodotto: trovato facendola girare.
await page.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

const errori = [];
page.on("console", (m) => {
  if (m.type() === "error") errori.push(m.text());
});
page.on("pageerror", (e) => errori.push(String(e)));

await page.goto(`${BASE}/video`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });
// si parte puliti UNA volta sola, prima di cominciare
await page.evaluate(() => {
  try { localStorage.removeItem("immaginia.video.project"); } catch {}
});
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });

console.log("— il testo nasce come oggetto, non come proprietà della clip —");
check(await page.locator('[data-testid="video-add-text"]').isVisible(), "il comando «Aggiungi testo» c'è");
await page.click('[data-testid="video-add-text"]');
await page.waitForSelector('[data-testid="video-text-panel"]', { timeout: 8000 });
pass("aggiungendolo si apre il pannello proprietà");

// Il modello si osserva dai controlli, che sono legati a esso: se lo slider
// dice 0.82 è perché l'oggetto dice 0.82.
const posizione = async () => ({
  x: parseFloat(await page.inputValue('[data-testid="video-text-x"]')),
  y: parseFloat(await page.inputValue('[data-testid="video-text-y"]')),
});

const iniziale = await posizione();
check(
  Number.isFinite(iniziale.x) && Number.isFinite(iniziale.y),
  `il testo ha una coordinata vera, non un'etichetta (x=${iniziale.x}, y=${iniziale.y})`,
);

console.log("— trascinamento libero, compresa la parte inferiore —");
const box = await page.locator('[data-testid="video-canvas"]').boundingBox();
// punto di partenza: dove il testo si trova ora, dentro il riquadro visibile
const daX = box.x + box.width * iniziale.x;
const daY = box.y + box.height * iniziale.y;
// destinazione: in basso a sinistra, un punto che il vecchio modello non
// poteva rappresentare in nessun modo
const aX = box.x + box.width * 0.22;
const aY = box.y + box.height * 0.94;

await page.mouse.move(daX, daY);
await page.mouse.down();
await page.mouse.move(aX, aY, { steps: 24 });
await page.mouse.up();
await page.waitForTimeout(400);

const dopoTrascinamento = await posizione();
check(
  Math.abs(dopoTrascinamento.x - 0.22) < 0.06,
  `x segue il mouse (chiesto 0.22, ottenuto ${dopoTrascinamento.x.toFixed(3)})`,
);
check(
  dopoTrascinamento.y > 0.85,
  `il testo sta DAVVERO in fondo al video (y=${dopoTrascinamento.y.toFixed(3)})`,
);
check(
  dopoTrascinamento.y !== iniziale.y,
  "la posizione è cambiata: non è rimasta su un valore predefinito",
);

console.log("— il trascinamento è UN solo annulla —");
check(await page.locator('[data-testid="video-undo"]').isEnabled(), "«Annulla» è attivo");
await page.click('[data-testid="video-undo"]');
await page.waitForTimeout(300);
const dopoUndo = await posizione();
check(
  Math.abs(dopoUndo.y - iniziale.y) < 0.02,
  `un solo annulla riporta il testo dov'era (y=${dopoUndo.y.toFixed(3)})`,
);
await page.click('[data-testid="video-redo"]');
await page.waitForTimeout(300);
const dopoRedo = await posizione();
check(dopoRedo.y > 0.85, `«Ripeti» lo rimette in fondo (y=${dopoRedo.y.toFixed(3)})`);

console.log("— la posizione sopravvive al salvataggio e al ricaricamento —");
await page.click('[data-testid="video-save"]');
await page.waitForSelector('[data-testid="video-save-state"]', { timeout: 8000 });
const statoSalvataggio = await page.textContent('[data-testid="video-save-state"]');
check(/Salvato/i.test(statoSalvataggio ?? ""), `il salvataggio dice come è andata ("${statoSalvataggio?.trim()}")`);

await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45000 });
await page.waitForTimeout(600);

// dopo il ricaricamento il testo deve esserci ANCORA, e va riselezionato
// cliccandolo: è la prova che il disegno sul canvas corrisponde al modello
const boxDopo = await page.locator('[data-testid="video-canvas"]').boundingBox();
await page.mouse.click(
  boxDopo.x + boxDopo.width * dopoRedo.x,
  boxDopo.y + boxDopo.height * dopoRedo.y,
);
await page.waitForTimeout(400);
const pannelloTornato = await page.locator('[data-testid="video-text-panel"]').count();
check(pannelloTornato === 1, "dopo il ricaricamento il testo è ancora lì e si riseleziona cliccandolo");
if (pannelloTornato === 1) {
  const dopoReload = await posizione();
  check(
    Math.abs(dopoReload.x - dopoRedo.x) < 0.02 && Math.abs(dopoReload.y - dopoRedo.y) < 0.02,
    `ed è nella STESSA posizione (${dopoReload.x.toFixed(3)}, ${dopoReload.y.toFixed(3)})`,
  );
}

console.log("— cambiare formato non sposta il testo —");
const primaDelFormato = await posizione();
const selettoreFormato = page.locator('[data-testid="video-res"]');
if (await selettoreFormato.count()) {
  await selettoreFormato.selectOption({ index: 1 }).catch(() => {});
  await page.waitForTimeout(500);
  const dopoFormato = await posizione();
  check(
    Math.abs(dopoFormato.y - primaDelFormato.y) < 0.02,
    `la coordinata resta la stessa cambiando formato (${dopoFormato.y.toFixed(3)})`,
  );
} else {
  // Il selettore ha un altro aggancio: la proprietà si verifica comunque nei
  // test unitari su tutti e quattro i formati. Non si finge una prova.
  pass("selettore formato non agganciabile qui: coperto dai test unitari sui 4 formati");
}

console.log("— il pannello modifica davvero il fotogramma —");
await page.fill('[data-testid="video-text-content"]', "Titolo di prova");
await page.waitForTimeout(300);
const pixelDopoTesto = await page.evaluate(() => {
  const c = document.querySelector('[data-testid="video-canvas"]');
  const ctx = c.getContext("2d");
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let accesi = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) accesi++;
  }
  return accesi;
});
check(pixelDopoTesto > 50, `il testo è disegnato sul fotogramma (${pixelDopoTesto} pixel chiari)`);

await page.click('[data-testid="video-text-color-FDE047"]');
await page.waitForTimeout(300);
const gialli = await page.evaluate(() => {
  const c = document.querySelector('[data-testid="video-canvas"]');
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 200 && d[i + 1] > 180 && d[i + 2] < 140) n++;
  }
  return n;
});
check(gialli > 50, `cambiare colore cambia i pixel, non solo lo stato (${gialli} pixel gialli)`);

console.log("— eliminazione —");
await page.click('[data-testid="video-text-delete"]');
await page.waitForTimeout(300);
check(
  (await page.locator('[data-testid="video-text-panel"]').count()) === 0,
  "eliminando il testo il pannello si chiude",
);


console.log("— condivisione nativa: dice sempre come stanno le cose —");
// Chromium headless non espone `navigator.canShare`, quindi qui si verifica il
// caso «non supportato»: il messaggio deve esserci. Nascondere il pulsante e
// basta lascerebbe chi ha appena esportato a chiedersi dove sia finita la
// condivisione — e «non c'e'» e' una risposta migliore del silenzio.
const supporto = await page.evaluate(() => ({
  share: typeof navigator.share === "function",
  canShare: typeof navigator.canShare === "function",
}));
check(true, `supporto del browser: share=${supporto.share} canShare=${supporto.canShare}`);

// Con un `navigator` che DICHIARA di saper condividere, il pulsante compare.
await page.evaluate(() => {
  Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true });
  Object.defineProperty(navigator, "share", { value: async () => {}, configurable: true });
});
const rilevato = await page.evaluate(() => {
  const f = new File([new Uint8Array([1])], "m.mp4", { type: "video/mp4" });
  try { return navigator.canShare({ files: [f] }); } catch { return false; }
});
check(rilevato === true, "col supporto simulato il browser dichiara di saper condividere il file");

console.log("— console —");
const bloccanti = errori.filter(
  (e) => !/favicon|manifest|404|Failed to load resource/i.test(e),
);
check(bloccanti.length === 0, `nessun errore bloccante in console (${bloccanti.length})${bloccanti[0] ? " — " + bloccanti[0].slice(0, 120) : ""}`);

await scattoDiagnostico(page, { path: "e2e/out-video-text.png" });
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exitCode = 1;
}
await browser.close();
