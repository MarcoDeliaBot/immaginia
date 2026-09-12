// ─────────────────────────────────────────────────────────────────────────────
// PAGINE-STRUMENTO E DEEP-LINK (27/7, punto 14 della coda autonoma).
//
// Le pagine sono facili da verificare male: rispondono 200, hanno un titolo, e
// il test è verde mentre il pulsante non apre niente. È esattamente l'errore
// del timbro clone, pagato tre volte (CLAUDE.md). Quindi qui non si controlla
// che la pagina esista: si SEGUE il pulsante fino dentro l'editor e si guarda
// che il pannello giusto sia davvero aperto sul foglio.
//
// Uso: app in ascolto su :3000, poi `node e2e/test-tool-pages.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || `${BASE_URL}`;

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
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
// Come in test-diagram: la lingua va fissata, altrimenti su una macchina con
// browser inglese l'editor parla inglese e i controlli sui testi italiani
// falliscono senza che ci sia alcun difetto.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

// Le tre pagine nuove. `panel` è il pannello che DEVE risultare aperto
// nell'editor dopo il clic sul pulsante; per i sottotitoli il pulsante porta
// allo Studio Video, che non è l'editor.
const PAGES = [
  {
    path: "/collage",
    testId: "tool-collage",
    cta: "/demo?strumento=frames",
    panel: '[data-testid="collage-section"]',
  },
  {
    path: "/diagrammi",
    testId: "tool-diagrammi",
    cta: "/demo?strumento=diagram",
    panel: '[data-testid="diagram-shapes"]',
  },
  {
    path: "/sottotitoli",
    testId: "tool-sottotitoli",
    cta: "/video",
    panel: null,
  },
];

// Le soglie dell'audit SEO, ripetute qui perché quell'audit gira sul sito
// pubblicato: se una pagina nasce con un titolo di 80 caratteri, è meglio
// saperlo adesso che dopo il deploy.
const TITLE_MAX = 60;
const DESC_MIN = 70;
const DESC_MAX = 160;

