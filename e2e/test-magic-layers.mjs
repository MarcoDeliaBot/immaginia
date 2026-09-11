import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// LIVELLI MAGICI — verifica offline del cuore dell'operazione: editor.replaceWithLayers.
// removeBackground gira via CDN (bloccata in sandbox/CI), quindi qui NON premiamo
// il bottone "Scomponi": testiamo direttamente il metodo dell'editor con due
// immagini finte (sfondo + soggetto) e verifichiamo che la coppia sostituisca
// l'originale mantenendone posizione, scala e rotazione — e che il Soggetto
// resti sopra e selezionato. In più: il bottone in toolbar appare con l'immagine
// selezionata e apre il pannello.

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};
const near = (a, b, eps = 0.75) => Math.abs(a - b) <= eps;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

// crea una pagina /demo pronta (editor su window.__ed), con i mock minimi.
// Contesto nuovo = localStorage pulito (serve al test del coach-mark).
const newEditorPage = async (seenCoachKeys = []) => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  if (seenCoachKeys.length) {
    await ctx.addInitScript((keys) => {
      for (const key of keys) localStorage.setItem(key, "1");
    }, seenCoachKeys);
  }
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
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
  );
  await pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
  // Voce 306/204: la 340 fusa serra il pannello ai non-Pro. Questa prova
  // esercita il flusso PRO (toolbar → pannello → «Scomponi»), quindi l'utente
  // del banco è Pro: la fonte del piano è la rotta della quota.
  await pg.route("**/api/quota-ai**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { usate: 1, quota: 40, restanti: 39, percentuale: 3, esaurita: false, piano: "pro" } }) }),
  );
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg };
};
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e-user", name: "Test Editor", email: "editor@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);
await page.route("**/api/quota-ai**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { usate: 1, quota: 40, restanti: 39, percentuale: 3, esaurita: false, piano: "pro" } }),
  }),
);

await page.goto(`${BASE_URL}/demo`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
try {
  await page.waitForFunction(() => Boolean(window.__ed), undefined, {
    timeout: 45_000,
  });
} catch (error) {
  console.error(
    "Editor non inizializzato:",
    (await page.locator("body").innerText()).slice(0, 500),
  );
  throw error;
}

// 1) Aggiungi un'immagine (PNG data-url generata nel browser: nessuna rete).
await page.evaluate(() => {
  const make = (color, w = 48, h = 32) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    return c.toDataURL("image/png");
  };
  window.__origUrl = make("#EF4444");
  window.__ed.addImage(window.__origUrl);
});

// attesa che l'immagine sia sul canvas ed attiva
await page.waitForFunction(
  () => {
    const o = window.__ed.canvas.getActiveObject();
    return o && o.type === "image";
  },
  undefined,
  { timeout: 15_000 },
);

// 2) Il bottone in toolbar appare con l'immagine selezionata → apre il pannello.
await page.waitForSelector('[data-testid="toolbar-magic-layers"]', {
  state: "visible",
  timeout: 10_000,
});
check(true, "il bottone Livelli Magici appare in toolbar con un'immagine selezionata");

await page.click('[data-testid="toolbar-magic-layers"]');
await page.waitForSelector('[data-testid="magic-layers-run"]', {
  state: "visible",
  timeout: 10_000,
});
check(true, "il clic apre il pannello Livelli Magici (bottone Scomponi presente)");

// 3) Riseleziona l'immagine (l'apertura del pannello non deve toglierla) e
//    fotografa la geometria originale.
const before = await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const img = canvas.getObjects().find((o) => o.type === "image");
  canvas.setActiveObject(img);
  const o = canvas.getActiveObject();
  return {
    left: o.left,
    top: o.top,
    scaleX: o.scaleX,
    scaleY: o.scaleY,
    angle: o.angle,
    images: canvas.getObjects().filter((x) => x.type === "image").length,
  };
});
check(before.images === 1, "prima della scomposizione c'è una sola immagine");

// 4) Scomposizione diretta con sfondo + soggetto finti (bypassa la CDN).
await page.evaluate(() => {
  const make = (color, w = 48, h = 32) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    return c.toDataURL("image/png");
  };
  window.__bgUrl = make("#2563EB");
  window.__subjUrl = make("#22C55E");
  window.__ed.replaceWithLayers(window.__bgUrl, window.__subjUrl);
});

