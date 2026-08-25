// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA MCP NON STA PIÙ NELL'ACCOUNT (24/8, decisione di Marco).
//
// Fino a oggi questa suite verificava la scheda «Accesso AI e MCP» dentro
// /account: creazione, copia e revoca della chiave. Quella scheda ora vive nel
// pannello di controllo (/admin) — vedi test-mcp-admin.mjs, dove il flusso
// completo è stato PORTATO, non perso.
//
// Qui resta la direzione opposta, che è quella che protegge i clienti: un
// utente SENZA ruolo non deve trovare la scheda in /account — e non basta che
// sia invisibile: il codice del pannello non deve proprio viaggiare, quindi
// nessuna richiesta a /api/mcp/tokens deve partire dalla pagina.
//
// ⚠️ Questa prova è stata vista ROSSA sul codice di prima (scheda ancora in
// /account) prima di applicare lo spostamento: una prova mai vista fallire
// non aggancia niente (lezione del proxy immagini, 27/7).
// ─────────────────────────────────────────────────────────────────────────────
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

// Il contatore è la parte che non si può imbrogliare: se il componente fosse
// solo nascosto con un `if`, la sua fetch d'apertura partirebbe lo stesso.
let richiesteTokens = 0;
page.on("request", (request) => {
  if (new URL(request.url()).pathname.startsWith("/api/mcp/tokens")) {
    richiesteTokens += 1;
  }
});
await page.route("**/api/mcp/tokens**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: [] }),
  }),
);

await page.goto(`${BASE_URL}/account`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
// La pagina è davvero montata quando il selettore lingua c'è: solo allora
// l'assenza della scheda è una scelta e non un caricamento a metà.
await page.waitForSelector('[data-testid="account-langs"]', { timeout: 45_000 });

check(
  (await page.locator('[data-testid="mcp-access-panel"]').count()) === 0,
  "un utente senza ruolo non trova la scheda MCP in /account",
);
check(
  (await page.locator('[data-testid="mcp-token-create"]').count()) === 0,
  "nessun pulsante di creazione chiavi nella pagina account",
);
// Due secondi di grazia: una fetch d'apertura non parte sempre nel primo frame.
await page.waitForTimeout(2_000);
check(
  richiesteTokens === 0,
  `la pagina account non interroga /api/mcp/tokens (partite: ${richiesteTokens})`,
);

await browser.close();
console.log(`\nMCP account: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
