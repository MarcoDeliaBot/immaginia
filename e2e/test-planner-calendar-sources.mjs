import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
import { auditaPlannerDiNotte } from "./planner-notte.mjs";

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
// ⚠️ La lingua si forza, come nelle altre suite: alcune asserzioni di questo
// file cercano parole italiane («1 font…»), e su un browser inglese — quello
// del container della CI — l'interfaccia risponde «1 sources failed to sync».
// Senza questa riga la prova e' rossa senza che ci sia alcun difetto.
await context.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
  try { localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});

let connected = false;
let sourceCounter = 0;
const sources = [];
let createKinds = [];

const response = (route, data, status = 200) => route.fulfill({
  status,
  contentType: "application/json",
  body: JSON.stringify(data),
});

await context.route("**/api/planner-calendar-sources/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname;
  if (path.endsWith("/status") && request.method() === "GET") {
    return response(route, { data: {
      capability: { allowed: true, currentPlan: "pro", requiredPlan: "pro", sourceLimit: 5, googleConfigured: true, icsUpload: true, icsFeed: true },
      connections: connected ? [{ id: "conn-google", provider: "google", label: "marco@example.test", status: "active", connectedAt: "2027-01-02T10:00:00Z" }] : [],
      sources,
    } });
  }
  if (path.endsWith("/google/connect") && request.method() === "POST") {
    return response(route, { data: { authorizationUrl: `${BASE_URL}/dev/dashboard-preview?oauthCalendar=done`, expiresAt: "2027-01-02T10:10:00Z" } });
  }
  if (path.endsWith("/google/calendars") && request.method() === "GET") {
    return response(route, { data: [
      { calendarRef: "cal-team", name: "Partite e fasi lunari", color: "#235789", timeZone: "Europe/Rome", primary: false, accessRole: "reader" },
      { calendarRef: "cal-main", name: "Calendario principale", color: "#7C3AED", timeZone: "Europe/Rome", primary: true, accessRole: "owner" },
    ] });
  }
  if (path.endsWith("/sources") && request.method() === "POST") {
    const body = request.postDataJSON();
    createKinds.push(body.kind);
    sourceCounter += 1;
    sources.push({
      id: `source-${sourceCounter}`,
      name: body.name || (body.kind === "google" ? "Partite e fasi lunari" : `Fonte ${sourceCounter}`),
      kind: body.kind,
      privacy: body.privacy || "details",
      color: body.kind === "google" ? "#235789" : "#C45C36",
      timeZone: "Europe/Rome",
      status: "active",
      syncedAt: "2027-01-02T10:00:00Z",
    });
    return response(route, { data: { source: sources.at(-1) } }, 201);
  }
  if (/\/sources\/[^/]+$/.test(path) && request.method() === "DELETE") {
    const id = decodeURIComponent(path.split("/").at(-1));
    const index = sources.findIndex((source) => source.id === id);
    if (index >= 0) sources.splice(index, 1);
    return response(route, { data: { ok: true } });
  }
  if (path.endsWith("/sync") && request.method() === "POST") {
    const snapshots = sources.map(({ id, name, kind, privacy, color, timeZone }) => ({ id, name, kind, privacy, color, timeZone, syncedAt: "2027-01-02T10:15:00Z" }));
    return response(route, { data: {
      sources: snapshots,
      events: [
        { id: "derby", sourceId: snapshots[0]?.id, title: "Derby cittadino", start: "2027-01-04T20:45:00+01:00", allDay: false, timeZone: "Europe/Rome" },
        { id: "private", sourceId: snapshots[1]?.id, title: "", start: "2027-01-04", allDay: true, busyOnly: true, timeZone: "Europe/Rome" },
        { id: "festa", sourceId: snapshots[2]?.id, title: "Festa del paese", start: "2027-01-04", allDay: true, timeZone: "Europe/Rome" },
      ].filter((event) => event.sourceId),
      syncedAt: "2027-01-02T10:15:00Z",
      total: 4,
      truncated: true,
      failures: snapshots[2] ? [{ sourceId: snapshots[2].id, error: "feed-unavailable" }] : [],
    } });
  }
  return response(route, { error: "not-found" }, 404);
});

const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
let ok = true;
const check = (condition, label) => {
  console.log(`${condition ? "PASS" : "FAIL"} · ${label}`);
  if (!condition) ok = false;
};