// remove(original)+add(bg)+add(subj) avvengono insieme nel callback più interno:
// il canvas passa da 1 a 2 immagini in un colpo solo.
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 2,
  undefined,
  { timeout: 15_000 },
);

const after = await page.evaluate(() => {
  const canvas = window.__ed.canvas;
  const imgs = canvas.getObjects().filter((o) => o.type === "image");
  const active = canvas.getActiveObject();
  const srcOf = (o) =>
    (o.getSrc && o.getSrc()) || (o._originalElement && o._originalElement.src) || "";
  const g = (o) => ({
    left: o.left,
    top: o.top,
    scaleX: o.scaleX,
    scaleY: o.scaleY,
    angle: o.angle,
  });
  // indice nello stack: il soggetto deve stare SOPRA lo sfondo
  const stack = canvas.getObjects();
  return {
    count: imgs.length,
    geoms: imgs.map(g),
    srcs: imgs.map(srcOf),
    activeType: active && active.type,
    activeSrc: active ? srcOf(active) : "",
    activeGeom: active ? g(active) : null,
    subjUrl: window.__subjUrl,
    bgUrl: window.__bgUrl,
    origStillThere: imgs.some((o) => srcOf(o) === window.__origUrl),
    subjIdx: stack.indexOf(imgs.find((o) => srcOf(o) === window.__subjUrl)),
    bgIdx: stack.indexOf(imgs.find((o) => srcOf(o) === window.__bgUrl)),
  };
});

check(after.count === 2, "dopo la scomposizione ci sono esattamente due immagini");
check(!after.origStillThere, "l'immagine originale è stata rimossa");
check(
  after.geoms.every(
    (g) =>
      near(g.left, before.left) &&
      near(g.top, before.top) &&
      near(g.scaleX, before.scaleX) &&
      near(g.scaleY, before.scaleY) &&
      near(g.angle, before.angle),
  ),
  "sfondo e soggetto ereditano posizione/scala/rotazione dell'originale",
);
check(after.activeType === "image", "l'oggetto attivo è un'immagine");
check(after.activeSrc === after.subjUrl, "il Soggetto è quello selezionato");
check(
  after.srcs.includes(after.bgUrl) && after.srcs.includes(after.subjUrl),
  "i due livelli sono davvero lo sfondo e il soggetto passati",
);
check(
  after.subjIdx > after.bgIdx && after.bgIdx >= 0,
  "il Soggetto è impilato sopra lo Sfondo",
);

// ══ 5) RITAGLIO: i due livelli ereditano lo stesso crop (allineati) ══
{
  const { ctx, pg } = await newEditorPage();
  await pg.evaluate(async () => {
    const make = (c, w = 80, h = 60) => {
      const v = document.createElement("canvas");
      v.width = w;
      v.height = h;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, w, h);
      return v.toDataURL("image/png");
    };
    const ed = window.__ed;
    ed.addImage(make("#EF4444"));
    await new Promise((r) => setTimeout(r, 450));
    const img = ed.canvas.getActiveObject();
    img.set({ cropX: 12, cropY: 9, width: 40, height: 30 });
    ed.canvas.renderAll();
    window.__g = { cropX: 12, cropY: 9, width: 40, height: 30 };
    ed.replaceWithLayers(make("#2563EB"), make("#22C55E"), img);
    await new Promise((r) => setTimeout(r, 450));
  });
  const r = await pg.evaluate(() => {
    const imgs = window.__ed.canvas
      .getObjects()
      .filter((o) => o.type === "image");
    const g = window.__g;
    return {
      count: imgs.length,
      cropped: imgs.every(
        (o) =>
          o.cropX === g.cropX &&
          o.cropY === g.cropY &&
          o.width === g.width &&
          o.height === g.height,
      ),
    };
  });
  check(r.count === 2, "ritaglio: due livelli dopo la scomposizione");
  check(r.cropped, "ritaglio: sfondo e soggetto ereditano lo stesso crop (allineati)");
  await ctx.close();
}

