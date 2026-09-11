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

// VOCE 29b (231): quattro oggetti, non più quattro soli bitmap — il livello
// di TESTO ora entra come textbox, e conta come tutti gli altri.
await page.waitForFunction(
  (count) =>
    window.__ed.canvas.getObjects().filter((object) =>
      ["image", "textbox", "i-text", "text"].includes(object.type),
    ).length >=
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
    .filter((object) => ["image", "textbox", "i-text", "text"].includes(object.type))
    .slice(previousCount);
  const sample = (object) => {
    // il textbox non ha pixel: nessun elemento, nessun campione
    const element = typeof object.getElement === "function" ? object.getElement() : null;
    const context = element?.getContext?.("2d");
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
// LE SCRITTE TORNANO TESTO, E LA FRASE NEL MENU LO DICE (voce 29b — 231)
//
// Per un anno questa verifica ha provato il contrario: che il testo arrivasse
// come immagine, e la frase del menu lo confessava in 36 lingue. Dal 231 non
// più: il livello di testo del PSD diventa un Textbox modificabile (testo,
// font, corpo, colore — i campi che l'export scrive dal 4/9), la frase è stata
// riscritta in tutti i dizionari e QUESTA verifica è la sua controprova.
//
// Non guarda la frase — sarebbe una prova agganciata a una parola tradotta,
// cioè la trappola già scritta in CLAUDE.md. Guarda il FATTO: dal PSD di
// questa suite nasce ESATTAMENTE UN textbox, e il suo testo è quello scritto
// nel fixture. Il testo è in cima ai children per non scorrere gli indici
// delle verifiche qui sotto: ancora non si muovono.
// ─────────────────────────────────────────────────────────────────────────────
const testuali = await page.evaluate(() =>
  window.__ed.canvas
    .getObjects()
    .filter((o) => ["textbox", "i-text", "text"].includes(o.type))
    .map((o) => o.text),
);
check(
  testuali.length === 1 && testuali[0] === "Saldi di primavera",
  "il livello di TESTO Photoshop arriva come testo modificabile",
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
  )) === before + 3,
  "Ripeti ripristina tutti i livelli PSD (i bitmap; il testo è alla sua riga)",
);

// ── IL TESTO SI MODIFICA: doppio clic, battitura, la parola resta ───────────
await page.evaluate(() => {
  window.__ed.canvas.discardActiveObject();
  window.__ed.canvas.requestRenderAll();
});
const bersaglio = await page.evaluate(() => {
  const o = window.__ed.canvas
    .getObjects()
    .find((object) => object.type === "textbox");
  if (!o) return null;
  const rect = o.getBoundingRect(false, true);
  const tela = window.__ed.canvas.getElement().getBoundingClientRect();
  return {
    x: tela.left + rect.left + rect.width / 2,
    y: tela.top + rect.top + rect.height / 2,
  };
});
check(Boolean(bersaglio), "il textbox del PSD è sul foglio e ha coordinate");
await page.mouse.dblclick(bersaglio.x, bersaglio.y);
await page.waitForTimeout(400);
await page.keyboard.type("Modificato");
await page.keyboard.press("Escape");
await page.waitForTimeout(200);
const testoDopo = await page.evaluate(() => {
  const o = window.__ed.canvas
    .getObjects()
    .find((object) => object.type === "textbox");
  return o?.text;
});
check(
  typeof testoDopo === "string" && testoDopo.includes("Modificato"),
  `il doppio clic e la battitura cambiano il testo («${testoDopo}»)`,
);
await page.screenshot({
  path: "/home/immaginia/prove/231/psd-testo-1440-giorno.png",
});

// ── LE ALTRE TRE SCHERMATE: 390 e notte (l'import vero in ogni Contesto) ────
const contestoConTema = async (larghezza, tema) => {
  const c = await browser.newContext({
    viewport: { width: larghezza, height: larghezza === 390 ? 844 : 900 },
    colorScheme: tema === "notte" ? "dark" : "light",
  });
  await c.addInitScript(([tema]) => {
    try {
      localStorage.setItem("immaginia.tema", tema);
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  }, [tema]);
  await c.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
  return c;
};
const importaEScatta = async (larghezza, tema) => {
  const c = await contestoConTema(larghezza, tema);
  const p = await c.newPage();
  p.route("**/api/auth/session**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: "PSD Test", email: "psd@test.local" },
        expires: "2027-01-01T00:00:00Z",
      }),
    }),
  );
  p.route("**/api/subscriptions/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true, beta: true } }),
    }),
  );
  p.route("**/api/admin/me**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ role: "user" }),
    }),
  );
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await p.locator('[data-testid="navbar-import"]').click();
  await p
    .locator('[data-testid="navbar-import-psd"]')
    .waitFor({ state: "visible", timeout: 10_000 });
  const [chooser] = await Promise.all([
    p.waitForEvent("filechooser"),
    p.locator('[data-testid="navbar-import-psd"]').click(),
  ]);
  await chooser.setFiles({
    name: "immaginia-livelli.psd",
    mimeType: "image/vnd.adobe.photoshop",
    buffer: psdBuffer,
  });
  await p.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .some((object) => object.type === "textbox"),
    undefined,
    { timeout: 45_000 },
  );
  await p.screenshot({
    path: `/home/immaginia/prove/231/psd-testo-${larghezza}-${tema}.png`,
  });
  await c.close();
};
for (const [larghezza, tema] of [[390, "giorno"], [1440, "notte"], [390, "notte"]]) {
  await importaEScatta(larghezza, tema);
}
console.log("  · quattro schermate in /home/immaginia/prove/231/");

const savedJson = await page.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["label"])),
);
await page.evaluate((json) => window.__ed.loadJson(json), savedJson);
await page.waitForFunction(
  (count) =>
    window.__ed.canvas.getObjects().filter((object) =>
      ["image", "textbox", "i-text", "text"].includes(object.type),
    ).length ===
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
  reloaded.length === 3 &&
    reloaded[1].label === "Brand group / Middle blue" &&
    reloaded[2].visible === false &&
    Math.abs(reloaded[1].opacity - 0.4) < 0.02 &&
    reloaded[1].composite === "multiply" &&
    reloaded.every((image) => image.src.startsWith("data:image/png;base64,")),
  "salvataggio e riapertura conservano i BITMAP con le proprieta PSD",
);
const testoRiaperto = await page.evaluate(() => {
  const o = window.__ed.canvas
    .getObjects()
    .find((object) => object.type === "textbox");
  return o?.text;
});
check(
  typeof testoRiaperto === "string" && testoRiaperto.includes("Modificato"),
  "e il testo riaperto resta testo (con la modifica battuta prima)",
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
