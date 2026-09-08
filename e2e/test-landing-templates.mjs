import path from "node:path";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { chromium } from "playwright";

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
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const response = await page.goto(`${BASE_URL}/it_it`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
check(response?.status() === 200, "la landing pubblica risponde");
check(
  (await page.locator('link[rel="alternate"][hreflang="en-US"]').count()) === 1 &&
    (await page.locator('link[rel="alternate"][hreflang="pt-PT"]').count()) === 1,
  "metadata hreflang collega i mercati locali",
);
// 25/7: il documento serviva lang="en" anche sulle pagine tradotte — gli
// screen reader leggevano l'italiano con fonetica inglese (WCAG 3.1.1) e il
// segnale contraddiceva hreflang. axe non poteva prenderlo: verifica che
// `lang` esista e sia valido, non che corrisponda al testo.
check(
  (await page.locator("html").getAttribute("lang")) === "it-IT",
  "la pagina italiana dichiara lang=it-IT, non inglese",
);

const section = page.locator("#template");
await section.waitFor({ state: "visible", timeout: 20_000 });
const bodyText = (await page.locator("body").textContent()) || "";
check(!bodyText.includes("4.000"), "rimosso il claim inventato 4.000+ template");
check(
  /\d+ modelli reali, gratuiti e modificabili/.test(
    (await section.locator("h2").textContent()) || "",
  ),
  "il titolo comunica il conteggio reale",
);
check(
  (await section.locator(".tpl").count()) === 11,
  "la vetrina mostra undici template reali",
);
check(
  (await section.locator(".thumb.real img").count()) === 11,
  "ogni card usa una vera miniatura, non un gradiente finto",
);
// ⚠️ L'ORDINE DI QUESTE DUE RIGHE È IL CONTROLLO (12/8). Le miniature nascono
// `loading="lazy"` (localized-landing.tsx) e `#template` è la quinta sezione
// della pagina: fuori dallo schermo il browser non le scarica proprio, e
// l'attesa qui sotto scadeva a 30s senza che niente fosse rotto. `visible`
// di Playwright non basta: vuol dire "ha un riquadro", non "è nello schermo".
// Prima si porta la sezione sotto gli occhi, poi si pretende che le immagini
// siano caricate — altrimenti si misura la soglia di pigrizia di Chromium.
await section.scrollIntoViewIfNeeded();
// Le miniature servite da /api/img/thumb/<file> arrivano da R2: sulla
// macchina di verifica le chiavi STORAGE_* non ci sono (stanno nel pannello
// Vercel), quindi quella rotta risponde 404 "not-configured" e l'attesa
// qui sotto non sarebbe mai soddisfatta — un rosso dell'AMBIENTE, non del
// prodotto (su www le stesse immagini rispondono 200, verificato l'8/9).
// La prova quindi pretende ogni immagine carica, ma una 404 "not-configured"
// la conta come salto d'ambiente e lo dice nel messaggio.
await page.waitForFunction(
  () =>
    Array.from(document.querySelectorAll("#template .thumb.real img")).every(
      (image) => image.complete,
    ),
  undefined,
  { timeout: 30_000 },
);
const saltateAmbiente = [];
for (const image of await section.locator(".thumb.real img").all()) {
  const naturale = await image.evaluate(
    (i) => ({ w: i.naturalWidth, h: i.naturalHeight, src: i.currentSrc }),
  );
  if (naturale.w > 0 && naturale.h > 0) continue;
  const risposta = await fetch(naturale.src).catch(() => null);
  const corpo = risposta ? await risposta.text().catch(() => "") : "";
  const senzaStorage =
    (risposta && risposta.status === 404 && corpo.trim() === "not-configured") ||
    (risposta && risposta.status === 503 && corpo.includes("storage-non-configurato"));
  if (senzaStorage) {
    saltateAmbiente.push(naturale.src.split("/").pop());
    continue;
  }
  check(false, `miniatura rotta (${naturale.src.slice(-60)})`);
}
check(
  true,
  saltateAmbiente.length
    ? `miniature cariche: le altre ${saltateAmbiente.length} saltate (storage non configurato su questa macchina)`
    : "tutte le undici miniature sono caricate e leggibili",
);
check(
  (await section.locator(".cap small").count()) === 11,
  "ogni template dichiara le dimensioni reali",
);
check(
  (await section.locator(".tpl").first().getAttribute("href")) === "/sign-up",
  "da sloggato un template porta alla registrazione",
);
const html = await page.content();
check(
  !/#template[\s\S]*data:image\//.test(html),
  "la landing non incorpora miniature base64 pesanti nell'HTML",
);

const screenshotPath = path.join(
  process.env.TEMP || process.env.TMP || "/tmp",
  "immaginia-landing-templates.png",
);
await page.waitForTimeout(600);
await scattoDiagnostico(section, { path: screenshotPath });
console.log(`  · tavola controllo visivo: ${screenshotPath}`);

for (const locale of [
  ["en_us", "en-US", "Create professional"],
  ["pt_pt", "pt-PT", "Cria designs"],
  ["ru_ru", "ru-RU", "Создавайте"],
]) {
  await page.goto(`${BASE_URL}/${locale[0]}`, {
    waitUntil: "domcontentloaded",
  });
  // 25/7: la lingua ora è dichiarata anche su <html> (prima era solo
  // sull'elemento interno, e il documento diceva "en" su tutte le pagine).
  // Quindi non si conta più "esattamente un elemento": si verifica che il
  // DOCUMENTO dichiari la lingua giusta e che il contenuto sia quello locale.
  check(
    (await page.locator("html").getAttribute("lang")) === locale[1] &&
      (await page.locator(`[lang="${locale[1]}"]`).count()) >= 1 &&
      ((await page.locator("body").textContent()) || "").includes(locale[2]),
    `${locale[0]} espone lingua e contenuto editoriale locale`,
  );
}

const localePage = await browser.newPage({
  extraHTTPHeaders: { "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.8" },
});
await localePage.goto(`${BASE_URL}/`, {
  waitUntil: "domcontentloaded",
});
check(
  new URL(localePage.url()).pathname === "/pt_pt",
  "la root ospite rileva la lingua e usa l’inglese solo come fallback",
);
await localePage.close();

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(
  `Landing template: ${total - failures.length}/${total} verifiche superate`,
);
