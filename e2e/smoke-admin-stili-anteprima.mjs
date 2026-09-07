// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA LIVE DEGLI STILI ADMIN (voce 264, completamento del 31/8).
//
// La prima consegna (af09a56e) mostrava l'anteprima SOLO per le coppie
// tipografiche: Marco ha aperto il preset BEACH e non vedeva niente. Questa
// prova entra nell'editor di un PRESET e pretende ciò che la voce promette:
//
//   1. l'anteprima c'è, con il testo e il colore CHE IL JSON HA GIÀ
//      (previewCss, il ripiego su fill se manca);
//   2. ogni modifica al JSON segue a ogni battitura (color → computed style);
//   3. JSON rotto: l'anteprima sparisce, il messaggio «JSON non valido»
//      compare, e la pagina non si rompe — si riparte dal JSON buono.
//
// Le rotte admin sono FINTE qui (pattern di smoke-admin-mobile.mjs): la prova
// guarda il rendering del componente, non il database. Serve il dev server:
// l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const PRESET_BEACH = {
  id: "p-beach",
  nome: "BEACH",
  tipo: "preset",
  origine: "semina",
  modificato: false,
  json: JSON.stringify({
    text: "BEACH PARTY",
    fontFamily: "Anton",
    fontWeight: 400,
    fontSize: 64,
    fill: "#0ea5e9",
    previewCss: {
      fontFamily: "Anton",
      fontWeight: 400,
      fontSize: 64,
      color: "#0ea5e9",
      textShadow: "0 4px 12px rgba(14,165,233,.45)",
      letterSpacing: "0.08em",
    },
  }),
};

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const page = await ctx.newPage();

await page.route("**/api/admin/**", (route) => {
  const path = new URL(route.request().url()).pathname;
  const json = (body) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  if (path.endsWith("/me")) return json({ role: "superuser" });
  if (path.endsWith("/text-styles"))
    return json({
      presets: [PRESET_BEACH],
      coppie: [
        {
          id: "c-uno",
          nome: "Coppia prova",
          tipo: "coppia",
          origine: "semina",
          modificato: false,
          json: JSON.stringify({
            titleFont: "Anton", bodyFont: "Inter",
            titleColor: "#111111", bodyColor: "#555555",
          }),
        },
      ],
    });
  return json({ ok: true, data: [], list: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  const sezione = page.locator('[data-testid="admin-text-styles"]');
  await sezione.waitFor({ state: "visible", timeout: 30_000 });

  // ── 1. il guscio è il blocco Admin condiviso e collassa nativamente ──
  const strutturaChiusa = await sezione.evaluate((el) => ({
    tag: el.tagName.toLowerCase(),
    open: el.open,
  }));
  check(strutturaChiusa.tag === "details", "la sezione è un <details>");
  check(!strutturaChiusa.open, "la sezione parte chiusa");
  check(
    await sezione.getByRole("heading", { name: "Stili di testo" }).isVisible(),
    "il titolo resta visibile quando la sezione è chiusa",
  );
  check(
    !(await page.locator('[data-testid="admin-text-styles-add"]').isVisible()),
    "il contenuto è nascosto quando la sezione è chiusa",
  );

  await sezione.locator("summary").click();
  check(await sezione.evaluate((el) => el.open), "la sezione si apre dal summary");
  check(
    await page.locator('[data-testid="admin-text-styles-add"]').isVisible(),
    "il contenuto appare quando la sezione è aperta",
  );

  // ── 2. si apre l'editor del PRESET e l'anteprima c'è, coi dati del JSON ──
  await page
    .locator("tr", { hasText: "BEACH" })
    .getByRole("button", { name: "Modifica" })
    .click();
  const anteprima = page.locator('[data-testid="admin-style-preview-preset"]');
  await anteprima.waitFor({ state: "visible", timeout: 10_000 });
  const colore = await anteprima.evaluate(
    (el) => getComputedStyle(el.querySelector("span")).color,
  );
  check(colore === "rgb(14, 165, 233)", `l'anteprima usa il colore di previewCss (${colore})`);
  const testo = await anteprima.evaluate((el) => el.querySelector("span").textContent);
  check(testo === "BEACH PARTY", `l'anteprima mostra il testo del preset («${testo}»)`);

  // ── 3. una modifica al JSON segue a ogni battitura ──
  const campo = page.locator('textarea[aria-label="JSON dello stile"]');
  const valore = await campo.inputValue();
  const modificato = JSON.parse(valore);
  modificato.previewCss.color = "#ff0000";
  await campo.fill(JSON.stringify(modificato, null, 1));
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector('[data-testid="admin-style-preview-preset"] span'),
      ).color === "rgb(255, 0, 0)",
    { timeout: 5_000 },
  );
  check(true, "modificato previewCss.color nel JSON: l'anteprima segue (rosso)");

  // ── 4. senza previewCss, il ripiego su fill ──
  await campo.fill(
    JSON.stringify({ text: "FALLBACK", fontFamily: "Georgia", fontWeight: 700, fontSize: 40, fill: "#123456" }),
  );
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector('[data-testid="admin-style-preview-preset"] span'),
      ).color === "rgb(18, 52, 86)",
    { timeout: 5_000 },
  );
  check(true, "senza previewCss l'anteprima ripiega su fill");

  // ── 5. JSON rotto: l'anteprima sparisce, nessun crash ──
  await campo.fill("non-json");
  await anteprima.waitFor({ state: "detached", timeout: 5_000 });
  check(true, "con il JSON rotto l'anteprima non renderizza più");
  const messaggio = await page
    .locator('[data-testid="admin-text-styles-form"]')
    .getByText("JSON non valido")
    .isVisible();
  check(messaggio, "il messaggio «JSON non valido» compare");
  const viva = await page.evaluate(() => 1 + 1);
  check(viva === 2, "la pagina risponde: nessun crash");

  // ── 6. si riparte: JSON buono di nuovo, anteprima di nuovo lì ──
  await campo.fill(
    JSON.stringify({ text: "FALLBACK", fontFamily: "Georgia", fontWeight: 700, fill: "#123456" }),
  );
  await anteprima.waitFor({ state: "visible", timeout: 5_000 });
  check(true, "ripristinato il JSON: l'anteprima torna");
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