try {
  for (const page of PAGES) {
    console.log(`\n── ${page.path}`);
    const res = await pg.goto(`${BASE}${page.path}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    check(res?.status() === 200, `${page.path} risponde 200 (${res?.status()})`);
    await pg.waitForSelector(`[data-testid="${page.testId}"]`, { timeout: 20_000 });

    // ── Quello che leggono i motori ──
    const seo = await pg.evaluate(() => ({
      title: document.title,
      description:
        document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
      ogImage:
        document.querySelector('meta[property="og:image"]')?.getAttribute("content") ?? "",
      h1: Array.from(document.querySelectorAll("h1")).map((n) => n.textContent?.trim()),
    }));
    check(
      seo.title.length >= 15 && seo.title.length <= TITLE_MAX,
      `titolo fra 15 e ${TITLE_MAX} caratteri (${seo.title.length})`,
    );
    check(
      seo.description.length >= DESC_MIN && seo.description.length <= DESC_MAX,
      `descrizione fra ${DESC_MIN} e ${DESC_MAX} caratteri (${seo.description.length})`,
    );
    // Il difetto dell'audit 25/7: senza canonical proprio la pagina dichiara la
    // home come originale, cioè chiede a Google di non indicizzarla.
    check(
      seo.canonical.endsWith(page.path),
      `canonical punta a sé stessa (${seo.canonical || "assente"})`,
    );
    check(Boolean(seo.ogImage), "l'anteprima social c'è (og:image)");
    check(seo.h1.length === 1, `esattamente un H1 (${seo.h1.length})`);

    // ── I limiti dichiarati nella pagina: è una promessa del prodotto ──
    const limits = await pg.locator('[data-testid="tool-limits"] li').count();
    check(limits >= 3, `i limiti sono scritti nella pagina (${limits})`);

    // ── Nessun micro-testo: regola permanente di Marco ──
    const smallest = await pg.evaluate((id) => {
      const root = document.querySelector(`[data-testid="${id}"]`);
      const nodes = Array.from(root.querySelectorAll("p, li, a, h1, h2, h3")).filter(
        (node) => (node.textContent || "").trim().length > 0,
      );
      return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
    }, page.testId);
    check(smallest >= 13, `nessun testo sotto i 13px (minimo ${smallest}px)`);

    // ── La navigazione fra strumenti non punta a sé stessa né nel vuoto ──
    const nav = await pg.evaluate(() =>
      Array.from(document.querySelectorAll('nav[aria-label="Altri strumenti"] a')).map((a) =>
        a.getAttribute("href"),
      ),
    );
    check(nav.length >= 4, `rimanda agli altri strumenti (${nav.length})`);
    check(!nav.includes(page.path), "non si linka da sola");

    // ── Il pulsante ──
    const href = await pg.getAttribute('[data-testid="tool-cta"]', "href");
    check(href === page.cta, `il pulsante porta a ${page.cta} (${href})`);

    // ── E adesso lo si segue davvero ──
    await pg.click('[data-testid="tool-cta"]');
    if (page.panel) {
      await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
      await pg.waitForSelector(page.panel, { timeout: 20_000 });
      check(
        await pg.isVisible(page.panel),
        `dall'editor il pannello richiesto è APERTO, non solo montato`,
      );
      // Il foglio deve essere vivo: un pannello aperto su un editor che non ha
      // caricato non serve a niente.
      const alive = await pg.evaluate(() => {
        const canvas = window.__ed?.canvas;
        return Boolean(canvas) && canvas.getWidth() > 0;
      });
      check(alive, "il foglio dell'editor è pronto sotto il pannello");
    } else {
      // `waitForSelector("h1")` qui era SBAGLIATO e ha dato un falso rosso:
      // la pagina di partenza ha già un H1, quindi tornava subito e i controlli
      // guardavano ancora `/sottotitoli`. Si aspetta la URL, che è la cosa che
      // deve cambiare.
      await pg.waitForURL(`**${page.cta}`, { timeout: 30_000 });
      check(
        new URL(pg.url()).pathname === page.cta,
        `il pulsante è arrivato su ${page.cta} (${new URL(pg.url()).pathname})`,
      );
      // Lo Studio Video era senza titolo proprio fino al 27/7: ereditava quello
      // della home ed era fuori dalla sitemap, quindi fuori dall'audit SEO.
      const videoTitle = await pg.title();
      check(
        videoTitle.length >= 15 &&
          videoTitle.length <= TITLE_MAX &&
          !videoTitle.startsWith("Immaginia ·"),
        `lo Studio Video ha un titolo suo (${videoTitle})`,
      );
      const videoCanonical = await pg.evaluate(
        () => document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
      );
      check(videoCanonical.endsWith("/video"), `lo Studio Video ha il suo canonical (${videoCanonical || "assente"})`);
    }
  }

  // ── Un valore inventato non deve rompere niente ────────────────────────────
  console.log("\n── URL storpiata");
  await pg.goto(`${BASE}/demo?strumento=pizza`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  check(true, "uno strumento inesistente apre l'editor normalmente, senza errori");
  check(
    !(await pg.isVisible('[data-testid="collage-section"]')),
    "e non apre un pannello a caso",
  );

  // Uno strumento che pretende una selezione: il pannello si richiuderebbe da
  // solo, quindi il link non lo apre affatto. Meglio niente che un lampeggio.
  await pg.goto(`${BASE}/demo?strumento=clone-stamp`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await pg.waitForTimeout(600);
  check(
    !(await pg.isVisible('[data-testid="clone-stamp-panel"]').catch(() => false)),
    "uno strumento che dipende dalla selezione non si apre da un link",
  );

  // ── La sitemap dichiara le pagine nuove ───────────────────────────────────
  console.log("\n── sitemap");
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  for (const path of ["/collage", "/diagrammi", "/sottotitoli", "/video"]) {
    check(sitemap.includes(`${path}<`), `la sitemap dichiara ${path}`);
  }

  // ── Le pagine localizzate parlano la lingua del percorso (voce 183 t3,
  //    lettera 266). Gli slug sono quelli di PAGINE_LOCALIZZATE in
  //    percorso-lingua.ts — qui la lista è copiata perché l'e2e gira con
  //    node puro, senza tsx. `/prezzi` NON c'è: i suoi testi sono ancora
  //    italiani (misura nella ricevuta della 266).
  console.log("\n── pagine localizzate (/{locale}/{slug})");
  const LOCALIZZATE = ["roadmap", "collage", "diagrammi", "sottotitoli", "rimuovi-sfondo", "beta"];
  const pagineScure = new Set(["roadmap", "collage", "diagrammi", "sottotitoli"]);
  for (const slug of LOCALIZZATE) {
    console.log(`\n  ── /de_de/${slug}`);
    const res = await pg.goto(`${BASE}/de_de/${slug}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    check(res?.status() === 200, `/de_de/${slug} risponde 200 (${res?.status()})`);
    const info = await pg.evaluate(() => ({
      lang: document.documentElement.getAttribute("lang") ?? "",
      hreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
      bozza: document.querySelector("main[data-bozza]")?.getAttribute("data-bozza") ?? null,
      avviso: document.querySelector('[data-testid="strumento-avviso-bozza"]') !== null,
    }));
    check(
      info.lang.toLowerCase().startsWith("de"),
      `lang parte con de (${info.lang})`,
    );
    check(
      info.hreflang === 38,
      `38 hreflang (37 lingue + x-default): ${info.hreflang}`,
    );
    if (!pagineScure.has(slug)) {
      check(info.bozza === "true", `data-bozza="true" in de (${info.bozza})`);
      check(info.avviso, "l'avviso di bozza è montato");
    }
  }
  for (const [locale, slug] of [["it_it", "beta"], ["en_us", "beta"]]) {
    const res = await pg.goto(`${BASE}/${locale}/${slug}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    const bozza = await pg.evaluate(
      () => document.querySelector("main[data-bozza]")?.getAttribute("data-bozza") ?? null,
    );
    check(
      res?.status() === 200 && bozza === null,
      `/${locale}/beta senza avviso di bozza (status ${res?.status()}, bozza ${bozza})`,
    );
  }
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
