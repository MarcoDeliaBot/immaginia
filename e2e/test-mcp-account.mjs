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
const context = await browser.newContext({
  viewport: { width: 1400, height: 900 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "MCP Account", email: "mcp@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/users/me", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: { id: "e2e", name: "MCP Account", email: "mcp@test.local", links: [] },
    }),
  }),
);

const rawToken = `img_pat_${"B".repeat(43)}`;
let storedTokens = [];
let createBody = null;
let revokedId = null;
await page.route("**/api/mcp/tokens**", async (route) => {
  const method = route.request().method();
  const url = new URL(route.request().url());
  if (method === "POST") {
    createBody = await route.request().postDataJSON();
    storedTokens = [
      {
        id: "token-ui",
        name: createBody.name,
        prefix: "img_pat_BBBBBBBB…",
        expiresAt: "2026-10-19T00:00:00.000Z",
        lastUsedAt: null,
      },
    ];
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { ...storedTokens[0], token: rawToken } }),
    });
  }
  if (method === "DELETE") {
    revokedId = decodeURIComponent(url.pathname.split("/").at(-1));
    storedTokens = storedTokens.filter((token) => token.id !== revokedId);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: revokedId } }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: storedTokens }),
  });
});

const initialTokenLoad = page.waitForResponse(
  (response) =>
    new URL(response.url()).pathname === "/api/mcp/tokens" &&
    response.request().method() === "GET",
);
await page.goto(`${BASE_URL}/account`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForSelector('[data-testid="mcp-access-panel"]', { timeout: 45_000 });
await initialTokenLoad;
check(await page.locator('[data-testid="mcp-access-panel"]').isVisible(), "l’account espone l’accesso MCP");
check((await page.locator('[data-testid="mcp-token-secret"]').count()) === 0, "nessun segreto è mostrato prima della creazione");

await page.fill('[data-testid="mcp-token-name"]', "Assistente personale");
await page.click('[data-testid="mcp-token-create"]');
await page.waitForSelector('[data-testid="mcp-token-secret"]');
check(
  createBody?.name === "Assistente personale",
  `crea un PAT con un nome riconoscibile (${JSON.stringify(createBody)})`,
);
check(
  (await page.locator('[data-testid="mcp-token-secret"] input').inputValue()) === rawToken,
  "mostra il token completo nella sola risposta di creazione",
);
check(await page.getByText("img_pat_BBBBBBBB…").isVisible(), "nell’elenco conserva soltanto il prefisso sicuro");

await page.click('[data-testid="mcp-token-copy"]');
check((await page.evaluate(() => navigator.clipboard.readText())) === rawToken, "copia il PAT negli appunti su richiesta esplicita");

page.once("dialog", (dialog) => dialog.accept());
await page.click('[data-testid="mcp-token-revoke-token-ui"]');
await page.waitForSelector('[data-testid="mcp-token-revoke-token-ui"]', { state: "detached" });
check(revokedId === "token-ui", "la revoca indirizza esclusivamente il token scelto");

storedTokens = [
  {
    id: "token-ui-2",
    name: "Persistito",
    prefix: "img_pat_CCCCCCCC…",
    expiresAt: "2026-10-19T00:00:00.000Z",
    lastUsedAt: null,
  },
];
await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForSelector('[data-testid="mcp-access-panel"]');
await page.waitForSelector("text=img_pat_CCCCCCCC…");
check((await page.locator('[data-testid="mcp-token-secret"]').count()) === 0, "un reload non può recuperare il PAT completo");

await browser.close();
console.log(`\nMCP account: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

