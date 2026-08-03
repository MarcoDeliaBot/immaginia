import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { writePsd } from "ag-psd";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const solid = (width, height, [r, g, b, a = 255]) => {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  return { width, height, data };
};

// `children` e top->bottom nel formato Photoshop. Il test include un gruppo,
// opacita cumulata, blend mode e un livello nascosto: non basta quindi una
// semplice immagine composita che "sembra" un PSD.
const psdBuffer = Buffer.from(
  writePsd({
    width: 200,
    height: 120,
    children: [
      // ── UN LIVELLO DI TESTO VERO (3/8) ──
      // Sta in CIMA e non in fondo di proposito: le verifiche qui sotto
      // leggono gli oggetti per indice (`visible[2]`, `composites[1]`…), e un
      // livello aggiunto in fondo li farebbe scorrere tutti. In cima diventa
      // l'ultimo indice e non sposta niente.
      //
      // Porta `text` E `imageData` insieme perché è così che sono fatti i
      // livelli di testo di Photoshop: il testo per l'editor, i pixel già
      // disegnati accanto. Il nostro import legge i pixel e ignora il testo —
      // ed è il fatto che la frase mostrata all'utente descrive.
      {
        name: "Titolo Photoshop",
        left: 10,
        top: 90,
        text: { text: "Saldi di primavera" },
        imageData: solid(80, 20, [15, 23, 42]),
      },
      {
        name: "Top hidden",
        left: 120,
        top: 20,
        hidden: true,
        imageData: solid(40, 30, [239, 68, 68]),
      },
      {
        name: "Brand group",
        opacity: 0.8,
        children: [
          {
            name: "Middle blue",
            left: 60,
            top: 30,
            opacity: 0.5,
            blendMode: "multiply",
            imageData: solid(50, 50, [37, 99, 235]),
          },
        ],
      },
      {
        name: "Background",
        left: 0,
        top: 0,
        imageData: solid(200, 120, [250, 204, 21]),
      },
    ],
  }),
);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await context.newPage();
const externalRequests = [];
page.on("request", (request) => {
  const url = new URL(request.url());
  if (url.hostname !== "localhost") externalRequests.push(request.url());
});
page.on("pageerror", (error) => console.error("  browser error:", error.message));
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "PSD Test", email: "psd@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

