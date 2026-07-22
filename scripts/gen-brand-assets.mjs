// Genera gli asset brand (og.png 1200x630 + icone PWA) con il marchio VERO
// di Immaginia (spark ✦ + wordmark Fraunces italic, "i" viola) al posto del
// logo residuo del template di partenza. Uso: node scripts/gen-brand-assets.mjs
import { chromium } from "playwright";

const SPARK = "M12 0c.55 6.1 5.85 11.4 12 12-6.15.6-11.45 5.9-12 12-.55-6.1-5.85-11.4-12-12C6.15 11.4 11.45 6.1 12 0Z";

const og = `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@1,600;1,700&display=swap" rel="stylesheet">
<style>
  *{margin:0;box-sizing:border-box}
  body{width:1200px;height:630px;overflow:hidden;position:relative;
    font-family:system-ui,-apple-system,sans-serif;
    background:linear-gradient(135deg,#ffffff 0%,#f6f3ff 55%,#fdf1fb 100%)}
  .blob{position:absolute;border-radius:50%;filter:blur(90px);opacity:.5}
  .b1{width:520px;height:520px;right:-140px;top:-180px;background:#c4b5fd}
  .b2{width:420px;height:420px;right:120px;bottom:-220px;background:#fbcfe8}
  .b3{width:300px;height:300px;left:-120px;bottom:-120px;background:#fed7aa;opacity:.45}
  .wrap{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 96px}
  .row{display:flex;align-items:center;gap:28px}
  .wm{font-family:'Fraunces',Georgia,serif;font-style:italic;font-weight:600;
    font-size:150px;letter-spacing:-.02em;color:#1e1b2e;line-height:1}
  .wm i{font-style:italic;color:#7C3AED}
  .beta{align-self:flex-start;margin-top:18px;margin-left:6px;background:rgba(124,58,237,.1);color:#7C3AED;
    font-weight:700;font-size:26px;letter-spacing:.08em;padding:8px 22px;border-radius:999px}
  .tag{margin-top:44px;font-size:46px;font-weight:600;color:#332f45;letter-spacing:-.01em}
  .sub{margin-top:18px;font-size:32px;color:#6b6580}
  .url{position:absolute;left:100px;bottom:52px;font-size:30px;font-weight:600;color:#7C3AED}
</style></head><body>
  <div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
  <div class="wrap">
    <div class="row">
      <svg width="120" height="120" viewBox="0 0 24 24" fill="#7C3AED"><path d="${SPARK}"/></svg>
      <div class="wm">immag<i>i</i>nia</div>
      <div class="beta">BETA</div>
    </div>
    <div class="tag">Everything Canva charges you for. Free.</div>
    <div class="sub">Graphic editor · Pro photo retouching · AI — Made in Italy</div>
  </div>
  <div class="url">www.immaginia.com</div>
</body></html>`;

const icon = (size) => `<!doctype html><html><head><style>
  *{margin:0}body{width:${size}px;height:${size}px;display:grid;place-items:center;
  background:linear-gradient(135deg,#7C3AED 0%,#c026d3 55%,#fb923c 100%)}
</style></head><body>
  <svg width="${Math.round(size * 0.56)}" height="${Math.round(size * 0.56)}" viewBox="0 0 24 24" fill="#ffffff"><path d="${SPARK}"/></svg>
</body></html>`;

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const shot = async (html, w, h, path) => {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  await pg.setContent(html, { waitUntil: "networkidle" }).catch(() => {});
  await pg.evaluate(() => document.fonts?.ready).catch(() => {});
  await pg.waitForTimeout(700);
  await pg.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h } });
  await pg.close();
  console.log("creato", path);
};

await shot(og, 1200, 630, "public/og.png");
await shot(icon(512), 512, 512, "public/icon-512.png");
await shot(icon(192), 192, 192, "public/icon-192.png");
await b.close();
