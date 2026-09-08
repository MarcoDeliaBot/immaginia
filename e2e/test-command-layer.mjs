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
const consoleIssues = [];
page.on("console", (message) => {
  if (["warning", "error"].includes(message.type())) consoleIssues.push(message.text());
});
page.on("pageerror", (error) => console.error("  browser error:", error.message));

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Command Test", email: "commands@test.local" },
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

const initialIdentity = await page.evaluate(() => {
  const objects = window.__ed.canvas.getObjects();
  const ids = objects.map((object) => object.objectId);
  return {
    count: objects.length,
    valid: ids.every((id) => typeof id === "string" && id.startsWith("obj_")),
    unique: new Set(ids).size === ids.length,
    persisted: JSON.stringify(window.__ed.canvas.toJSON(["objectId"])).includes(ids[0]),
  };
});
check(
  initialIdentity.count > 0 && initialIdentity.valid && initialIdentity.unique,
  "ogni oggetto, incluso il workspace, riceve un objectId stabile e univoco",
);
check(initialIdentity.persisted, "gli objectId entrano nel JSON persistente");

const addResult = await page.evaluate(() =>
  window.__ed.executeCommands({
    version: 1,
    batchId: "batch_test_add",
    source: "ai",
    commands: [
      {
        version: 1,
        commandId: "cmd_add_shape",
        type: "object.addShape",
        payload: {
          objectId: "obj_command_rect",
          shape: "rectangle",
          left: 120,
          top: 180,
          width: 260,
          height: 160,
          fill: "#111111",
          label: "Rettangolo command",
        },
      },
      {
        version: 1,
        commandId: "cmd_add_text",
        type: "object.addText",
        payload: {
          objectId: "obj_command_text",
          text: "Immaginia command layer",
          left: 180,
          top: 240,
          width: 500,
          fontSize: 52,
          fill: "#ffffff",
        },
      },
    ],
  }),
);
check(
  addResult.ok && addResult.batchId === "batch_test_add" && addResult.source === "ai",
  "un batch serializzabile espone ricevuta, origine e identificativo",
);
check(
  addResult.ok &&
    addResult.createdObjectIds.join(",") === "obj_command_rect,obj_command_text",
  "la ricevuta dichiara tutti gli oggetti creati",
);
check(
  await page.evaluate(() =>
    ["obj_command_rect", "obj_command_text"].every((id) =>
      window.__ed.canvas.getObjects().some((object) => object.objectId === id),
    ),
  ),
  "forma e testo vengono creati con indirizzi deterministici",
);

// Il batch aggiorna subito la cronologia, ma il comando esposto da React
// diventa disponibile al render successivo. Aspettiamo lo stesso segnale
// che abilita il pulsante Annulla, come fa test-tabelle.mjs.
await page.waitForFunction(() => window.__ed.canUndo(), undefined, {
  timeout: 10_000,
});

await page.evaluate(() => window.__ed.onUndo());
await page.waitForFunction(() =>
  !window.__ed.canvas.getObjects().some((object) => object.objectId === "obj_command_rect"),
);
// Il canvas viene svuotato prima del ripristino asincrono: la sparizione
// degli oggetti da sola non dice che il ripristino sia completo. Aspettiamo
// Ripeti prima di verificare lo stato e usarlo.
await page.waitForFunction(() => window.__ed.canRedo(), undefined, {
  timeout: 10_000,
});
check(
  !await page.evaluate(() =>
    window.__ed.canvas.getObjects().some((object) => object.objectId === "obj_command_text"),
  ),
  "un solo Annulla rimuove l'intero batch atomico",
);
await page.evaluate(() => window.__ed.onRedo());
await page.waitForFunction(() =>
  window.__ed.canvas.getObjects().some((object) => object.objectId === "obj_command_rect"),
);
check(
  await page.evaluate(() =>
    window.__ed.canvas.getObjects().some((object) => object.objectId === "obj_command_text"),
  ),
  "Ripeti ripristina l'intero batch e i suoi objectId",
);

const transformResult = await page.evaluate(() =>
  window.__ed.executeCommands({
    version: 1,
    source: "replay",
    commands: [
      {
        version: 1,
        type: "object.set",
        payload: {
          objectIds: ["obj_command_rect"],
          patch: { fill: "#ff7800", opacity: 0.7, angle: 15 },
        },
      },
      {
        version: 1,
        type: "object.move",
        payload: { objectIds: ["obj_command_rect"], dx: 31, dy: -12 },
      },
      {
        version: 1,
        type: "object.layer",
        payload: { objectIds: ["obj_command_rect"], action: "front" },
      },
      {
        version: 1,
        type: "object.select",
        payload: { objectIds: ["obj_command_rect", "obj_command_text"] },
      },
    ],
  }),
);
check(transformResult.ok && transformResult.source === "replay", "set, move, layer e select sono riproducibili nello stesso batch");
const transformed = await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const object = canvas.getObjects().find((candidate) => candidate.objectId === "obj_command_rect");
  // Fabric conserva temporaneamente coordinate relative nei figli di una
  // ActiveSelection. Catturiamo la selezione e poi la chiudiamo per verificare
  // le coordinate assolute persistibili dell'oggetto.
  const selected = canvas.getActiveObjects().map((candidate) => candidate.objectId).sort();
  canvas.discardActiveObject();
  object.setCoords();
  return {
    fill: object.fill,
    opacity: object.opacity,
    angle: object.angle,
    left: object.left,
    top: object.top,
    selected,
    workspaceFirst: canvas.getObjects()[0].name === "clip",
  };
});
console.log("  · trasformazione runtime:", JSON.stringify(transformed));
check(
  transformed.fill === "#ff7800" &&
    Math.abs(transformed.opacity - 0.7) < 0.0001 &&
    Math.abs(transformed.angle - 15) < 0.0001 &&
    Math.abs(transformed.left - 151) < 0.0001 &&
    Math.abs(transformed.top - 168) < 0.0001,
  "le proprietà e le coordinate applicate sono esatte",
);
check(
  transformed.selected.join(",") === "obj_command_rect,obj_command_text" && transformed.workspaceFirst,
  "la selezione multipla è esplicita e il workspace resta in fondo",
);

