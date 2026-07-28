import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// MOCKUP DI PRODOTTO (B4) — la prova che lo strumento FA qualcosa.
//
// Qui non basta che compaia «un'immagine»: un mockup sbagliato E' un'immagine.
// Si guardano i PIXEL del risultato — che dentro l'area di stampa ci sia
// davvero il colore del disegno, e che fuori ci sia il prodotto. E' l'unica
// verifica che distingue «ha stampato» da «ha aggiunto una maglietta vuota».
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
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // Un disegno inconfondibile: magenta pieno. Se finisce sulla maglietta lo si
  // riconosce dai pixel senza ambiguita'.
  await pg.evaluate(() => {
    const el = document.createElement("canvas");
    el.width = 400;
    el.height = 400;
    const c = el.getContext("2d");
    c.fillStyle = "#ff00aa";
    c.fillRect(0, 0, 400, 400);
    window.__ed.addImage(el.toDataURL("image/png"));
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    undefined,
    { timeout: 20_000 },
  );

  const pulsante = pg.locator('[data-testid="sidebar-mockup"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 });
  await pulsante.click();
  await pg.locator('[data-testid="mockup-sidebar"]').waitFor({ state: "visible", timeout: 10_000 });
  check(true, "il pulsante nella barra apre il pannello dei mockup");

  const quanti = await pg.locator('[data-testid="mockup-grid"] button').count();
  check(quanti >= 5, `il catalogo mostra i prodotti (${quanti} pulsanti)`);

  const prima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);

  await pg.locator('[data-testid="mockup-tshirt"]').click();
  await pg.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    prima,
    { timeout: 20_000 },
  );

  const esito = await pg.evaluate(() => {
    const oggetti = window.__ed.canvas.getObjects();
    const mockup = [...oggetti].reverse().find((o) => o.label === "tshirt");
    if (!mockup) return { trovato: false };
    const box = mockup.getBoundingRect(true, true);
    return {
      trovato: true,
      totale: oggetti.length,
      tipo: mockup.type,
      larghezza: Math.round(box.width),
      altezza: Math.round(box.height),
      attivo: window.__ed.canvas.getActiveObject() === mockup,
      src: mockup.getSrc ? mockup.getSrc() : mockup._element?.src,
    };
  });
  check(esito.trovato, "il mockup compare sul foglio");
  check(esito.tipo === "image", `e' UNA immagine, non un gruppo smontabile (${esito.tipo})`);
  check(esito.totale === prima + 1, `ne compare uno solo (${esito.totale} vs ${prima + 1})`);
  check(esito.attivo, "nasce selezionato: si puo' subito spostare o esportare");
  check(
    esito.larghezza > 50 && esito.altezza > 50,
    `entra nel foglio con misure vere (${esito.larghezza}x${esito.altezza})`,
  );

  // ── LA VERIFICA CHE CONTA: i pixel ──
  const pixel = await pg.evaluate(
    async (src) => {
      const img = await new Promise((ok) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.src = src;
      });
      const el = document.createElement("canvas");
      el.width = img.naturalWidth;
      el.height = img.naturalHeight;
      const c = el.getContext("2d");
      c.drawImage(img, 0, 0);
      const leggi = (fx, fy) => {
        const d = c.getImageData(
          Math.round(img.naturalWidth * fx),
          Math.round(img.naturalHeight * fy),
          1,
          1,
        ).data;
        return { r: d[0], g: d[1], b: d[2] };
      };
      return {
        misure: [img.naturalWidth, img.naturalHeight],
        // centro del petto: dentro l'area di stampa della maglietta
        stampa: leggi(0.5, 0.45),
        // fuori dalla maglietta, in alto a sinistra: dev'essere il fondo
        fuori: leggi(0.03, 0.03),
      };
    },
    esito.src,
  );

  const magenta = (p) => p.r > 150 && p.g < 120 && p.b > 90;
  check(
    magenta(pixel.stampa),
    `dentro l'area di stampa c'e' il disegno (rgb ${pixel.stampa.r},${pixel.stampa.g},${pixel.stampa.b})`,
  );
  check(
    !magenta(pixel.fuori),
    `fuori dalla maglietta il disegno non sborda (rgb ${pixel.fuori.r},${pixel.fuori.g},${pixel.fuori.b})`,
  );
  check(
    pixel.misure[0] === 600 && pixel.misure[1] === 640,
    `il PNG ha le misure del prodotto (${pixel.misure.join("x")})`,
  );

  // ── Il secondo mockup non stampa il primo dentro se stesso ──
  // La fotografia del foglio si scatta prima di aggiungere: senza, la scatola
  // porterebbe sopra la foto della maglietta. E' il difetto che si vede solo
  // alla seconda prova, quindi la seconda prova va fatta.
  await pg.locator('[data-testid="mockup-box"]').click();
  await pg.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    esito.totale,
    { timeout: 20_000 },
  );
  const due = await pg.evaluate(() => {
    const oggetti = window.__ed.canvas.getObjects();
    return {
      totale: oggetti.length,
      etichette: oggetti.map((o) => o.label).filter(Boolean),
    };
  });
  check(
    due.etichette.includes("tshirt") && due.etichette.includes("box"),
    `i due mockup convivono sul foglio (${due.etichette.join(", ")})`,
  );
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(`\n${failures.length ? "✗" : "✓"} mockup di prodotto: ${total - failures.length}/${total}`);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
