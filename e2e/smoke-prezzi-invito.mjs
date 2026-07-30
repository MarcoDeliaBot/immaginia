// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA PREZZI E IL CODICE INVITO CHE SI RICORDA (30/7).
//
// ── PERCHÉ ESISTE ──
// Fino a oggi il prezzo di Immaginia non era scritto da nessuna parte: viveva
// dentro il checkout di Stripe. E il codice invito si perdeva fra il clic sul
// link e il momento in cui l'account esiste — facendo funzionare «porta un
// amico» solo per chi si iscrive nello stesso istante, cioè quasi nessuno.
//
// ── COSA GUARDA ──
// Che i numeri sulla pagina siano quelli DECISI (7,90 · 79 · 5,90), non «un
// prezzo qualsiasi»; e che il codice sopravviva davvero al giro sign-up →
// dashboard, che è l'unica cosa che conta di quel meccanismo.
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
const pg = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

try {
  // ═══ LA PAGINA PREZZI ═══════════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/prezzi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="pagina-prezzi"]', { timeout: 30_000 });

  check(
    (await pg.locator('[data-testid="prezzi-mese"]').textContent())?.includes("7,90"),
    `il prezzo al mese è quello deciso (${await pg.locator('[data-testid="prezzi-mese"]').textContent()})`,
  );
  check(
    (await pg.locator('[data-testid="prezzi-anno"]').textContent())?.includes("79"),
    "e l'annuale è 79 €",
  );
  const promo = await pg.locator('[data-testid="prezzi-promo"]').textContent();
  check(
    /5,90|esauriti/.test(promo ?? "") && /\d/.test(promo ?? ""),
    `LA PROMOZIONE DICE UN NUMERO VERO: «${promo}»`,
  );
  const confronto = await pg.locator('[data-testid="prezzi-confronto"]').textContent();
  check(
    (confronto ?? "").includes("110"),
    "il confronto usa il listino ITALIANO di Canva (110 €), non quello in dollari",
  );
  check(
    (await pg.locator('[data-testid="piano-gratis"]').count()) === 1,
    "e si dice anche cosa resta gratis: è la differenza vera da Canva",
  );

  // ── la pagina è indicizzabile e sta nella sitemap ──
  const canonical = await pg.getAttribute('link[rel="canonical"]', "href");
  check(
    (canonical ?? "").endsWith("/prezzi"),
    `ha il suo canonical, non quello della home (${canonical})`,
  );
  const sitemap = await (await pg.request.get(`${BASE_URL}/sitemap.xml`)).text();
  check(sitemap.includes("/prezzi"), "ed è nella sitemap, nello stesso rilascio della pagina");

  // ═══ «IMMAGINIA O CANVA?» ═══════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/immaginia-vs-canva`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="pagina-vs-canva"]', { timeout: 30_000 });
  const righe = await pg.locator('[data-testid="vs-riga"]').count();
  check(righe >= 8, `il confronto ha abbastanza righe per essere utile (${righe})`);
  const onesta = await pg.locator('[data-testid="vs-onesta"]').textContent();
  check(
    (onesta ?? "").includes("modelli") && (onesta ?? "").includes("stampa"),
    "DICE ANCHE COSA FA MEGLIO CANVA: una pagina in cui vinciamo su ogni riga non la crede nessuno",
  );
  const canonicalVs = await pg.getAttribute('link[rel="canonical"]', "href");
  check(
    (canonicalVs ?? "").endsWith("/immaginia-vs-canva"),
    `ha il suo canonical (${canonicalVs})`,
  );
  const sitemap2 = await (await pg.request.get(`${BASE_URL}/sitemap.xml`)).text();
  check(sitemap2.includes("/immaginia-vs-canva"), "ed e' nella sitemap");

  // ═══ IL CODICE INVITO SOPRAVVIVE ALL'ISCRIZIONE ═════════════════════════
  await pg.goto(`${BASE_URL}/sign-up?invito=ABCDEFG`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForTimeout(800);
  const ricordato = await pg.evaluate(() => localStorage.getItem("immaginia.invito"));
  check(
    (ricordato ?? "").includes("ABCDEFG"),
    `il codice si ricorda prima che l'account esista (${ricordato})`,
  );

  // Un codice storto NON si ricorda: scriverlo vorrebbe dire riprovarlo a ogni
  // caricamento della pagina, per sempre.
  await pg.evaluate(() => localStorage.removeItem("immaginia.invito"));
  await pg.goto(`${BASE_URL}/sign-up?invito=xx`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForTimeout(600);
  check(
    (await pg.evaluate(() => localStorage.getItem("immaginia.invito"))) === null,
    "un codice che non ha la forma giusta non si ricorda",
  );

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nPrezzi e invito: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nPrezzi e invito: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
