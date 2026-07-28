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
      user: { id: "e2e", name: "History Test", email: "history@test.local" },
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

const addShape = (objectId, left) =>
  page.evaluate(
    ({ objectId, left }) =>
      window.__ed.executeCommands({
        version: 1,
        source: "ui",
        commands: [
          {
            version: 1,
            type: "object.addShape",
            payload: {
              objectId,
              shape: "rectangle",
              left,
              top: 180,
              width: 160,
              height: 120,
              fill: "#f97316",
            },
          },
        ],
      }),
    { objectId, left },
  );

await addShape("history-a", 140);
await addShape("history-b", 360);
const lengthBeforeBranch = await page.evaluate(() => window.__ed.getHistoryStats().length);
await page.evaluate(() => window.__ed.onUndo());
await page.waitForFunction(
  () => !window.__ed.canvas.getObjects().some((object) => object.objectId === "history-b"),
);
check(await page.evaluate(() => window.__ed.canRedo()), "dopo Annulla il ramo futuro è disponibile");

await addShape("history-c", 580);
await page.waitForFunction(() => {
  const history = window.__ed.getHistoryStats();
  return history.index === history.length - 1;
});
const branch = await page.evaluate(() => ({
  canRedo: window.__ed.canRedo(),
  hasB: window.__ed.canvas.getObjects().some((object) => object.objectId === "history-b"),
  hasC: window.__ed.canvas.getObjects().some((object) => object.objectId === "history-c"),
  history: window.__ed.getHistoryStats(),
}));
check(!branch.canRedo, "una nuova modifica dopo Annulla elimina correttamente Ripeti");
check(!branch.hasB && branch.hasC, "il canvas conserva il ramo nuovo e non quello abbandonato");
check(branch.history.length === lengthBeforeBranch, "il ramo abbandonato viene sostituito senza gonfiare la memoria");

const beforeRapid = await page.evaluate(() => window.__ed.getHistoryStats().index);
await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const original = canvas.loadFromJSON.bind(canvas);
  canvas.loadFromJSON = (json, callback, reviver) =>
    original(
      json,
      () => window.setTimeout(() => callback?.(), 100),
      reviver,
    );
  window.__restoreHistoryLoad = () => {
    canvas.loadFromJSON = original;
  };
  window.__ed.onUndo();
  window.__ed.onUndo();
});
await page
  .waitForFunction(
    (index) => window.__ed.getHistoryStats().index === index - 1,
    beforeRapid,
    { timeout: 5_000 },
  )
  .catch(() => undefined);
const rapid = await page.evaluate(() => ({
  index: window.__ed.getHistoryStats().index,
  hasA: window.__ed.canvas.getObjects().some((object) => object.objectId === "history-a"),
  hasC: window.__ed.canvas.getObjects().some((object) => object.objectId === "history-c"),
}));
await page.evaluate(() => window.__restoreHistoryLoad?.());
console.log("  · stato dopo doppio Annulla:", JSON.stringify({ beforeRapid, ...rapid }));
check(rapid.index === beforeRapid - 1, "due Annulla simultanei avviano un solo ripristino");
check(rapid.hasA && !rapid.hasC, "il lock asincrono evita di saltare due stati");

await page.evaluate(() => window.__ed.onRedo());
await page.waitForFunction(() =>
  window.__ed.canvas.getObjects().some((object) => object.objectId === "history-c"),
);

const bounded = await page.evaluate(async () => {
  for (let index = 0; index < 60; index += 1) {
    const result = await window.__ed.executeCommands({
      version: 1,
      source: "ui",
      commands: [
        {
          version: 1,
          type: "object.move",
          payload: { objectIds: ["history-a"], dx: 1, dy: 0 },
        },
      ],
    });
    if (!result.ok) return { error: result.error.code };
  }
  return {
    ...window.__ed.getHistoryStats(),
    canUndo: window.__ed.canUndo(),
  };
});
check(!bounded.error, "sessanta modifiche consecutive restano eseguibili");
console.log("  · history limitata:", JSON.stringify(bounded));
check(
  bounded.length <= 50 && bounded.index === bounded.length - 1,
  "la history non supera 50 snapshot e mantiene l’indice coerente",
);
check(bounded.canUndo, "il limite conserva comunque la possibilità di annullare");

const beforeDuplicate = await page.evaluate(() => window.__ed.getHistoryStats().length);
await page.evaluate(() => {
  const fill = window.__ed.getWorkspace().fill;
  window.__ed.changeBackground(fill);
  window.__ed.changeBackground(fill);
});
const afterDuplicate = await page.evaluate(() => window.__ed.getHistoryStats().length);
check(afterDuplicate === beforeDuplicate, "salvataggi identici non duplicano lo stesso snapshot");

await browser.close();
console.log(`\nHistory branching: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
