// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// Mobile Recovery P0: blocca il ritorno degli overflow globali e verifica che
// le azioni primarie restino raggiungibili da 320 px fino al tablet.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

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
const context = await browser.newContext({
  viewport: { width: 320, height: 700 },
});

await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
    localStorage.removeItem("imm-rail-prefs");
  } catch {}
});

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

await context.route("**/api/auth/session**", (route) =>
  json(route, {
    user: {
      id: "mobile-e2e",
      name: "Mobile Test",
      email: "mobile@test.local",
    },
    expires: "2027-01-01T00:00:00Z",
  }),
);
await context.route("**/api/subscriptions/**", (route) =>
  json(route, { data: { active: true, beta: true } }),
);
await context.route("**/api/admin/me**", (route) =>
  json(route, { role: "user" }),
);
await context.route("**/api/users/me**", (route) =>
  json(route, {
    data: {
      id: "mobile-e2e",
      name: "Mobile Test",
      email: "mobile@test.local",
      firstName: "Mobile",
      lastName: "Test",
      links: [],
    },
  }),
);
await context.route("**/api/mcp/tokens**", (route) =>
  json(route, { data: [] }),
);
await context.route("**/api/social/notifications**", (route) =>
  json(route, { notifications: [], unread: 0 }),
);
await context.route("**/api/social/messages/unread-count**", (route) =>
  json(route, { unread: 0 }),
);
await context.route("**/api/social/explore**", (route) =>
  json(route, {
    data: [
      {
        id: "mobile-design",
        projectId: "mobile-project",
        title: "Poster Mobile",
        thumbnailUrl: null,
        width: 1080,
        height: 1350,
        likeCount: 4,
        authorName: "Mobile Test",
        authorHandle: "mobile",
      },
      {
        id: "mobile-square",
        projectId: "mobile-square-project",
        title: "Post quadrato",
        thumbnailUrl: null,
        width: 1080,
        height: 1080,
        likeCount: 2,
        authorName: "Ada",
        authorHandle: "ada",
      },
    ],
    nextPage: null,
  }),
);
await context.route("**/api/social/profile/mobile**", (route) =>
  json(route, {
    profile: {
      name: "Mobile Test",
      handle: "mobile",
      bio: "Profilo di prova per la Mobile Recovery.",
      country: "IT",
      followerCount: 12,
      followingCount: 7,
      friendCount: 3,
      isSelf: false,
      friendStatus: "friends",
    },
    designs: [
      {
        id: "mobile-design",
        projectId: "mobile-project",
        title: "Poster Mobile",
        thumbnailUrl: null,
        width: 1080,
        height: 1350,
        likeCount: 4,
      },
    ],
  }),
);
await context.route("**/api/social/design/mobile-design**", (route) =>
  json(route, {
    design: {
      id: "mobile-design",
      projectId: "mobile-project",
      title: "Poster Mobile",
      thumbnailUrl: null,
      width: 1080,
      height: 1350,
      likeCount: 4,
      useCount: 2,
      authorName: "Mobile Test",
      authorHandle: "mobile",
      tags: ["mobile", "poster"],
      mine: false,
    },
  }),
);
await context.route("**/api/social/collections**", (route) =>
  json(route, { collections: [] }),
);
await context.route("**/api/social/messages/threads**", (route) =>
  json(route, {
    threads: [
      {
        handle: "ada",
        name: "Ada",
        image: null,
        lastText: "Il layout mobile funziona.",
        lastAt: "2026-07-23T10:00:00.000Z",
        unread: 1,
      },
    ],
  }),
);
await context.route("**/api/social/messages/ada**", (route) =>
  json(route, {
    messages: [
      {
        id: "message-1",
        text: "Il layout mobile funziona.",
        mine: false,
        createdAt: "2026-07-23T10:00:00.000Z",
      },
    ],
    friend: true,
    other: { name: "Ada", handle: "ada", image: null },
  }),
);
await context.route("**/api/collaboration/review/mobile-token**", (route) =>
  json(route, {
    project: {
      id: "review-project",
      name: "Revisione Mobile",
      width: 1080,
      height: 1350,
      thumbnailUrl: null,
      updatedAt: "2026-07-23T10:00:00.000Z",
    },
    role: "approver",
    expiresAt: "2027-01-01T00:00:00.000Z",
    comments: [],
    review: { status: "in_review" },
  }),
);
await context.route("**/api/tickets**", (route) =>
  json(route, { data: [], unavailable: false }),
);
await context.route("**/api/collaboration/projects/mobile-project**", (route) =>
  json(route, {
    project: { id: "mobile-project", name: "Campagna Mobile" },
    links: [
      {
        id: "link-mobile",
        role: "approver",
        expiresAt: "2027-01-01T00:00:00.000Z",
        revokedAt: null,
        createdAt: "2026-07-23T10:00:00.000Z",
      },
    ],
    comments: [
      {
        id: "comment-mobile",
        guestName: "Cliente",
        text: "Commento di prova",
        x: 5000,
        y: 5000,
        status: "open",
        createdAt: "2026-07-23T10:00:00.000Z",
      },
    ],
    versions: [
      {
        id: "version-mobile",
        name: "Versione 1",
        width: 1080,
        height: 1350,
        createdAt: "2026-07-23T10:00:00.000Z",
      },
    ],
    review: { status: "in_review", actorName: null },
  }),
);

