// ─────────────────────────────────────────────────────────────────────────────
// BRAND KIT (28/7, blocco 1c) — la prova nel browser.
//
// Marco ha chiesto questa voce di menu tre volte, e per due volte ho risposto
// che dietro non c'era niente. Qui si verifica che adesso ci sia, e soprattutto
// che il kit **torni utile dove serve**: i colori salvati devono comparire nel
// selettore dell'editor, altrimenti questa pagina è un modulo che si compila
// una volta e non si rilegge mai.
//
// Le cose provate, e perché queste:
// · la pagina si apre e mostra i colori salvati;
// · un colore scritto a mano in una forma qualsiasi (`#FFF`, `rgb(...)`)
//   entra normalizzato — è ciò che una persona incolla davvero;
// · un doppione NON entra: due pallini identici sembrano un errore di disegno;
// · il pulsante «salva» è spento finché non si cambia qualcosa, e manda al
//   server il kit intero;
// · a kit vuoto compare l'invito iniziale invece di un modulo muto;
// · la voce di menu è un COLLEGAMENTO, non più una scritta spenta.
//
// Uso: app in ascolto su :3000, poi `node e2e/test-brand-kit.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || `${BASE_URL}`;
const URL_ANTEPRIMA = `${BASE}/dev/brand-kit-preview`;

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
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const page = await context.newPage();

let kitServer = {
  nome: "Panificio Aurora",
  logoUrl: null,
  colori: ["#8b1a1a", "#f5deb3"],
  fontTitoli: "Fraunces",
  fontTesto: null,
  email: "ciao@aurora.it",
  telefono: null,
  sito: null,
};
let ultimoSalvataggio = null;

const montaApi = async (pagina) => {
  await pagina.route("**/api/brand", async (route) => {
    if (route.request().method() === "PUT") {
      ultimoSalvataggio = JSON.parse(route.request().postData() || "{}");
      // Il server risponde col kit NORMALIZZATO: è il contratto vero.
      kitServer = { ...kitServer, ...ultimoSalvataggio };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: kitServer }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: kitServer }),
    });
  });
};

try {
  await montaApi(page);
  await page.goto(URL_ANTEPRIMA, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="brand-kit"]', { timeout: 40_000 });

  console.log("— il kit salvato si vede —");
  check(
    (await page.locator("[data-brand-color]").count()) === 2,
    "i colori salvati compaiono in pagina",
  );
  check(
    (await page.locator('[data-brand-color="#8b1a1a"]').count()) === 1,
    "e sono quelli giusti, non due qualsiasi",
  );
  check(
    (await page.inputValue('[data-testid="brand-name"]')) === "Panificio Aurora",
    "il nome del brand è quello salvato",
  );
  const completezza = await page.textContent('[data-testid="brand-completeness"]');
  check(
    /\d+/.test(completezza || ""),
    `la completezza dice a che punto è il kit (${completezza?.trim()})`,
  );

  console.log("\n— aggiungere un colore —");
  await page.fill('[data-testid="brand-color-input"]', "#FFF");
  await page.click('[data-testid="brand-color-add"]');
  check(
    (await page.locator('[data-brand-color="#ffffff"]').count()) === 1,
    "«#FFF» entra normalizzato a #ffffff, non com'è stato scritto",
  );

  await page.fill('[data-testid="brand-color-input"]', "rgb(255,255,255)");
  await page.click('[data-testid="brand-color-add"]');
  check(
    (await page.locator('[data-brand-color="#ffffff"]').count()) === 1,
    "lo stesso colore in un'altra forma NON entra due volte",
  );

  console.log("\n— togliere un colore —");
  await page
    .locator('[data-brand-color="#ffffff"]')
    .locator("button")
    .click();
  check(
    (await page.locator('[data-brand-color="#ffffff"]').count()) === 0,
    "il colore si toglie",
  );

  console.log("\n— salvare —");
  // Dopo aver rimesso le cose come stavano il pulsante resta acceso: ciò che
  // conta è che parta la richiesta col kit intero, non un campo solo.
  await page.fill('[data-testid="brand-color-input"]', "#0f766e");
  await page.click('[data-testid="brand-color-add"]');
  await page.click('[data-testid="brand-save"]');
  await page.waitForTimeout(600);
  check(!!ultimoSalvataggio, "il salvataggio parte davvero verso il server");
  check(
    Array.isArray(ultimoSalvataggio?.colori) &&
      ultimoSalvataggio.colori.includes("#0f766e"),
    "e porta con sé il colore aggiunto",
  );
  check(
    ultimoSalvataggio?.nome === "Panificio Aurora",
    "insieme al resto del kit, non solo al campo toccato",
  );
  check(
    await page.locator('[data-testid="brand-save"]').isDisabled(),
    "dopo il salvataggio il pulsante si spegne: non si preme a vuoto",
  );

  console.log("\n— il kit che non c'è ancora —");
  const vuota = await context.newPage();
  await vuota.route("**/api/brand", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          nome: "",
          logoUrl: null,
          colori: [],
          fontTitoli: null,
          fontTesto: null,
          email: null,
          telefono: null,
          sito: null,
        },
      }),
    }),
  );
  await vuota.goto(URL_ANTEPRIMA, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await vuota.waitForSelector('[data-testid="brand-kit"]', { timeout: 40_000 });
  check(
    (await vuota.locator('[data-testid="brand-empty"]').count()) === 1,
    "a kit vuoto c'è un invito, non un modulo muto",
  );
  check(
    await vuota.locator('[data-testid="brand-save"]').isDisabled(),
    "e non si può salvare il nulla",
  );

  console.log("\n— la voce di menu non è più spenta —");
  const voce = vuota.locator('a[href="/brand-kit"]');
  check(
    (await voce.count()) > 0,
    "«Brand Kit» è un collegamento vero, non una scritta con «PRESTO»",
  );

  console.log("\n— i colori arrivano nel selettore dell'editor —");
  // È IL PUNTO DELLA FUNZIONE. Senza questa fila il Brand Kit sarebbe un modulo
  // che si compila una volta e non si rilegge mai. `dev/color-preview` monta il
  // ColorPicker vero, quindi si verifica il componente di produzione.
  const picker = await context.newPage();
  await montaApi(picker);
  await picker.goto(`${BASE}/dev/color-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await picker.waitForSelector('[data-testid="brand-colors-picker"]', { timeout: 30_000 });
  const pallini = await picker.locator("[data-brand-color]").count();
  check(
    pallini === kitServer.colori.length,
    `il selettore mostra i colori del brand (${pallini})`,
  );
  check(
    (await picker.locator('[data-brand-color="#8b1a1a"]').count()) === 1,
    "e sono proprio quelli salvati",
  );
  // Premere un pallino deve CAMBIARE il colore, non soltanto esistere.
  await picker.locator('[data-brand-color="#8b1a1a"]').click();
  const valore = (await picker.textContent('[data-testid="current-value"]')) || "";
  check(
    valore.includes("139") || valore.toLowerCase().includes("8b1a1a"),
    `premendolo il colore cambia davvero (${valore.trim()})`,
  );
  await picker.close();

} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\nBrand Kit: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
