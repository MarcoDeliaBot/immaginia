// ─────────────────────────────────────────────────────────────────────────────
// «POST SOCIAL» CHIEDE DOVE PUBBLICHI (29/7 — richiesta di Marco).
//
// Prima quel pulsante creava direttamente 1080x1080 e non chiedeva niente: chi
// pubblicava su TikTok si ritrovava un quadrato, e lo scopriva a lavoro finito.
//
// Questa prova non controlla che il menu «esista» nel codice: segue il
// PULSANTE e guarda che si apra, che dentro ci siano le reti col nome giusto, e
// che le forme siano davvero diverse fra loro. Un controllo sull'esistenza del
// componente sarebbe stato verde anche quando il menu era irraggiungibile —
// che e' esattamente com'era fino a oggi (`banner.tsx` non montato da nessuna
// parte).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
// 390px: il telefono. E' la superficie su cui questa schermata sara' toccata di
// piu', quindi e' li' che va provata — non a 1500.
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const pg = await ctx.newPage();

try {
  await pg.goto(`${BASE_URL}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="cockpit-create"]', { timeout: 30_000 });

  const bottone = pg.locator('[data-testid="dash-preset-dash.preset.post"]');
  check((await bottone.count()) === 1, "il pulsante «Post social» esiste");

  // ── IL CONTROLLO CHE IL DIFETTO NON PASSAVA ──
  // Prima di premere il menu non c'e'; dopo deve esserci. Se il pulsante
  // creasse ancora, qui non comparirebbe niente.
  check(
    (await pg.locator('[data-testid="social-picker"]').count()) === 0,
    "prima del clic il menu non c'e'",
  );
  await bottone.click();
  await pg.waitForSelector('[data-testid="social-picker"]', { timeout: 10_000 });
  check(true, "premendo «Post social» si apre il menu invece di creare");

  // Le reti, col nome scritto: si scorre cercando «TikTok», non «1080x1920».
  const reti = await pg.locator('[data-testid^="social-rete-"]').allInnerTexts();
  const attese = ["Instagram", "TikTok", "YouTube", "Facebook", "LinkedIn"];
  for (const nome of attese) {
    check(reti.some((r) => r.includes(nome)), `c'e' ${nome}`);
  }

  // Le forme devono essere DIVERSE: se fossero tutte quadrate il menu
  // sarebbe una decorazione sopra un formato solo — cioe' il difetto di prima
  // con piu' passaggi.
  const forme = await pg
    .locator("[data-forma]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-forma")));
  check(
    new Set(forme).size >= 3,
    `ci sono forme diverse: quadrato, verticale, orizzontale (${[...new Set(forme)].join(", ")})`,
  );

  // Il contenitore SCORRE — «un menu a scorrimento», testuale nella richiesta.
  // Si misura, non si dichiara: l'altezza del contenuto deve superare quella
  // visibile, altrimenti meta' delle reti sarebbe fuori e irraggiungibile.
  const scorre = await pg.evaluate(() => {
    const el = document.querySelector('[data-testid="social-picker"] .overflow-y-auto');
    return el ? el.scrollHeight > el.clientHeight + 8 : false;
  });
  check(scorre, "il menu scorre davvero (il contenuto supera l'altezza visibile)");

  // E si chiude senza creare niente: un menu che non si chiude e' una trappola.
  await pg.locator('[data-testid="social-picker-close"]').click();
  await pg.waitForTimeout(200);
  check(
    (await pg.locator('[data-testid="social-picker"]').count()) === 0,
    "si chiude, e non crea niente per sbaglio",
  );
  check(!pg.url().includes("/editor/"), "chiudere non apre l'editor");
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ MENU DEI SOCIAL OK");
process.exit(fallite.length ? 1 : 0);
