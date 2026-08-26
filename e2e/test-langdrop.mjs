// /account: lingua ora è un MENU A TENDINA (Marco).
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { NUMERO_LINGUE } from "./lingue.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "en"); } catch {} });
await page.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco Delia", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
await page.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
await page.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));
await page.route("**/api/users/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { name: "Marco Delia", email: "marco.delia@gmail.com", links: [] } }) }));

await page.goto(`${BASE_URL}/account`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="lang-dropdown"]', { timeout: 30000 });
await page.waitForTimeout(500);

// 1) a riposo: dropdown chiuso, la lista NON è visibile
check(await page.locator('[data-testid="lang-menu"]').count() === 0, "menu chiuso a riposo (è una tendina, non una griglia)");
check((await page.textContent('[data-testid="lang-dropdown"]')).includes("English"), "il bottone mostra la lingua corrente (English)");

// 2) apri → una voce per lingua dichiarata
await page.click('[data-testid="lang-dropdown"]');
await page.waitForSelector('[data-testid="lang-menu"]', { timeout: 5000 });
const n = await page.locator('[data-testid="lang-menu"] button').count();
check(n === NUMERO_LINGUE, `aperto: ${NUMERO_LINGUE} lingue nella tendina (${n})`);
// ⚠️ QUESTO CONTROLLO ERA VERDE PER IL MOTIVO SBAGLIATO (12/8). Contava le
// `img` e pretendeva 32: con 36 lingue di cui quattro senza file bandiera le
// immagini sono ESATTAMENTE 32, quindi restava verde mentre aveva smesso di
// misurare quello che dice. La bandiera può essere un'immagine o l'emoji di
// riserva: quello che deve valere è che non ne manchi nessuna.
const senzaBandiera = await page.$$eval('[data-testid="lang-menu"] button', (voci) =>
  voci.filter((voce) => !voce.querySelector("img") && !voce.querySelector("span[aria-hidden]")).length,
);
check(senzaBandiera === 0, `ogni voce ha la bandiera, immagine o emoji (senza: ${senzaBandiera})`);

// 3) scegli Italiano → cambia lingua e chiude
await page.click('[data-testid="account-lang-it"]');
await page.waitForTimeout(700);
check(await page.locator('[data-testid="lang-menu"]').count() === 0, "il menu si chiude dopo la scelta");
check(/Impostazioni account/.test(await page.textContent("main h1")), "lingua cambiata a IT (titolo tradotto)");
check((await page.textContent('[data-testid="lang-dropdown"]')).includes("Italiano"), "il bottone ora mostra Italiano");

// 4) riapri e clicca fuori → si chiude
await page.click('[data-testid="lang-dropdown"]');
await page.waitForSelector('[data-testid="lang-menu"]');
await page.mouse.click(200, 120); // click fuori (header)
await page.waitForTimeout(300);
check(await page.locator('[data-testid="lang-menu"]').count() === 0, "click fuori chiude la tendina");

await scattoDiagnostico(page, { path: "e2e/out-langdrop-final.png" });
console.log(`\n═══ ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
