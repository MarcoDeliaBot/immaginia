import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// PENNA BÉZIER (A4) — la prova che lo strumento FA qualcosa.
//
// La roadmap la chiamava «l'unica cosa per cui un utente deve uscire da
// Immaginia». Una funzione del genere consegnata a metà è peggio di una non
// consegnata: chi ci prova una volta e trova un pulsante che non risponde non
// ci riprova.
//
// Qui non si conta se i pulsanti esistono. Si CLICCA sul foglio come farebbe una
// persona, e si guarda se sul foglio compare davvero un tracciato con la forma
// che è stata disegnata.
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

/** Clic sul foglio in coordinate del DOCUMENTO, non dello schermo. */
const cliccaSulFoglio = async (x, y) => {
  const punto = await pg.evaluate(
    ([px, py]) => {
      const canvas = window.__ed.canvas;
      const vt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
      const zoom = canvas.getZoom() || 1;
      const el = canvas.upperCanvasEl ?? canvas.lowerCanvasEl;
      const r = el.getBoundingClientRect();
      return { x: r.left + px * zoom + vt[4], y: r.top + py * zoom + vt[5] };
    },
    [x, y],
  );
  await pg.mouse.click(punto.x, punto.y);
  await pg.waitForTimeout(80);
};

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // ── 1 · lo strumento dev'essere RAGGIUNGIBILE ──
  // La bacchetta magica era perfetta e irraggiungibile: e' costato una consegna.
  const pulsante = pg.locator('[data-testid="sidebar-pen"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 });
  await pulsante.click();
  await pg.locator('[data-testid="pen-sidebar"]').waitFor({ state: "visible", timeout: 10_000 });
  check(true, "il pulsante nella barra apre il pannello della penna");

  const oggettiPrima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);

  // ── 2 · tre clic = tre punti ──
  await cliccaSulFoglio(120, 120);
  await cliccaSulFoglio(320, 140);
  await cliccaSulFoglio(300, 320);
  const stato = await pg.evaluate(() => window.__ed.penState());
  check(stato.punti === 3, `tre clic sul foglio posano tre punti (${stato.punti})`);
  check(stato.attiva, "la penna e' in modalita' disegno");

  // ── 3 · il tracciato non e' ancora un oggetto ──
  const durante = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  check(
    durante === oggettiPrima,
    `mentre si disegna il foglio non cambia (${durante} vs ${oggettiPrima})`,
  );

  // ── 4 · togliere l'ultimo punto lo toglie davvero ──
  await pg.locator('[data-testid="pen-undo"]').click();
  await pg.waitForTimeout(150);
  const tolto = await pg.evaluate(() => window.__ed.penState().punti);
  check(tolto === 2, `«togli l'ultimo» toglie un punto (${tolto})`);
  await cliccaSulFoglio(300, 320);

  // ── 5 · chiudere tornando sul primo punto ──
  await cliccaSulFoglio(120, 120);
  const chiuso = await pg.evaluate(() => window.__ed.penState());
  check(chiuso.chiuso, "cliccando il primo punto la forma si chiude");
  check(chiuso.confermabile, "una forma chiusa di tre punti si puo' creare");

  // ── 6 · LA VERIFICA CHE CONTA: sul foglio compare il tracciato ──
  await pg.locator('[data-testid="pen-commit"]').click();
  await pg.waitForTimeout(400);

  const creato = await pg.evaluate(() => {
    const oggetti = window.__ed.canvas.getObjects();
    const path = [...oggetti].reverse().find((o) => o.type === "path");
    if (!path) return { trovato: false, totale: oggetti.length };
    const box = path.getBoundingRect(true, true);
    return {
      trovato: true,
      totale: oggetti.length,
      chiuso: String(path.path?.flat().join(" ") ?? "").includes("z") ||
        String(path.path?.[path.path.length - 1]?.[0] ?? "").toLowerCase() === "z",
      larghezza: Math.round(box.width),
      altezza: Math.round(box.height),
      attivo: window.__ed.canvas.getActiveObject() === path,
      hasId: Boolean(path.objectId ?? path.id),
    };
  });
  check(creato.trovato, "sul foglio compare un tracciato vero");
  check(
    creato.totale === oggettiPrima + 1,
    `ne compare UNO, non due (${creato.totale} vs ${oggettiPrima + 1})`,
  );
  check(creato.chiuso === true, "il tracciato creato e' chiuso, come era stato disegnato");
  check(
    creato.larghezza > 100 && creato.altezza > 100,
    `ha le misure del disegno, non zero (${creato.larghezza}x${creato.altezza})`,
  );
  check(creato.attivo, "il tracciato nasce selezionato: si puo' subito spostare o colorare");
  check(creato.hasId, "il tracciato ha un id, quindi il pannello Livelli lo vede");

  // ── 7 · dopo aver creato si puo' ricominciare, senza riaprire il pannello ──
  const dopoCreazione = await pg.evaluate(() => window.__ed.penState());
  check(
    dopoCreazione.attiva && dopoCreazione.punti === 0,
    "creata la forma, la penna e' pronta per la successiva",
  );

  // ── 8 · IL GESTO CHE FA LA DIFFERENZA: clic e trascina fa una CURVA ──
  // Senza questo, la penna disegna solo poligoni — cioe' fa quello che le forme
  // facevano gia', e la ragione per cui esiste sparisce.
  const posizione = async (x, y) => {
    return pg.evaluate(
      ([px, py]) => {
        const canvas = window.__ed.canvas;
        const vt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
        const zoom = canvas.getZoom() || 1;
        const el = canvas.upperCanvasEl ?? canvas.lowerCanvasEl;
        const r = el.getBoundingClientRect();
        return { x: r.left + px * zoom + vt[4], y: r.top + py * zoom + vt[5] };
      },
      [x, y],
    );
  };
  const a = await posizione(150, 400);
  const b = await posizione(230, 340); // il trascinamento che apre le maniglie
  await pg.mouse.move(a.x, a.y);
  await pg.mouse.down();
  await pg.mouse.move(b.x, b.y, { steps: 8 });
  await pg.mouse.up();
  await pg.waitForTimeout(150);
  await cliccaSulFoglio(400, 400);

  const conCurva = await pg.evaluate(() => window.__ed.penState());
  check(conCurva.punti === 2, `il trascinamento posa UN punto, non due (${conCurva.punti})`);
  await pg.locator('[data-testid="pen-commit"]').click();
  await pg.waitForTimeout(300);

  const curva = await pg.evaluate(() => {
    const path = [...window.__ed.canvas.getObjects()].reverse().find((o) => o.type === "path");
    const comandi = (path?.path ?? []).map((c) => String(c[0]).toUpperCase());
    return { comandi, totale: window.__ed.canvas.getObjects().length };
  });
  check(
    curva.comandi.includes("C"),
    `trascinando si ottiene una CURVA, non una spezzata (${curva.comandi.join("")})`,
  );

  // ── 9 · uscendo dallo strumento il foglio resta com'era ──
  await pg.evaluate(() => window.__ed.penEnd());
  await pg.waitForTimeout(200);
  const uscita = await pg.evaluate(() => ({
    oggetti: window.__ed.canvas.getObjects().length,
    selezione: window.__ed.canvas.selection,
    attiva: window.__ed.penState().attiva,
  }));
  check(!uscita.attiva, "uscendo la penna si spegne");
  check(
    uscita.oggetti === oggettiPrima + 2,
    `uscendo non si perde ne' si duplica niente (${uscita.oggetti})`,
  );
  check(
    uscita.selezione === true,
    "uscendo la selezione torna accesa: lo strumento non lascia il foglio bloccato",
  );
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(`\n${failures.length ? "✗" : "✓"} penna Bezier: ${total - failures.length}/${total}`);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
