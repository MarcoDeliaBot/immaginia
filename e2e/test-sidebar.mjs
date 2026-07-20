// Sidebar dashboard (Marco): icon-only, no Billing, feedback/support in basso,
// voce Impostazioni account + pagina /account.
import { chromium } from "playwright";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "en"); } catch {} });

// sessione + niente Pro (free) + progetti vuoti
await page.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco Delia", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
await page.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
await page.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
await page.route("**/api/projects**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
await page.route("**/api/images**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) }));

console.log("— A) sidebar dashboard —");
await page.goto("http://localhost:3000/dashboard", { waitUntil: "domcontentloaded" });
await page.waitForSelector("aside", { timeout: 30000 });
await page.waitForFunction(() => {
  const a = document.querySelector("aside");
  return a && a.getBoundingClientRect().width > 60 &&
    a.querySelectorAll('a[aria-label]').length >= 4;
}, null, { timeout: 30000 });
await page.waitForTimeout(500);

// larghezza stretta
const asideW = await page.evaluate(() => document.querySelector("aside")?.getBoundingClientRect().width ?? 0);
check(asideW > 60 && asideW < 100, `sidebar stretta (~76px, misurata ${Math.round(asideW)}px)`);

// voci per aria-label
const items = await page.evaluate(() =>
  [...document.querySelectorAll('aside a[aria-label]')].map((a) => ({
    label: a.getAttribute("aria-label"),
    href: a.getAttribute("href"),
    y: a.getBoundingClientRect().top,
    hasIcon: !!a.querySelector("svg"),
  })));
const byLabel = (l) => items.find((i) => i.label === l);

check(items.every((i) => i.hasIcon), "ogni voce ha un'icona");
check(!!byLabel("Account settings") && byLabel("Account settings").href === "/account", "voce 'Impostazioni account' → /account");
check(!!byLabel("Home") && !!byLabel("Video Studio"), "Home e Video Studio presenti");
check(!byLabel("Billing"), "Billing NON è più nella sidebar");

// feedback + support IN BASSO (sotto Account)
const yAccount = byLabel("Account settings")?.y ?? 0;
const yFeedback = byLabel("Send feedback")?.y ?? 0;
const ySupport = byLabel("Support")?.y ?? 0;
check(!!byLabel("Send feedback") && !!byLabel("Support"), "Send feedback e Support presenti");
check(yFeedback > yAccount + 100 && ySupport > yAccount + 100, `feedback/support in basso (account@${Math.round(yAccount)}, feedback@${Math.round(yFeedback)})`);

// solo icone: nessun testo di label visibile a riposo (tooltip opacity 0)
const labelVisible = await page.evaluate(() => {
  const a = [...document.querySelectorAll('aside a[aria-label="Home"] span')][0];
  if (!a) return false;
  return parseFloat(getComputedStyle(a).opacity) > 0.5; // il tooltip è opacity 0 a riposo
});
check(!labelVisible, "solo icone: le etichette sono nascoste (tooltip a riposo)");

// il main non è più spinto di 300px
const mainLeft = await page.evaluate(() => {
  const m = document.querySelector("main");
  return m ? m.getBoundingClientRect().left : 0;
});
check(mainLeft < 120, `contenuto affiancato alla sidebar stretta (main.left=${Math.round(mainLeft)})`);

await page.screenshot({ path: "/root/progetto-canva/sidebar-final.png" });

console.log("— B) pagina /account —");
// vado diretto su /account (prima compilazione dev può essere lenta)
await page.goto("http://localhost:3000/account", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector("main h1", { timeout: 30000 });
await page.waitForFunction(() => document.querySelector("main")?.textContent?.includes("@"), null, { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(500);
const bodyTxt = await page.textContent("main");
check(/Account settings/.test(bodyTxt), "titolo 'Account settings'");
check(/Profile/.test(bodyTxt) && /marco\.delia@gmail\.com/.test(bodyTxt), "sezione Profilo con email");
check(/Subscription/.test(bodyTxt), "sezione Abbonamento");
check(await page.locator('[data-testid="account-upgrade"]').count() === 1, "utente free → pulsante 'Passa a Pro' (billing spostato qui)");
check(await page.locator('[data-testid="account-langs"]').count() === 1, "sezione Lingua con selettore");
const nLangs = await page.locator('[data-testid="account-langs"] button').count();
check(nLangs === 32, `32 lingue nel selettore account (${nLangs})`);
check(await page.locator('[data-testid="account-logout"]').count() === 1, "pulsante Logout");

// cambio lingua funziona
await page.locator('[data-testid="account-lang-it"]').click();
await page.waitForFunction(() => /Impostazioni account/.test(document.querySelector("main h1")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => {});
const titleIt = await page.textContent("main h1");
check(/Impostazioni account/.test(titleIt), `cambio lingua live (titolo → "${titleIt?.trim()}")`);

await page.screenshot({ path: "/root/progetto-canva/account-final.png" });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
