// ─────────────────────────────────────────────────────────────────────────────
// TRASCINARE I LIVELLI COL DITO (voce 2c — Marco, 28/7: «da mobile puoi
// attivare il trascinamento delle schede?»).
//
// ── PERCHÉ QUESTA PROVA NON POTEVA ESSERE UN CLIC DEL MOUSE ──
// Il riordino usava il trascinamento HTML5 (`draggable`), che sul tocco NON
// esiste — è una lacuna dello standard, non un difetto nostro. La riscrittura
// usa gli eventi puntatore, e il codice IGNORA di proposito `pointerType ===
// "mouse"` (il mouse continua sulla strada vecchia, collaudata). Quindi una
// prova fatta col mouse passerebbe **senza toccare una riga del codice nuovo**:
// direbbe «funziona» del ramo sbagliato.
//
// Qui il dito è vero: eventi touch dispatchati via CDP su un contesto con
// `hasTouch`, che in Chromium generano `pointerdown/move/up` con
// `pointerType: "touch"` — esattamente ciò che il componente ascolta.
//
// ── LE TRE COSE CHE DEVONO VALERE INSIEME ──
// 1. Un tocco fermo SELEZIONA e basta (soglia di 8px): senza, ogni tentativo di
//    scegliere un livello lo sposterebbe, e il pannello sarebbe peggio di prima.
// 2. Un tocco che si muove RIORDINA.
// 3. L'elenco resta scorrevole col dito: `touch-action: none` solo mentre si
//    trascina. Si verifica che a riposo la classe NON ci sia.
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
// Telefono vero: viewport stretto, `hasTouch` acceso. Senza `hasTouch` Chromium
// non emette affatto gli eventi puntatore di tipo touch.
const ctx = await browser.newContext({
  viewport: { width: 420, height: 900 },
  hasTouch: true,
  isMobile: true,
});
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

const ordine = () =>
  pg.$$eval('[data-testid="layer-row"]', (righe) =>
    righe.map((r) => r.getAttribute("data-kind")),
  );

try {
  await pg.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // Due livelli di TIPO diverso: così l'ordine si legge da `data-kind` senza
  // dipendere da un'etichetta tradotta — errore già pagato il 27/7.
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const f = window.__fabric;
    const testo = new f.Textbox("Alfa", { left: 60, top: 80, width: 160, fontSize: 28 });
    const rett = new f.Rect({ left: 60, top: 220, width: 160, height: 90, fill: "#3b82f6" });
    c.add(testo);
    c.add(rett);
    c.setActiveObject(testo);
    c.fire("selection:created", { selected: [testo] });
    c.requestRenderAll();
  });

  await pg.waitForSelector('[data-testid="ft-position"]', { timeout: 10_000 });
  await pg.locator('[data-testid="ft-position"]').click();
  await pg.locator('[data-testid="ft-show-layers"]').click();
  await pg.waitForSelector('[data-testid="layer-row"]', { timeout: 10_000 });

  const prima = await ordine();
  check(prima.length >= 2, `il pannello mostra i livelli (${prima.length})`);

  // ── A riposo l'elenco deve restare scorrevole ──
  const bloccoRighe = await pg.$$eval('[data-testid="layer-row"]', (righe) =>
    righe.some((r) => r.style.touchAction === "none"),
  );
  check(!bloccoRighe, "le righe restano scorrevoli col dito: si trascina solo dalla maniglia");
  const manigliaBloccata = await pg.$$eval('[data-testid="layer-grip"]', (m) =>
    m.length > 0 && m.every((g) => g.style.touchAction === "none"),
  );
  // SEMPRE, non solo mentre si trascina: il browser lo legge al primo contatto.
  check(manigliaBloccata, "la maniglia dichiara da subito che li' non si scorre");

  const cdp = await ctx.newCDPSession(pg);
  const tocca = async (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: Math.round(x), y: Math.round(y) }],
    });
  const centro = async (i, dove = "layer-row") => {
    const b = await pg.locator(`[data-testid="${dove}"]`).nth(i).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };

  // ── 1. UN TOCCO FERMO NON DEVE RIORDINARE ──
  const c0 = await centro(0);
  await tocca("touchStart", c0.x, c0.y);
  await tocca("touchMove", c0.x, c0.y + 3); // sotto la soglia degli 8px
  await tocca("touchEnd", c0.x, c0.y + 3);
  await pg.waitForTimeout(250);
  const dopoTocco = await ordine();
  check(
    JSON.stringify(dopoTocco) === JSON.stringify(prima),
    "un tocco fermo seleziona e basta, non sposta niente",
  );

  // ── 2. UN TOCCO CHE SI MUOVE DEVE RIORDINARE ──
  const a = await centro(0, "layer-grip");
  const b = await centro(1);
  await tocca("touchStart", a.x, a.y);
  await tocca("touchMove", a.x, a.y + 12); // supera la soglia: parte il trascino
  await pg.waitForTimeout(80);
  // Mentre si trascina, l'elenco NON deve scorrere sotto il dito.
  await tocca("touchMove", b.x, b.y);
  await pg.waitForTimeout(80);
  await tocca("touchEnd", b.x, b.y);
  await pg.waitForTimeout(400);

  const dopo = await ordine();
  check(
    JSON.stringify(dopo) !== JSON.stringify(prima),
    `il dito ha riordinato i livelli (${prima.join(",")} → ${dopo.join(",")})`,
  );
  check(errori.length === 0, `nessun errore JS (${errori.length})`);
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ TOCCO OK");
process.exit(fallite.length ? 1 : 0);
