import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// SCORCIATOIE EDITOR — frecce (nudge 1px / Shift 10px), oggetto bloccato fermo,
// una raffica = un solo passo di undo, redo con Ctrl+Shift+Z.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};
const near = (a, b, eps = 0.02) => Math.abs(a - b) <= eps;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const newEditorPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const pg = await ctx.newPage();
  await pg.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: { id: "e2e", name: "T", email: "e@t.local" }, expires: "2027-01-01T00:00:00Z" }),
    }),
  );
  await pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
  );
  await pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg };
};

// tasto via evento su window (indipendente dal focus, come la scorciatoia reale)
const press = (pg, key, mods = {}) =>
  pg.evaluate(
    ({ key, mods }) => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key,
          shiftKey: !!mods.shift,
          ctrlKey: !!mods.ctrl,
          metaKey: !!mods.meta,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    { key, mods },
  );

const addImage = (pg) =>
  pg.evaluate(async () => {
    const mk = (c) => {
      const v = document.createElement("canvas");
      v.width = 40;
      v.height = 30;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, 40, 30);
      return v.toDataURL("image/png");
    };
    window.__ed.addImage(mk("#EF4444"));
    await new Promise((r) => setTimeout(r, 400));
  });
const activeLeftTop = (pg) =>
  pg.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    return { left: o.left, top: o.top };
  });
const imgLeft = (pg) =>
  pg.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "image")[0].left,
  );

// ── 1) Nudge 1px / 10px + oggetto bloccato ──────────────────────────────
{
  const { ctx, pg } = await newEditorPage();
  await addImage(pg);
  const p0 = await activeLeftTop(pg);
  await press(pg, "ArrowRight");
  await press(pg, "ArrowDown");
  const p1 = await activeLeftTop(pg);
  check(near(p1.left, p0.left + 1), "freccia destra sposta di 1px");
  check(near(p1.top, p0.top + 1), "freccia giù sposta di 1px");
  await press(pg, "ArrowRight", { shift: true });
  const p2 = await activeLeftTop(pg);
  check(near(p2.left, p1.left + 10), "Shift+freccia sposta di 10px");
  // le frecce con Ctrl NON spostano (sono altre scorciatoie)
  await press(pg, "ArrowLeft", { ctrl: true });
  const p3 = await activeLeftTop(pg);
  check(near(p3.left, p2.left), "Ctrl+freccia non sposta l'oggetto");
  // oggetto bloccato: fermo
  await pg.evaluate(() => {
    window.__ed.canvas.getActiveObject().locked = true;
  });
  await press(pg, "ArrowRight");
  const p4 = await activeLeftTop(pg);
  check(near(p4.left, p3.left), "oggetto bloccato: le frecce non lo spostano");
  await ctx.close();
}

// ── 2) Una raffica = un solo undo · redo con Ctrl+Shift+Z ────────────────
{
  const { ctx, pg } = await newEditorPage();
  await addImage(pg);
  const p0 = await imgLeft(pg);
  await press(pg, "ArrowRight");
  await press(pg, "ArrowRight");
  await press(pg, "ArrowRight");
  await pg.waitForTimeout(500); // lascia scattare il salvataggio unico (debounced)
  const moved = await imgLeft(pg);
  check(near(moved, p0 + 3), "raffica di 3 frecce = +3px");
  check(await pg.evaluate(() => window.__ed.canUndo()), "la raffica è annullabile");

  await press(pg, "z", { ctrl: true }); // Ctrl+Z
  await pg
    .waitForFunction((v) => Math.abs(window.__ed.canvas.getObjects().filter((o) => o.type === "image")[0].left - v) < 0.5, p0, { timeout: 8000 })
    .catch(() => {});
  check(near(await imgLeft(pg), p0, 0.5), "Ctrl+Z: un solo annulla riporta alla posizione iniziale");

  await press(pg, "z", { ctrl: true, shift: true }); // Ctrl+Shift+Z
  await pg
    .waitForFunction((v) => Math.abs(window.__ed.canvas.getObjects().filter((o) => o.type === "image")[0].left - v) < 0.5, p0 + 3, { timeout: 8000 })
    .catch(() => {});
  check(near(await imgLeft(pg), p0 + 3, 0.5), "Ctrl+Shift+Z: ripete lo spostamento");
  await ctx.close();
}

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Scorciatoie editor: ${total - failures.length}/${total} verifiche superate`);