// ══ 6) TARGET esplicito: scompone l'immagine giusta anche se cambia la selezione ══
{
  const { ctx, pg } = await newEditorPage();
  await pg.evaluate(async () => {
    const make = (c) => {
      const v = document.createElement("canvas");
      v.width = 50;
      v.height = 36;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, 50, 36);
      return v.toDataURL("image/png");
    };
    const ed = window.__ed;
    window.__red = make("#EF4444");
    ed.addImage(window.__red);
    await new Promise((r) => setTimeout(r, 400));
    const A = ed.canvas.getObjects().filter((o) => o.type === "image")[0];
    ed.addImage(make("#3B82F6")); // B: diventa l'oggetto attivo
    await new Promise((r) => setTimeout(r, 400));
    window.__subj = make("#22C55E");
    ed.replaceWithLayers(make("#1D4ED8"), window.__subj, A); // scomponi A, non B
    await new Promise((r) => setTimeout(r, 400));
  });
  const r = await pg.evaluate(() => {
    const ed = window.__ed;
    const imgs = ed.canvas.getObjects().filter((o) => o.type === "image");
    const src = (o) => (o.getSrc && o.getSrc()) || "";
    const active = ed.canvas.getActiveObject();
    return {
      count: imgs.length,
      redGone: !imgs.some((o) => src(o) === window.__red),
      activeIsSubj: active ? src(active) === window.__subj : false,
    };
  });
  check(r.count === 3, "target: B resta + i 2 livelli di A (3 immagini)");
  check(r.redGone, "target: sostituita l'immagine A, non la B attiva");
  check(r.activeIsSubj, "target: il soggetto di A risulta selezionato");
  await ctx.close();
}

// ══ 7) UNDO: un solo annulla ripristina l'immagine originale unica ══
{
  const { ctx, pg } = await newEditorPage();
  await pg.evaluate(async () => {
    const make = (c) => {
      const v = document.createElement("canvas");
      v.width = 60;
      v.height = 42;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, 60, 42);
      return v.toDataURL("image/png");
    };
    const ed = window.__ed;
    ed.addImage(make("#EF4444"));
    await new Promise((r) => setTimeout(r, 400));
    const A = ed.canvas.getActiveObject();
    ed.replaceWithLayers(make("#2563EB"), make("#22C55E"), A);
    await new Promise((r) => setTimeout(r, 400));
  });
  const before = await pg.evaluate(() => ({
    imgs: window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
    canUndo: window.__ed.canUndo(),
  }));
  check(before.imgs === 2, "undo: prima dell'annulla ci sono 2 livelli");
  check(before.canUndo, "undo: l'operazione è annullabile");
  await pg.evaluate(() => window.__ed.onUndo());
  await pg
    .waitForFunction(
      () =>
        window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 1,
      undefined,
      { timeout: 8000 },
    )
    .catch(() => {});
  const after = await pg.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
  );
  check(after === 1, "undo: UN SOLO annulla ripristina l'immagine unica");
  await ctx.close();
}

// ══ 8) COACH-MARK: il puntino guida al primo uso, poi sparisce per sempre ══
{
  const { ctx, pg } = await newEditorPage();
  await pg.evaluate(async () => {
    const make = (c) => {
      const v = document.createElement("canvas");
      v.width = 60;
      v.height = 42;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, 60, 42);
      return v.toDataURL("image/png");
    };
    window.__ed.addImage(make("#EF4444"));
    await new Promise((r) => setTimeout(r, 400));
  });
  let coachOn = true;
  await pg
    .waitForSelector('[data-testid="toolbar-magic-layers"][data-coach="1"]', { timeout: 8000 })
    .catch(() => {
      coachOn = false;
    });
  check(coachOn, "coach-mark: il puntino pulsa alla prima immagine");
  await pg.click('[data-testid="toolbar-magic-layers"]');
  let coachOff = true;
  await pg
    .waitForSelector('[data-testid="toolbar-magic-layers"][data-coach="0"]', { timeout: 8000 })
    .catch(() => {
      coachOff = false;
    });
  check(coachOff, "coach-mark: sparisce dopo il primo clic");
  const seen = await pg.evaluate(() => {
    try {
      return localStorage.getItem("immaginia.ml.seen");
    } catch {
      return null;
    }
  });
  check(seen === "1", "coach-mark: ricordato (non ricompare)");
  await ctx.close();
}