// ⚠️ `json(body)` È GIÀ un gestore di rotta: passarlo a `route` direttamente,
// oppure chiamarlo — `json(...)(r)`. La versione di consegna scriveva
// `(r) => json({ ok: true })`: una freccia che RESTITUISCE il gestore senza
// chiamarlo — nessuna risposta, richieste appese per sempre, e il gate
// «Un attimo…» di /admin che non finisce mai. La sessione NextAuth serve a
// qualunque superficie che legge il profilo: senza, /admin è un muro.
await pg.route("**/api/admin/**", json({ ok: true }));
await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "prova-admin@immaginia.it" }, expires: "2999-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));
await pg.route("**/api/admin/whoami**", json({ ok: true, loggedIn: true, email: "prova-admin@immaginia.it", role: "superuser", hasValidKey: false }));
await pg.route("**/api/admin/me**", json({ ok: true, role: "superuser", email: "prova-admin@immaginia.it" }));
// stats passa dal mock generico: la shape senza «ok» bloccava il gate «Un attimo…»
// ⚠️ `json(body)` È una fabbrica di gestori: va CHIAMATA con la rotta —
// `json(...)(r)`. Restituirla senza chiamarla lascia la richiesta appesa per
// sempre: la sezione aspettava la sua lettura e «Un attimo…» non finiva mai.
await pg.route("**/api/admin/text-styles**", (r) => {
  if (r.request().method() === "GET") {
    return json({
      ok: true,
      presets: [{ id: "prova", tipo: "coppia", nome: "Prova", origine: "admin", modificato: false, json: JSON.stringify({ titleFont: "Anton", titleWeight: 700, titleColor: "#1a1a2e", bodyFont: "Inter", bodyWeight: 400, bodyColor: "#475569", accent: "#7c3aed", align: "left" }) }],
      coppie: [],
    })(r);
  }
  return json({ ok: true })(r);
});

await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
// Il gate «Un attimo…» chiude finché me+load non rispondono: sotto, si aspetta
// la SEZIONE con un tetto largo — al primo colpo il server è lento.