const waitDashboard = async (target) => {
  await target.waitForFunction(() => {
    const element = document.querySelector('[data-testid="cockpit-path-planner"]');
    if (!element) return false;
    const reactProps = Object.keys(element).find((key) => key.startsWith("__reactProps$"));
    return !!reactProps && typeof element[reactProps]?.onClick === "function";
  }, null, { timeout: 45_000 });
};

try {
  await page.goto(`${BASE_URL}/dev/dashboard-preview?plannerPlan=pro`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await waitDashboard(page);
  const launcher = page.getByTestId("cockpit-path-planner");
  await page.waitForFunction(() => document.querySelector('[data-testid="cockpit-path-planner"]')?.getAttribute("data-planner-paid-plan") === "pro");
  check(await launcher.getAttribute("data-planner-paid-plan") === "pro", "la fixture dev apre davvero il piano Pro");
  await launcher.click();
  await page.getByTestId("planner-studio").waitFor({ state: "visible" });
  await page.locator("#planner-start").fill("2027-01");

  const previewPage = page.getByTestId("planner-preview-page");
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-preview-status") === "ready", null, { timeout: 30_000 });
  await page.getByTestId("planner-preview-select").selectOption("month:2027-01");
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-rendered-page-id") === "month:2027-01", null, { timeout: 30_000 });
  const monthBeforeSync = await previewPage.locator("img").getAttribute("src");

  const panel = page.getByTestId("planner-calendar-sources");
  await panel.getByRole("button", { name: /Fonti calendario Pro|Pro calendar sources/ }).click();
  const popupPromise = page.waitForEvent("popup", { timeout: 10_000 });
  await panel.getByRole("button", { name: /Collega Google|Connect Google/ }).click();
  const popup = await popupPromise;
  connected = true;
  await page.locator("#planner-google-calendar").waitFor({ state: "visible", timeout: 10_000 });
  check(popup !== page && await page.getByTestId("planner-studio").isVisible(), "Google usa una finestra separata e il Planner resta aperto");
  await page.locator("#planner-google-calendar").selectOption("cal-team");
  await panel.getByRole("button", { name: /Aggiungi questo calendario|Add this calendar/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="planner-calendar-sources"] li').length >= 1);

  await page.locator("#planner-ics-name").fill("Partite importate");
  await page.getByTestId("planner-ics-file").setInputFiles({
    name: "partite.ics",
    mimeType: "text/calendar",
    buffer: Buffer.from("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:match-1\r\nDTSTART:20270104T194500Z\r\nSUMMARY:Partita\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"),
  });
  await page.locator("#planner-ics-privacy").getByRole("button", { name: /Solo occupato|Busy only/ }).click();
  await panel.getByRole("button", { name: /Aggiungi fonte ICS|Add ICS source/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="planner-calendar-sources"] li').length >= 2);

  await panel.getByRole("button", { name: /Indirizzo feed|Feed address/ }).click();
  await page.locator("#planner-ics-name").fill("Feste di paese");
  await page.getByTestId("planner-ics-feed").fill("https://calendar.example.test/feste.ics");
  await page.locator("#planner-ics-privacy").getByRole("button", { name: /Titoli|Titles/ }).click();
  await panel.getByRole("button", { name: /Aggiungi fonte ICS|Add ICS source/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="planner-calendar-sources"] li').length >= 3);
  check(createKinds.join(",") === "google,ics-upload,ics-feed", "Google, file ICS e feed ICS usano tre flussi distinti");

  await panel.getByRole("button", { name: /Sincronizza nel Planner|Sync into planner/ }).click();
  await page.getByTestId("planner-calendar-sync-warning").waitFor({ state: "visible" });
  check(/limite|limit/i.test(await page.getByTestId("planner-calendar-sync-warning").innerText()), "il taglio degli eventi viene dichiarato");
  check(/1 font/.test(await page.getByTestId("planner-calendar-sync-warning").innerText()), "il fallimento parziale di una fonte viene dichiarato");
  await page.waitForFunction((before) => {
    const preview = document.querySelector('[data-testid="planner-preview-page"]');
    return preview?.getAttribute("data-preview-status") === "ready" && preview.querySelector("img")?.getAttribute("src") !== before;
  }, monthBeforeSync, { timeout: 30_000 });
  check(await previewPage.getAttribute("data-page-kind") === "month", "gli eventi aggiornano l'anteprima mensile reale");

  await page.getByTestId("planner-document-save").click();
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.[0]?.document?.spec;
    return saved?.calendarSources?.length === 3 && saved?.calendarEvents?.length === 3;
  });
  check(await page.evaluate(() => {
    const spec = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.[0]?.document?.spec;
    const sourceJson = JSON.stringify(spec.calendarSources);
    return !/token|authorization|calendarRef|https:\/\//i.test(sourceJson)
      && spec.calendarEvents.some((event) => event.busyOnly && event.title === "");
  }), "il documento salva snapshot e privacy, mai credenziali o indirizzi privati");

  await page.getByTestId("planner-next").click();
  await page.getByTestId("planner-include-days").check();
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-page-count") === "456");
  for (const [pageId, kind] of [["week:2027-01-04", "week"], ["day:2027-01-04", "day"]]) {
    await page.getByTestId("planner-preview-select").selectOption(pageId);
    await page.waitForFunction((id) => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-rendered-page-id") === id, pageId, { timeout: 30_000 });
    check(await previewPage.getAttribute("data-page-kind") === kind, `gli eventi sono renderizzati nella pagina ${kind}`);
  }

  const accessibility = await new AxeBuilder({ page }).include('[data-testid="planner-studio"]').analyze();
  const blocking = accessibility.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  if (blocking.length) console.error(JSON.stringify(blocking, null, 2));
  check(blocking.length === 0, "il pannello calendario non introduce problemi gravi di accessibilita");

  // ── ⚠️ E LO STESSO AUDIT DI NOTTE (23/8) ────────────────────────────────
  // Fino al 23/8 axe guardava lo Studio solo alla luce: la regola
  // `color-contrast` non aveva mai visto la tavolozza scura, e non era scritto
  // da nessuna parte. La passata notturna sta in `e2e/planner-notte.mjs`
  // insieme ai suoi limiti dichiarati.
  const notte = await auditaPlannerDiNotte(browser, BASE_URL, {
    viewport: { width: 1440, height: 960 },
    percorso: "/dev/dashboard-preview?plannerPlan=pro",
  });
  if (!notte.arrivato) {
    check(false, `notte: TEMA NON APPLICATO — ${notte.motivi.join(" · ")}`);
  } else {
    check(notte.nodi > 0, `notte: axe ha guardato lo Studio (${notte.nodi} nodi)`);
    check(
      notte.bloccanti.length === 0,
      `notte: lo Studio non introduce problemi gravi di accessibilita${notte.bloccanti.length ? " -> " + notte.bloccanti.map((v) => `${v.id} (${v.nodes.length})`).join(", ") : ""}`,
    );
  }

  const mobile = await context.newPage();
  await mobile.setViewportSize({ width: 390, height: 844 });
  mobile.on("pageerror", (error) => errors.push(`mobile: ${String(error)}`));
  await mobile.goto(`${BASE_URL}/dev/dashboard-preview?plannerPlan=pro`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await waitDashboard(mobile);
  await mobile.getByTestId("cockpit-path-planner").click();
  const mobilePanel = mobile.getByTestId("planner-calendar-sources");
  await mobilePanel.getByRole("button", { name: /Fonti calendario Pro|Pro calendar sources/ }).click();
  await mobilePanel.getByRole("button", { name: /Sincronizza nel Planner|Sync into planner/ }).waitFor({ state: "visible" });
  const mobileFits = await mobile.getByTestId("planner-studio").evaluate((element) => element.scrollWidth <= element.clientWidth + 1);
  check(mobileFits, "le fonti calendario non creano scorrimento orizzontale su telefono");
  const touch = await mobilePanel.getByRole("button", { name: /Sincronizza nel Planner|Sync into planner/ }).boundingBox();
  check(Boolean(touch && touch.height >= 44), "il comando di sincronizzazione e comodo da toccare");
  await mobile.close();
  check(errors.length === 0, `nessun errore JavaScript (${errors.length})`);
} catch (error) {
  check(false, String(error).slice(0, 250));
} finally {
  await browser.close();
}

console.log(ok ? "\n✅ FONTI CALENDARIO PLANNER OK" : "\n❌ FONTI CALENDARIO PLANNER FALLITE");
process.exit(ok ? 0 : 1);
