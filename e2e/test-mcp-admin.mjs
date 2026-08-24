// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA MCP NEL PANNELLO DI CONTROLLO (24/8, decisione di Marco).
//
// La scheda «Chiavi di accesso MCP» esce da /account ed entra in /admin: la
// vede solo chi apre il pannello. Qui si verifica la direzione positiva:
//   · un AMMINISTRATORE trova la scheda in /admin;
//   · può creare una chiave e il segreto compare una volta sola;
//   · la copia negli appunti funziona su richiesta esplicita;
//   · il registro delle chiavi emesse si apre ed è in SOLA lettura:
//     nessun pulsante di revoca sulle chiavi degli altri (voce 212).
//
// Il flusso creazione/copia arriva da test-mcp-account.mjs, che fino al 24/8
// provava le stesse cose dentro /account: portato, non perso.
// ⚠️ Vista ROSSA sul codice di prima (scheda non ancora in /admin) prima di
// applicare lo spostamento.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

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
  viewport: { width: 1400, height: 1200 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();

// ── Il pannello admin, tutto finto: sessione con ruolo admin ──
const registro = [
  {
    id: "reg-1",
    name: "Claude Desktop di Marco",
    prefix: "img_pat_AAAAAAAA…",
    ownerEmail: "proprietario@test.local",
    ownerName: "Proprietario",
    scopes: ["projects:read", "projects:write", "commands:write"],
    createdAt: "2026-08-01T10:00:00.000Z",
    expiresAt: "2026-10-30T10:00:00.000Z",
    lastUsedAt: "2026-08-20T09:00:00.000Z",
    revokedAt: null,
  },
  {
    id: "reg-2",
    name: "Cursor del collega",
    prefix: "img_pat_DDDDDDDD…",
    ownerEmail: "collega@test.local",
    ownerName: null,
    scopes: ["projects:read"],
    createdAt: "2026-07-01T10:00:00.000Z",
    expiresAt: "2026-09-29T10:00:00.000Z",
    lastUsedAt: null,
    revokedAt: "2026-07-15T10:00:00.000Z",
  },
];

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (url.pathname.endsWith("/admin/me")) return json({ role: "admin" });
  if (url.pathname.endsWith("/whoami")) {
    return json({
      ok: true,
      loggedIn: true,
      email: "admin@test.local",
      role: "admin",
      hasValidKey: false,
    });
  }
  if (url.pathname.endsWith("/stats")) {
    return json({ users: 1, projects: 0, feedback: 0, activity: 0, product: 0 });
  }
  if (url.pathname.endsWith("/mcp-tokens")) return json({ data: registro });
  if (url.pathname.endsWith("/abbonamenti")) return json({ data: null });
  return json({ data: [] });
});
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e-admin", name: "Admin", email: "admin@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);

// ── Le chiavi personali dell'amministratore (stesso mock della vecchia
//    suite di /account: il flusso è lo stesso, la stanza è cambiata) ──
const rawToken = `img_pat_${"B".repeat(43)}`;
let storedTokens = [];
let createBody = null;
await page.route("**/api/mcp/tokens**", async (route) => {
  const method = route.request().method();
  if (method === "POST") {
    createBody = await route.request().postDataJSON();
    storedTokens = [
      {
        id: "token-ui",
        name: createBody.name,
        prefix: "img_pat_BBBBBBBB…",
        expiresAt: "2026-11-22T00:00:00.000Z",
        lastUsedAt: null,
      },
    ];
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { ...storedTokens[0], token: rawToken } }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: storedTokens }),
  });
});

await page.goto(`${BASE_URL}/admin`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
// Il pannello è dentro quando i contatori ci sono.
await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 45_000 });

// ── 1. La scheda c'è, e si apre ──
await apriBlocco(page, "mcp-access-panel");
check(
  await page.locator('[data-testid="mcp-access-panel"]').isVisible(),
  "un amministratore trova la scheda MCP in /admin",
);
check(
  (await page.locator('[data-testid="mcp-token-secret"]').count()) === 0,
  "nessun segreto è mostrato prima della creazione",
);

// ── 2. Crea una chiave: il segreto compare una volta sola ──
await page.fill('[data-testid="mcp-token-name"]', "Assistente del pannello");
await page.click('[data-testid="mcp-token-create"]');
await page.waitForSelector('[data-testid="mcp-token-secret"]');
check(
  createBody?.name === "Assistente del pannello",
  `crea un PAT con un nome riconoscibile (${JSON.stringify(createBody)})`,
);
check(
  (await page.locator('[data-testid="mcp-token-secret"] input').inputValue()) === rawToken,
  "mostra il token completo nella sola risposta di creazione",
);
check(
  await page.getByText("img_pat_BBBBBBBB…").isVisible(),
  "nell'elenco conserva soltanto il prefisso sicuro",
);

await page.click('[data-testid="mcp-token-copy"]');
check(
  (await page.evaluate(() => navigator.clipboard.readText())) === rawToken,
  "copia il PAT negli appunti su richiesta esplicita",
);

// ── 3. Il registro delle chiavi emesse: si legge, non si tocca ──
await apriBlocco(page, "admin-mcp-registro");
const righe = page.locator('[data-testid="admin-mcp-registro-riga"]');
await righe.first().waitFor({ state: "visible", timeout: 15_000 });
check((await righe.count()) === registro.length, "il registro elenca tutte le chiavi emesse");
check(
  await page.getByText("proprietario@test.local").isVisible(),
  "ogni chiave dice di chi è",
);
check(
  await page.getByText("commands:write").isVisible(),
  "gli ambiti sono scritti per esteso, compreso commands:write",
);
// La sola lettura è la promessa della voce 212: dentro il registro non deve
// esistere NESSUN pulsante — revocare è una decisione di Marco, non un click.
check(
  (await page
    .locator('[data-testid="admin-mcp-registro"] table button')
    .count()) === 0,
  "il registro è in sola lettura: nessun pulsante sulle chiavi elencate",
);

await browser.close();
console.log(`\nMCP admin: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
