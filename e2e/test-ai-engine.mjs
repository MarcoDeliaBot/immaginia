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
    // modello irraggiungibile, DETERMINISTICO ovunque (sandbox e CI):
    // si blocca sia l'hub sia la copia SELF-HOSTED in /models
    await pg.route("https://huggingface.co/**", (r) => r.abort());
    await pg.route("https://*.huggingface.co/**", (r) => r.abort());
    await pg.route("https://cas-bridge.xethub.hf.co/**", (r) => r.abort());
    await pg.route("**/models/Xenova/**", (r) => r.abort());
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
  // il toast dei LIVELLI MAGICI deve arrivare (non un toast qualsiasi: il
  // demo emette anche "Failed to save"). Prima gira l'OCR self-hostato
  // (init decine di secondi), poi il soggetto fallisce (hub bloccato) →
  // messaggio onesto col dettaglio "— …".
  await pg.waitForFunction(
    () =>
      Array.from(document.querySelectorAll("[data-sonner-toast]")).some((n) =>
        /split the image/i.test(n.textContent || ""),
      ),
    undefined,
    { timeout: 180_000 },
  );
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

// ── 3) REPRO del bug live 21/7: sorgente che il browser MOSTRA ma che
//        createImageBitmap NON decodifica (SVG senza width/height).
//        Col fix "se la vedi, ce l'hai" i pixel arrivano dall'elemento già
//        decodificato: il flusso deve superare la decodifica e fallire DOPO,
//        sul fetch del modello (hub bloccato) — mai più "could not be decoded".
{
  const { ctx, pg } = await newEditorPage({ blockHub: true });
  const svgUrl = await pg.evaluate(async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><rect width="80" height="60" fill="#0F172A"/><circle cx="40" cy="30" r="16" fill="#F59E0B"/></svg>';
    const url = "data:image/svg+xml;base64," + btoa(svg);
    // premessa A: createImageBitmap RIFIUTA questa sorgente (il bug originale)
    let bitmapFails = false;
    try {
      const blob = await (await fetch(url)).blob();
      await createImageBitmap(blob);
    } catch {
      bitmapFails = true;
    }
    // premessa B: eppure un <img> la MOSTRA (naturalWidth > 0)
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {});
    return { url, bitmapFails, naturalWidth: img.naturalWidth };
  });
  console.log(
    `  · premesse repro: bitmapFails=${svgUrl.bitmapFails} naturalWidth=${svgUrl.naturalWidth}`,
  );
  check(svgUrl.bitmapFails, "repro: createImageBitmap rifiuta l'SVG senza dimensioni");
  check(svgUrl.naturalWidth > 0, "repro: eppure l'<img> lo decodifica e lo mostra");

  // guardia al livello del MOTORE (il flusso UI ora degrada con grazia e non
  // mostra più l'errore grezzo): __removeBg con l'elemento già decodificato
  // deve SUPERARE la decodifica e fallire DOPO, sul fetch del modello.
  const engineErr = await pg.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {});
    try {
      await window.__removeBg(url, img);
      return "OK";
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  }, svgUrl.url);
  console.log("  · errore motore:", JSON.stringify(String(engineErr).slice(0, 120)));
  check(
    !/could not be decoded/i.test(String(engineErr)),
    "col fix la decodifica NON fallisce più (niente 'could not be decoded')",
  );
  check(
    /fetch|network|load/i.test(String(engineErr)),
    "…il motore arriva fino al fetch del modello (hub bloccato)",
  );
  await ctx.close();
}

// ── 4) Inferenza REALE (best-effort: gira dove l'hub è raggiungibile, es. CI) ──
{
  const { ctx, pg } = await newEditorPage({ blockHub: false });
  // il modello ora è SELF-HOSTED in /public/models (caricato da Marco 21/7):
  // l'inferenza reale gira OVUNQUE, sandbox compresa — niente più skip
  const modelOk = await pg.evaluate(async () => {
    try {
      const res = await fetch("/models/Xenova/modnet/onnx/model_quantized.onnx", {
        method: "HEAD",
        signal: AbortSignal.timeout(8000),
      });
      return res.ok;
    } catch {
      return false;
    }
  });
  check(modelOk, "il modello MODNet self-hostato è servito da /models");
  if (!modelOk) {
    console.log("  · SKIP inferenza reale: modello locale mancante");
  } else {
    // livello MOTORE (deterministico: non dipende dal giudizio semantico di
    // MODNet su forme sintetiche): lib bundlata + WASM da /ort + modello
    // dall'hub + inferenza + composizione RGBA → deve tornare un PNG.
    const r = await pg.evaluate(async () => {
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
      const url = v.toDataURL("image/png");
      const img = new Image();
      img.src = url;
      await img.decode();
      const out = await window.__removeBg(url, img);
      // misura la copertura della matte (su un cerchio rosso senza persone
      // MODNet può legittimamente rispondere "nessun soggetto" → alpha ~0)
      let alphaRatio = -1;
      if (typeof out === "string" && out.startsWith("data:image/png")) {
        const oi = new Image();
        oi.src = out;
        await oi.decode();
        const oc = document.createElement("canvas");
        oc.width = oi.naturalWidth;
        oc.height = oi.naturalHeight;
        const octx = oc.getContext("2d");
        octx.drawImage(oi, 0, 0);
        const d = octx.getImageData(0, 0, oc.width, oc.height).data;
        let on = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 10) on++;
        alphaRatio = on / (oc.width * oc.height);
      }
      return {
        ok: typeof out === "string" && out.startsWith("data:image/png"),
        len: (out || "").length,
        alphaRatio,
      };
    });
    console.log(
      `  · cutout: ok=${r.ok} len=${r.len} copertura=${(r.alphaRatio * 100).toFixed(1)}%`,
    );
    check(r.ok, "INFERENZA REALE: l'intera filiera (lib+wasm+modello locale) produce il PNG");
    check(r.len >= 100 && r.alphaRatio >= 0, "INFERENZA REALE: il PNG è valido e leggibile");
  }
  await ctx.close();
}

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Motore AI self-hosted: ${total - failures.length}/${total} verifiche superate`);