console.log("\n── 1. la sezione Stili di testo si collassa e riapre ──");
await pg.waitForSelector('[data-testid="admin-text-styles"]', { timeout: 60_000 });
// INCARICO 47: il pulsante `admin-text-styles-toggle` è stato tolto dal
// commit 531144ee — il collasso ora è il <summary> nativo del <details>
// (la prima metà di questa stessa prova lo usa già). La cura punta lì:
// stesso controllo, elemento vero.
const sezioneStili = pg.locator('[data-testid="admin-text-styles"]');
const sommario = sezioneStili.locator("summary");
check((await sommario.count()) === 1, "il collasso è il <summary> nativo della sezione");
// col <details> nativo il contenuto chiuso resta nel DOM ma nascosto: la
// visibilità si misura con isVisible, non col conteggio dei nodi attaccati.
const contenutoVisibile = () => pg.locator('[data-testid="admin-text-styles-add"]').isVisible();
await sommario.click(); // la sezione parte chiusa: apertura
await pg.waitForTimeout(300);
const aperta = await contenutoVisibile();
await sommario.click(); // collasso
await pg.waitForTimeout(300);
const collassata = !(await contenutoVisibile());
await sommario.click(); // riapertura
await pg.waitForTimeout(300);
const riaperta = await contenutoVisibile();
check(aperta && collassata && riaperta, `collassa e riapre (aperta=${aperta}, collassata=${collassata}, riaperta=${riaperta})`);

console.log("\n── 2. i campi strutturati esistono ──");
await pg.click('[data-testid="admin-text-styles-add"]');
await pg.waitForSelector('[data-testid="admin-text-styles-form"]', { timeout: 10_000 });
// I campi strutturati (selettore font, colori) esistono per le COPPIE
// tipografiche, e compaiono solo quando il JSON e' valido: si scrive il
// JSON e si sceglie «coppia» — la strada che una persona fa davvero.
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, '{"titleFont":"Playfair Display","titleWeight":700,"titleColor":"#1c1917","bodyFont":"Inter","bodyWeight":400,"bodyColor":"#57534e","accent":"#c2410c","align":"left"}');
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.selectOption('select[aria-label="Tipo di stile"]', "coppia");
await pg.waitForSelector('[data-testid="admin-style-font-title"]', { timeout: 10_000 });
check((await pg.locator('[data-testid="admin-style-font-title"]').count()) === 1, "il select del font titolo esiste");
check((await pg.locator('[data-testid="admin-style-font-body"]').count()) === 1, "il select del font corpo esiste");

console.log("\n── 3. modificare il font → l'anteprima segue ──");
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, '{"titleFont":"Playfair Display","titleWeight":700,"titleColor":"#1c1917","bodyFont":"Inter","bodyWeight":400,"bodyColor":"#57534e","accent":"#c2410c","align":"left"}');
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.waitForTimeout(300);
const previewVisible = await pg.locator('[data-testid="admin-style-preview-title"]').isVisible().catch(() => false);
check(previewVisible, "l'anteprima del titolo è visibile");
const fontTitolo = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="admin-style-preview-title"]');
  return el ? getComputedStyle(el).fontFamily : "";
});
check(fontTitolo.includes("Playfair"), `il font dell'anteprima è Playfair Display (${fontTitolo})`);

await pg.locator('[data-testid="admin-style-font-title"]').selectOption("Space Grotesk");
await pg.waitForTimeout(300);
const fontDopo = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="admin-style-preview-title"]');
  return el ? getComputedStyle(el).fontFamily : "";
});
check(fontDopo.includes("Space Grotesk"), `il font segue il select (${fontDopo})`);

console.log("\n── 4. JSON rotto: messaggio, nessun crash ──");
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, "{non-json");
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.waitForTimeout(300);
const erroreJson = await pg.locator("text=JSON non valido").count();
check(erroreJson > 0, "il messaggio di JSON non valido compare");

console.log("\n── 5. color picker: il colore dell'anteprima cambia ──");
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, '{"titleFont":"Anton","titleColor":"#ff0000","bodyFont":"Inter"}');
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.waitForTimeout(300);
const coloreTitolo = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="admin-style-preview-title"]');
  return el ? getComputedStyle(el).color : "";
});
check(coloreTitolo.includes("255, 0, 0"), `il colore del titolo segue il picker (${coloreTitolo})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: l'anteprima live dei preset di effetto tiene, anche col JSON rotto.");
console.log("\nVERDE: l'anteprima degli stili Admin tiene.");