await page.goto(`${BASE_URL}/demo`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForFunction(() => Boolean(window.__ed), undefined, {
  timeout: 45_000,
});
const externalRequestsBeforeImport = externalRequests.length;
const before = await page.evaluate(
  () => window.__ed.canvas.getObjects().filter((object) => object.type === "image").length,
);

await page.locator('[data-testid="navbar-import"]').click();
check(
  await page.locator('[data-testid="navbar-import-psd"]').isVisible(),
  "il comando PSD e visibile nel menu Importa",
);
const [chooser] = await Promise.all([
  page.waitForEvent("filechooser"),
  page.locator('[data-testid="navbar-import-psd"]').click(),
]);
await chooser.setFiles({
  name: "immaginia-livelli.psd",
  mimeType: "image/vnd.adobe.photoshop",
  buffer: psdBuffer,
});

await page.waitForFunction(
  (count) =>
    window.__ed.canvas.getObjects().filter((object) => object.type === "image").length >=
    count + 4,
  before,
  { timeout: 45_000 },
);

const imported = await page.evaluate((previousCount) => {
  // ActiveSelection usa coordinate relative al gruppo finche resta attiva;
  // chiudendola leggiamo le coordinate assolute persistite degli oggetti.
  window.__ed.canvas.discardActiveObject();
  window.__ed.canvas.requestRenderAll();
  const images = window.__ed.canvas
    .getObjects()
    .filter((object) => object.type === "image")
    .slice(previousCount);
  const sample = (image) => {
    const element = image.getElement();
    const context = element.getContext?.("2d");
    return context ? [...context.getImageData(0, 0, 1, 1).data] : [];
  };
  const serialized = window.__ed.canvas.toJSON(["label"]);
  const serializedImages = serialized.objects.filter((object) => object.type === "image");
  return {
    count: images.length,
    labels: images.map((image) => image.label),
    visible: images.map((image) => image.visible),
    opacity: images.map((image) => image.opacity),
    composites: images.map((image) => image.globalCompositeOperation),
    left: images.map((image) => image.getBoundingRect(true, true).left),
    top: images.map((image) => image.getBoundingRect(true, true).top),
    pixels: images.map(sample),
    json: JSON.stringify(serialized),
    sources: serializedImages.map((image) => image.src || ""),
    text: document.body.innerText,
  };
}, before);
console.log(
  "  · livelli importati:",
  JSON.stringify({ labels: imported.labels, left: imported.left, top: imported.top }),
);

check(imported.count === 4, "ogni livello bitmap diventa un oggetto Fabric separato");
check(
  imported.labels.join("|") ===
    "Background|Brand group / Middle blue|Top hidden|Titolo Photoshop",
  "ordine e gerarchia dei nomi Photoshop sono conservati",
);

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ LE SCRITTE ARRIVANO COME IMMAGINI, E LA FRASE NEL MENU LO DEVE DIRE (3/8)
//
// Fino a oggi il menu prometteva «ogni livello diventa un oggetto separato e
// MODIFICABILE». È vero come oggetto e falso come testo: chi importa un
// volantino per correggere una parola scopre che non può, e lo scopre dopo
// aver caricato il file. La frase è stata corretta in tutti e 32 i dizionari.
//
// Questa verifica NON guarda la frase — sarebbe una prova agganciata a una
// parola tradotta, cioè la trappola già scritta in CLAUDE.md. Guarda il FATTO
// che la frase descrive: dal PSD non nasce nessun oggetto di testo.
//
// Quindi il giorno in cui questa riga diventasse rossa NON è un guasto: vuol
// dire che qualcuno ha reso i testi PSD davvero modificabili — e in quel caso
// **va riscritta `navbar.openPsd.desc` in tutti e 32 i file**, altrimenti il
// prodotto migliora e il menu continua a scusarsi.
// ─────────────────────────────────────────────────────────────────────────────
const testuali = await page.evaluate(() =>
  window.__ed.canvas
    .getObjects()
    .filter((o) => ["textbox", "i-text", "text"].includes(o.type))
    .map((o) => o.type),
);
check(
  testuali.length === 0,
  `un livello di TESTO Photoshop arriva come immagine, non come testo (${testuali.join(", ") || "nessun oggetto di testo"})`,
);
check(imported.visible[2] === false, "un livello PSD nascosto resta nascosto");
check(
  Math.abs(imported.opacity[1] - 0.4) < 0.02,
  "l'opacita del gruppo e del livello viene composta",
);
check(imported.composites[1] === "multiply", "il blend mode compatibile e conservato");
check(
  imported.left[0] < imported.left[1] && imported.left[1] < imported.left[2],
  "le posizioni orizzontali relative sono conservate",
);
check(
  imported.top[0] < imported.top[2] && imported.top[2] < imported.top[1],
  "le posizioni verticali relative sono conservate",
);
check(
  imported.pixels[0][0] > 240 && imported.pixels[0][1] > 190,
  "i pixel del livello di sfondo sono realmente decodificati",
);
check(
  imported.pixels[1][2] > 220 && imported.pixels[1][0] < 60,
  "i pixel del livello intermedio restano distinti",
);
check(imported.json.includes("Brand group / Middle blue"), "i nomi importati persistono nel JSON");
check(
  imported.sources.every((source) => source.startsWith("data:image/png;base64,")),
  "i bitmap importati vengono incorporati nel JSON del progetto",
);
check(/4 layers imported|4 livelli importati/i.test(imported.text), "l'esito dell'import e comunicato all'utente");
check(
  externalRequests.length === externalRequestsBeforeImport,
  "il PSD viene elaborato localmente senza nuove richieste CDN o upload",
);

await page.evaluate(() => window.__ed.onUndo());
await page.waitForTimeout(300);
check(
  (await page.evaluate(
    () => window.__ed.canvas.getObjects().filter((object) => object.type === "image").length,
  )) === before,
  "un solo Annulla rimuove tutto l'import PSD",
);
await page.evaluate(() => window.__ed.onRedo());
await page.waitForTimeout(500);
check(
  (await page.evaluate(
    () => window.__ed.canvas.getObjects().filter((object) => object.type === "image").length,
  )) === before + 4,
  "Ripeti ripristina tutti i livelli PSD",
);

const savedJson = await page.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["label"])),
);
await page.evaluate((json) => window.__ed.loadJson(json), savedJson);
await page.waitForFunction(
  (count) =>
    window.__ed.canvas.getObjects().filter((object) => object.type === "image").length ===
    count + 4,
  before,
  { timeout: 20_000 },
);
const reloaded = await page.evaluate((previousCount) =>
  window.__ed.canvas
    .getObjects()
    .filter((object) => object.type === "image")
    .slice(previousCount)
    .map((image) => ({
      label: image.label,
      visible: image.visible,
      opacity: image.opacity,
      composite: image.globalCompositeOperation,
      src: image.getSrc?.() || "",
    })),
  before,
);
check(
  reloaded.length === 4 &&
    reloaded[1].label === "Brand group / Middle blue" &&
    reloaded[2].visible === false &&
    Math.abs(reloaded[1].opacity - 0.4) < 0.02 &&
    reloaded[1].composite === "multiply" &&
    reloaded.every((image) => image.src.startsWith("data:image/png;base64,")),
  "salvataggio e riapertura conservano livelli, pixel e proprieta PSD",
);

const invalidCode = await page.evaluate(async () => {
  try {
    await window.__ed.importPsdAsLayers(new ArrayBuffer(26));
    return "none";
  } catch (error) {
    return error?.code || "missing";
  }
});
check(invalidCode === "invalid", "un file non PSD viene rifiutato con un errore controllato");

// Modifica solo la larghezza nell'header del PSD valido (offset 18): il primo
// passaggio deve bloccarlo prima della seconda decodifica pesante.
const hugePsd = Buffer.from(psdBuffer);
hugePsd.writeUInt32BE(9000, 18);
const complexCode = await page.evaluate(async (bytes) => {
  try {
    await window.__ed.importPsdAsLayers(Uint8Array.from(bytes).buffer);
    return "none";
  } catch (error) {
    return error?.code || "missing";
  }
}, [...hugePsd]);
check(complexCode === "too-complex", "dimensioni ostili vengono fermate nel preflight");

await context.close();
await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Import PSD multilivello: ${total - failures.length}/${total} verifiche superate`);
