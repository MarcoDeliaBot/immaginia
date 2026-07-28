import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const failures = [];
const check = (condition, message) => {
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

// La demo monta anche il menu account. In CI non ci sono credenziali reali:
// una sessione completa evita che quel componente interferisca col test canvas.
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e-user", name: "Test Editor", email: "editor@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

await page.goto(`${BASE_URL}/demo`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
try {
  await page.waitForFunction(() => Boolean(window.__ed), undefined, {
    timeout: 45_000,
  });
} catch (error) {
  console.error("Editor non inizializzato:", (await page.locator("body").innerText()).slice(0, 500));
  throw error;
}

const addAndRecolor = async (style, color) => {
  await page.evaluate((lineStyle) => window.__ed.addStyledLine(lineStyle), style);
  // La selezione Fabric aggiorna selectedObjects attraverso React: riproduce
  // il tempo reale tra il clic dell'utente sull'elemento e quello sul colore.
  await page.waitForTimeout(100);
  await page.evaluate((nextColor) => window.__ed.changeFillColor(nextColor), color);
  await page.waitForTimeout(100);

  return page.evaluate(
    () => {
      const group = window.__ed.canvas.getActiveObject();
      return {
        name: group?.name,
        picker: window.__ed.getActiveFillColor(),
        children: group?._objects?.map((child) => ({
          type: child.type,
          fill: child.fill,
          stroke: child.stroke,
          strokeWidth: child.strokeWidth,
        })) ?? [],
      };
    },
  );
};

console.log("Styled line: doppia freccia");
const arrow = await addAndRecolor("arrow-arrow", "#F97316");
check(arrow.name === "styled-line", "l'oggetto resta una linea composta");
check(
  arrow.children.every((child) => child.stroke === "#F97316"),
  "tratto e due punte diventano arancioni",
);
check(arrow.picker === "#F97316", "il picker mostra il nuovo colore");

console.log("Styled line: marcatori pieni");
const solid = await addAndRecolor("circle-solid", "#22C55E");
check(
  solid.children.every((child) =>
    child.stroke ? child.stroke === "#22C55E" : child.fill === "#22C55E",
  ),
  "tratto e marcatori pieni diventano verdi",
);

console.log("Styled line: marcatori outline");
const outline = await addAndRecolor("circle-outline", "#2563EB");
const outlinedMarkers = outline.children.filter(
  (child) => child.strokeWidth > 0 && child.fill === "#ffffff",
);
check(
  outline.children.filter((child) => child.stroke).every((child) => child.stroke === "#2563EB"),
  "tutti i contorni diventano blu",
);
check(outlinedMarkers.length === 2, "l'interno dei marcatori outline resta bianco");

await page.evaluate(() => window.__ed.changeStrokeColor("#A855F7"));
await page.waitForTimeout(100);
const strokePicker = await page.evaluate(() => {
  const group = window.__ed.canvas.getActiveObject();
  return group?._objects
    ?.filter((child) => child.stroke)
    .every((child) => child.stroke === "#A855F7");
});
check(strokePicker === true, "anche il pannello Bordo ricolora l'intera linea");

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}

console.log("Styled line color: 7/7 verifiche superate");
