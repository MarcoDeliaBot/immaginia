// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
import { chromium } from "playwright";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

// Regressione della clipboard persistente: due editor distinti, nella stessa
// origine ma in schede diverse, simulano due progetti. La seconda istanza non
// possiede il ref React della prima e deve quindi reidratare da localStorage.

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
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });

await context.addInitScript(() => {
  localStorage.setItem("immaginia.onboarding.v1", "1");
});

const newEditor = async (label) => {
  const page = await context.newPage();
  await page.route("**/api/auth/session**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: `Clipboard ${label}`, email: "clipboard@test.local" },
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
  const registroEditor = await apriEditorReale(page, { id: `clip-${label}` });
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await page.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });
  return page;
};

try {
  const source = await newEditor("source");
  const sourceState = await source.evaluate(async () => {
    const rect = new window.__fabric.Rect({
      left: 170,
      top: 210,
      width: 180,
      height: 120,
      rx: 18,
      ry: 18,
      fill: "#f97316",
    });
    rect.set({
      name: "clipboard-audit-shape",
      objectId: "clipboard-audit-source",
      altText: "Elemento copiato tra progetti",
      linkData: { url: "https://www.immaginia.com/roadmap", target: "_blank" },
      shapeRoundPct: 25,
    });
    window.__ed.canvas.add(rect);
    window.__ed.canvas.setActiveObject(rect);
    window.__ed.canvas.requestRenderAll();
    window.__ed.onCopy();

    for (let attempt = 0; attempt < 50; attempt += 1) {
      const raw = localStorage.getItem("__immaginia_clipboard_v1");
      if (raw) return { raw, sourceCount: window.__ed.canvas.getObjects().length };
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return { raw: null, sourceCount: window.__ed.canvas.getObjects().length };
  });

  const stored = sourceState.raw ? JSON.parse(sourceState.raw) : null;
  check(stored?.v === 1, "la copia crea una clipboard locale versionata");
  check(
    stored?.data?.altText === "Elemento copiato tra progetti" &&
      stored?.data?.linkData?.url === "https://www.immaginia.com/roadmap",
    "la serializzazione conserva i metadati custom dell’elemento",
  );

  const target = await newEditor("target");
  const before = await target.evaluate(() => window.__ed.canvas.getObjects().length);
  await target.evaluate(() => window.__ed.onPaste());
  await target.waitForFunction(
    (count) => window.__ed.canvas.getObjects().length === count + 1,
    before,
    { timeout: 10_000 },
  );

  const pasted = await target.evaluate(() => {
    const object = window.__ed.canvas
      .getObjects()
      .find((candidate) => candidate.name === "clipboard-audit-shape");
    return object
      ? {
          type: object.type,
          fill: object.fill,
          left: object.left,
          top: object.top,
          altText: object.altText,
          linkData: object.linkData,
          shapeRoundPct: object.shapeRoundPct,
        }
      : null;
  });

  check(pasted?.type === "rect" && pasted?.fill === "#f97316", "il secondo progetto reidrata forma e colore");
  check(
    pasted?.altText === "Elemento copiato tra progetti" &&
      pasted?.linkData?.url === "https://www.immaginia.com/roadmap" &&
      pasted?.shapeRoundPct === 25,
    "il secondo progetto conserva accessibilità, link e proprietà custom",
  );
  check(
    pasted?.left === 180 && pasted?.top === 220,
    "l’elemento incollato riceve l’offset previsto di 10 px",
  );

  await target.evaluate(() => window.__ed.onPaste());
  await target.waitForFunction(
    (count) => window.__ed.canvas.getObjects().length === count + 2,
    before,
    { timeout: 10_000 },
  );
  const positions = await target.evaluate(() =>
    window.__ed.canvas
      .getObjects()
      .filter((candidate) => candidate.name === "clipboard-audit-shape")
      .map((candidate) => [candidate.left, candidate.top]),
  );
  check(
    positions.some(([left, top]) => left === 190 && top === 230),
    "gli incolli successivi avanzano senza sovrapporsi esattamente",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await context.close();
await browser.close();

console.log(
  `\n${failures.length ? "✗" : "✓"} clipboard cross-project: ${total - failures.length}/${total}`,
);
process.exit(failures.length ? 1 : 0);
