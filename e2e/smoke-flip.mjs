// ─────────────────────────────────────────────────────────────────────────────
// SPECCHIA (voce 2e — segnalazione di Marco: «specchia non funziona»).
//
// La prova passa dai PULSANTI, non dall'API. `editor.flipHorizontal()` chiamata
// a mano funzionava gia' — quindi una prova fatta cosi' avrebbe scritto «tutto
// bene» mentre l'utente continuava a vedere il difetto. Qui si apre la barra
// flottante, si apre il menu «Specchia» e si clicca, come farebbe una persona.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || process.env.E2E_BASE_URL || `${BASE_URL}`;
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

const stato = () =>
  pg.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    return o ? { flipX: !!o.flipX, flipY: !!o.flipY, tipo: o.type } : null;
  });

try {
  await pg.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // UN'IMMAGINE, non un testo: per i testi lo specchio e' escluso di proposito
  // (`!isText` nella barra), perche' un testo rovesciato non si legge. Il caso
  // di Marco e' la foto — provare su un testo direbbe «manca il pulsante» e
  // sarebbe una diagnosi sbagliata su un difetto inventato.
  await pg.evaluate(
    () =>
      new Promise((risolvi) => {
        const c = window.__ed.canvas;
        const f = window.__fabric;
        // 2x1 px, meta' rossa e meta' blu: asimmetrica, quindi lo specchio si
        // vedrebbe a occhio oltre che nella proprieta'.
        const png =
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAFklEQVQIW2P8z8DwnwEJMDIwMDAgCwEAJAoDAcqQqPYAAAAASUVORK5CYII=";
        f.Image.fromURL(png, (img) => {
          img.set({ left: 120, top: 140, scaleX: 120, scaleY: 120 });
          c.add(img);
          c.setActiveObject(img);
          c.fire("selection:created", { selected: [img] });
          c.requestRenderAll();
          risolvi(true);
        });
      }),
  );

  await pg.waitForSelector('[data-testid="floating-toolbar"]', { timeout: 10_000 });
  const prima = await stato();
  check(prima !== null && prima.flipX === false, `si parte non specchiato (${prima?.tipo})`);

  await pg.locator('[data-testid="ft-flip"]').click();
  await pg.waitForSelector('[data-testid="ft-flip-h"]', { timeout: 8_000 });

  // ── IL CONTROLLO CHE MANCAVA, ED E' QUELLO CHE CONTA (29/7) ──
  // La versione precedente di questa prova cliccava e basta, ed era VERDE
  // mentre il menu era invisibile: la barra aveva `overflow-x-auto`, che
  // ritaglia i discendenti, e il menu finiva tagliato via. Playwright ci
  // arrivava lo stesso perche' SCORRE il contenitore per raggiungere
  // l'elemento — cosa che un dito su uno schermo non puo' fare.
  // Quindi qui non si clicca: si chiede al browser CHI C'E' in quel punto.
  const raggiungibile = await pg.evaluate(() => {
    const v = document.querySelector('[data-testid="ft-flip-h"]');
    if (!v) return "assente";
    const r = v.getBoundingClientRect();
    const sopra = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!sopra) return "fuori dallo schermo";
    return sopra.closest('[data-testid="ft-flip-h"]') ? "ok" : "coperto da " + sopra.tagName;
  });
  check(raggiungibile === "ok", `il menu si vede e si puo' toccare (${raggiungibile})`);

  await pg.locator('[data-testid="ft-flip-h"]').click();
  await pg.waitForTimeout(300);
  const dopoH = await stato();
  check(dopoH?.flipX === true, `«specchia in orizzontale» specchia davvero (flipX=${dopoH?.flipX})`);

  await pg.locator('[data-testid="ft-flip"]').click();
  await pg.waitForSelector('[data-testid="ft-flip-v"]', { timeout: 8_000 });
  await pg.locator('[data-testid="ft-flip-v"]').click();
  await pg.waitForTimeout(300);
  const dopoV = await stato();
  check(dopoV?.flipY === true, `«specchia in verticale» specchia davvero (flipY=${dopoV?.flipY})`);

  // E deve REGGERE al salvataggio: uno specchio che sparisce alla riapertura
  // e' identico, per chi lo usa, a uno specchio che non funziona.
  const soprav = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const json = JSON.stringify(c.toJSON(["flipX", "flipY"]));
    return /"flipX":true/.test(json) && /"flipY":true/.test(json);
  });
  check(soprav, "lo specchio finisce nel salvataggio, non solo a schermo");

  // ── IL CASO DI MARCO: UN TESTO ──
  // Fino al 29/7 il pulsante qui non c'era, e chi lo cercava concludeva
  // «specchia non funziona». Ora c'e': si verifica che ci sia E che agisca.
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const t = new window.__fabric.Textbox("Riflesso", {
      left: 320,
      top: 420,
      width: 260,
      fontSize: 44,
    });
    c.add(t);
    c.setActiveObject(t);
    c.fire("selection:created", { selected: [t] });
    c.requestRenderAll();
  });
  await pg.waitForTimeout(200);
  await pg.locator('[data-testid="ft-flip"]').click();
  await pg.locator('[data-testid="ft-flip-h"]').click();
  await pg.waitForTimeout(300);
  const testoDopo = await stato();
  check(
    testoDopo?.tipo === "textbox" && testoDopo.flipX === true,
    `anche un TESTO si specchia (${testoDopo?.tipo}, flipX=${testoDopo?.flipX})`,
  );

  check(errori.length === 0, `nessun errore JS (${errori.length})`);
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ SPECCHIA OK");
process.exit(fallite.length ? 1 : 0);
