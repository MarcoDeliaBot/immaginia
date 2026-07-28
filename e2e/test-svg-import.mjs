import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// IMPORT SVG COME LIVELLI — le IMMAGINI incorporate non devono perdersi.
// Bug: fabric.loadSVGFromString legge <image> via xlink:href (SVG 1.1); l'SVG 2
// moderno (molti export, incluso Canva) usa il semplice href → fabric le scarta.
// Qui verifichiamo che, sia con href sia con xlink:href, l'immagine entri come
// livello; e che le forme continuino a entrare.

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

const newEditorPage = async () => {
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
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
  );
  await pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg };
};

// importa un SVG e conta gli oggetti immagine/forma risultanti
const importAndCount = (pg, variant) =>
  pg.evaluate(async (kind) => {
    const mk = (c) => {
      const v = document.createElement("canvas");
      v.width = 20;
      v.height = 20;
      const x = v.getContext("2d");
      x.fillStyle = c;
      x.fillRect(0, 0, 20, 20);
      return v.toDataURL("image/png");
    };
    const png = mk("#22C55E");
    let svg;
    if (kind === "plain") {
      // SVG 2: href semplice, nessun xlink
      svg = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><rect x="0" y="0" width="40" height="40" fill="#EF4444"/><image href="${png}" x="60" y="60" width="40" height="40"/></svg>`;
    } else if (kind === "xlink") {
      // SVG 1.1: xlink:href classico
      svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="140" height="140"><rect x="0" y="0" width="40" height="40" fill="#EF4444"/><image xlink:href="${png}" x="60" y="60" width="40" height="40"/></svg>`;
    } else {
      // solo forme
      svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect x="0" y="0" width="50" height="50" fill="#2563EB"/><circle cx="90" cy="90" r="20" fill="#F59E0B"/></svg>`;
    }
    const ed = window.__ed;
    const n = await ed.importSvgAsLayers(svg);
    await new Promise((r) => setTimeout(r, 300));
    const objs = ed.canvas.getObjects();
    // il progetto SALVATO deve contenere il src dell'immagine (data URL):
    // altrimenti l'immagine sparirebbe al ricaricamento.
    const savedHasImg = JSON.stringify(ed.canvas.toJSON(["src"])).includes("data:image");
    return {
      returned: n,
      images: objs.filter((o) => o.type === "image").length,
      shapes: objs.filter((o) => /rect|circle|path|polygon|ellipse|group/.test(o.type || "")).length,
      savedHasImg,
    };
  }, variant);

// 1) href semplice (SVG 2) — l'immagine DEVE entrare
{
  const { ctx, pg } = await newEditorPage();
  const r = await importAndCount(pg, "plain");
  console.log("  · plain href →", JSON.stringify(r));
  check(r.images >= 1, "href semplice (SVG 2): l'immagine incorporata entra come livello");
  check(r.savedHasImg, "href semplice: l'immagine SOPRAVVIVE al salvataggio (src nel JSON)");
  await ctx.close();
}

// 2) xlink:href (SVG 1.1) — deve continuare a funzionare
{
  const { ctx, pg } = await newEditorPage();
  const r = await importAndCount(pg, "xlink");
  console.log("  · xlink:href →", JSON.stringify(r));
  check(r.images >= 1, "xlink:href (SVG 1.1): l'immagine incorporata entra come livello");
  check(r.savedHasImg, "xlink:href: l'immagine SOPRAVVIVE al salvataggio (src nel JSON)");
  await ctx.close();
}

// 3) solo forme — nessuna regressione
{
  const { ctx, pg } = await newEditorPage();
  const r = await importAndCount(pg, "shapes");
  console.log("  · shapes →", JSON.stringify(r));
  check(r.shapes >= 1, "forme: rettangolo/cerchio entrano come livelli");
  await ctx.close();
}

// PNG 1×1 (per servire un'immagine "esterna" dal route Playwright)
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

// 4) IMMAGINE ESTERNA (CORS ok) — deve essere PRE-INCORPORATA in base64 ([A13])
{
  const { ctx, pg } = await newEditorPage();
  // finge una CDN esterna che risponde con CORS aperto → la fetch riesce
  await pg.route("https://ext.example/ok.png", (r) =>
    r.fulfill({
      status: 200,
      contentType: "image/png",
      headers: { "access-control-allow-origin": "*" },
      body: PNG,
    }),
  );
  const r = await pg.evaluate(async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="120" height="120"><image xlink:href="https://ext.example/ok.png" x="10" y="10" width="60" height="60"/></svg>`;
    const res = await window.__ed.importSvgAsLayers(svg);
    const s = JSON.stringify(window.__ed.canvas.toJSON(["src"]));
    return { res, hasData: s.includes("data:image"), hasExt: s.includes("ext.example") };
  });
  console.log("  · external ok →", JSON.stringify(r));
  check(r.res.inlined >= 1, "immagine esterna (CORS ok): incorporata in base64");
  check(r.hasData && !r.hasExt, "nel progetto salvato c'è il data URL, non l'URL esterno");
  check(r.res.failed === 0, "nessun fallimento quando l'immagine si scarica");
  await ctx.close();
}

// 5) IMMAGINE ESTERNA che NON si scarica — conteggiata come fallita ([A13])
{
  const { ctx, pg } = await newEditorPage();
  await pg.route("https://ext.example/bad.png", (r) => r.abort());
  const r = await pg.evaluate(async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><image href="https://ext.example/bad.png" x="10" y="10" width="60" height="60"/></svg>`;
    const res = await window.__ed.importSvgAsLayers(svg);
    return { res };
  });
  console.log("  · external fail →", JSON.stringify(r));
  check(r.res.failed >= 1, "immagine esterna non scaricabile: contata come fallita");
  check(r.res.inlined === 0, "nessuna incorporata quando il download fallisce");
  await ctx.close();
}

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Import SVG: ${total - failures.length}/${total} verifiche superate`);
