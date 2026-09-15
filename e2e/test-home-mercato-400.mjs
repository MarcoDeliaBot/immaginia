import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E INCARICO 4 (voce 25, tranche 2): LA HOME PER MERCATO — L'ESEMPIO.
//
// Il flusso del controllo al pixel, sulla /it_it (il ripiego) e sulla /en_us
// (il mercato configurato):
//   · l'en_us vede «SALE UP TO -40%» e «Shop now» nell'editor showcase;
//   · l'it_it vede «SALDI FINO AL -40%» e «Acquista ora» (la resa di oggi);
//   · un mercato senza contenuto (de_de, che non passa dalla rotta per mercato
//     ma ricade nel ripiego) non cambia un pixel.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const apri = async (percorso) => {
  await pg.goto(`${BASE_URL}${percorso}`, { waitUntil: "networkidle", timeout: 60_000 });
  await pg.waitForTimeout(300);
};

const testoPromo = async () =>
  pg.evaluate(() => {
    const kick = document.querySelector(".ec-kick")?.textContent ?? "";
    const big = document.querySelector(".ec-big")?.textContent ?? "";
    const cta = document.querySelector(".ec-cta")?.textContent ?? "";
    return { kick, big, cta };
  });

try {
  // ── it_it: il ripiego (l'italiano di oggi) ──
  await apri("/it_it");
  const it = await testoPromo();
  check(it.kick === "Solo online", `it_it: kick «${it.kick}»`);
  check(it.big.includes("SALDI"), `it_it: big «${it.big}»`);
  check(it.cta === "Acquista ora", `it_it: cta «${it.cta}»`);

  // ── en_us: il mercato configurato ──
  await apri("/en_us");
  const en = await testoPromo();
  check(en.kick === "Online only", `en_us: kick «${en.kick}»`);
  check(en.big.includes("SALE"), `en_us: big «${en.big}»`);
  check(en.cta === "Shop now", `en_us: cta «${en.cta}»`);

  // ── de_de: senza contenuto dedicato, il ripiego è la resa (zero pixel) ──
  await apri("/de_de");
  const de = await testoPromo();
  check(de.kick === "Solo online", `de_de: ripiego per i mercati non configurati (kick «${de.kick}»)`);

  // screenshot per la ricevuta
  await apri("/en_us");
  await pg.screenshot({ path: "/home/immaginia/prove/400/en-us-hero-1440.png" });
  await apri("/it_it");
  await pg.screenshot({ path: "/home/immaginia/prove/400/it-it-hero-1440.png" });
} finally {
  await browser.close();
}

console.log(`E2E 400: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