// ══ 8b) COACH-MARK PROGRESSIVI: sfondo e gomma, uno per sessione ══
for (const feature of [
  {
    id: "remove-bg",
    button: "toolbar-remove-bg",
    key: "immaginia.remove-bg.seen",
    seen: ["immaginia.ml.seen"],
    label: "Rimuovi sfondo",
  },
  {
    id: "magic-eraser",
    button: "toolbar-magic-eraser",
    key: "immaginia.magic-eraser.seen",
    seen: ["immaginia.ml.seen", "immaginia.remove-bg.seen"],
    label: "Gomma Magica",
  },
]) {
  const { ctx, pg } = await newEditorPage(feature.seen);
  await pg.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 60;
    canvas.height = 42;
    const context = canvas.getContext("2d");
    context.fillStyle = "#7C3AED";
    context.fillRect(0, 0, 60, 42);
    window.__ed.addImage(canvas.toDataURL("image/png"));
    await new Promise((resolve) => setTimeout(resolve, 400));
  });
  let visible = true;
  await pg
    .waitForSelector(`[data-testid="${feature.button}"][data-coach="1"]`, {
      timeout: 8_000,
    })
    .catch(() => {
      visible = false;
    });
  check(visible, `coach-mark: ${feature.label} è la magia successiva da scoprire`);
  check(
    (await pg.locator('[data-testid="toolbar-feature-coach"]').getAttribute("data-feature")) === feature.id,
    `coach-mark: il fumetto è ancorato a ${feature.label}`,
  );
  await pg.click(`[data-testid="${feature.button}"]`);
  await pg.waitForSelector(`[data-testid="${feature.button}"][data-coach="0"]`);
  check(
    (await pg.locator('[data-testid="toolbar-feature-coach"]').count()) === 0,
    `coach-mark: ${feature.label} sparisce dopo il primo uso`,
  );
  check(
    (await pg.evaluate((key) => localStorage.getItem(key), feature.key)) === "1",
    `coach-mark: ${feature.label} viene ricordata`,
  );
  await ctx.close();
}

// ══ 9) SCOMPOSIZIONE COMPLETA (compose): sfondo + soggetto + SCRITTE ══
{
  const { ctx, pg } = await newEditorPage();
  await pg.evaluate(async () => {
    const make = (c, w = 64, h = 44) => {
      const v = document.createElement("canvas");
      v.width = w;
      v.height = h;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, w, h);
      return v.toDataURL("image/png");
    };
    const ed = window.__ed;
    ed.addImage(make("#EF4444"));
    await new Promise((r) => setTimeout(r, 450));
    const img = ed.canvas.getActiveObject();
    window.__geomBefore = {
      left: img.left,
      top: img.top,
      scaleX: img.scaleX,
      scaleY: img.scaleY,
    };
    ed.replaceWithDecomposition(
      {
        backgroundUrl: make("#2563EB"),
        subjectUrl: make("#22C55E"),
        blocks: [
          { text: "CIAO", x: 6, y: 6, w: 40, h: 14, color: "#ffffff" },
          { text: "MONDO", x: 6, y: 26, w: 52, h: 14, color: "#F59E0B" },
        ],
        naturalWidth: 64,
        naturalHeight: 44,
      },
      img,
    );
    await new Promise((r) => setTimeout(r, 500));
  });
  await pg.waitForFunction(
    () =>
      window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 2 &&
      window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length === 2,
    undefined,
    { timeout: 15_000 },
  );
  const r = await pg.evaluate(() => {
    const ed = window.__ed;
    // prima la selezione (poi la scarichiamo: dentro una ActiveSelection
    // fabric riporta le coordinate dei membri RELATIVE al gruppo)
    const active = ed.canvas.getActiveObject();
    const activeType = active?.type;
    const activeCount =
      active?.type === "activeSelection" ? active._objects.length : 1;
    ed.canvas.discardActiveObject();
    ed.canvas.renderAll();

    const objs = ed.canvas.getObjects();
    const imgs = objs.filter((o) => o.type === "image");
    const texts = objs.filter((o) => o.type === "textbox");
    const g = window.__geomBefore;
    const near = (a, b) => Math.abs(a - b) <= 1;
    // bbox dell'immagine sul foglio, per verificare che i testi cadano dentro
    const bg = imgs[0];
    const bgW = (bg.width ?? 64) * (bg.scaleX ?? 1);
    const bgH = (bg.height ?? 44) * (bg.scaleY ?? 1);
    const inBox = (o) =>
      o.left >= g.left - 2 &&
      o.left <= g.left + bgW + 2 &&
      o.top >= g.top - 2 &&
      o.top <= g.top + bgH + 2;
    return {
      images: imgs.length,
      texts: texts.map((o) => o.text),
      geomOk: imgs.every((o) => near(o.left, g.left) && near(o.top, g.top)),
      textsInBox: texts.every(inBox),
      activeType,
      activeCount,
      textsOnTop: objs.indexOf(texts[0]) > objs.indexOf(imgs[imgs.length - 1]),
    };
  });
  check(r.images === 2, "compose: sfondo + soggetto presenti");
  check(
    r.texts.includes("CIAO") && r.texts.includes("MONDO"),
    "compose: le scritte diventano caselle di TESTO modificabile",
  );
  check(r.geomOk, "compose: i livelli ereditano la geometria dell'originale");
  check(r.textsInBox, "compose: le scritte cadono dentro l'area dell'immagine");
  check(r.textsOnTop, "compose: le scritte stanno SOPRA i livelli immagine");
  check(
    r.activeType === "activeSelection" && r.activeCount === 4,
    "compose: tutti e 4 i livelli creati risultano selezionati (feedback alla Canva)",
  );
  await pg.evaluate(() => window.__ed.onUndo());
  await pg
    .waitForFunction(
      () =>
        window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 1 &&
        window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length === 0,
      undefined,
      { timeout: 8000 },
    )
    .catch(() => {});
  const undone = await pg.evaluate(() => ({
    images: window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
    texts: window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
  }));
  check(
    undone.images === 1 && undone.texts === 0,
    "compose: UN SOLO annulla ripristina l'immagine unica",
  );
  await ctx.close();
}

