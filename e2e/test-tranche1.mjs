// Tranche 1 profilo social (Marco): handle+check, bio, nascita, gender,
// email pubblica, paese, sito, link. Salvataggio PATCH col payload completo.
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const patchCalls = [];
const handleQueries = [];
await page.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco Delia", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
await page.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
await page.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
await page.route("**/api/users/handle-available**", (r) => {
  const h = new URL(r.request().url()).searchParams.get("handle");
  handleQueries.push(h);
  // "marco" preso, il resto libero
  const taken = h === "marco";
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ available: !taken, reason: taken ? "taken" : "ok" }) });
});
await page.route("**/api/users/me**", (r) => {
  if (r.request().method() === "PATCH") {
    patchCalls.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {
    name: "Marco Delia", email: "marco.delia@gmail.com", image: null, usage: null,
    handle: null, bio: null, birthdate: null, gender: null, publicEmail: null,
    country: null, website: null, links: [],
  } }) });
});

console.log("— Tranche 1 su /account —");
await page.goto(`${BASE_URL}/account`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="profile-handle"]', { timeout: 30000 });
await page.waitForTimeout(600);

// tutti i nuovi campi presenti
for (const [tid, label] of [
  ["profile-birthdate", "data di nascita"],
  ["profile-gender", "gender"],
  ["profile-handle", "@handle"],
  ["profile-bio", "bio"],
  ["profile-public-email", "email pubblica"],
  ["profile-country", "paese"],
  ["profile-website", "sito"],
  ["profile-link-0", "link 1"],
]) {
  check(await page.locator(`[data-testid="${tid}"]`).count() === 1, `campo ${label} presente`);
}

// il paese ha nomi localizzati (Intl.DisplayNames) — "Italia" in IT
const hasItalia = await page.$$eval('[data-testid="profile-country"] option', (os) =>
  os.some((o) => o.textContent?.trim() === "Italia"));
check(hasItalia, "paese con nomi localizzati (Italia)");

console.log("— @handle: check disponibilità live —");
// handle PRESO
await page.fill('[data-testid="profile-handle"]', "marco");
await page.waitForTimeout(900);
check((await page.textContent('[data-testid="handle-status"]')).match(/uso|disponibile/i) && handleQueries.includes("marco"), "handle 'marco' verificato via API");
const statusTaken = await page.textContent('[data-testid="handle-status"]');
check(/uso/i.test(statusTaken), `handle preso → messaggio ("${statusTaken?.trim()}")`);

// handle formato non valido (troppo corto)
await page.fill('[data-testid="profile-handle"]', "ab");
await page.waitForTimeout(400);
check(/lettere|minuscole/i.test(await page.textContent('[data-testid="handle-status"]')), "handle 'ab' → errore formato");

// handle LIBERO
await page.fill('[data-testid="profile-handle"]', "marco_delia");
await page.waitForTimeout(900);
check(/disponibile/i.test(await page.textContent('[data-testid="handle-status"]')), "handle 'marco_delia' → disponibile");

console.log("— compila e salva tutto —");
await page.fill('[data-testid="profile-birthdate"]', "1990-05-20");
await page.selectOption('[data-testid="profile-gender"]', "male");
await page.fill('[data-testid="profile-bio"]', "Designer e founder di Immaginia.");
await page.fill('[data-testid="profile-public-email"]', "ciao@immaginia.com");
await page.selectOption('[data-testid="profile-country"]', "IT");
await page.fill('[data-testid="profile-website"]', "immaginia.com");
await page.fill('[data-testid="profile-link-0"]', "instagram.com/immaginia");
await page.waitForTimeout(300);
await page.click('[data-testid="public-save"]');
await page.waitForTimeout(1200);

check(patchCalls.length === 1, "una PATCH /api/users/me");
const b = patchCalls[0] ?? {};
check(b.handle === "marco_delia", `handle nel payload ("${b.handle}")`);
check(b.birthdate === "1990-05-20", "data di nascita nel payload");
check(b.gender === "male", "gender nel payload");
check(b.bio?.includes("founder"), "bio nel payload");
check(b.publicEmail === "ciao@immaginia.com", "email pubblica nel payload");
check(b.country === "IT", "paese nel payload (IT)");
check(b.website === "immaginia.com", "sito nel payload (normalizzato server-side)");
check(Array.isArray(b.links) && b.links[0] === "instagram.com/immaginia", "link social nel payload");

console.log("— avviso età < 14 —");
await page.fill('[data-testid="profile-birthdate"]', "2020-01-01");
await page.waitForTimeout(400);
const pageTxt = await page.textContent("main");
check(/almeno 14/i.test(pageTxt), "avviso 'almeno 14 anni' quando la data è recente");

await scattoDiagnostico(page, { path: "e2e/out-tranche1-final.png", fullPage: true });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
