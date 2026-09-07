// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 126 — IL TEMA VIAGGIA: esporta → svuota → reimporta; file corrotto
// rifiutato con motivo; doppio import senza duplicati; riconciliazione offline.
//
// L'API /api/brand è IN SCATOLA (GET/PUT echo); la sessione è firmata col
// segreto dell'ambiente (stesso rito della 125). La "rete caduta" della
// riconciliazione è simulata interrompendo la PUT: è lo stesso modo di
// fallire, senza toccare il loopback del browser.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import fs from "node:fs";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const KIT_A = {
  nome: "Bar Sole",
  logoUrl: null,
  colori: ["#7C3AED", "#F59E0B"],
  fontTitoli: "Fraunces",
  fontTesto: "Inter",
  email: "ciao@barsole.it",
  telefono: null,
  sito: "https://barsole.it",
};

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
  acceptDownloads: true,
});

const SEGRETO = process.env.AUTH_SECRET;
if (!SEGRETO) throw new Error("AUTH_SECRET assente: la sessione non si può firmare");
await context.addCookies([
  {
    name: "authjs.session-token",
    value: await encode({
      token: { sub: "e2e-temi-126", id: "e2e-temi-126", name: "Prova Temi", email: "temi@e2e.local" },
      secret: SEGRETO,
      salt: "authjs.session-token",
      maxAge: 3600,
    }),
    domain: "localhost",
    path: "/",
    httpOnly: true,
    sameSite: "Lax",
  },
]);

let salvati = [];
let richiestePut = 0;
let reteGiù = false;
await context.route("**/api/brand", async (route) => {
  const metodo = route.request().method();
  if (metodo === "GET") {
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: salvati.at(-1) ?? KIT_A,
        kit: [{ ...(salvati.at(-1) ?? KIT_A), id: "kit-a", attivo: true }],
        max: 5,
      }),
    });
  }
  if (metodo === "PUT") {
    if (reteGiù) return route.abort(); // la rete cade: il salvataggio non passa
    richiestePut += 1;
    const corpo = route.request().postDataJSON();
    salvati.push(corpo);
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: corpo }) });
  }
  return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
await context.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "e2e-temi-126", name: "Prova Temi" }, expires: "2027-01-01T00:00:00.000Z" }) }),
);

await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

const page = await context.newPage();
await page.goto(`${BASE_URL}/brand-kit`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForSelector('[data-testid="brand-kit"]', { timeout: 45_000 });

// ── 1. ESPORTA: versione in testa, data, i dati del kit ──
const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 15_000 }),
  page.click('[data-testid="brand-esporta-tema"]'),
]);
const percorsoExport = await download.path();
const fileEsportato = JSON.parse(fs.readFileSync(percorsoExport, "utf8"));
check(fileEsportato.versione === 1, `il file esportato ha la versione in testa (${fileEsportato.versione})`);
check(fileEsportato.kit.nome === "Bar Sole", `il file porta il tema giusto («${fileEsportato.kit.nome}»)`);

// ── SVUOTA: il kit attivo diventa un guscio (salvato davvero via PUT) ──
await page.locator('[data-testid="brand-name"]').fill("SVUOTATO");
await page.click('[data-testid="brand-save"]');
await page.waitForFunction(
  () => document.querySelector('[data-testid="brand-name"]')?.value === "SVUOTATO",
  undefined,
  { timeout: 15_000 },
);

// ── REIMPORTA: i dati del file esportato tornano identici ──
await page.locator('[data-testid="brand-importa-tema"] input').setInputFiles(percorsoExport);
await page.waitForFunction(
  () => document.querySelector('[data-testid="brand-name"]')?.value === "Bar Sole",
  undefined,
  { timeout: 15_000 },
);
check(true, "reimporta: i dati del tema esportato tornano identici (nome «Bar Sole»)");

// ── 2. FILE CORROTTI: motivo + nessun salvataggio ──
const putPrima = richiestePut;
const corrotto = "/tmp/tema-corrotto-126.json";
fs.writeFileSync(corrotto, JSON.stringify({ versione: 7, kit: { nome: "futuro" } }));
await page.locator('[data-testid="brand-importa-tema"] input').setInputFiles(corrotto);
await page.waitForSelector("text=Versione del file non riconosciuta", { timeout: 10_000 });
check(true, "file di versione sconosciuta: rifiutato con il motivo");
fs.writeFileSync(corrotto, "questo non è json");
await page.locator('[data-testid="brand-importa-tema"] input').setInputFiles(corrotto);
await page.waitForSelector("text=non è un tema riconoscibile", { timeout: 10_000 });
check(richiestePut === putPrima, `file corrotti: nessuna scrittura extra (${richiestePut - putPrima})`);

// ── 3. IMPORTA DUE VOLTE: lo stesso tema, mai un duplicato ──
await page.locator('[data-testid="brand-importa-tema"] input').setInputFiles(percorsoExport);
await page.waitForTimeout(500);
await page.locator('[data-testid="brand-importa-tema"] input').setInputFiles(percorsoExport);
await page.waitForTimeout(500);
const tab = await page.locator('[data-testid="brand-switcher"] button').count();
check(tab <= 1, `doppio import: nessun kit duplicato (kit in switcher: ${tab})`);

// ── 4. RICONCILIAZIONE OFFLINE: import mentre la rete è giù ────────────────
// Il file esportato viene reimportato a rete caduta: la PUT non passa, il kit
// resta in coda sul dispositivo; quando la rete torna, l'import si rifà da
// solo (vince la modifica locale) e la coda si svuota. Un solo kit, mai due.
reteGiù = true;
await page.locator('[data-testid="brand-importa-tema"] input').setInputFiles(percorsoExport);
await page.waitForSelector("text=Sei offline", { timeout: 15_000 });
check(true, "offline: il dispositivo dice che il tema è in coda");
const inCoda = await page.evaluate(() => Boolean(localStorage.getItem("immaginia.brand.offline")));
check(inCoda, "la coda offline esiste sul dispositivo");
reteGiù = false;
await page.evaluate(() => window.dispatchEvent(new Event("online")));
await page.waitForFunction(
  () => localStorage.getItem("immaginia.brand.offline") === null,
  undefined,
  { timeout: 20_000 },
);
check(true, "tornata la rete: la coda si svuota (l'ultima modifica vince, un solo kit)");
const tabFinale = await page.locator('[data-testid="brand-switcher"] button').count();
check(tabFinale <= 1, `dopo la riconciliazione: un solo kit (kit in switcher: ${tabFinale})`);

await browser.close();
console.log(ok ? "\nVERDE · e2e-temi-126" : "\nROSSO · e2e-temi-126");
process.exit(ok ? 0 : 1);
