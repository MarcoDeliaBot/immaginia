import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await page.addInitScript(() => {
  localStorage.setItem("immaginia.onboarding.v1", "1");
});

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Grid Test", email: "grid@test.local" },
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
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

const defaults = await page.evaluate(() => ({
  grid: window.__ed.getGrid(),
  smart: window.__ed.getSmartGuides(),
  rulers: window.__ed.getRulersVisible(),
}));
check(
  defaults.grid.mode === "off" && defaults.grid.size === 50 && defaults.grid.snap,
  "la griglia parte spenta con snap pronto e passo 50 px",
);
check(defaults.smart && defaults.rulers, "guide intelligenti e righelli partono attivi");

const guideState = await page.evaluate(() => {
  const editor = window.__ed;
  const workspace = editor.getWorkspace();
  const left = workspace.left ?? 0;
  const top = workspace.top ?? 0;
  editor.addGuide("v", left + 250);
  editor.addGuide("h", top + 300);
  editor.setGuidesLocked(true);
  const guides = editor.canvas.getObjects().filter((object) => object.name === "guide");
  return {
    left,
    top,
    count: guides.length,
    allLocked: guides.every((guide) => !guide.selectable && !guide.evented),
  };
});
check(guideState.count === 2, "le guide verticale e orizzontale vengono create");
check(guideState.allLocked, "Blocca guide disabilita selezione e trascinamento");

const lockAfterReload = await page.evaluate(() => {
  const editor = window.__ed;
  const json = JSON.stringify(editor.canvas.toJSON(["objectId", "name"]));
  editor.loadJson(json);
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const guides = editor.canvas.getObjects().filter((object) => object.name === "guide");
      resolve({
        count: guides.length,
        allLocked: guides.every((guide) => !guide.selectable && !guide.evented),
      });
    }, 150);
  });
});
check(
  lockAfterReload.count === 2 && lockAfterReload.allLocked,
  "il blocco guide sopravvive al caricamento JSON e quindi a Undo/cambio pagina",
);

const snap = await page.evaluate(async ({ left, top }) => {
  const editor = window.__ed;
  editor.setGuidesLocked(false);
  editor.setSmartGuides(false);
  editor.setGrid({ mode: "off", snap: true });
  const result = await editor.executeCommands({
    version: 1,
    source: "ui",
    commands: [
      {
        version: 1,
        type: "object.addShape",
        payload: {
          objectId: "grid-test-shape",
          shape: "rectangle",
          left: left + 254,
          top: top + 420,
          width: 120,
          height: 80,
          fill: "#f97316",
        },
      },
    ],
  });
  const object = editor.canvas
    .getObjects()
    .find((candidate) => candidate.objectId === "grid-test-shape");
  editor.canvas.fire("object:moving", {
    target: object,
    e: { ctrlKey: false, metaKey: false },
  });
  const guideSnap = object.left;
  const guideCenters = editor.canvas
    .getObjects()
    .filter((candidate) => candidate.name === "guide")
    .map((guide) => ({ ...guide.getCenterPoint() }));
  const measuresDuringMove = editor.canvas.__measures.length;

  object.set({ left: left + 254 });
  object.setCoords();
  editor.canvas.fire("object:moving", {
    target: object,
    e: { ctrlKey: true, metaKey: false },
  });
  const ctrlBypass = object.left;

  editor.clearGuides();
  editor.setGrid({ mode: "squares", size: 50, snap: true });
  object.set({ left: left + 53, top: top + 453 });
  object.setCoords();
  editor.canvas.fire("object:moving", {
    target: object,
    e: { ctrlKey: false, metaKey: false },
  });
  const gridSnap = { left: object.left, top: object.top };
  editor.canvas.fire("mouse:up", {});

  return {
    ok: result.ok,
    guideSnap,
    guideCenters,
    ctrlBypass,
    gridSnap,
    measuresDuringMove,
    measuresAfterMouseUp: editor.canvas.__measures.length,
    grid: editor.getGrid(),
  };
}, guideState);
console.log("  · geometria snap:", JSON.stringify({
  expectedX: guideState.left + 250,
  actualX: snap.guideSnap,
  guideCenters: snap.guideCenters,
}));
check(snap.ok, "l’oggetto di prova viene creato tramite il command layer");
const verticalGuideX = snap.guideCenters
  .map(({ x }) => x)
  .sort(
    (a, b) =>
      Math.abs(a - (guideState.left + 250)) -
      Math.abs(b - (guideState.left + 250)),
  )[0];
check(Math.abs(snap.guideSnap - verticalGuideX) < 0.01, "la guida manuale attira il bordo entro la soglia");
check(Math.abs(snap.ctrlBypass - (guideState.left + 254)) < 0.01, "Ctrl disattiva temporaneamente la calamita");
check(
  Math.abs(snap.gridSnap.left - (guideState.left + 50)) < 0.01 &&
    Math.abs(snap.gridSnap.top - (guideState.top + 450)) < 0.01,
  "la griglia quadrettata aggancia entrambi gli assi",
);
check(snap.measuresDuringMove > 0, "durante lo spostamento vengono calcolate le distanze numeriche");
check(snap.measuresAfterMouseUp === 0, "le misure temporanee vengono pulite al rilascio");
check(
  snap.grid.mode === "squares" && snap.grid.size === 50 && snap.grid.snap,
  "lo stato griglia esposto all’interfaccia resta coerente",
);

await browser.close();
console.log(`\nGrid e guide: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
