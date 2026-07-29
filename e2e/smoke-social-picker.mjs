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

  // ── CHI C'E' IN QUEL PUNTO (aggiunto il 29/7 dopo uno screenshot) ──
  // La prova diceva verde mentre la barra di navigazione in basso (`z-[70]`)
  // copriva l'ultima riga di formati: il menu era `z-[60]`. «Esiste», «e'
  // visibile» e «scorre» erano tutti veri, e meta' di una riga era comunque
  // irraggiungibile col dito. Stessa famiglia di «Specchia» (rel. 47).
  //
  // Quindi non si chiede se il formato c'e': si chiede al browser CHI OCCUPA
  // il centro di quel bottone. Se non e' il bottone (o un suo discendente),
  // qualcosa gli sta davanti.
  // ⚠️ E si guardano PIU' PUNTI, non il centro. La prima versione di questo
  // controllo guardava solo il centro del bottone ed e' risultata cieca alla
  // controprova: la barra in basso ne copriva il FONDO — l'etichetta e la
  // misura — lasciando il centro libero. Un formato di cui non si legge il nome
  // e' inservibile quanto uno non cliccabile.
  const coperti = await pg.evaluate(() => {
    const fuori = [];
    for (const b of document.querySelectorAll("[data-forma]")) {
      const r = b.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight) continue; // fuori schermo: si scorre
      const punti = [
        ["centro", r.left + r.width / 2, r.top + r.height / 2],
        ["fondo", r.left + r.width / 2, r.bottom - 4],
        ["cima", r.left + r.width / 2, r.top + 4],
      ];
      for (const [dove, x, y] of punti) {
        if (y <= 0 || y >= innerHeight) continue;
        const sopra = document.elementFromPoint(x, y);
        if (!sopra || !b.contains(sopra)) {
          fuori.push(`${b.getAttribute("data-testid")} (${dove}) coperto da ${sopra?.tagName ?? "niente"}`);
          break;
        }
      }
    }
    return fuori;
  });
  check(
    coperti.length === 0,
    `nessun formato visibile e' coperto da altro${coperti.length ? ": " + coperti.join(" · ") : ""}`,
  );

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
