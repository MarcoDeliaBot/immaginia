// ─────────────────────────────────────────────────────────────────────────────
// CTRL+K CHE ESEGUE (voce 1b).
//
// La differenza fra questa tavolozza e una ricerca è tutta qui: una ricerca
// dice DOVE si trova il comando, questa lo FA. Quindi la prova non si accontenta
// che la finestra si apra e che il comando compaia nell'elenco — verifica che
// dopo Invio il disegno sia CAMBIATO.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

const conta = () => pg.evaluate(() => window.__ed.canvas.getObjects().length);
const attivo = () =>
  pg.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    return o ? { flipX: !!o.flipX, tipo: o.type } : null;
  });

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const r = new window.__fabric.Rect({
      left: 100,
      top: 100,
      width: 200,
      height: 120,
      fill: "#3b82f6",
    });
    c.add(r);
    c.setActiveObject(r);
    c.fire("selection:created", { selected: [r] });
    c.requestRenderAll();
  });
  const oggettiPrima = await conta();

  // ── 1. SI APRE COL TASTO, NON SOLO COL MOUSE ──
  await pg.keyboard.press("Control+k");
  const apparsa = await pg
    .waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 })
    .then(() => true)
    .catch(() => false);
  check(apparsa, "Ctrl+K apre la tavolozza dei comandi");

  // ── 2. IL CAMPO HA IL FUOCO: chi preme Ctrl+K sta già scrivendo ──
  const fuoco = await pg.evaluate(
    () => document.activeElement?.getAttribute("data-testid") === "command-palette-input",
  );
  check(fuoco, "il fuoco è già nel campo: si scrive senza cliccare");

  // ── 3. LA RICERCA FILTRA ──
  // Il totale si CONTA, non si scrive a mano: era `const totale = 13`, e il
  // giorno che ne e' arrivato un quattordicesimo (il «correggi» della voce 1)
  // il messaggio avrebbe detto «su 13» restando verde. Un numero scritto a
  // mano in una prova invecchia in silenzio.
  const totale = await pg.locator('[data-testid="command-palette-item"]').count();
  await pg.keyboard.type("dup");
  await pg.waitForTimeout(200);
  const rimasti = await pg.locator('[data-testid="command-palette-item"]').count();
  check(
    totale > 1 && rimasti > 0 && rimasti < totale,
    `scrivendo si filtra (${rimasti} comandi su ${totale})`,
  );

  // ── 4. INVIO ESEGUE DAVVERO ──
  await pg.keyboard.press("Enter");
  await pg.waitForTimeout(500);
  const oggettiDopo = await conta();
  check(
    oggettiDopo === oggettiPrima + 1,
    `«Duplica» ha DUPLICATO: ${oggettiPrima} → ${oggettiDopo} oggetti`,
  );
  const chiusa = await pg.locator('[data-testid="command-palette"]').count();
  check(chiusa === 0, "e la tavolozza si chiude da sola dopo il comando");

  // ── 5. UN SECONDO COMANDO, DI TIPO DIVERSO (non solo «aggiunge») ──
  await pg.keyboard.press("Control+k");
  await pg.waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 });
  await pg.locator('[data-testid="command-palette-item"][data-command="flip-h"]').click();
  await pg.waitForTimeout(400);
  const dopoFlip = await attivo();
  check(dopoFlip?.flipX === true, `e «Specchia» specchia (flipX=${dopoFlip?.flipX})`);

  // ── 6. ESC CHIUDE SENZA ESEGUIRE NIENTE ──
  await pg.keyboard.press("Control+k");
  await pg.waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 });
  const primaDiEsc = await conta();
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(300);
  const dopoEsc = await pg.locator('[data-testid="command-palette"]').count();
  check(dopoEsc === 0 && (await conta()) === primaDiEsc, "Esc chiude senza fare niente");

  // ── 7. «ESPORTA» IN PALETTE APRE IL PANNELLO DELLE OPZIONI (7/9, Marco) ──
  await pg.keyboard.press("Control+k");
  await pg.waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 });
  const voceEsporta = pg.locator('[data-testid="command-palette-item"][data-command="scarica-pannello"]');
  await voceEsporta.waitFor({ timeout: 8_000 });
  await voceEsporta.click();
  const pannelloAperto = await pg
    .waitForSelector('[data-testid="pannello-scarica"]', { timeout: 8_000 })
    .then(() => true)
    .catch(() => false);
  check(pannelloAperto, "«Esporta» in palette apre il pannello delle opzioni");

  check(errori.length === 0, `nessun errore JS (${errori.length})`);
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ CTRL+K OK");
process.exit(fallite.length ? 1 : 0);