const documentResult = await page.evaluate(() =>
  window.__ed.executeCommands({
    version: 1,
    commands: [
      { version: 1, type: "document.setBackground", payload: { color: "#fff4e8" } },
      { version: 1, type: "document.resize", payload: { width: 777, height: 999 } },
    ],
  }),
);
check(documentResult.ok, "sfondo e dimensioni documento passano dallo stesso layer validato");
check(
  await page.evaluate(() => {
    const workspace = window.__ed.getWorkspace();
    return workspace.fill === "#fff4e8" && workspace.width === 777 && workspace.height === 999;
  }),
  "i comandi documento modificano il workspace reale",
);

const savedJson = await page.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["objectId", "label"])),
);
await page.evaluate((json) => window.__ed.loadJson(json), savedJson);
await page.waitForFunction(() =>
  window.__ed.canvas.getObjects().some((object) => object.objectId === "obj_command_rect"),
);
const persistenceResult = await page.evaluate(() =>
  window.__ed.executeCommand(
    {
      version: 1,
      type: "object.move",
      payload: { objectIds: ["obj_command_rect"], dx: 1, dy: 2 },
    },
    "mcp",
  ),
);
check(
  persistenceResult.ok && persistenceResult.source === "mcp",
  "dopo save/load gli stessi objectId restano pilotabili anche dalla futura origine MCP",
);

const beforeFailure = await page.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["objectId", "label"])),
);
const failedBatch = await page.evaluate(() =>
  window.__ed.executeCommands({
    version: 1,
    commands: [
      {
        version: 1,
        type: "object.addShape",
        payload: { objectId: "obj_must_rollback", shape: "circle" },
      },
      {
        version: 1,
        type: "object.move",
        payload: { objectIds: ["obj_missing"], dx: 1, dy: 1 },
      },
    ],
  }),
);
check(
  !failedBatch.ok && failedBatch.error.code === "OBJECT_NOT_FOUND" && failedBatch.error.commandIndex === 1,
  "un bersaglio inesistente produce un errore strutturato con indice comando",
);
check(
  await page.evaluate(() =>
    !window.__ed.canvas.getObjects().some((object) => object.objectId === "obj_must_rollback"),
  ),
  "il fallimento del secondo comando annulla anche il primo senza residui",
);
check(
  (await page.evaluate(() => JSON.stringify(window.__ed.canvas.toJSON(["objectId", "label"])))) === beforeFailure,
  "il rollback ripristina byte per byte lo stato persistibile del canvas",
);

const invalidResult = await page.evaluate(() =>
  window.__ed.executeCommands({
    version: 1,
    commands: [
      {
        version: 1,
        type: "object.set",
        payload: { objectIds: ["obj_command_rect"], patch: { opacity: 9 } },
      },
    ],
  }),
);
check(!invalidResult.ok && invalidResult.error.code === "VALIDATION_ERROR", "valori fuori limite vengono respinti prima di mutare il documento");

const tooLarge = await page.evaluate(() =>
  window.__ed.executeCommands({
    version: 1,
    commands: Array.from({ length: 51 }, () => ({
      version: 1,
      type: "object.select",
      payload: { objectIds: ["obj_command_rect"] },
    })),
  }),
);
check(!tooLarge.ok && tooLarge.error.code === "VALIDATION_ERROR", "il limite di 50 comandi protegge da batch abusivi");

const protectedResult = await page.evaluate(async () => {
  const object = window.__ed.canvas.getObjects().find((candidate) => candidate.objectId === "obj_command_rect");
  object.locked = true;
  const result = await window.__ed.executeCommand({
    version: 1,
    type: "object.delete",
    payload: { objectIds: ["obj_command_rect"] },
  });
  const restored = window.__ed.canvas.getObjects().find((candidate) => candidate.objectId === "obj_command_rect");
  restored.locked = false;
  return { result, exists: Boolean(restored) };
});
check(
  !protectedResult.result.ok && protectedResult.result.error.code === "OBJECT_PROTECTED" && protectedResult.exists,
  "oggetti bloccati e strutturali non sono modificabili dal command layer",
);

const journal = await page.evaluate(() => {
  const first = window.__ed.getCommandJournal();
  const length = first.length;
  first.length = 0;
  return {
    length,
    internalLength: window.__ed.getCommandJournal().length,
    serializable: Boolean(JSON.stringify(window.__ed.getCommandJournal())),
    sources: window.__ed.getCommandJournal().map((entry) => entry.source),
  };
});
check(
  journal.length === journal.internalLength && journal.length === 4 && journal.serializable,
  "il journal conserva soltanto i quattro batch riusciti ed è restituito in copia",
);
check(
  journal.sources.includes("ai") && journal.sources.includes("replay") && journal.sources.includes("mcp"),
  "il journal distingue UI, AI, replay e MCP senza fidarsi del chiamante per i metodi",
);
check(
  !consoleIssues.some((message) => /warning|maximum update|uncontrolled|controlled input/i.test(message)),
  "il command layer non introduce warning React o errori browser",
);

console.log(`Command layer: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error("Fallimenti:", failures.join(" | "));
  process.exitCode = 1;
}
await browser.close();