// 375 e 414 sono i due formati su cui Marco ha fotografato il difetto della
// barra (5/8). Gli altri restano: 390 e 430 proteggono gli overflow globali del
// 23/7, landscape e tablet i due punti di rottura del layout a colonne.
const viewports = [
  { width: 320, height: 700, label: "320px" },
  { width: 360, height: 740, label: "360px" },
  { width: 375, height: 667, label: "375px" },
  { width: 390, height: 844, label: "390px" },
  { width: 414, height: 896, label: "414px" },
  { width: 430, height: 860, label: "430px" },
  { width: 667, height: 375, label: "landscape" },
  { width: 768, height: 1024, label: "tablet" },
];

const documentMetrics = (page) =>
  page.evaluate(() => ({
    viewport: window.innerWidth,
    root: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));

const noDocumentOverflow = async (page, label) => {
  const metrics = await documentMetrics(page);
  check(
    Math.max(metrics.root, metrics.body) <= metrics.viewport + 1,
    `${label}: nessun overflow orizzontale globale (${metrics.root}/${metrics.body} su ${metrics.viewport})`,
  );
};

const rect = (locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return {
      left: box.left,
      right: box.right,
      top: box.top,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
    };
  });

const auditRoute = async ({ path, ready, name, action }) => {
  const page = await context.newPage();
  await page.goto(`${BASE_URL}${path}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector(ready, { timeout: 45_000 });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(180);
    await noDocumentOverflow(page, `${name} ${viewport.label}`);
    if (action) await action(page, viewport);
  }
  await page.close();
};

console.log("\n— Dashboard —");
await auditRoute({
  path: "/dev/dashboard-preview",
  ready: '[data-testid="project-card"]',
  name: "Dashboard",
  action: async (page, viewport) => {
    const nav = await rect(page.getByTestId("dashboard-mobile-nav"));
    check(
      nav.left >= -1 &&
        nav.right <= viewport.width + 1 &&
        nav.height >= 58 &&
        nav.bottom <= viewport.height + 1,
      `Dashboard ${viewport.label}: navigazione primaria visibile e dentro il viewport`,
    );
    const search = await rect(page.getByTestId("dash-search"));
    check(
      search.left >= 0 && search.right <= viewport.width + 1 && search.height >= 40,
      `Dashboard ${viewport.label}: ricerca raggiungibile`,
    );
  },
});

console.log("\n— Editor —");
{
  const page = await context.newPage();
  const registroEditor = await apriEditorReale(page);
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await page.waitForFunction(() => Boolean(window.__ed), undefined, {
    timeout: 45_000,
  });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(300);
    await noDocumentOverflow(page, `Editor ${viewport.label}`);
    const canvas = await rect(page.getByTestId("editor-canvas-area"));
    const nav = await rect(page.getByTestId("editor-sidebar"));
    check(
      canvas.width >= Math.min(260, viewport.width - 20) && canvas.height >= 120,
      `Editor ${viewport.label}: canvas utilizzabile (${Math.round(canvas.width)}×${Math.round(canvas.height)})`,
    );
    check(
      nav.left >= -1 &&
        nav.right <= viewport.width + 1 &&
        nav.height >= 64 &&
        nav.bottom <= viewport.height + 1,
      `Editor ${viewport.label}: rail strumenti raggiungibile`,
    );
  }

  await page.setViewportSize({ width: 320, height: 700 });
  const dashboardBack = page.getByTestId("editor-back-dashboard");
  check(
    (await dashboardBack.isVisible()) &&
      (await dashboardBack.getAttribute("href")) === "/dashboard",
    "Editor 320px: ritorno alla Dashboard sempre visibile",
  );
  await page.getByTestId("sidebar-shapes").click();
  await page.waitForSelector('[data-testid="editor-tool-panel-layer"]');
  const panelLayer = await rect(page.getByTestId("editor-tool-panel-layer"));
  check(
    panelLayer.left >= -1 &&
      panelLayer.right <= 321 &&
      panelLayer.bottom <= 701 &&
      panelLayer.height >= 220,
    "Editor 320px: il pannello strumenti è un bottom sheet contenuto",
  );
  const objectCount = await page.evaluate(() => window.__ed.canvas.getObjects().length);
  await page.getByRole("button", { name: "circle", exact: true }).click();
  await page.waitForFunction(
    (before) => window.__ed.canvas.getObjects().length > before,
    objectCount,
  );
  check(true, "Editor 320px: inserimento di un elemento dal bottom sheet funzionante");
  // ⚠️ L'aggancio è il `data-testid`, non il nome accessibile: dal 16/8 quel
  // nome è tradotto e CAMBIA con lo stato («Chiudi il pannello» / «Apri il
  // pannello»). Una prova appesa a una parola tradotta si rompe il giorno in
  // cui qualcuno traduce, senza che nulla sia guasto.
  await page.getByTestId("editor-tool-panel-layer").getByTestId("tool-sidebar-close").click();
  const downloadPromise = page.waitForEvent("download", { timeout: 15_000 });
  await page.getByTestId("navbar-export").click();
  await page.getByRole("menuitem").filter({ hasText: /^PNG/ }).first().click();
  const download = await downloadPromise;
  check(
    download.suggestedFilename().toLowerCase().endsWith(".png"),
    "Editor 320px: esportazione PNG raggiungibile e funzionante",
  );
  await page.getByTestId("mobile-properties").click();
  const properties = page.getByTestId("properties-panel");
  await properties.waitFor({ state: "visible" });
  const propertiesRect = await rect(properties);
  check(
    propertiesRect.left >= -1 &&
      propertiesRect.right <= 321 &&
      propertiesRect.bottom <= 701,
    "Editor 320px: proprietà aperte e interamente nel viewport",
  );

  // ── IL BANNER DEL CONSENSO CONVIVE COI COMANDI FLOTTANTI DELL'EDITOR ──────
  //
  // ⚠️ QUESTA PROVA NASCE DA UN DIFETTO TROVATO IN PRODUZIONE, E DA UN MIO
  // ERRORE. Sollevare il banner sopra la barra (`bottom: 72px`) ha chiuso il
  // difetto che Marco aveva fotografato e ne ha aperto un altro: a quella
  // quota il banner incontra il pulsante di aiuto dell'editor (`bottom:
  // 5.5rem`), che aveva **lo stesso** `z-[80]`. A parità di livello vince chi
  // viene dopo nel DOM. Su www.immaginia.com «Accetta» si premeva e
  // **«Rifiuta» no**: rifiutare i cookie costava più che accettarli.
  //
  // ⚠️ E LA PROVA CHE AVEVO SCRITTO NON POTEVA VEDERLO, per due motivi che
  // valgono più del difetto:
  //  1. chiedeva «il banner sta sopra la barra?» — cioè la correzione che
  //     avevo fatto — invece di «i suoi comandi si possono premere?», che è la
  //     proprietà che conta;
  //  2. guardava il PUNTO CENTRALE. Fra locale e produzione il centro di
  //     «Rifiuta» balla di due pixel e cadeva dentro o fuori il pulsante di
  //     aiuto: verde di qua, rosso di là, con la sovrapposizione identica.
  //     Qui si misura la SOVRAPPOSIZIONE, che non dipende da un arrotondamento.
  //
  // ⚠️ Il banner vero non compare in locale senza un pixel configurato — ed è
  // giusto così, `smoke-consenso-landing.mjs` protegge quella logica. Qui
  // serve solo la geometria, quindi si ricostruisce un elemento sintetico
  // **fedele**: la prima versione senza il paragrafo lasciava i pulsanti 70px
  // più in basso, dove non incontravano niente, e non riproduceva il difetto.
  await page.setViewportSize({ width: 375, height: 667 });
  await page.waitForTimeout(400);
  const consenso = await page.evaluate(() => {
    const d = document.createElement("div");
    d.className = "consenso-banner fixed inset-x-0 bottom-0 border-t bg-white p-4";
    d.innerHTML =
      '<div class="mx-auto flex max-w-4xl flex-wrap items-center gap-4">' +
      '<p class="min-w-[16rem] flex-1 text-[14.5px] leading-6">Usiamo un cookie di misurazione per capire quali annunci funzionano. Non serve a farti funzionare il sito, e senza non cambia niente di quello che puoi fare.</p>' +
      '<div class="flex gap-2">' +
      '<button class="rounded-xl border px-4 py-2.5 text-[14.5px] font-semibold">Rifiuta</button>' +
      '<button class="rounded-xl border border-violet-600 bg-violet-600 px-4 py-2.5 text-[14.5px] font-semibold text-white">Accetta</button>' +
      "</div></div>";
    document.body.appendChild(d);
    const z = Number(getComputedStyle(d).zIndex);
    const rail = document.querySelector('[data-testid="editor-sidebar"]');
    const rilevaCoperture = () => {
      const fissi = [...document.querySelectorAll("button,a")].filter(
        (e) => !d.contains(e) && getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().width > 0,
      );
      const coperti = [...d.querySelectorAll("button")]
        .map((el) => {
          const q = el.getBoundingClientRect();
          const sopra = fissi.filter((f) => {
            const r = f.getBoundingClientRect();
            return (
              r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top &&
              Number(getComputedStyle(f).zIndex) >= z
            );
          });
          return sopra.length ? `${el.textContent} (coperto da z=${getComputedStyle(sopra[0]).zIndex})` : null;
        })
        .filter(Boolean);
      return { coperti, quantiFissi: fissi.length };
    };
    const reale = rilevaCoperture();
    // P11: il pulsante viola è stato rimosso, quindi zero flottanti è lecito.
    // La controprova evita il verde vuoto: LO STESSO rilevatore deve vedere
    // un ostacolo su un angolo di Rifiuta, anche senza coprirne il centro.
    const rifiuta = d.querySelector("button").getBoundingClientRect();
    const ostacolo = document.createElement("button");
    ostacolo.type = "button";
    Object.assign(ostacolo.style, {
      position: "fixed", left: `${rifiuta.left + 2}px`, top: `${rifiuta.top + 2}px`,
      width: "10px", height: "10px", zIndex: String(z + 1),
    });
    document.body.appendChild(ostacolo);
    const controprova = rilevaCoperture().coperti.some((voce) => voce.startsWith("Rifiuta (coperto"));
    ostacolo.remove();
    const ripristinato = JSON.stringify(rilevaCoperture()) === JSON.stringify(reale);
    const stacco = Math.round(rail.getBoundingClientRect().top - d.getBoundingClientRect().bottom);
    d.remove();
    return { z, ...reale, stacco, controprova, ripristinato };
  });
  check(
    consenso.controprova,
    "Editor 375px: lo stesso rilevatore vede un ostacolo sull'angolo di Rifiuta",
  );
  check(consenso.ripristinato, "Editor 375px: tolto l'ostacolo, torna la misura dei comandi reali");
  check(consenso.stacco >= 0, `Editor 375px: il banner del consenso sta sopra il rail (${consenso.stacco} px)`);
  check(
    consenso.coperti.length === 0,
    `Editor 375px: nessun comando del consenso è coperto — ${consenso.coperti.join(", ") || "nessuno"} (z banner ${consenso.z})`,
  );

  await page.close();
}

console.log("\n— Pagine pubbliche e operative —");
for (const route of [
  { path: "/gallery", ready: '[data-testid="gallery-tabs"]', name: "Gallery" },
  { path: "/video", ready: '[data-testid="video-canvas"]', name: "Video" },
  { path: "/u/mobile", ready: '[data-testid="profile-header"]', name: "Profilo" },
  { path: "/d/mobile-design", ready: '[data-testid="design-title"]', name: "Design" },
  { path: "/review/mobile-token", ready: '[data-testid="review-canvas"]', name: "Review" },
  { path: "/sign-in", ready: "form", name: "Accesso" },
  { path: "/account", ready: '[data-testid="account-root"]', name: "Account" },
  { path: "/dev/support-preview", ready: '[data-testid="support-root"]', name: "Supporto" },
  {
    path: "/dev/collaboration-preview/mobile-project",
    ready: '[data-testid="collaboration-root"]',
    name: "Collaborazione",
  },
]) {
  await auditRoute(route);
}

console.log("\n— Messaggi —");
{
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/messages`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="thread-item"]', { timeout: 45_000 });
  await noDocumentOverflow(page, "Messaggi 320px elenco");
  await page.getByTestId("thread-item").click();
  await page.waitForSelector('[data-testid="chat-title"]');
  await noDocumentOverflow(page, "Messaggi 320px chat");
  // Il titolo della chat arriva dall'elenco, il composer aspetta la risposta
  // del server: su una macchina lenta il secondo arriva dopo. `isVisible()` non
  // aspetta nulla, quindi va atteso prima — altrimenti il test misura il
  // momento sbagliato, non un difetto.
  const send = page.getByTestId("msg-send");
  const sendVisible = await send
    .waitFor({ state: "visible", timeout: 45_000 })
    .then(() => true)
    .catch(() => false);
  check(sendVisible, "Messaggi 320px: composer e invio raggiungibili");
  // Stessa ragione del composer: la pagina si ridisegna quando arriva la
  // conversazione, e un controllo istantaneo può cadere proprio in quel
  // momento. Si aspetta, e l'attesa riuscita È la verifica.
  const back = page.getByTestId("msg-back");
  const backVisible = await back
    .waitFor({ state: "visible", timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  check(backVisible, "Messaggi 320px: ritorno all'elenco presente");
  if (backVisible) await back.click();
  const listBack = await page
    .getByTestId("thread-item")
    .waitFor({ state: "visible", timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  check(listBack, "Messaggi 320px: ritorno all'elenco funzionante");
  await page.close();
}

// ─────────────────────────────────────────────────────────────────────────────
// LA NAVIGAZIONE DELLA DASHBOARD (5/8) — la prova che mancava.
//
// Il difetto l'ha visto Marco dal telefono, non un gate: tredici voci da 52 px
// schiacciate in uno schermo da 320, l'ultima fuori dal bordo. Le prove qui
// sopra guardavano il **rettangolo dell'aside** e restavano verdi mentre le
// voci dentro erano tagliate. Questa misura OGNI FIGLIO, non il contenitore.
//
// ⚠️ E gira su `/dev/dashboard-vera`, non su `/dev/dashboard-preview`: il
// secondo non eredita il layout `(dashboard)`, quindi non ha né testata né
// barra — cioè proprio le due superfici che davano problemi. La sessione la dà
// un `SessionProvider` annidato dentro l'anteprima, perché intercettare
// `**/api/auth/session**` non fa niente (CLAUDE.md, misurato il 3/8: il layout
// radice risolve la sessione sul server e il client non la chiede a nessuno).
// ─────────────────────────────────────────────────────────────────────────────
console.log("\n— Navigazione della Dashboard —");
{
  const NAV = [
    { width: 320, height: 568, label: "320px" },
    { width: 360, height: 640, label: "360px" },
    { width: 375, height: 667, label: "375px" },
    { width: 414, height: 896, label: "414px" },
  ];
  const PRIMARIE = ["/dashboard", "/modelli", "/genera-immagini", "/brand-kit"];
  const PREVIEW = `${BASE_URL}/dev/dashboard-vera`;

  const page = await context.newPage();
  await page.goto(PREVIEW, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // Il marcatore dell'anteprima autenticata: se mancasse saremmo finiti sul
  // login, e ogni misura successiva direbbe «nessun difetto» perché non c'è
  // niente da misurare. Qui la prova fallisce invece di mentire.
  await page.waitForSelector('[data-testid="dashboard-autenticata"]', { timeout: 45_000 });

  const apriAltro = async () => {
    await page.getByTestId("nav-altro").click();
    await page.waitForSelector('[data-testid="nav-pannello"]', { timeout: 10_000 });
  };

  for (const vp of NAV) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(180);

    const chiusa = await page.evaluate(() => {
      const barra = document.querySelector('[data-testid="nav-barra"]');
      const aside = document.querySelector('[data-testid="dashboard-mobile-nav"]');
      const figli = [...barra.children];
      const vw = window.innerWidth;
      return {
        figli: figli.length,
        href: figli.map((e) => (e.tagName === "A" ? e.getAttribute("href") : null)),
        ultimo: figli.at(-1)?.getAttribute("data-testid"),
        ultimoTag: figli.at(-1)?.tagName,
        // ⚠️ ogni figlio, non il rettangolo che li contiene
        fuori: figli.filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < -1 || r.right > vw + 1;
        }).length,
        piccoli: figli
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.height < 44 || r.width < 44).length,
        aside: Math.round(aside.getBoundingClientRect().height),
      };
    });
    check(chiusa.figli === 5, `Nav ${vp.label}: la barra ha cinque figli diretti (${chiusa.figli})`);
    check(
      JSON.stringify(chiusa.href.slice(0, 4)) === JSON.stringify(PRIMARIE),
      `Nav ${vp.label}: le quattro destinazioni principali sono quelle attese (${chiusa.href.slice(0, 4).join(" ")})`,
    );
    check(
      chiusa.ultimoTag === "BUTTON" && chiusa.ultimo === "nav-altro",
      `Nav ${vp.label}: il quinto figlio è il pulsante «Altro» (${chiusa.ultimoTag})`,
    );
    check(chiusa.fuori === 0, `Nav ${vp.label}: nessuna voce esce dal viewport (${chiusa.fuori})`);
    check(chiusa.piccoli === 0, `Nav ${vp.label}: ogni comando della barra è almeno 44×44 (sotto: ${chiusa.piccoli})`);

    await apriAltro();
    const aperto = await page.evaluate(() => {
      const pan = document.querySelector('[data-testid="nav-pannello"]');
      const aside = document.querySelector('[data-testid="dashboard-mobile-nav"]');
      const vw = window.innerWidth;
      const href = [...pan.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
      const comandi = [...pan.querySelectorAll("a[href],button")];
      return {
        doppi: href.filter((h, i) => href.indexOf(h) !== i),
        support: href.includes("/support"),
        fuori: comandi.filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < -1 || r.right > vw + 1;
        }).length,
        piccoli: comandi
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.height < 44 || r.width < 44).length,
        scorre: pan.scrollWidth > pan.clientWidth + 1,
        feedback: document.querySelector('[data-testid="nav-feedback"]')?.tagName,
        upgrade: document.querySelector('[data-testid="nav-upgrade"]')?.tagName,
        aside: Math.round(aside.getBoundingClientRect().height),
      };
    });
    check(
      aperto.doppi.length === 0,
      `Nav ${vp.label}: nessuna destinazione doppia nel pannello (${aperto.doppi.join(", ") || "nessuna"})`,
    );
    check(aperto.support, `Nav ${vp.label}: la voce Assistenza è raggiungibile dal pannello`);
    check(aperto.fuori === 0, `Nav ${vp.label}: nessuna voce del pannello esce dal viewport`);
    check(aperto.piccoli === 0, `Nav ${vp.label}: ogni comando del pannello è almeno 44×44 (sotto: ${aperto.piccoli})`);
    check(!aperto.scorre, `Nav ${vp.label}: il pannello non scorre in orizzontale`);
    // ⚠️ Feedback e «Passa a Pro» sono AZIONI: erano resi con `href={pathname}`,
    // cioè collegamenti alla pagina in cui sei già — che un lettore di schermo
    // annuncia come tali. Upgrade compare solo col paywall attivo.
    check(aperto.feedback === "BUTTON", `Nav ${vp.label}: Feedback è un pulsante, non un link (${aperto.feedback})`);
    check(
      aperto.upgrade === undefined || aperto.upgrade === "BUTTON",
      `Nav ${vp.label}: «Passa a Pro», quando c'è, è un pulsante (${aperto.upgrade ?? "assente"})`,
    );
    // ⚠️ Il pannello sta SOPRA la barra (`bottom: 100%`), non dentro: se
    // l'altezza dell'aside cambiasse, il banner dei cookie tornerebbe coperto —
    // la formula `72px + safe-area` in `globals.css` dipende da questo numero.
    check(
      chiusa.aside === aperto.aside && aperto.aside === 72,
      `Nav ${vp.label}: l'aside resta 72 px con il pannello aperto (${chiusa.aside} → ${aperto.aside})`,
    );

    await page.keyboard.press("Escape");
    await page.waitForSelector('[data-testid="nav-pannello"]', { state: "detached", timeout: 5_000 });
    check(true, `Nav ${vp.label}: Escape chiude il pannello`);
  }

  // ── APERTURA, FOCUS, RITORNO DEL FOCUS ────────────────────────────────────
  await page.setViewportSize({ width: 375, height: 667 });
  await apriAltro();
  const focusDentro = await page.evaluate(() => {
    const pan = document.querySelector('[data-testid="nav-pannello"]');
    return pan.contains(document.activeElement) && document.activeElement === pan.querySelector("a,button");
  });
  check(focusDentro, "Nav: all'apertura il focus entra sulla prima voce del pannello");
  await page.keyboard.press("Escape");
  await page.waitForSelector('[data-testid="nav-pannello"]', { state: "detached" });
  const focusTornato = await page.evaluate(
    () => document.activeElement?.getAttribute("data-testid") === "nav-altro",
  );
  check(focusTornato, "Nav: dopo Escape il focus torna su «Altro»");

  // ── CHIUSURA DOPO UN CLIC, E STATO DEL CESTINO ────────────────────────────
  // ⚠️ PERCHÉ LA NAVIGAZIONE VA BLOCCATA.
  // Le voci puntano alle rotte VERE (`/dashboard`, `/support`): da qui il clic
  // porterebbe fuori dall'anteprima e, senza sessione lato server, al login. Il
  // pannello sparirebbe insieme a tutta la barra e «il pannello si è chiuso»
  // diventerebbe verde per il motivo sbagliato — il difetto che CLAUDE.md
  // descrive come peggiore di una prova mancante.
  // Un ascoltatore in fase di cattura annulla la navigazione: `Link` di Next
  // controlla `defaultPrevented` DOPO aver chiamato l'`onClick` del componente,
  // quindi il gestore del prodotto gira per davvero e la pagina resta qui.
  await page.evaluate(() =>
    document.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest("a[href]")) e.preventDefault();
    }, true),
  );
  // ⚠️ IL CESTINO SI MISURA A PANNELLO APERTO, ed è il motivo per cui questa
  // funzione lo apre e lo richiude ogni volta: il Cestino è una voce
  // SECONDARIA, quindi nel DOM esiste solo mentre il pannello è aperto —
  // misurato, non dedotto. Leggerlo a pannello chiuso non dà «non attivo», dà
  // «elemento assente»: una prova costruita così sarebbe rossa per il motivo
  // sbagliato oggi, e verde per il motivo sbagliato il giorno che l'attivo si
  // rompe davvero.
  // ⚠️ SI LEGGE L'ATTRIBUTO, NON IL COLORE (5/8). Fino a ieri questa riga
  // cercava `/violet-700|violet-100/` nell'HTML della voce: funzionava, ma
  // legava la prova a una CLASSE DI STILE — cioè alla cosa che per mestiere
  // cambia. Bastava passare il viola a un'altra tonalità e questa suite sarebbe
  // diventata rossa senza che nulla si fosse rotto; peggio, bastava che una
  // classe viola comparisse per un altro motivo (un badge, un bordo) perché
  // diventasse VERDE senza che lo stato attivo funzionasse. È la stessa trappola
  // delle parole tradotte del 27/7. `aria-current` è l'informazione vera: è ciò
  // che sente chi non vede il viola, quindi è ciò che va protetto.
  const cestinoAttivo = async () => {
    await apriAltro();
    const stato = await page.evaluate(() => {
      const el = document.querySelector('.nav-mobile [data-testid="sidebar-trash"]');
      return el ? el.getAttribute("aria-current") === "page" : null;
    });
    await page.keyboard.press("Escape");
    await page.waitForSelector('[data-testid="nav-pannello"]', { state: "detached", timeout: 5_000 });
    return stato;
  };

  await apriAltro();
  await page.click('.nav-mobile [data-testid="sidebar-trash"]');
  await page.waitForSelector('[data-testid="nav-pannello"]', { state: "detached", timeout: 5_000 });
  check(true, "Nav: una destinazione secondaria chiude il pannello");
  // ⚠️ RIBALTATA IL 6/8, e non è un adattamento della prova al codice: è la
  // prova che cambia perché il comportamento che verificava ERA IL DIFETTO.
  // Diceva «il Cestino diventa attivo al clic», e lo era davvero — la barra si
  // accendeva da sola, con un `setState` dentro l'`onClick`, PRIMA e
  // INDIPENDENTEMENTE dalla navigazione. Due danni: l'interfaccia poteva dire
  // «sei nel cestino» mostrando i progetti attivi (è il difetto segnalato da un
  // cliente), e quell'aggiornamento sincrono **interrompeva la transizione con
  // cui Next cambia pagina** — misurato, la navigazione si perdeva 1 volta su 3.
  // Qui la navigazione è bloccata apposta (vedi sopra): quindi se l'indirizzo
  // non cambia, il Cestino NON deve accendersi. Che si accenda quando
  // l'indirizzo lo dice è provato dal blocco «avanti e indietro» qui sotto.
  check(
    (await cestinoAttivo()) === false,
    "Nav: il clic da solo NON accende il Cestino — lo decide l'indirizzo",
  );

  await apriAltro();
  await page.click('[data-testid="nav-barra"] a[href="/dashboard"]');
  await page.waitForSelector('[data-testid="nav-pannello"]', { state: "detached", timeout: 5_000 });
  check(true, "Nav: una destinazione primaria chiude il pannello");
  check((await cestinoAttivo()) === false, "Nav: tornando alla Home il Cestino si disattiva");

  // ── AVANTI E INDIETRO DEL BROWSER ─────────────────────────────────────────
  // ⚠️ È LA METÀ POSITIVA della prova qui sopra, e dal 6/8 è l'UNICA cosa che
  // accende il Cestino: l'indirizzo. Prima c'erano due sorgenti — un `setState`
  // nell'`onClick` e un ascoltatore di `popstate` — e tenerle allineate a mano
  // è esattamente ciò che è andato storto. Adesso la barra legge
  // `useSearchParams()`, che si aggiorna sia sul cambio di pagina sia sui
  // pulsanti avanti/indietro, e non c'è più niente da sincronizzare.
  await page.evaluate(() => history.pushState({}, "", "?cestino=1"));
  await page.goBack();
  await page.waitForFunction(() => !location.search.includes("cestino"), undefined, { timeout: 5_000 });
  check((await cestinoAttivo()) === false, "Nav: «indietro» del browser ripristina lo stato senza Cestino");
  await page.goForward();
  await page.waitForFunction(() => location.search.includes("cestino"), undefined, { timeout: 5_000 });
  check(await cestinoAttivo(), "Nav: «avanti» del browser rimette il Cestino attivo");

  // ── IL BANNER DEI COOKIE CONVIVE CON IL PANNELLO ──────────────────────────
  // ⚠️ In locale il banner vero NON compare quando non è configurato alcun
  // pixel, ed è giusto così: la logica del consenso la protegge già
  // `smoke-consenso-landing.mjs`. Qui serve solo la GEOMETRIA — che il CSS di
  // convivenza (`body:has(...) .consenso-banner { bottom: 72px + safe-area }`)
  // sollevi il banner sopra la barra. Un elemento sintetico con la stessa
  // classe misura esattamente quello, e viene tolto subito dopo.
  await page.setViewportSize({ width: 375, height: 667 });
  await page.evaluate(() => {
    const b = document.createElement("div");
    b.id = "banner-sintetico";
    b.className = "consenso-banner fixed inset-x-0 bottom-0 z-[80] bg-white p-4";
    b.innerHTML = '<button id="b-rifiuta">Rifiuta</button> <button id="b-accetta">Accetta</button>';
    document.body.appendChild(b);
  });
  await apriAltro();
  const banner = await page.evaluate(() => {
    const b = document.getElementById("banner-sintetico");
    const barra = document.querySelector('[data-testid="nav-barra"]');
    const cliccabile = (id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      const sopra = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return sopra?.id === id;
    };
    return {
      sollevato: Math.round(barra.getBoundingClientRect().top - b.getBoundingClientRect().bottom),
      rifiuta: cliccabile("b-rifiuta"),
      accetta: cliccabile("b-accetta"),
    };
  });
  check(banner.sollevato >= 0, `Nav: il banner del consenso sta sopra la barra (${banner.sollevato} px di distacco)`);
  check(banner.rifiuta && banner.accetta, "Nav: col pannello aperto «Rifiuta» e «Accetta» restano cliccabili");
  await page.evaluate(() => document.getElementById("banner-sintetico")?.remove());
  await page.keyboard.press("Escape");

  // ── DESKTOP ───────────────────────────────────────────────────────────────
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(250);
  const desk = await page.evaluate(() => {
    const vedi = (el) => Boolean(el && el.getBoundingClientRect().width > 2);
    const ordine = [...document.querySelectorAll(".nav-desktop-bottom > *")]
      .map((e) => {
        const a = e.querySelector("a[href]") || (e.tagName === "A" ? e : null);
        const id = e.getAttribute("data-testid") || e.querySelector("[data-testid]")?.getAttribute("data-testid");
        return id || a?.getAttribute("href") || e.tagName.toLowerCase();
      });
    return {
      mobileVisibile: vedi(document.querySelector(".nav-mobile")),
      altro: vedi(document.querySelector('[data-testid="nav-altro"]')),
      feedback: document.querySelector('.nav-desktop [data-testid="sidebar-feedback"]')?.tagName,
      upgrade: document.querySelector('.nav-desktop [data-testid="sidebar-upgrade"]')?.tagName,
      cestino: Boolean(document.querySelector('.nav-desktop [data-testid="sidebar-trash"]')),
      ordine,
    };
  });
  check(!desk.mobileVisibile, "Desktop 1440px: la navigazione mobile non è visibile");
  check(!desk.altro, "Desktop 1440px: il pulsante «Altro» non compare");
  check(desk.feedback === "BUTTON", `Desktop 1440px: Feedback è un pulsante (${desk.feedback})`);
  check(
    desk.upgrade === undefined || desk.upgrade === "BUTTON",
    `Desktop 1440px: «Passa a Pro», quando c'è, è un pulsante (${desk.upgrade ?? "assente"})`,
  );
  // ⚠️ `sidebar-trash` esiste in DUE punti del DOM, e non è un duplicato: mobile
  // e desktop sono superfici alternative, mai visibili insieme. Per questo ogni
  // selettore qui è qualificato con `.nav-mobile` o `.nav-desktop`.
  check(desk.cestino, "Desktop 1440px: il Cestino resta nella barra laterale");
  // ⚠️ Il gruppo in fondo esiste dal 19/7 e il refactoring del 5/8 l'aveva
  // appiattito: le voci devono SCENDERE, non sparire. L'ordine visivo è parte
  // del contratto.
  //
  // ⚠️ SCESO DA QUATTRO VOCI A DUE IL 5/8, e non per una regressione: Marco ha
  // chiesto «Premi» e «Impostazioni» nel menu sotto l'avatar (voci 51 e 52).
  // Questa riga descriveva il mondo di ieri, e un elenco atteso scritto a mano
  // è esattamente il punto in cui una prova comincia a difendere il passato
  // invece del contratto. Che le due voci siano davvero **uscite di qui** e
  // **arrivate là** lo misura `test-analytics-mie` sul DOM, nelle due
  // direzioni: a menu chiuso non devono comparire da nessuna parte, a menu
  // aperto devono essere collegamenti veri.
  const ATTESO = ["/video", "/board", "promo", "sidebar-feedback", "/support", "sidebar-toggle"];
  const letto = desk.ordine.map((v) => (v === "sidebar-promo" ? "promo" : v));
  check(
    JSON.stringify(letto) === JSON.stringify(ATTESO),
    `Desktop 1440px: ordine del gruppo inferiore (${letto.join(" → ")})`,
  );

  await page.close();
}

await browser.close();

console.log(`\nMobile Recovery P0: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error("\nVerifiche fallite:\n- " + failures.join("\n- "));
  process.exit(1);
}
