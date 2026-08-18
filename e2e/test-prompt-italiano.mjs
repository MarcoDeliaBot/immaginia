// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA DEL PROMPT INTERPRETATO (voce 107, 16/8).
//
// Due passaggi, entrambi con l'API di preparazione sostituita da risposte di
// prova — la prassi di queste suite, che non dipendono né da chiavi né da
// modelli gratuiti che un giorno non rispondono:
//   1. RIPIEGO: il server dichiara «usatoOriginale» e il pannello deve dirlo,
//      riportando il testo intatto;
//   2. TRADUZIONE: il pannello mostra l'inglese e «Usa questa versione» lo
//      porta nella casella, perché la persona corregge lì.
// La pagina è pubblica: solo la generazione chiede l'accesso, e l'anteprima
// senza accesso riceve un rifiuto che il client tratta allo stesso modo del
// ripiego — stessa onestà, stessa strada.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ORIGINALE = "un gatto rosso sul tetto di una casa al tramonto";
const TRADOTTO = "a red cat on the rooftop of a house at sunset";

const esegui = async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errori = [];
  let rispostaAttuale = { preparato: ORIGINALE, usatoOriginale: true };
  await page.route("**/api/ai/prompt-italiano", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        originale: ORIGINALE,
        ...rispostaAttuale,
      }),
    });
  });
  try {
    await page.goto(`${BASE_URL}/genera-immagini`, { waitUntil: "domcontentloaded" });

    const textarea = page.locator('[data-testid="genera-prompt"]');
    await textarea.waitFor({ state: "visible", timeout: 20_000 });
    await textarea.fill(ORIGINALE);

    // ── Passaggio 1: il ripiego si dichiara ──
    const pulsante = page.locator('[data-testid="genera-interpreta"]');
    await pulsante.click();
    let pannello = page.locator('[data-testid="genera-interpretazione"]');
    await pannello.waitFor({ state: "visible", timeout: 20_000 });
    let testo = await pannello.innerText();
    if (!/passaggio linguistico non ha risposto/i.test(testo)) {
      errori.push(`passaggio 1: il pannello non dichiara il ripiego. Testo: ${testo.slice(0, 200)}`);
    }
    if (!testo.includes("un gatto rosso sul tetto")) {
      errori.push("passaggio 1: l'originale non è riportato intatto.");
    }
    if (await page.getByRole("button", { name: "Usa questa versione" }).isVisible()) {
      errori.push("passaggio 1: «Usa questa versione» offerto su un ripiego che non ha nulla da usare.");
    }

    // ── Passaggio 2: la traduzione si adotta ──
    rispostaAttuale = { preparato: TRADOTTO, usatoOriginale: false };
    await pulsante.click();
    // Il pannello del passaggio 1 è ancora visibile: si aspetta il TESTO nuovo,
    // non la visibilità — che è già vera e non dice niente del ricambio.
    pannello = page
      .locator('[data-testid="genera-interpretazione"]')
      .filter({ hasText: TRADOTTO });
    await pannello.waitFor({ state: "visible", timeout: 20_000 });
    testo = await pannello.innerText();
    if (!testo.includes(TRADOTTO)) {
      errori.push("passaggio 2: la versione inglese non è mostrata.");
    }
    await page.getByRole("button", { name: "Usa questa versione" }).click();
    const valore = await textarea.inputValue();
    if (valore !== TRADOTTO) {
      errori.push(`passaggio 2: la casella contiene «${valore.slice(0, 60)}» invece della versione adottata.`);
    }

    // ── SECONDA SUPERFICIE: la barra AI dell'editor (#107, 18/8) ──────
    // Stessa anteprima, stesse parole, stesso ripiego dichiarato. Si apre
    // dal deep-link `?strumento=ai`, la strada di chi arriva da una pagina
    // strumento, e si entra nella modalità Genera come farebbe chi legge.
    const json = (data) => async (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) });
    await page.route("**/api/auth/session**", json({}));
    await page.route("**/api/subscriptions/**", json({ data: { active: true } }));
    await page.route("**/api/admin/me**", json({ role: "user" }));
    rispostaAttuale = { preparato: ORIGINALE, usatoOriginale: true };
    await page.goto(`${BASE_URL}/demo?strumento=ai`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
      timeout: 60_000,
    });
    // La demo dell'editor parte in inglese: si entra dal testid, non dal
    // nome tradotto — la prova non deve dipendere dalla lingua.
    await page.locator('[data-testid="ai-entra-genera"]').click();
    const casella = page.locator('[data-testid="ai-prompt"]');
    await casella.waitFor({ state: "visible", timeout: 20_000 });
    await casella.fill(ORIGINALE);

    const pulsanteEditor = page.locator('[data-testid="ai-interpreta"]');
    await pulsanteEditor.click();
    let pannelloEditor = page.locator('[data-testid="ai-interpretazione"]');
    await pannelloEditor.waitFor({ state: "visible", timeout: 20_000 });
    let testoEditor = await pannelloEditor.innerText();
    if (!/passaggio linguistico non ha risposto/i.test(testoEditor)) {
      errori.push(
        `editor passaggio 1: il pannello non dichiara il ripiego. Testo: ${testoEditor.slice(0, 200)}`,
      );
    }
    if (!testoEditor.includes("un gatto rosso sul tetto")) {
      errori.push("editor passaggio 1: l'originale non è riportato intatto.");
    }

    rispostaAttuale = { preparato: TRADOTTO, usatoOriginale: false };
    await pulsanteEditor.click();
    pannelloEditor = page
      .locator('[data-testid="ai-interpretazione"]')
      .filter({ hasText: TRADOTTO });
    await pannelloEditor.waitFor({ state: "visible", timeout: 20_000 });
    await page.getByRole("button", { name: "Usa questa versione" }).click();
    const valoreEditor = await casella.inputValue();
    if (valoreEditor !== TRADOTTO) {
      errori.push(
        `editor passaggio 2: la casella contiene «${valoreEditor.slice(0, 60)}» invece della versione adottata.`,
      );
    }
  } catch (errore) {
    errori.push(errore instanceof Error ? errore.message : String(errore));
  } finally {
    await browser.close();
  }
  if (errori.length > 0) {
    console.error(`PROMPT-ITALIANO: ${errori.length} difetti`);
    for (const errore of errori) console.error(`  · ${errore}`);
    process.exit(1);
  }
  console.log("PROMPT-ITALIANO: ripiego dichiarato e traduzione adottabile, 2/2 passaggi per superficie");
};

await esegui();
