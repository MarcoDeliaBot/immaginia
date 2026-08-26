// ─────────────────────────────────────────────────────────────────────────────
// LE DIECI SCHERMATE AUTENTICATE DA TELEFONO (voce 67, 26/8).
//
// Il 4/8 Marco chiese cinque volte: «non dichiarare completato il lavoro finché
// la Dashboard reale da autenticati non è stata verificata visivamente e
// funzionalmente su più larghezze mobile» — con l'elenco: Home, Progetti,
// Template, AI Studio, Brand Kit, Pubblica, Comunità, Account, Bacheca,
// Analytics, Attività. `/dev/dashboard-vera/[schermata]` monta l'involucro
// vero col contenuto di prova; qui le guardiamo TUTTE alle TRE larghezze.
//
// Che cosa si misura, per ogni schermata e ogni larghezza:
//   · il marcatore `schermata-<nome>` — senza, una prova su «Analytics»
//     resterebbe verde guardando la Home (l'errore fatto per tre giri);
//   · ZERO overflow orizzontale del documento;
//   · ZERO elementi che sporgono dal bordo (i fissi, non quelli dentro
//     scorrimenti orizzontali legittimi);
//   · la nav mobile a cinque voci, con bersagli di almeno 44 px.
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

const SCHERMATE = [
  "home", "progetti", "template", "ai-studio", "brand-kit",
  "pubblica", "comunita", "account", "bacheca", "analytics", "attivita",
];
const LARGHEZZE = [
  { width: 320, height: 700, label: "320" },
  { width: 375, height: 700, label: "375" },
  { width: 414, height: 896, label: "414" },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: LARGHEZZE[0] });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
const json = (route, body, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
await context.route("**/api/auth/session**", (route) =>
  json(route, { user: { id: "tel-e2e", name: "T", email: "t@t.local" } }),
);

const page = await context.newPage();

for (const schermata of SCHERMATE) {
  await page.goto(`${BASE_URL}/dev/dashboard-vera/${schermata}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="dashboard-autenticata"]', { timeout: 45_000 });

  for (const vp of LARGHEZZE) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(180);

    const misura = await page.evaluate(() => {
      const marcatori = [...document.querySelectorAll("[data-testid^='schermata-']")];
      const vw = window.innerWidth;
      const sporgenti = [...document.body.querySelectorAll("*")].filter((el) => {
        const stile = getComputedStyle(el);
        if (stile.position === "fixed" || stile.position === "absolute") return false;
        const dentroScorrimento = el.closest("[data-scorrimento-orizzontale='vero']");
        if (dentroScorrimento) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < -1 || r.right > vw + 1);
      }).length;
      const figli = [...(document.querySelector('[data-testid="nav-barra"]')?.children ?? [])];
      return {
        schermata: marcatori.at(-1)?.getAttribute("data-testid"),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        sporgenti,
        navFigli: figli.length,
        navPiccoli: figli.filter((e) => {
          const r = e.getBoundingClientRect();
          return (r.height > 0 && r.height < 44) || (r.width > 0 && r.width < 44);
        }).length,
      };
    });

    check(
      misura.schermata === `schermata-${schermata}`,
      `${schermata} @${vp.label}: la schermata montata è quella giusta (${misura.schermata})`,
    );
    check(
      misura.overflow <= 0,
      `${schermata} @${vp.label}: zero overflow orizzontale (${misura.overflow}px)`,
    );
    check(
      misura.sporgenti === 0,
      `${schermata} @${vp.label}: nessun elemento sporge dal bordo (${misura.sporgenti})`,
    );
    check(
      misura.navFigli === 5 && misura.navPiccoli === 0,
      `${schermata} @${vp.label}: nav a cinque voci, tocchi ≥44px (figli ${misura.navFigli}, piccoli ${misura.navPiccoli})`,
    );
  }
}

await browser.close();
console.log(`\nSchermate da telefono: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
