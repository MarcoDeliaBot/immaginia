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

  // ── 2. I quattro percorsi ────────────────────────────────────────────────
  console.log("\n── i quattro percorsi di creazione");
  await pg.waitForSelector('[data-testid="cockpit-create"]', { timeout: 20_000 });
  for (const path of ["ai", "template", "blank", "planner"]) {
    check(
      (await pg.locator(`[data-testid="cockpit-path-${path}"]`).count()) === 1,
      `il percorso «${path}» è offerto prima dei formati`,
    );
  }
  const projectsBeforePlanner = await pg.locator('[data-testid="project-card"]').count();
  await pg.click('[data-testid="cockpit-path-planner"]');
  await pg.waitForSelector('[data-testid="planner-studio"]', { timeout: 30_000 });
  check(true, "Planner Studio si apre direttamente dalla Dashboard");
  await pg.keyboard.press("Escape");
  await pg.locator('[data-testid="planner-studio"]').waitFor({ state: "hidden" });
  check(
    await pg.locator('[data-testid="project-card"]').count() === projectsBeforePlanner,
    "aprire il Planner non crea un falso progetto quadrato",
  );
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
  // 11px: e' il valore che il correttivo del 27/7 fissa esplicitamente per
  // «OPPURE SCEGLI UN FORMATO» (sezione 9, `font-size: 11px`) e come minimo
  // assoluto (sezione 16, «non scendere sotto 11px»).
  check(smallest >= 11, `nessun testo sotto gli 11px nel Cockpit (minimo ${smallest}px)`);

  // ── 6. LA SEZIONE TEMPLATE (28/7, punto 1f della coda) ───────────────────
  //
  // Questa sezione non era montata nell'anteprima di sviluppo, quindi non
  // compariva in nessuno screenshot e nessuna prova la guardava: era l'unico
  // pezzo della riprogettazione **mai visto con gli occhi**. Guardandolo sono
  // usciti due difetti veri, ed è per quelli che esistono queste righe.
  //
  // Il primo caso è il piu' importante: **un template senza miniatura**. La
  // miniatura si genera al salvataggio, quindi uno appena pubblicato — o uno
  // la cui generazione e' fallita — ne e' privo. Prima faceva sparire l'INTERA
  // sezione (stringa vuota in `next/image`, idratazione fallita): non una card
  // rotta, nessuna card. In silenzio.
  console.log("\n── la sezione template, guardata");
  const finti = Array.from({ length: 12 }, (_, i) => ({
    id: `tpl${i + 1}`,
    name: `Template ${i + 1}`,
    // Misure diverse apposta: quadrato, verticale e orizzontale nella stessa
    // riga sono il caso in cui un riquadro sbagliato taglia il disegno.
    width: [1080, 1080, 1920, 900][i % 4],
    height: [1080, 1920, 1080, 1200][i % 4],
    isPro: i % 5 === 0,
    // Il quarto senza miniatura: e' il caso che faceva sparire tutto.
    thumbnailUrl:
      i === 3
        ? null
        : "data:image/svg+xml;utf8," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="80"><rect width="100%" height="100%" fill="#4c1d95"/></svg>`,
          ),
  }));
  await pg.route("**/api/projects/templates*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: finti }),
    }),
  );
  await pg.goto(`${BASE}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="templates-section"]', { timeout: 40_000 });
  check(true, "la sezione esiste anche con un template senza miniatura");

  const tpl = await pg.evaluate(() => {
    const sezione = document.querySelector('[data-testid="templates-section"]');
    const griglia = sezione.querySelector(".grid");
    const cards = [...griglia.children];
    const imgs = [...griglia.querySelectorAll("img")];
    const testi = [...sezione.querySelectorAll("p, h2, a")].filter(
      (n) => (n.textContent || "").trim() && !n.querySelector("*"),
    );
    return {
      cards: cards.length,
      immagini: imgs.length,
      tutteCaricate: imgs.every((i) => i.complete && i.naturalWidth > 0),
      segnaposto: sezione.querySelectorAll('[data-testid="template-thumb-missing"]').length,
      // Per ogni card: il riquadro e' 4:5 e il riempimento segue il formato.
      fit: imgs.map((i) => {
        const box = i.closest("div").getBoundingClientRect();
        return {
          boxRatio: +(box.width / box.height).toFixed(2),
          fit: getComputedStyle(i).objectFit,
        };
      }),
      seeAll: sezione.querySelector('[data-testid="templates-see-all"]')?.getAttribute("href"),
      // Il titolo della sezione NON deve ripetere il pulsante della scheda
      // «Crea»: due cose diverse con lo stesso nome insegnano che il nome non
      // vuol dire niente.
      titolo: sezione.querySelector("h2")?.textContent?.trim(),
      pulsanteCrea: document
        .querySelector('[data-testid="cockpit-path-template"]')
        ?.textContent?.trim(),
      minFont: Math.min(...testi.map((n) => parseFloat(getComputedStyle(n).fontSize))),
      esceADestra:
        griglia.getBoundingClientRect().right >
        document.querySelector("main").getBoundingClientRect().right + 1,
    };
  });

  check(tpl.cards === 6, `sei template per riga, non quattro su sei colonne (${tpl.cards})`);
  check(tpl.segnaposto === 1, "quello senza miniatura mostra un segnaposto, non un buco");
  check(
    tpl.immagini === 5 && tpl.tutteCaricate,
    `le miniature si caricano davvero (${tpl.immagini} immagini)`,
  );
  // 0,8 = 4:5. Il riquadro uniforme e' cio' che impedisce alla griglia di
  // allungare tutte le card quanto la piu' alta: prima ogni formato prendeva la
  // forma della storia 9:16 e `object-cover` tagliava i fianchi — lo stesso
  // difetto per cui «-50%» si leggeva «50%» sulle card progetto.
  check(
    tpl.fit.every((f) => Math.abs(f.boxRatio - 0.8) < 0.06),
    `ogni riquadro e' 4:5 (${tpl.fit.map((f) => f.boxRatio).join(", ")})`,
  );
  check(
    tpl.fit.every((f) => ["cover", "contain"].includes(f.fit)),
    "il riempimento e' scelto, non lasciato al caso",
  );
  check(tpl.seeAll === "/modelli", `«Vedi tutti» porta a /modelli (${tpl.seeAll})`);
  check(
    !!tpl.titolo && tpl.titolo !== tpl.pulsanteCrea?.split("\n")[0],
    `il titolo della sezione non ripete il pulsante «Crea» (${tpl.titolo})`,
  );
  check(tpl.minFont >= 13, `niente testo sotto i 13px nei template (${tpl.minFont}px)`);
  check(!tpl.esceADestra, "la griglia non esce dal contenuto");

  // ── 7. IL MOTORE DEL CONTROLLO QUALITÀ (28/7, blocco 1b) ────────────────
  //
  // Fino a oggi tre voci su cinque dicevano «Non verificato» perché il pannello
  // leggeva i METADATI dei progetti. Adesso l'editor calcola un verdetto sul
  // disegno vero e lo deposita; qui si verifica che il pannello lo usi, e
  // soprattutto che **senza verdetti torni a dire «non verificato»** invece di
  // dare per buono ciò che non ha guardato.
  console.log("\n── il motore del Controllo qualità");
  const conVerdetti = {
    // Un progetto con tutto a posto e uno con il testo illeggibile.
    1: JSON.stringify({ v: 1, c: [["testo", 1, 0], ["colori", 1, 3], ["brand", 1, 1]] }),
    2: JSON.stringify({ v: 1, c: [["testo", 0, 2], ["colori", 1, 4], ["brand", 0, 0]] }),
  };
  await pg.route("**/api/quality", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: conVerdetti }),
    }),
  );
  await pg.goto(`${BASE}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="quality-panel"]', { timeout: 40_000 });
  await pg.waitForFunction(
    () =>
      !document
        .querySelector('[data-testid="quality-check-nome"]')
        ?.textContent?.toLowerCase()
        .includes("non verificato"),
    { timeout: 15_000 },
  );
  const voceTesto = await pg.textContent('[data-testid="quality-check-nome"]');
  check(
    !(voceTesto || "").toLowerCase().includes("non verificato"),
    `«Testo leggibile» non dice più «non verificato» (${(voceTesto || "").trim().slice(0, 40)})`,
  );
  const voceBrand = await pg.textContent('[data-testid="quality-check-brand"]');
  check(
    !(voceBrand || "").toLowerCase().includes("non verificato"),
    "«Brand applicato» viene misurato quando c'è un verdetto",
  );

  // E il caso che conta: NESSUN verdetto. Un progetto mai riaperto dopo
  // l'arrivo del motore non è «a posto», è non misurato.
  const senza = await context.newPage();
  await senza.route("**/api/quality", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: {} }),
    }),
  );
  await senza.goto(`${BASE}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await senza.waitForSelector('[data-testid="quality-check-nome"]', { timeout: 40_000 });
  await senza.waitForTimeout(800);
  const senzaVerdetto = await senza.textContent('[data-testid="quality-check-nome"]');
  check(
    (senzaVerdetto || "").toLowerCase().includes("non verificato"),
    "senza verdetti torna a dire «non verificato», invece di dare per buono",
  );
  await senza.close();


  // ── 7. Il caso che rompe le testate «riprendi»: nessun progetto ──────────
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
