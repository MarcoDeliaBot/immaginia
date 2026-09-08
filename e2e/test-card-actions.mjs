// ─────────────────────────────────────────────────────────────────────────────
// BARRA RAPIDA E STATO SULLA CARD (27/7, Cockpit intervento 3 — seguito).
//
// La segnalazione di Marco era: «le azioni importanti non emergono». Un test
// che controlla solo che i pulsanti ESISTANO nel DOM non risponde a quella
// segnalazione: un pulsante montato ma invisibile, o coperto, o che apre la
// cosa sbagliata, passerebbe. Quindi qui si verifica:
//
// · che la barra sia **nascosta a riposo e visibile al passaggio del mouse**
//   (è tutto il punto: se fosse sempre visibile sarebbe rumore su ogni card);
// · che sia raggiungibile **da tastiera**, perché un'azione che esiste solo per
//   chi ha un mouse è un'azione che manca a qualcuno;
// · che «Modifica» e «Ridimensiona» portino a **URL diverse** — quest'ultima
//   col pannello del formato: due pulsanti che fanno la stessa cosa sono un
//   pulsante di troppo, e non darebbero errore;
// · che il clic su un'azione **non apra anche il progetto** (la card intera è
//   cliccabile: senza `stopPropagation` duplicare porterebbe via dalla pagina);
// · che lo stato «Bozza» ci sia sui privati e **non** sui pubblici.
//
// Uso: app in ascolto su :3000, poi `node e2e/test-card-actions.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || `${BASE_URL}`;
const url = `${BASE}/dev/dashboard-preview`;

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
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const page = await context.newPage();

const load = async () => {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page
    .locator('[data-testid="dashboard-preview-root"][data-hydrated="true"]')
    .waitFor({ state: "attached", timeout: 40_000 });
  await page
    .locator('[data-testid="projects-view"]')
    .waitFor({ state: "visible", timeout: 30_000 });
};

