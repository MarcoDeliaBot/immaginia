import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LE AGGIUNTE DEL 27/7 FANNO DAVVERO QUALCOSA (prova in browser).
//
// Nata da un controllo, non da una richiesta. Rileggendo la giornata è venuto
// fuori che di cinque funzioni consegnate **quattro non avevano nessuna prova
// che fossero raggiungibili e funzionanti**: solo le maschere pronte ce
// l'avevano.
//
// È esattamente la classe di difetto che sul timbro clone è costata TRE
// consegne. Ogni volta `tsc` era pulito, gli unitari verdi, il contratto dei
// plugin al completo — e lo strumento non si poteva usare. Nessuno di quei
// controlli guarda la sola cosa che conta: **che premendo un pulsante succeda
// qualcosa di visibile**.
//
// Qui si verificano tre cose per ciascuna aggiunta: che il pannello si apra,
// che il comando ci sia, e che **il foglio cambi**. Non che la funzione
// esista: che faccia.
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
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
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

const quantiOggetti = () =>
  pg.evaluate(() => window.__ed.canvas.getObjects().length);

try {
  await pg.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // ── ELEMENTI: statistiche e blocchi ──────────────────────────────────────
  await pg.locator('[data-testid="sidebar-shapes"]').click();
  const pannello = pg.locator('[data-testid="stats-section"]');
  await pannello.scrollIntoViewIfNeeded();
  check(await pannello.isVisible(), "il pannello Elementi contiene le statistiche");

  const primaStat = await quantiOggetti();
  await pg.locator('[data-testid="stat-ring"]').click();
  await pg.waitForTimeout(300);
  check(
    (await quantiOggetti()) === primaStat + 1,
    "«Anello» mette davvero una statistica sul foglio",
  );

  // Il valore scelto PRIMA deve finire nella forma: se il cursore non arrivasse
  // al disegno, la statistica nascerebbe sempre uguale e nessuno capirebbe
  // perche' il cursore non serve a niente.
  const testoAnello = await pg.evaluate(() => {
    const g = window.__ed.canvas.getObjects().at(-1);
    const testi = (g?.getObjects?.() ?? []).filter((o) => o.type === "textbox");
    return testi.map((o) => o.text).join(" ");
  });
  check(/\d+%/.test(testoAnello), `l'anello porta la percentuale scelta (${testoAnello})`);

  const primaBlocco = await quantiOggetti();
  await pg.locator('[data-testid="blocks-section"]').scrollIntoViewIfNeeded();
  await pg.locator('[data-testid="block-header"]').click();
  await pg.waitForTimeout(400);
  check(
    (await quantiOggetti()) === primaBlocco + 1,
    "«Intestazione» lascia cadere davvero un blocco nel foglio",
  );

  // «I miei blocchi»: si salva la selezione e si ritrova nell'elenco.
  await pg.evaluate(() => {
    const ultimo = window.__ed.canvas.getObjects().at(-1);
    window.__ed.canvas.setActiveObject(ultimo);
    window.__ed.canvas.requestRenderAll();
  });
  await pg.locator('[data-testid="block-save-name"]').fill("La mia intestazione");
  await pg.locator('[data-testid="block-save"]').click();
  await pg.waitForTimeout(250);
  check(
    (await pg.locator('[data-testid="my-blocks"] li').count()) === 1,
    "il blocco salvato compare fra «i miei blocchi»",
  );
  const primaRiuso = await quantiOggetti();
  await pg.locator('[data-testid="my-blocks"] li button').first().click();
  await pg.waitForTimeout(400);
  check(
    (await quantiOggetti()) === primaRiuso + 1,
    "e rimetterlo sul foglio funziona: e' il motivo per cui lo si salva",
  );

  // ── STILI: ricolorare tutto il disegno ───────────────────────────────────
  await pg.locator('[data-testid="palette-section"]').waitFor({ state: "attached" }).catch(() => {});
  const stili = pg.locator('[data-testid="sidebar-styles"]');
  if (await stili.count()) await stili.click();
  else await pg.evaluate(() => window.__setActiveTool?.("styles"));
  const sezione = pg.locator('[data-testid="palette-section"]');
  await sezione.scrollIntoViewIfNeeded();
  check(await sezione.isVisible(), "il pannello Stili contiene la ricolorazione");

  const primaColori = await pg.evaluate(() =>
    window.__ed.canvas.getObjects().map((o) => String(o.fill ?? "")).join("|"),
  );
  await pg.locator('[data-testid="palette-theme-notte"]').click();
  await pg.waitForTimeout(600);
  const dopoColori = await pg.evaluate(() =>
    window.__ed.canvas.getObjects().map((o) => String(o.fill ?? "")).join("|"),
  );
  check(
    dopoColori !== primaColori,
    "scegliere una tavolozza ricolora davvero il disegno",
  );
  check(
    (await pg.locator('[data-testid="palette-notice"]').count()) === 1,
    "e dice quanti cambi ha fatto, invece di lasciare il dubbio",
  );
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} aggiunte dell'editor: ${total - failures.length}/${total}`,
);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
