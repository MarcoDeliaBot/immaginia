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
      user: { id: "e2e", name: "MCP Bridge", email: "mcp@test.local" },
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
await page.route("**/api/mcp/tokens", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: [{ id: "token-e2e", prefix: "img_pat_AAAAAAAA…" }] }),
  }),
);

let claimCount = 0;
let completePayload = null;
let savedPayload = null;
await page.route("**/api/mcp/projects/mcp-bridge/commands/claim", (route) => {
  claimCount += 1;
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data:
        claimCount === 1
          ? [
              {
                id: "queue-e2e",
                batch: {
                  version: 1,
                  batchId: "batch-mcp-bridge",
                  source: "mcp",
                  commands: [
                    {
                      version: 1,
                      commandId: "command-mcp-shape",
                      type: "object.addShape",
                      payload: {
                        objectId: "object-mcp-orange",
                        shape: "rectangle",
                        left: 160,
                        top: 180,
                        width: 320,
                        height: 220,
                        fill: "#f97316",
                        label: "MCP orange block",
                      },
                    },
                  ],
                },
              },
            ]
          : [],
    }),
  });
});
await page.route("**/api/mcp/projects/mcp-bridge/commands/queue-e2e/complete", async (route) => {
  completePayload = await route.request().postDataJSON();
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { id: "queue-e2e", status: "applied" } }),
  });
});
await page.route("**/api/projects/mcp-bridge", async (route) => {
  if (route.request().method() === "PATCH") {
    savedPayload = await route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: "mcp-bridge" } }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: {
        id: "mcp-bridge",
        name: "MCP bridge test",
        json: "",
        width: 1080,
        height: 1080,
        userId: "e2e",
        isTemplate: null,
        thumbnailUrl: null,
        createdAt: "2026-07-21T00:00:00.000Z",
        updatedAt: "2026-07-21T00:00:00.000Z",
      },
    }),
  });
});

await page.goto(`${BASE_URL}/editor/mcp-bridge`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
for (let attempt = 0; attempt < 100 && !completePayload; attempt += 1) {
  await page.waitForTimeout(100);
}

const canvasState = await page.evaluate(() => {
  const object = window.__ed.canvas
    .getObjects()
    .find((candidate) => candidate.objectId === "object-mcp-orange");
  return object
    ? { fill: object.fill, label: object.label, objectId: object.objectId }
    : null;
});
check(claimCount >= 1, "l’editor reclama la propria coda autenticata");
check(canvasState?.objectId === "object-mcp-orange", "il batch MCP modifica il canvas reale");
check(canvasState?.fill === "#f97316", "mantiene le proprietà validate del comando");
check(Boolean(savedPayload?.json?.includes("object-mcp-orange")), "salva il nuovo oggetto nel progetto prima dell’ACK");
check(completePayload?.result?.ok === true, "conferma applied soltanto dopo il salvataggio");
check(completePayload?.result?.batchId === "batch-mcp-bridge", "restituisce una ricevuta tracciabile del batch");
check(
  typeof completePayload?.clientId === "string" && completePayload.clientId.startsWith("editor_"),
  "lega l’ACK allo stesso tab che possiede il claim",
);

await browser.close();
console.log(`\nMCP editor bridge: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
