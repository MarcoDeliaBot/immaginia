// Diagrammi con connettori (25/7): forme di flusso e legami che restano
// attaccati alle caselle. La geometria ha i test unitari
// (tests/connectors.test.ts): qui si verifica sul canvas VERO che il
// connettore segua le forme quando si spostano.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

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
// La lingua va fissata: su una macchina con browser inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallisce senza che ci sia
// alcun difetto. È il motivo per cui anche test-mobile-recovery lo fa.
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
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);

// Stato del canvas letto dalla pagina: fabric è esposto sull'editor di prova.
const canvasState = () =>
  pg.evaluate(() => {
    const canvas = window.__ed?.canvas;
    if (!canvas) return null;
    const objects = canvas.getObjects();
    return {
      total: objects.length,
      connectors: objects.filter((o) => !!o.connector).length,
      diagrams: objects.filter((o) => o.name === "diagram").length,
      paths: objects.filter((o) => !!o.connector).map((o) => o.path?.length ?? 0),
      // Il TRACCIATO, non il riquadro: per un connettore a gomito che scende,
      // l'angolo in alto a sinistra resta dov'è anche quando la linea cambia
      // completamente. Guardare il riquadro direbbe "non è successo niente".
      linePath: (() => {
        const line = objects.find((o) => o.connector?.kind === "line");
        return line ? JSON.stringify(line.path) : null;
      })(),
    };
  });

