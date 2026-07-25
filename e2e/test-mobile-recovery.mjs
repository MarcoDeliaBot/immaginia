// Mobile Recovery P0: blocca il ritorno degli overflow globali e verifica che
// le azioni primarie restino raggiungibili da 320 px fino al tablet.
import { chromium } from "playwright";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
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

const viewports = [
  { width: 320, height: 700, label: "320px" },
  { width: 360, height: 740, label: "360px" },
  { width: 390, height: 844, label: "390px" },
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
  await page.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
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
  await page.getByTestId("editor-tool-panel-layer").getByRole("button", { name: "close" }).click();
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

await browser.close();

console.log(`\nMobile Recovery P0: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error("\nVerifiche fallite:\n- " + failures.join("\n- "));
  process.exit(1);
}
