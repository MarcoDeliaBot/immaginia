import { chromium } from "playwright";

// LIVELLI MAGICI — verifica offline del cuore dell'operazione: editor.replaceWithLayers.
// removeBackground gira via CDN (bloccata in sandbox/CI), quindi qui NON premiamo
// il bottone "Scomponi": testiamo direttamente il metodo dell'editor con due
// immagini finte (sfondo + soggetto) e verifichiamo che la coppia sostituisca
// l'originale mantenendone posizione, scala e rotazione — e che il Soggetto
// resti sopra e selezionato. In più: il bottone in toolbar appare con l'immagine
// selezionata e apre il pannello.

const failures = [];
const check = (condition, message) => {
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};
const near = (a, b, eps = 0.75) => Math.abs(a - b) <= eps;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e-user", name: "Test Editor", email: "editor@test.local" },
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

await page.goto("http://localhost:3000/demo", {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
try {
  await page.waitForFunction(() => Boolean(window.__ed), undefined, {
    timeout: 45_000,
  });
} catch (error) {
  console.error(
    "Editor non inizializzato:",
    (await page.locator("body").innerText()).slice(0, 500),
  );
  throw error;
}

// 1) Aggiungi un'immagine (PNG data-url generata nel browser: nessuna rete).
await page.evaluate(() => {
  const make = (color, w = 48, h = 32) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    return c.toDataURL("image/png");
  };
  window.__origUrl = make("#EF4444");
  window.__ed.addImage(window.__origUrl);
});

// attesa che l'immagine sia sul canvas ed attiva
await page.waitForFunction(
  () => {
    const o = window.__ed.canvas.getActiveObject();
    return o && o.type === "image";
  },
  undefined,
  { timeout: 15_000 },
);

// 2) Il bottone in toolbar appare con l'immagine selezionata → apre il pannello.
await page.waitForSelector('[data-testid="toolbar-magic-layers"]', {
  state: "visible",
  timeout: 10_000,
});
check(true, "il bottone Livelli Magici appare in toolbar con un'immagine selezionata");

await page.click('[data-testid="toolbar-magic-layers"]');
await page.waitForSelector('[data-testid="magic-layers-run"]', {
  state: "visible",
  timeout: 10_000,
});
check(true, "il clic apre il pannello Livelli Magici (bottone Scomponi presente)");

// 3) Riseleziona l'immagine (l'apertura del pannello non deve toglierla) e
//    fotografa la geometria originale.
const before = await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const img = canvas.getObjects().find((o) => o.type === "image");
  canvas.setActiveObject(img);
  const o = canvas.getActiveObject();
  return {
    left: o.left,
    top: o.top,
    scaleX: o.scaleX,
    scaleY: o.scaleY,
    angle: o.angle,
    images: canvas.getObjects().filter((x) => x.type === "image").length,
  };
});
check(before.images === 1, "prima della scomposizione c'è una sola immagine");

// 4) Scomposizione diretta con sfondo + soggetto finti (bypassa la CDN).
await page.evaluate(() => {
  const make = (color, w = 48, h = 32) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    return c.toDataURL("image/png");
  };
  window.__bgUrl = make("#2563EB");
  window.__subjUrl = make("#22C55E");
  window.__ed.replaceWithLayers(window.__bgUrl, window.__subjUrl);
});

// remove(original)+add(bg)+add(subj) avvengono insieme nel callback più interno:
// il canvas passa da 1 a 2 immagini in un colpo solo.
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 2,
  undefined,
  { timeout: 15_000 },
);

const after = await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const imgs = canvas.getObjects().filter((o) => o.type === "image");
  const active = canvas.getActiveObject();
  const srcOf = (o) =>
    (o.getSrc && o.getSrc()) || (o._originalElement && o._originalElement.src) || "";
  const g = (o) => ({
    left: o.left,
    top: o.top,
    scaleX: o.scaleX,
    scaleY: o.scaleY,
    angle: o.angle,
  });
  // indice nello stack: il soggetto deve stare SOPRA lo sfondo
  const stack = canvas.getObjects();
  return {
    count: imgs.length,
    geoms: imgs.map(g),
    srcs: imgs.map(srcOf),
    activeType: active && active.type,
    activeSrc: active ? srcOf(active) : "",
    activeGeom: active ? g(active) : null,
    subjUrl: window.__subjUrl,
    bgUrl: window.__bgUrl,
    origStillThere: imgs.some((o) => srcOf(o) === window.__origUrl),
    subjIdx: stack.indexOf(imgs.find((o) => srcOf(o) === window.__subjUrl)),
    bgIdx: stack.indexOf(imgs.find((o) => srcOf(o) === window.__bgUrl)),
  };
});

check(after.count === 2, "dopo la scomposizione ci sono esattamente due immagini");
check(!after.origStillThere, "l'immagine originale è stata rimossa");
check(
  after.geoms.every(
    (g) =>
      near(g.left, before.left) &&
      near(g.top, before.top) &&
      near(g.scaleX, before.scaleX) &&
      near(g.scaleY, before.scaleY) &&
      near(g.angle, before.angle),
  ),
  "sfondo e soggetto ereditano posizione/scala/rotazione dell'originale",
);
check(after.activeType === "image", "l'oggetto attivo è un'immagine");
check(after.activeSrc === after.subjUrl, "il Soggetto è quello selezionato");
check(
  after.srcs.includes(after.bgUrl) && after.srcs.includes(after.subjUrl),
  "i due livelli sono davvero lo sfondo e il soggetto passati",
);
check(
  after.subjIdx > after.bgIdx && after.bgIdx >= 0,
  "il Soggetto è impilato sopra lo Sfondo",
);

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}

console.log(`Livelli Magici: ${10 - failures.length}/10 verifiche superate`);