// ══ 10) FLUSSO COMPLETO OFFLINE: OCR VERO estrae le scritte, soggetto
//        degradato con grazia (hub modelli bloccato) — il caso del poster ══
{
  const { ctx, pg } = await newEditorPage();
  // il modello di scontorno NON è raggiungibile: la scomposizione deve
  // consegnare comunque scritte + sfondo (mai un vicolo cieco)
  await pg.route("https://huggingface.co/**", (r) => r.abort());
  await pg.route("https://*.huggingface.co/**", (r) => r.abort());
  await pg.evaluate(async () => {
    const v = document.createElement("canvas");
    v.width = 480;
    v.height = 320;
    const x = v.getContext("2d");
    x.fillStyle = "#0F172A";
    x.fillRect(0, 0, 480, 320);
    x.fillStyle = "#FFFFFF";
    x.font = "bold 58px Arial";
    x.fillText("CIAO MONDO", 36, 120);
    x.fillStyle = "#F59E0B";
    x.font = "bold 44px Arial";
    x.fillText("IMMAGINIA", 36, 230);
    window.__ed.addImage(v.toDataURL("image/png"));
    await new Promise((r) => setTimeout(r, 500));
  });
  await pg.waitForSelector('[data-testid="toolbar-magic-layers"]', { timeout: 10_000 });
  await pg.click('[data-testid="toolbar-magic-layers"]');
  await pg.waitForSelector('[data-testid="magic-layers-run"]', { timeout: 10_000 });
  await pg.click('[data-testid="magic-layers-run"]');
  // OCR self-hostato: prima volta carica il worker (decine di secondi ok)
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "textbox"),
    undefined,
    { timeout: 90_000 }, // primo caricamento dei modelli locali incluso
  );
  await pg.waitForTimeout(600);
  const r = await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const texts = objs
      .filter((o) => o.type === "textbox")
      .map((o) => (o.text || "").toUpperCase());
    const toasts = Array.from(document.querySelectorAll("[data-sonner-toast]"))
      .map((n) => n.textContent || "")
      .join(" | ");
    return {
      nTexts: texts.length,
      joined: texts.join(" "),
      images: objs.filter((o) => o.type === "image").length,
      toasts,
    };
  });
  console.log(`  · OCR: ${r.nTexts} scritte → ${JSON.stringify(r.joined.slice(0, 60))}`);
  console.log("  · toast:", JSON.stringify(r.toasts.slice(0, 120)));
  check(r.nTexts >= 1, "flusso reale: l'OCR estrae almeno una scritta come TESTO");
  check(
    /CIAO|MONDO|IMMAGINIA/.test(r.joined),
    "flusso reale: il testo estratto è quello scritto nell'immagine",
  );
  check(r.images >= 1, "flusso reale: lo sfondo ricostruito è sul foglio");
  check(
    /editable layers|livelli modificabili/i.test(r.toasts),
    "flusso reale: toast di successo coi livelli contati (senza soggetto: degradazione ok)",
  );
  await ctx.close();
}