try {
  await load();
  const cards = page.locator('[data-testid="project-card"]');
  const first = cards.first();
  await first.waitFor({ state: "visible", timeout: 20_000 });

  // ── 1. Nascosta a riposo, visibile al passaggio del mouse ────────────────
  console.log("\n── la barra compare quando serve");
  const bar = first.locator('[data-testid="card-quick-actions"]');
  check((await bar.count()) === 1, "ogni card ha la sua barra rapida");

  // ── COME SI LEGGE UN'OPACITÀ CHE STA ANIMANDO ────────────────────────────
  // La barra ha `transition-opacity duration-150` (card-quick-actions.tsx):
  // ogni cambio di stato — mouse dentro, mouse fuori, focus — FA PARTIRE
  // un'animazione, non la conclude. Leggere `opacity` nell'istante successivo
  // misura un fotogramma dell'animazione, non l'esito: nella corsa della PR
  // #11 la CI, su un runner carico, ha letto **0.966996** e ha dichiarato
  // rossa una barra che si stava mostrando correttamente.
  //
  // Quindi il valore si ASPETTA, non si coglie al volo. L'invariante resta
  // stretta — esattamente "0" o "1", non una soglia: a transizione finita
  // `getComputedStyle` non restituisce nient'altro, e un `> 0.9` direbbe
  // soltanto «abbastanza visibile», che non è la domanda a cui questo test
  // deve rispondere. Se invece il valore non arriva mai, si torna quello
  // davvero misurato: un rosso vero deve dire QUANTO è mancato, non un
  // `TimeoutError` nudo raccolto dal `catch` in fondo al file.
  const barOpacity = () => bar.evaluate((node) => getComputedStyle(node).opacity);
  const waitBarOpacity = async (expected) => {
    try {
      await page.waitForFunction(
        (want) => {
          const node = document.querySelector(
            '[data-testid="project-card"] [data-testid="card-quick-actions"]',
          );
          return !!node && getComputedStyle(node).opacity === want;
        },
        expected,
        { timeout: 5_000 },
      );
      return expected;
    } catch {
      return await barOpacity();
    }
  };

  // A riposo si legge diretto: nessuno stato è ancora cambiato, quindi qui non
  // c'è nessuna transizione in corso da confondere con l'esito.
  const restingOpacity = await barOpacity();
  check(
    restingOpacity === "0",
    `a riposo la barra è invisibile (opacity ${restingOpacity})`,
  );

  await first.hover();
  const hoverOpacity = await waitBarOpacity("1");
  check(
    hoverOpacity === "1",
    `al passaggio del mouse diventa visibile (opacity ${hoverOpacity})`,
  );

  // DOVE compare, non solo se compare. Alla prima scrittura la barra era
  // `absolute` dentro la card intera invece che dentro l'anteprima: compariva
  // **sopra titolo e metadati**, cioè copriva proprio le informazioni che
  // servono per scegliere su quale progetto agire. Nessun test lo avrebbe
  // notato — «esiste», «è visibile» e «si clicca» erano tutti verdi.
  const geometry = await first.evaluate((card) => {
    const box = (node) => {
      const rect = node.getBoundingClientRect();
      return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) };
    };
    return {
      bar: box(card.querySelector('[data-testid="card-quick-actions"]')),
      meta: box(card.querySelector('[data-testid="card-meta"]')),
    };
  });
  check(
    geometry.bar.bottom <= geometry.meta.top,
    `la barra sta SOPRA i metadati e non li copre (barra fino a ${geometry.bar.bottom}, metadati da ${geometry.meta.top})`,
  );

  // ── 2. Le azioni chieste ci sono ─────────────────────────────────────────
  console.log("\n── le azioni che Marco ha elencato");
  for (const action of ["quick-edit", "quick-resize", "quick-duplicate", "quick-share"]) {
    check(
      (await first.locator(`[data-testid="${action}"]`).count()) === 1,
      `«${action}» è nella barra`,
    );
  }
  check(
    (await first.locator('[data-testid="card-quick-actions"] button[aria-label]').count()) >= 4,
    "ogni icona ha un nome leggibile da uno screen reader",
  );

  // ── 3. Raggiungibile da tastiera ─────────────────────────────────────────
  console.log("\n── tastiera");
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur?.());
  // Il mouse è appena uscito: la barra sta SCENDENDO da 1 verso 0. Se il
  // controllo del focus partisse adesso, potrebbe leggere un "1" che è ancora
  // merito del puntatore — cioè passerebbe esattamente per il motivo che qui
  // si vuole escludere, e resterebbe verde anche cancellando
  // `group-focus-within` dal componente. Si aspetta prima il fondo: da lì in
  // poi l'unica cosa che può rialzare la barra è la tastiera.
  const withoutMouse = await waitBarOpacity("0");
  check(
    withoutMouse === "0",
    `senza mouse e senza focus la barra si richiude, quindi il prossimo "1" non è suo (opacity ${withoutMouse})`,
  );

  await first.locator('[data-testid="quick-edit"]').focus();
  const focusedOpacity = await waitBarOpacity("1");
  check(
    focusedOpacity === "1",
    `col Tab la barra si mostra senza mouse (opacity ${focusedOpacity})`,
  );

  // ── 4. Modifica e Ridimensiona portano a due posti diversi ───────────────
  console.log("\n── dove portano davvero");
  await first.hover();
  await first.locator('[data-testid="quick-edit"]').click();
  await page.waitForURL("**/editor/**", { timeout: 30_000 });
  const editUrl = new URL(page.url());
  check(
    editUrl.pathname.startsWith("/editor/") && !editUrl.search,
    `«Modifica» apre l'editor sul progetto (${editUrl.pathname}${editUrl.search})`,
  );

  await load();
  const firstAgain = page.locator('[data-testid="project-card"]').first();
  await firstAgain.hover();
  await firstAgain.locator('[data-testid="quick-resize"]').click();
  await page.waitForURL("**/editor/**", { timeout: 30_000 });
  const resizeUrl = new URL(page.url());
  check(
    resizeUrl.searchParams.get("strumento") === "settings",
    `«Ridimensiona» apre il pannello del formato (${resizeUrl.search})`,
  );
  check(
    resizeUrl.pathname === editUrl.pathname && resizeUrl.search !== "",
    "stesso progetto, pannello diverso: non sono due pulsanti uguali",
  );

  // ── 5. Un'azione rapida NON deve aprire anche il progetto ────────────────
  console.log("\n── il clic non attraversa la card");
  await load();
  const before = await page.locator('[data-testid="project-card"]').count();
  const target = page.locator('[data-testid="project-card"]').first();
  await target.hover();
  await target.locator('[data-testid="quick-duplicate"]').click();
  await page.waitForTimeout(900);
  check(
    !page.url().includes("/editor/"),
    `duplicare resta sulla Dashboard (${new URL(page.url()).pathname})`,
  );
  const after = await page.locator('[data-testid="project-card"]').count();
  check(after === before + 1, `il duplicato compare nell'elenco (${before} → ${after})`);

  // ── 6. Lo stato del lavoro sulla card ────────────────────────────────────
  console.log("\n── stato: Bozza / Pubblico");
  await load();
  const drafts = await page.locator('[data-testid="draft-badge"]').count();
  check(drafts > 0, `i progetti privati dicono «Bozza» (${drafts})`);
  const publicCards = page.locator('[data-testid="project-card"]', {
    has: page.locator('[data-testid="public-badge"]'),
  });
  const publicCount = await publicCards.count();
  if (publicCount > 0) {
    check(
      (await publicCards.first().locator('[data-testid="draft-badge"]').count()) === 0,
      "un progetto pubblico non è anche una bozza",
    );
    // Su un pubblico compare «Anteprima», che su un privato non avrebbe dove
    // portare: `/d/<id>` esiste solo per i progetti pubblicati.
    await publicCards.first().hover();
    // CardQuickActions e un componente dinamico: al primo hover il gruppino
    // si monta in un giro successivo di React. Contare SUBITO perdeva la
    // corsa col mount (21/22); si aspetta che il bottone sia in pagina.
    await publicCards.first().locator('[data-testid="quick-preview"]').waitFor({ state: "attached", timeout: 5_000 }).catch(() => {});
    check(
      (await publicCards.first().locator('[data-testid="quick-preview"]').count()) === 1,
      "solo il progetto pubblico offre «Anteprima»",
    );
  } else {
    check(false, "l'anteprima di sviluppo non ha progetti pubblici da verificare");
  }

  // ── 7. «+ Crea» sempre visibile ──────────────────────────────────────────
  // Era nella barra laterale (27/7 mattina). Dal riallineamento al riferimento
  // desktop sta in TESTATA: tenerlo in entrambe lo mostrava due volte nella
  // stessa schermata, e a barra aperta l'etichetta si troncava in «Crea un
  // nuovo...». Quello che conta non è dove sta, è che ci sia sempre — la
  // testata è presente su ogni pagina della Dashboard esattamente come la
  // barra laterale.
  console.log("\n── «+ Crea» sempre raggiungibile");
  check(
    (await page.locator('[data-testid="header-create"]').count()) === 1,
    "«Crea» è in testata, quindi raggiungibile da ogni pagina",
  );
  check(
    (await page.locator('[data-testid="sidebar-create"]').count()) === 0,
    "e non è duplicato anche nella barra laterale",
  );

  // ── 8. Niente micro-testo ────────────────────────────────────────────────
  console.log("\n── leggibilità");
  const smallest = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="card-meta"] span'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return nodes.length
      ? Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)))
      : 99;
  });
  // 11px e' il minimo fissato dal correttivo del 27/7 (sezione 16: badge
  // 11-12px). Prima la soglia era 13 perche' era la regola generale dei testi;
  // il prompt distingue i BADGE dal corpo del testo, e i badge a 13px
  // schiacciavano la card.
  check(smallest >= 11, `nessun badge sotto gli 11px (minimo ${smallest}px)`);
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
