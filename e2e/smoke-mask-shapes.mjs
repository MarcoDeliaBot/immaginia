import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// MASCHERE PRONTE (voce C1) — la prova che lo strumento FA qualcosa.
//
// La lezione del timbro clone, pagata tre volte: `tsc` pulito, unitari verdi e
// contratto dei plugin al completo non dicono niente su quello che conta —
// **che premendo un pulsante succeda qualcosa di visibile**.
//
// Qui si applica una sagoma del catalogo e si verifica che il livello abbia
// davvero preso quella forma: non che il pulsante esista, non che la funzione
// torni `ok`, ma che il ritaglio sia sull'oggetto e abbia le misure giuste.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const pg = await ctx.newPage();

await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "T", email: "e@t.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);

try {
  await pg.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  await pg.evaluate(() => {
    const el = document.createElement("canvas");
    el.width = 400;
    el.height = 300;
    const c = el.getContext("2d");
    c.fillStyle = "#1d4ed8";
    c.fillRect(0, 0, 400, 300);
    window.__ed.addImage(el.toDataURL("image/png"));
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    undefined,
    { timeout: 20_000 },
  );
  await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    window.__ed.canvas.setActiveObject(img);
    window.__ed.canvas.requestRenderAll();
  });

  // Il pannello si apre dalla barra. Se il pulsante non c'e', lo strumento e'
  // irraggiungibile — il difetto della bacchetta, che e' costato una consegna.
  const pulsante = pg.locator('[data-testid="toolbar-mask"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 });
  await pulsante.click();
  await pg.locator('[data-testid="mask-sidebar"]').waitFor({ state: "visible", timeout: 10_000 });
  check(true, "il pulsante nella barra apre il pannello delle maschere");

  const griglia = pg.locator('[data-testid="mask-shapes"] button');
  const quante = await griglia.count();
  check(quante >= 10, `il catalogo mostra le sagome (${quante} pulsanti)`);

  const prima = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { clip: Boolean(img.clipPath), stato: window.__ed.getMaskState() };
  });
  check(!prima.clip && prima.stato === "senza", "si parte da un livello senza maschera");

  // ── LA VERIFICA CHE CONTA ──
  await pg.locator('[data-testid="mask-shape-heart"]').click();
  await pg.waitForTimeout(300);

  const dopo = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    const clip = img?.clipPath;
    const box = img?.getBoundingRect(true, true);
    return {
      clip: Boolean(clip),
      tipo: clip?.type,
      assoluto: clip?.absolutePositioned === true,
      // La sagoma non deve essere deformata: una sola scala sui due assi.
      uniforme: clip ? Math.abs((clip.scaleX ?? 1) - (clip.scaleY ?? 1)) < 1e-6 : false,
      dentro:
        clip && box
          ? clip.left >= box.left - 1 && clip.top >= box.top - 1
          : false,
      stato: window.__ed.getMaskState(),
      oggetti: window.__ed.canvas.getObjects().length,
    };
  });

  check(dopo.clip && dopo.tipo === "path", "il livello ha preso davvero la sagoma");
  check(dopo.stato === "mascherato", "il pannello lo dice: il livello e' mascherato");
  check(dopo.assoluto, "la sagoma e' ancorata al foglio, o alla riapertura si sposterebbe");
  check(dopo.uniforme, "la sagoma NON e' stirata: un cuore stirato non e' un cuore");
  check(dopo.dentro, "la sagoma sta dentro il livello, non sborda");
  check(dopo.oggetti === 2, `la sagoma non resta anche sul foglio (${dopo.oggetti} oggetti)`);

  // Togliendola, il livello torna intero: e' la promessa delle maschere.
  await pg.locator('[data-testid="mask-remove"]').click();
  await pg.waitForTimeout(250);
  const tolta = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { clip: Boolean(img?.clipPath), stato: window.__ed.getMaskState() };
  });
  check(!tolta.clip && tolta.stato === "senza", "togliendo la maschera il livello torna intero");
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} maschere pronte: ${total - failures.length}/${total}`,
);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