try {
  await pg.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await pg.waitForSelector('[data-testid="sidebar-diagram"]', { timeout: 30_000 });
  check(true, "lo strumento Diagramma è nella barra");

  await pg.click('[data-testid="sidebar-diagram"]');
  await pg.waitForSelector('[data-testid="diagram-shapes"]', { timeout: 10_000 });
  const shapes = await pg.locator('[data-testid="diagram-shapes"] button').count();
  check(shapes >= 4, `il pannello propone le forme del flusso (${shapes})`);

  // ── 1. Collegare senza selezione: lo dice, non fa finta ──
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForSelector('[data-testid="diagram-message"]', { timeout: 8_000 });
  check(
    (await pg.textContent('[data-testid="diagram-message"]')).includes("due"),
    "senza due forme selezionate spiega che cosa manca",
  );

  // ── 2. Due forme + collegamento ──
  await pg.click('[data-testid="diagram-shape-inizio"]');
  await pg.click('[data-testid="diagram-shape-decisione"]');
  let state = await canvasState();
  check(state?.diagrams === 2, `le due forme sono sul foglio (${state?.diagrams})`);

  // Le sposto in due punti diversi e le seleziono entrambe
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const shapes = canvas.getObjects().filter((o) => o.name === "diagram");
    shapes[0].set({ left: 120, top: 160 });
    shapes[1].set({ left: 620, top: 160 });
    shapes.forEach((o) => o.setCoords());
    canvas.discardActiveObject();
    const sel = new window.__fabric.ActiveSelection(shapes, { canvas });
    canvas.setActiveObject(sel);
    canvas.requestRenderAll();
  });
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => !!o.connector),
    { timeout: 10_000 },
  );
  state = await canvasState();
  check(state.connectors === 2, `il connettore è linea + punta (${state.connectors})`);
  check(
    (await pg.textContent('[data-testid="diagram-message"]')).includes("segue"),
    "conferma che la linea ora segue le forme",
  );

  // ── 3. IL PUNTO DI TUTTO: sposto una casella, la linea la segue ──
  const before = (await canvasState()).linePath;
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const shape = canvas.getObjects().filter((o) => o.name === "diagram")[1];
    shape.set({ left: 620, top: 560 });
    shape.setCoords();
    canvas.fire("object:modified", { target: shape });
    canvas.requestRenderAll();
  });
  await pg.waitForFunction(
    (prev) => {
      const line = window.__ed.canvas
        .getObjects()
        .find((o) => o.connector?.kind === "line");
      return line ? JSON.stringify(line.path) !== prev : false;
    },
    before,
    { timeout: 10_000 },
  );
  check(true, "spostando una casella il connettore si ridisegna da solo");

  // ── 4. Il connettore non si trascina: si staccherebbe ──
  const locked = await pg.evaluate(() => {
    const line = window.__ed.canvas
      .getObjects()
      .find((o) => o.connector?.kind === "line");
    return line.lockMovementX === true && line.lockMovementY === true;
  });
  check(locked, "il connettore non si può trascinare via dalle caselle");

  // ── 5. Se una casella sparisce, la freccia appesa al vuoto sparisce con lei ──
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const shape = canvas.getObjects().filter((o) => o.name === "diagram")[1];
    canvas.remove(shape);
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().every((o) => !o.connector),
    { timeout: 10_000 },
  );
  check(true, "tolta una casella, il connettore orfano viene rimosso");

  // ── 5b. Il legame vive sull'oggetto, non solo sul disegno ──
  // Che finisca anche nel progetto salvato è garantito dal contratto
  // (JSON_KEYS contiene "connector", verificato in test-editor-plugin-contract).
  await pg.evaluate(() => {
    const ed = window.__ed;
    const canvas = ed.canvas;
    ed.addDiagramShape("processo");
    ed.addDiagramShape("processo");
    const shapes = canvas.getObjects().filter((o) => o.name === "diagram");
    const a = shapes[shapes.length - 2];
    const b = shapes[shapes.length - 1];
    a.set({ left: 100, top: 100 });
    b.set({ left: 600, top: 100 });
    [a, b].forEach((o) => o.setCoords());
    canvas.discardActiveObject();
    canvas.setActiveObject(new window.__fabric.ActiveSelection([a, b], { canvas }));
  });
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => !!o.connector),
    { timeout: 10_000 },
  );
  check(
    await pg.evaluate(() =>
      JSON.stringify(window.__ed.canvas.toJSON(["connector"])).includes('"connector"'),
    ),
    "il legame viaggia con l'oggetto quando il progetto viene serializzato",
  );

  // ── 6. Stili del connettore ──
  for (const style of ["diritto", "spezzato", "curvo"]) {
    check(
      (await pg.locator(`[data-testid="diagram-style-${style}"]`).count()) === 1,
      `lo stile «${style}» è disponibile`,
    );
  }
  await pg.click('[data-testid="diagram-style-curvo"]');
  check(
    (await pg.getAttribute('[data-testid="diagram-style-curvo"]', "aria-pressed")) === "true",
    "lo stile scelto resta evidenziato",
  );

  // ── 6b. Strumenti pro: allineamento e spazi uguali ──
  // In un diagramma le caselle storte si leggono come un errore, non come uno
  // stile: qui si verifica che l'allineamento agisca davvero sul foglio.
  const aligned = await pg.evaluate(async () => {
    const ed = window.__ed;
    const canvas = ed.canvas;
    const shapes = canvas.getObjects().filter((o) => o.name === "diagram").slice(-2);
    if (shapes.length < 2) return null;
    shapes[0].set({ left: 120, top: 700 });
    shapes[1].set({ left: 480, top: 760 });
    shapes.forEach((o) => o.setCoords());
    canvas.discardActiveObject();
    canvas.setActiveObject(new window.__fabric.ActiveSelection(shapes, { canvas }));
    canvas.requestRenderAll();
    return { before: shapes.map((o) => Math.round(o.getBoundingRect(true, true).top)) };
  });
  if (aligned) {
    await pg.click('[data-testid="diagram-align-top"]');
    const tops = await pg.evaluate(() =>
      window.__ed.canvas
        .getObjects()
        .filter((o) => o.name === "diagram")
        .slice(-2)
        .map((o) => Math.round(o.getBoundingRect(true, true).top)),
    );
    check(
      aligned.before[0] !== aligned.before[1] && tops[0] === tops[1],
      `«In alto» allinea davvero le caselle (${aligned.before.join("/")} → ${tops.join("/")})`,
    );
  }
  check(
    (await pg.locator('[data-testid="diagram-space-h"]').count()) === 1 &&
      (await pg.locator('[data-testid="diagram-space-v"]').count()) === 1,
    "gli spazi uguali sono disponibili nei due versi",
  );

  // ── 7. Testi leggibili ──
  const smallest = await pg.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="diagram-sidebar"] button, [data-testid="diagram-sidebar"] p, [data-testid="diagram-sidebar"] span, [data-testid="diagram-sidebar"] h3'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo nel pannello (minimo ${smallest}px)`);
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
