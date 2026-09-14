// ─────────────────────────────────────────────────────────────────────────────
// L'AUDIT DI COMPLETEZZA DELLE IMPOSTAZIONI (voce 209-r, lettera 386).
//
// Per ognuna delle sezioni del pannello Impostazioni (CollapsibleSection):
//   1. PRESSENZA — il pulsante-titolo esiste (sec-<id>, con aria-expanded).
//   2. APERTURA — il clic apre/chiude il corpo.
//   3. MEMORIA — lo stato aperto/chiuso sopravvive al ricaricamento
//      (localStorage immaginia.props.collapsed.<id>).
// Poi le PREFERENZE con backend localStorage (pannelli, correttore, tema)
// si toggolano e si riverificano dopo il ricaricamento.
// In coda: gli ORFANI — chiavi di collasso senza più sezione viva.
// Lancio: E2E_BASE_URL=http://localhost:3002 node scripts/audit-impostazioni-386.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import fs from "fs";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const SEZIONI = [
  "sheet", "rail", "aspetto", "pannelli", "grid", "spellcheck",
  "guides", "stampa", "helpers", "background", "language", "watermark",
];
const ok = [];
const ko = [];
const note = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
for (const [url, body] of [
  ["**/api/auth/session**", { user: { id: "e2e", name: "T", email: "e@t.local" }, expires: "2999-01-01T00:00:00.000Z" }],
  ["**/api/subscriptions/**", { data: { active: true, beta: true } }],
  ["**/api/admin/me**", { role: "user" }],
]) {
  await pg.route(url, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
}

const apriImpostazioni = async () => {
  await pg.locator('[data-testid="sidebar-settings"]').waitFor({ state: "visible", timeout: 30_000 });
  await pg.locator('[data-testid="sidebar-settings"]').click();
  await pg.locator('[data-testid="sec-sheet"]').waitFor({ state: "visible", timeout: 15_000 });
  await pg.waitForTimeout(150);
};
const apriEditor = async () => {
  await pg.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await apriImpostazioni();
};
const espanso = (id) =>
  pg.locator(`[data-testid="sec-${id}"]`).getAttribute("aria-expanded");
const toggleSezione = async (id) => {
  await pg.locator(`[data-testid="sec-${id}"]`).click();
  await pg.waitForTimeout(120);
};

await apriEditor();

// ── 1-2-3: PRESSENZA + APERTURA + MEMORIA, sezione per sezione ──
for (const id of SEZIONI) {
  const sec = pg.locator(`[data-testid="sec-${id}"]`);
  const presente = (await sec.count()) > 0;
  check(presente, `presenza: sec-${id}`);
  if (!presente) { ko.push(`${id} ASSENTE`); continue; }

  const prima = await espanso(id);
  // porto la sezione in uno stato noto: APERTA
  if (prima === "false") await toggleSezione(id);
  const aperta = await espanso(id);
  check(aperta === "true", `${id}: si apre (aria-expanded=true)`);

  // chiudi → ricarica → deve restare chiusa
  await toggleSezione(id);
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await apriImpostazioni();
  const chiusaDopo = await espanso(id);
  check(chiusaDopo === "false", `${id}: chiusa → ricarica → resta chiusa (memoria)`);

  // apri → ricarica → deve restare aperta
  await toggleSezione(id);
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await apriImpostazioni();
  const apertaDopo = await espanso(id);
  check(apertaDopo === "true", `${id}: aperta → ricarica → resta aperta (memoria)`);
}

// ── 4) LE PREFERENZE CON BACKEND PERSISTENTE ──
const apriSezione = async (id) => {
  const e = await pg.locator(`[data-testid="sec-${id}"]`).getAttribute("aria-expanded");
  if (e === "false") await pg.locator(`[data-testid="sec-${id}"]`).click();
  await pg.waitForTimeout(150);
};
await pg.reload({ waitUntil: "domcontentloaded" });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
await apriImpostazioni();

// pannelli: toggle «dock» → ricarica → lo stato torna com'era dopo il clic
await apriSezione("pannelli");
console.log("  (diagnostica pannelli: aria-expanded =", await espanso("pannelli"), ")");
console.log("  (diagnostica: toggle visibili =", await pg.locator('[data-testid^="panel-toggle-"]').count(), ")");
await pg.locator('[data-testid="panel-toggle-dock"]').waitFor({ state: "visible", timeout: 10_000 });
const primaDock = await pg.locator('[data-testid="panel-toggle-dock"]').getAttribute("aria-pressed");
await pg.locator('[data-testid="panel-toggle-dock"]').click();
await pg.waitForTimeout(200);
await pg.reload({ waitUntil: "domcontentloaded" });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
await apriImpostazioni();
await apriSezione("pannelli");
await pg.locator('[data-testid="panel-toggle-dock"]').waitFor({ state: "visible", timeout: 10_000 });
const dopoDock = await pg.locator('[data-testid="panel-toggle-dock"]').getAttribute("aria-pressed");
check(primaDock !== dopoDock, `pannelli: il toggle dock sopravvive al ricaricamento (${primaDock} → ${dopoDock})`);
await pg.locator('[data-testid="panel-toggle-dock"]').click(); // ripristino

// correttore: il toggle sopravvive (la chiave è in localStorage)
const chiaviSpell = await pg.evaluate(() =>
  Object.keys(localStorage).filter((k) => /spell|corrett/i.test(k)).join(",") || "(nessuna)",
);
await apriSezione("spellcheck");
const bottoneSpell = pg.locator('[data-testid="settings-spellcheck"]');
const spellPrima = (await bottoneSpell.getAttribute("aria-pressed")) ?? (await bottoneSpell.textContent());
await bottoneSpell.click();
await pg.waitForTimeout(200);
await pg.reload({ waitUntil: "domcontentloaded" });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
await apriImpostazioni();
await apriSezione("spellcheck");
const bottoneSpell2 = pg.locator('[data-testid="settings-spellcheck"]');
const spellDopo = (await bottoneSpell2.getAttribute("aria-pressed")) ?? (await bottoneSpell2.textContent());
check(spellPrima !== spellDopo, `correttore: il toggle sopravvive al ricaricamento (${spellPrima?.trim()} → ${spellDopo?.trim()}; chiave: ${chiaviSpell})`);
await bottoneSpell2.click(); // ripristino

// tema: la pillola dell'aspetto cambia il documento e la scelta è ricordata
await apriSezione("aspetto");
const temaPrima = await pg.evaluate(() => document.documentElement.getAttribute("data-tema"));
const radio = pg.getByRole("radiogroup", { name: /Aspetto|Appearance|aspetto/i }).getByRole("radio");
const quanteRadio = await radio.count();
if (quanteRadio > 0) {
  const bersaglio = temaPrima === "notte" ? /chiaro|light/i : /scuro|dark/i;
  for (let i = 0; i < quanteRadio; i++) {
    const b = radio.nth(i);
    const etic = ((await b.getAttribute("aria-label")) ?? (await b.textContent()) ?? "").toLowerCase();
    if (bersaglio.test(etic)) { await b.click(); break; }
  }
  await pg.waitForTimeout(300);
  const temaDopo = await pg.evaluate(() => document.documentElement.getAttribute("data-tema"));
  check(temaPrima !== temaDopo, `aspetto: la pillola cambia il tema del documento (${temaPrima} → ${temaDopo})`);
  const ricordato = await pg.evaluate(() => localStorage.getItem("immaginia.tema"));
  check(Boolean(ricordato), `aspetto: la scelta è ricordata (localStorage «${ricordato}»)`);
  await pg.evaluate(() => {
    localStorage.setItem("immaginia.tema", "sistema");
    document.documentElement.setAttribute("data-tema", "giorno");
  });
} else {
  note.push("aspetto: nessun radio trovato nel pannello tema");
}

// ── 5) GLI ORFANI: chiavi di collasso senza sezione viva ──
const orfani = await pg.evaluate((vive) => {
  const fuori = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const m = k && k.match(/^immaginia\.props\.collapsed\.(.+)$/);
    if (m && !vive.includes(m[1])) fuori.push(k);
  }
  return fuori;
}, SEZIONI);
check(orfani.length === 0, orfani.length ? `chiavi orfane di collasso (sezioni non più esistenti): ${orfani.join(", ")}` : "nessuna chiave di collasso orfana");
if (orfani.length) note.push(`orfani: ${orfani.join(", ")}`);

fs.writeFileSync("docs/prove/386/audit-risultati.json", JSON.stringify({ ok, ko, note }, null, 2), "utf8");
await browser.close();
console.log(`\naudit impostazioni: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
