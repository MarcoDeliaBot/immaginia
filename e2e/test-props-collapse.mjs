import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// PANNELLO PROPRIETÀ (richiesta Marco 22/7): titoli di sezione più grandi e
// sezioni COMPRIMIBILI (Posizione&Dimensioni, Allineamento, Rotazione,
// Colore riempimento, Bordo).

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });
  await pg.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const r = new f.Rect({ left: 200, top: 200, width: 300, height: 200, fill: "#7C3AED" });
    c.add(r);
    c.setActiveObject(r);
    c.fire("selection:created", { selected: [r] });
    c.requestRenderAll();
  });

  await pg.waitForSelector('[data-testid="sec-posSize"]', { timeout: 8_000 });
  check(true, "il pannello proprietà mostra le sezioni comprimibili");

  // titolo più grande (15px)
  const fs = await pg.$eval('[data-testid="sec-posSize"] h4', (el) => parseFloat(getComputedStyle(el).fontSize));
  check(fs >= 15, `il titolo di sezione è più grande (${fs}px ≥ 15)`);

  // le sezioni chiave esistono
  for (const id of ["posSize", "align", "rotation", "fill", "border", "opacity"]) {
    check((await pg.locator(`[data-testid="sec-${id}"]`).count()) >= 1, `sezione comprimibile presente: ${id}`);
  }

  // collapse: cliccando il titolo Rotazione i campi si nascondono
  check((await pg.getAttribute('[data-testid="sec-rotation"]', "aria-expanded")) === "true", "Rotazione parte aperta");
  await pg.locator('[data-testid="sec-rotation"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="sec-rotation"]')?.getAttribute("aria-expanded") === "false",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "cliccando il titolo la sezione si comprime");
  await pg.locator('[data-testid="sec-rotation"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="sec-rotation"]')?.getAttribute("aria-expanded") === "true",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "ri-cliccando si riespande");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} props-collapse: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
