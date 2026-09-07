// INCARICO 98 — la coppia desktop+telefono nell'hero della home.
// La promessa pubblica: lo stesso progetto si vede su due dispositivi.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const browser = await chromium.launch(launchOptions);
const pg = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
let ok = true;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) ok = false; };
try {
  await pg.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  const desktop = pg.locator('[data-testid="hero-desktop"]');
  const telefono = pg.locator('[data-testid="hero-phone"]');
  check((await desktop.count()) === 1, "l'hero ha lo schermo desktop");
  check((await telefono.count()) === 1, "l'hero ha lo schermo telefono");
  check(await telefono.isVisible(), "il telefono è visibile a fianco del desktop");
  // «collegata» (lettura statica): lo STESSO progetto su entrambi
  const testoDesktop = (await desktop.innerText()).replace(/\s+/g, " ").trim();
  const testoTelefono = (await telefono.innerText()).replace(/\s+/g, " ").trim();
  check(testoDesktop.includes("SALDI") && testoDesktop.includes("-40%"), `il desktop mostra il progetto (${testoDesktop.slice(0, 40)})`);
  check(testoTelefono.includes("SALDI") && testoTelefono.includes("-40%"), `il telefono mostra lo stesso progetto (${testoTelefono})`);
  check(
    testoDesktop.includes("SALDI") === testoTelefono.includes("SALDI") &&
      testoDesktop.includes("-40%") === testoTelefono.includes("-40%"),
    "i due schermi raccontano lo stesso progetto (coppia collegata)",
  );
  // il telefono non sfora dal suo stage: resta dentro il mockup
  const dentro = await pg.evaluate(() => {
    const stage = document.querySelector(".ed-stage");
    const tel = document.querySelector('[data-testid="hero-phone"]');
    if (!stage || !tel) return false;
    const s = stage.getBoundingClientRect();
    const t = tel.getBoundingClientRect();
    return t.left >= s.left - 1 && t.right <= s.right + 1 && t.top >= s.top - 1 && t.bottom <= s.bottom + 1;
  });
  check(dentro, "il telefono sta nello stage, senza coprire il resto della pagina");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  ok = false;
} finally {
  await browser.close();
}
console.log(ok ? "VERDE: la coppia desktop+telefono c'è e mostra lo stesso progetto." : "ROSSO");
process.exit(ok ? 0 : 1);
