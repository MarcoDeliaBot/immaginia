import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// UNA FOTO NON SI DEFORMA PIÙ PER SBAGLIO (9/8, Marco)
//
// «se vado sui pallini bianchi centrali, l'immagine si deforma… cerchiamo di
// adattarci allo standard di Photoshop o Illustrator». I due programmi non
// dicono la stessa cosa: Illustrator deforma e lo Shift vincola, Photoshop dal
// 2019 fa l'opposto — una foto resta in proporzione da OGNI maniglia e lo
// Shift la libera. Marco ha scelto Photoshop.
//
// ⚠️ La regola è per TIPO, come in Photoshop: le foto in proporzione, le forme
// e i testi liberi — allargare un rettangolo è quasi sempre voluto.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);

// Immagine 40×20: il rapporto 2:1 rende una deformazione impossibile da
// confondere con un arrotondamento.
const metti = (tipo) =>
  pg.evaluate(
    (t) =>
      new Promise((ok) => {
        const c = window.__ed.canvas;
        const f = window.__fabric;
        c.getObjects()
          .filter((o) => o.__prova)
          .forEach((o) => c.remove(o));
        const fatto = (o) => {
          o.__prova = true;
          o.set({ left: 260, top: 240, scaleX: 3, scaleY: 3 });
          c.add(o);
          c.setActiveObject(o);
          c.fire("selection:created", { selected: [o] });
          o.setCoords();
          c.requestRenderAll();
          ok(1);
        };
        if (t === "rect") {
          fatto(new f.Rect({ width: 40, height: 20, fill: "#7C3AED" }));
          return;
        }
        const el = document.createElement("canvas");
        el.width = 40;
        el.height = 20;
        const x = el.getContext("2d");
        x.fillStyle = "#e11d48";
        x.fillRect(0, 0, 40, 20);
        f.Image.fromURL(el.toDataURL(), (img) => fatto(img));
      }),
    tipo,
  );

// Il pallino centrale di destra, in coordinate dello schermo.
const maniglia = () =>
  pg.evaluate(() => {
    const c = window.__ed.canvas;
    const o = c.getActiveObject();
    const r = o.getBoundingRect(true);
    const zoom = c.getZoom();
    const vt = c.viewportTransform;
    const sx = r.left + r.width;
    const sy = r.top + r.height / 2;
    return {
      x: sx * zoom + vt[4] + c._offset.left,
      y: sy * zoom + vt[5] + c._offset.top,
    };
  });

const scale = () =>
  pg.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    return { sx: Number(o.scaleX.toFixed(4)), sy: Number(o.scaleY.toFixed(4)) };
  });

const trascina = async (conShift) => {
  const m = await maniglia();
  await pg.mouse.move(m.x, m.y);
  if (conShift) await pg.keyboard.down("Shift");
  await pg.mouse.down();
  await pg.mouse.move(m.x + 140, m.y, { steps: 10 });
  await pg.mouse.up();
  if (conShift) await pg.keyboard.up("Shift");
  await pg.waitForTimeout(250);
};

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // ── 1 · FOTO: il pallino centrale la ingrandisce in PROPORZIONE ──────────
  await metti("image");
  const foto0 = await scale();
  await trascina(false);
  const foto1 = await scale();
  // ⚠️ CONTROLLO POSITIVO PRIMA DEL NEGATIVO: se il trascinamento non fosse
  // partito, «il rapporto è rimasto uguale» sarebbe vero e non direbbe niente.
  check(
    foto1.sx > foto0.sx * 1.1,
    `il trascinamento ha davvero ingrandito la foto (${foto0.sx} → ${foto1.sx})`,
  );
  check(
    Math.abs(foto1.sy / foto1.sx - foto0.sy / foto0.sx) < 0.02,
    `e l'altezza l'ha seguita: la foto non si deforma (sx ${foto1.sx} · sy ${foto1.sy})`,
  );

  // ── 2 · Con lo SHIFT si libera, come in Photoshop ────────────────────────
  await metti("image");
  const shift0 = await scale();
  await trascina(true);
  const shift1 = await scale();
  check(
    shift1.sx > shift0.sx * 1.1,
    `con lo Shift la larghezza cresce lo stesso (${shift0.sx} → ${shift1.sx})`,
  );
  check(
    Math.abs(shift1.sy - shift0.sy) < 0.02,
    `ma l'altezza NON la segue: lo Shift libera la deformazione (sy ${shift0.sy} → ${shift1.sy})`,
  );

  // ── 3 · FORME: restano libere, ed è voluto ───────────────────────────────
  await metti("rect");
  const forma0 = await scale();
  await trascina(false);
  const forma1 = await scale();
  check(
    forma1.sx > forma0.sx * 1.1,
    `un rettangolo si allarga (${forma0.sx} → ${forma1.sx})`,
  );
  check(
    Math.abs(forma1.sy - forma0.sy) < 0.02,
    `e la sua altezza resta ferma: allargare una forma è quasi sempre voluto (sy ${forma1.sy})`,
  );

  // ── 4 · IL LUCCHETTO fra Larghezza e Altezza ─────────────────────────────
  await pg.waitForSelector('[data-testid="prop-w"]', { timeout: 8_000 });
  await pg.waitForSelector('[data-testid="props-lock-ratio"]', { timeout: 8_000 });
  check(
    (await pg.getAttribute('[data-testid="props-lock-ratio"]', "aria-pressed")) === "false",
    "su una forma il lucchetto nasce SPENTO",
  );

  await metti("image");
  await pg.waitForTimeout(300);
  check(
    (await pg.getAttribute('[data-testid="props-lock-ratio"]', "aria-pressed")) === "true",
    "su una foto nasce ACCESO — stessa regola delle maniglie",
  );

  // scrivo una larghezza: l'altezza deve seguire, e l'oggetto restare in scala
  const campoL = pg.locator('[data-testid="prop-w"]');
  const campoA = pg.locator('[data-testid="prop-h"]');
  const altezzaPrima = await campoA.inputValue();
  await campoL.fill("240");
  await campoL.press("Enter");
  await pg.waitForTimeout(300);
  const altezzaDopo = await campoA.inputValue();
  const dopoCampo = await scale();
  check(
    altezzaDopo !== altezzaPrima && Number(altezzaDopo) === 120,
    `col lucchetto acceso l'altezza segue la larghezza (${altezzaPrima} → ${altezzaDopo}, atteso 120)`,
  );
  check(
    Math.abs(dopoCampo.sx - dopoCampo.sy) < 0.01,
    `e la foto resta in scala (sx ${dopoCampo.sx} · sy ${dopoCampo.sy})`,
  );

  // spento, i due campi tornano indipendenti
  await pg.locator('[data-testid="props-lock-ratio"]').click();
  await pg.waitForTimeout(200);
  check(
    (await pg.getAttribute('[data-testid="props-lock-ratio"]', "aria-pressed")) === "false",
    "il lucchetto si può spegnere",
  );
  const altezzaPrima2 = await campoA.inputValue();
  await campoL.fill("360");
  await campoL.press("Enter");
  await pg.waitForTimeout(300);
  check(
    (await campoA.inputValue()) === altezzaPrima2,
    `col lucchetto spento l'altezza resta ferma (${altezzaPrima2})`,
  );
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} scala foto: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
