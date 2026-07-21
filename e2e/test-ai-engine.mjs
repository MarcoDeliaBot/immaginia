import { chromium } from "playwright";

// MOTORE AI SELF-HOSTED (transformers.js bundlato + WASM da /ort/) — il fix
// del bug live "Couldn't split the image" (Marco 21/7, CDN jsdelivr fragile).
// 1) /ort/ serve davvero il runtime WASM (dimenticarlo = motore muto).
// 2) Percorso d'errore ONESTO: con l'hub HF irraggiungibile, il toast mostra
//    il MOTIVO vero (non il messaggio generico) — e il fatto stesso che
//    l'errore arrivi dal fetch del MODELLO prova che la libreria bundlata
//    si carica dal nostro dominio (prima falliva l'import CDN).
// 3) Inferenza REALE best-effort: se l'hub è raggiungibile (in CI lo è),
//    esegue MODNet fino ai due livelli veri; altrimenti salta con nota.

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

const newEditorPage = async ({ blockHub }) => {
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
  if (blockHub) {
    // modello irraggiungibile, DETERMINISTICO ovunque (sandbox e CI)
    await pg.route("https://huggingface.co/**", (r) => r.abort());
    await pg.route("https://*.huggingface.co/**", (r) => r.abort());
    await pg.route("https://cas-bridge.xethub.hf.co/**", (r) => r.abort());
  }
  await pg.goto("http://localhost:3000/demo", { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg };
};

const addImage = (pg) =>
  pg.evaluate(async () => {
    const v = document.createElement("canvas");
    v.width = 96;
    v.height = 64;
    const x = v.getContext("2d");
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, 96, 64);
    x.fillStyle = "#DC2626";
    x.beginPath();
    x.arc(48, 32, 20, 0, Math.PI * 2);
    x.fill();
    window.__ed.addImage(v.toDataURL("image/png"));
    await new Promise((r) => setTimeout(r, 450));
  });

// ── 1) Il runtime WASM è servito da /ort/ ────────────────────────────────
{
  const { ctx, pg } = await newEditorPage({ blockHub: false });
  const r = await pg.evaluate(async () => {
    const res = await fetch("/ort/ort-wasm-simd-threaded.wasm");
    const buf = res.ok ? await res.arrayBuffer() : null;
    return { status: res.status, bytes: buf ? buf.byteLength : 0 };
  });
  check(r.status === 200, "/ort/ort-wasm-simd-threaded.wasm risponde 200");
  check(r.bytes > 10_000_000, `il WASM è integro (${(r.bytes / 1e6).toFixed(1)}MB > 10MB)`);
  await ctx.close();
}

// ── 2) Errore ONESTO quando il modello non è scaricabile ─────────────────
{
  const { ctx, pg } = await newEditorPage({ blockHub: true });
  await addImage(pg);
  await pg.waitForSelector('[data-testid="toolbar-magic-layers"]', { timeout: 10_000 });
  await pg.click('[data-testid="toolbar-magic-layers"]');
  await pg.waitForSelector('[data-testid="magic-layers-run"]', { timeout: 10_000 });
  await pg.click('[data-testid="magic-layers-run"]');
  // il toast d'errore deve arrivare (la lib bundlata si carica dal nostro
  // dominio: il fallimento avviene DOPO, sul fetch del modello) e deve
  // portare il dettaglio "— …" (errore vero in chiaro)
  await pg.waitForSelector("[data-sonner-toast]", { timeout: 90_000 });
  await pg.waitForTimeout(400);
  const toastText = await pg.evaluate(() =>
    Array.from(document.querySelectorAll("[data-sonner-toast]"))
      .map((n) => n.textContent || "")
      .join(" | "),
  );
  console.log("  · toast:", JSON.stringify(toastText.slice(0, 160)));
  check(/Couldn't split|split the image/i.test(toastText), "compare il toast d'errore dei Livelli Magici");
  check(toastText.includes("—"), "il toast porta il DETTAGLIO del motivo (— …)");
  await ctx.close();
}

// ── 3) Inferenza REALE (best-effort: gira dove l'hub è raggiungibile, es. CI) ──
{
  const { ctx, pg } = await newEditorPage({ blockHub: false });
  const hubOk = await pg.evaluate(async () => {
    try {
      const res = await fetch(
        "https://huggingface.co/Xenova/modnet/resolve/main/config.json",
        { method: "GET", mode: "cors", signal: AbortSignal.timeout(8000) },
      );
      return res.ok;
    } catch {
      return false;
    }
  });
  if (!hubOk) {
    console.log("  · SKIP inferenza reale: hub HF non raggiungibile da qui (in CI gira)");
  } else {
    await addImage(pg);
    await pg.waitForSelector('[data-testid="toolbar-magic-layers"]', { timeout: 10_000 });
    await pg.click('[data-testid="toolbar-magic-layers"]');
    await pg.waitForSelector('[data-testid="magic-layers-run"]', { timeout: 10_000 });
    await pg.click('[data-testid="magic-layers-run"]');
    // modello ~7MB + inferenza WASM single-thread: tempo generoso
    await pg.waitForFunction(
      () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 2,
      undefined,
      { timeout: 240_000 },
    );
    const r = await pg.evaluate(() => {
      const imgs = window.__ed.canvas.getObjects().filter((o) => o.type === "image");
      const active = window.__ed.canvas.getActiveObject();
      return { count: imgs.length, activeIsImage: active && active.type === "image" };
    });
    check(r.count === 2, "INFERENZA REALE: MODNet scompone in 2 livelli (soggetto+sfondo)");
    check(r.activeIsImage, "INFERENZA REALE: il soggetto risulta selezionato");
  }
  await ctx.close();
}

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Motore AI self-hosted: ${total - failures.length}/${total} verifiche superate`);
