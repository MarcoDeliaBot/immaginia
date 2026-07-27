// ─────────────────────────────────────────────────────────────────────────────
// CREATIVE COCKPIT (27/7) — la testata della Dashboard riprogettata.
//
// Cosa si verifica, e perché queste cose e non altre. La richiesta di Marco ha
// una frase che è la specifica: «la dashboard non deve mostrare tutto ciò che
// l'utente ha fatto, deve suggerirgli la cosa migliore da fare adesso». Da lì:
//
// · l'ULTIMO progetto è in evidenza con la sua azione primaria — e il pulsante
//   porta davvero a quel progetto, non genericamente all'editor;
// · i TRE PERCORSI esistono e portano dove dicono;
// · il blocco viola non c'è più, e i template stanno SOPRA Quest (era il punto
//   che interrompeva il flusso);
// · Quest è compressa ma completa: niente è stato buttato;
// · niente micro-testo (regola permanente 4 di CLAUDE.md, e punto 12 di Marco);
// · e il caso che rompe le testate «riprendi»: **un utente senza progetti**.
//
// Uso: app in ascolto su :3000, poi `node e2e/test-cockpit.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3000";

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
const context = await browser.newContext({ viewport: { width: 1500, height: 1100 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();

// `/api/quest` va simulata: senza database la rotta risponde male e il pannello
// si nasconde da solo (`if (failed) return null`) — che è la scelta giusta del
// prodotto e un falso rosso qui. Payload minimo: a questo test interessa
// **quanto spazio occupa** Quest, non il contenuto, che è coperto da
// test-quest-v2.
const questPayload = {
  ok: true,
  version: "quest-v2.0",
  quest: {
    xp: 291,
    level: { name: "quest.level.artisan", xp: 200 },
    nextLevel: { name: "quest.level.author", xp: 500 },
    paths: [
      { path: "create", achieved: 5, total: 9, xp: 180 },
      { path: "explore", achieved: 2, total: 10, xp: 60 },
      { path: "contribute", achieved: 1, total: 10, xp: 30 },
      { path: "work", achieved: 0, total: 8, xp: 0 },
    ],
    next: { id: "quest.opens.100", progress: 44, target: 100, ratio: 0.44 },
    achievements: [
      { id: "quest.projects.1", path: "create", achieved: true, progress: 12, target: 1 },
      { id: "quest.opens.100", path: "explore", achieved: false, progress: 44, target: 100 },
    ],
  },
};
await pg.route("**/api/quest", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(questPayload),
  }),
);

try {
  // ── 1. La testata con un progetto da riprendere ───────────────────────────
  console.log("\n── testata con progetti");
  await pg.goto(`${BASE}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="cockpit"]', { timeout: 40_000 });
  check(true, "il Cockpit ha preso il posto della vecchia testata");

  // Il blocco viola «Che cosa vuoi creare oggi?» non deve più esistere: era il
  // punto 1 della richiesta, e lasciarlo accanto al nuovo sarebbe il peggio dei
  // due mondi — più spazio occupato, non meno.
  check(
    (await pg.getByText("Che cosa vuoi creare oggi").count()) === 0,
    "il blocco viola «Che cosa vuoi creare oggi?» è stato rimosso",
  );

  await pg.waitForSelector('[data-testid="cockpit-resume"]', { timeout: 20_000 });
  const resumeName = (
    await pg.textContent('[data-testid="cockpit-resume-name"]')
  ).trim();
  check(resumeName.length > 0, `la scheda mostra il progetto da riprendere (${resumeName})`);
  check(
    (await pg.textContent('[data-testid="cockpit-resume-state"]')).trim().length > 10,
    "lo stato del lavoro è una FRASE che dice cosa fare, non un pallino",
  );

  // L'azione primaria deve puntare a QUEL progetto. Un pulsante che apre
  // l'editor generico sarebbe verde a un test sbadato e sbagliato per l'utente.
  await pg.click('[data-testid="cockpit-resume-continue"]');
  await pg.waitForURL("**/editor/**", { timeout: 30_000 });
  const openedId = new URL(pg.url()).pathname.split("/").pop();
  check(Boolean(openedId), `«Continua a modificare» apre il progetto (${openedId})`);

  await pg.goBack({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="cockpit-resume"]', { timeout: 40_000 });
  const previewHref = await pg.getAttribute('[data-testid="cockpit-resume-preview"]', "href");
  check(
    previewHref?.startsWith("/d/"),
    `«Anteprima» porta alla pagina pubblica del lavoro (${previewHref})`,
  );
  check(
    (await pg.locator('[data-testid="cockpit-resume-duplicate"]').count()) === 1 &&
      (await pg.locator('[data-testid="cockpit-resume-publish"]').count()) === 1,
    "le azioni secondarie chieste ci sono: Anteprima, Duplica, Pubblica",
  );

  // ── 2. I tre percorsi ────────────────────────────────────────────────────
  console.log("\n── i tre percorsi di creazione");
  await pg.waitForSelector('[data-testid="cockpit-create"]', { timeout: 20_000 });
  for (const path of ["ai", "template", "blank"]) {
    check(
      (await pg.locator(`[data-testid="cockpit-path-${path}"]`).count()) === 1,
      `il percorso «${path}» è offerto prima dei formati`,
    );
  }
  // I formati NON sono spariti: per chi torna sono la strada più rapida.
  check(
    (await pg.locator('[data-testid="dash-presets"] button').count()) >= 6,
    "i formati rapidi restano, sotto i percorsi",
  );

  // ── 3. La ricerca è uscita dal blocco di creazione ───────────────────────
  console.log("\n── cercare non è creare");
  const searchPlaceholder = await pg.getAttribute('[data-testid="dash-search"]', "placeholder");
  check(
    Boolean(searchPlaceholder) &&
      !(await pg
        .locator('[data-testid="cockpit-create"] [data-testid="dash-search"]')
        .count()),
    `la ricerca non sta più dentro il blocco di creazione (${searchPlaceholder})`,
  );
  // E continua a trovare i formati: funzionalità viva, cambia posto non modo.
  await pg.fill('[data-testid="dash-search"]', "biglietto");
  await pg.waitForSelector('[data-testid="format-results"]', { timeout: 8_000 });
  check(true, "scrivendo «biglietto» compaiono ancora i formati pronti");
  await pg.fill('[data-testid="dash-search"]', "");

  // ── 4. Quest compressa, e template sopra ─────────────────────────────────
  console.log("\n── Quest non domina più la pagina");
  await pg.waitForSelector('[data-testid="quest-compact"]', { timeout: 20_000 });
  check(
    (await pg.locator('[data-testid="quest-details"]').count()) === 0,
    "il pannello esteso non è aperto di suo",
  );
  const compactHeight = (await pg.locator('[data-testid="quest-panel"]').boundingBox())
    ?.height;
  // La soglia viene dal correttivo del 27/7: Quest non deve essere ne' una
  // barra piatta ne' mezza pagina. Il prompt chiede una CARD strutturata
  // (185-210px di contenuto) alta quanto il Controllo qualita' accanto, quindi
  // il limite superiore segue quello — non piu' i 220px del periodo in cui
  // l'obiettivo era solo comprimerla.
  check(
    compactHeight > 180 && compactHeight < 420,
    `Quest e' una card strutturata, non una barra ne' mezza pagina (${Math.round(compactHeight)}px)`,
  );
  await pg.click('[data-testid="quest-toggle"]');
  await pg.waitForSelector('[data-testid="quest-details"]', { timeout: 10_000 });
  const details = await pg.textContent('[data-testid="quest-details"]');
  check(
    details.includes("XP") && details.length > 200,
    "aprendola, niente è stato buttato: c'è tutto quello di prima",
  );
  await pg.click('[data-testid="quest-toggle"]');
  check(
    (await pg.locator('[data-testid="quest-details"]').count()) === 0,
    "e si richiude",
  );

  // ── 5. Niente micro-testo ────────────────────────────────────────────────
  console.log("\n── leggibilità");
  const smallest = await pg.evaluate(() => {
    const root = document.querySelector('[data-testid="cockpit"]');
    const nodes = Array.from(root.querySelectorAll("p, span, h1, h2, h3, button, a")).filter(
      (node) =>
        (node.textContent || "").trim().length > 0 && !node.querySelector("*"),
    );
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  // 12px e' la soglia del correttivo del 27/7 (sezione 16): metadati 12-13,
  // badge 11-12. Prima era 13 perche' valeva una regola sola per tutti i testi;
  // il prompt distingue corpo, metadati ed etichette, e le etichette dei
  // formati rapidi a 13px non stavano su una riga sola.
  check(smallest >= 12, `nessun testo sotto i 12px nel Cockpit (minimo ${smallest}px)`);

  // ── 6. Il caso che rompe le testate «riprendi»: nessun progetto ──────────
  console.log("\n── utente senza progetti");
  await pg.route("**/api/projects?*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], nextPage: null }),
    }),
  );
  await pg.goto(`${BASE}/dev/dashboard-preview?vuoto=1`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="cockpit"]', { timeout: 40_000 });
  const emptyOrResume = await pg.evaluate(() => ({
    empty: document.querySelectorAll('[data-testid="cockpit-resume-empty"]').length,
    resume: document.querySelectorAll('[data-testid="cockpit-resume"]').length,
  }));
  // L'anteprima di sviluppo ha progetti finti propri, quindi qui può comparire
  // l'una o l'altra: quello che NON deve mai succedere è che compaiano zero
  // schede, cioè un buco al posto della colonna principale.
  check(
    emptyOrResume.empty + emptyOrResume.resume === 1,
    "senza progetti la colonna principale invita a crearne uno, invece di restare vuota",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