// ══ 11) CANCELLO QUALITÀ OCR: il caso ESATTO del poster di Marco (21/7) ══
// Un blocco spazzatura enorme spalmava l'intera immagine. Ora: mai più.
{
  const { ctx, pg } = await newEditorPage();
  await pg.waitForFunction(() => Boolean(window.__mlGate), undefined, { timeout: 15_000 });
  const r = await pg.evaluate(() => {
    const nw = 800;
    const nh = 1200;
    const gate = window.__mlGate;
    // 1) il blocco spazzatura del poster: testo inventato + box quasi totale
    const garbage = gate(
      [{ text: "a. LY i # PR j l: 5 Ci #", x: 10, y: 10, w: 760, h: 1100, conf: 45 }],
      nw,
      nh,
    );
    // 2) testo VERO ma box impossibile (copre quasi tutto): scartato
    const hugeReal = gate(
      [{ text: "IMMAGINIA STUDIO CREATIVO", x: 0, y: 0, w: 780, h: 1150, conf: 90 }],
      nw,
      nh,
    );
    // 3) blocchi puliti e sensati: PASSANO
    const clean = gate(
      [
        { text: "IMMAGINIA", x: 90, y: 60, w: 620, h: 90, conf: 91 },
        { text: "studio creativo", x: 260, y: 170, w: 280, h: 40, conf: 84 },
        { text: "345 886 8533", x: 120, y: 900, w: 380, h: 60, conf: 88 },
      ],
      nw,
      nh,
    );
    // 4) parole finte a bassa densità alfanumerica: scartate anche se piccole
    const junkWords = gate(
      [{ text: "# l: j ~ ^ ..", x: 60, y: 60, w: 200, h: 40, conf: 75 }],
      nw,
      nh,
    );
    // 4b) parole CORTISSIME dal rumore fotografico (il caso "Vi/SA/AL/TY/Li"
    //     del poster reale): sotto conf 88 muoiono, sopra passano
    const shortJunk = gate(
      [
        { text: "Vi", x: 340, y: 420, w: 34, h: 26, conf: 72 },
        { text: "SA", x: 210, y: 1030, w: 30, h: 22, conf: 80 },
        { text: "OK", x: 100, y: 100, w: 40, h: 24, conf: 93 },
        { text: "ROMA", x: 200, y: 300, w: 120, h: 40, conf: 65 },
      ],
      nw,
      nh,
    );
    // 5) tanti blocchi "veri" che sommati coprono oltre metà immagine → tutto scartato
    const floodOut = gate(
      [
        { text: "TESTO UNO", x: 0, y: 0, w: 700, h: 300, conf: 90 },
        { text: "TESTO DUE", x: 0, y: 350, w: 700, h: 300, conf: 90 },
        { text: "TESTO TRE", x: 0, y: 700, w: 700, h: 300, conf: 90 },
      ],
      nw,
      nh,
    );
    return {
      garbage: garbage.length,
      hugeReal: hugeReal.length,
      clean: clean.length,
      junkWords: junkWords.length,
      floodOut: floodOut.length,
      shortJunk: shortJunk.map((b) => b.text),
    };
  });
  check(r.garbage === 0, "gate: il blocco spazzatura del poster è SCARTATO");
  check(r.hugeReal === 0, "gate: un box grande quasi come l'immagine è scartato anche con testo vero");
  check(r.clean === 3, "gate: i blocchi puliti passano tutti e 3");
  check(r.junkWords === 0, "gate: parole finte (#, l:, j) scartate anche se piccole");
  check(r.floodOut === 0, "gate: OCR che 'vede testo ovunque' → nessuna estrazione");
  check(
    r.shortJunk.length === 2 && r.shortJunk.includes("OK") && r.shortJunk.includes("ROMA"),
    `gate: 'Vi'/'SA' dal rumore muoiono, 'OK'(conf 93) e 'ROMA' passano (${JSON.stringify(r.shortJunk)})`,
  );
  await ctx.close();
}

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}

console.log(`Livelli Magici: ${total - failures.length}/${total} verifiche superate`);
