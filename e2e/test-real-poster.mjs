import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import fs from "fs";

// ═══ PROVA CON POSTER REALISTICO (21/7, richiesta esplicita di Marco:
// "fai le prove prima") ══════════════════════════════════════════════════════
// Replica FOTOGRAFICA del suo poster (montagne rumorose, donna in giacca
// crema, cornice bianca, 3 scritte IMMAGINIA di cui una sovrapposta alla
// persona). Verifiche:
//   A. motore testo REALE (__decompose): cosa estrae davvero l'OCR qui;
//   B. catena ricostruzione sfondo (inpaintMasked con matte della donna):
//      i pixel sotto al soggetto DEVONO cambiare — è la prova che lo sfondo
//      viene davvero ricostruito;
//   C. flusso completo dal bottone + SPOSTAMENTO del soggetto per mostrare
//      lo sfondo ricostruito sotto → screenshot per Marco.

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
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
const pg = await ctx.newPage();
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "e2e", name: "T", email: "e@t.local" }, expires: "2027-01-01T00:00:00Z" }) }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);
// come sul live di Marco quando il modello non è disponibile: hub bloccato
await pg.route("https://huggingface.co/**", (r) => r.abort());
await pg.route("https://*.huggingface.co/**", (r) => r.abort());

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__decompose && window.__inpaint), undefined, { timeout: 45_000 });

// ── genera la replica del poster (fotografica: gradienti + rumore) ─────────
await pg.evaluate(() => {
  const W = 800, H = 1200;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#9fc0dc"); sky.addColorStop(0.5, "#c9dcea"); sky.addColorStop(1, "#e8eef4");
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const range = (baseY, amp, color) => {
    x.beginPath(); x.moveTo(0, H);
    for (let px = 0; px <= W; px += 12) {
      const y = baseY + Math.sin(px / 47) * amp * 0.5 + (rnd() - 0.5) * amp;
      x.lineTo(px, y);
    }
    x.lineTo(W, H); x.closePath(); x.fillStyle = color; x.fill();
  };
  range(430, 190, "#5d6b7a");
  range(570, 220, "#8fa3b5");
  range(780, 200, "#dfe8f0");
  const id = x.getImageData(0, 0, W, H);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (rnd() - 0.5) * 16;
    id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n;
  }
  x.putImageData(id, 0, 0);
  x.strokeStyle = "#ffffff"; x.lineWidth = 6;
  x.strokeRect(180, 260, 440, 700);
  // donna
  x.fillStyle = "#3a2e28"; x.beginPath(); x.ellipse(400, 385, 46, 58, 0, 0, 7); x.fill();
  x.fillStyle = "#d9b39c"; x.beginPath(); x.ellipse(400, 402, 36, 46, 0, 0, 7); x.fill();
  x.fillStyle = "#efe8d6";
  x.beginPath();
  x.moveTo(255, H); x.lineTo(282, 565); x.quadraticCurveTo(400, 468, 518, 565); x.lineTo(545, H);
  x.closePath(); x.fill();
  x.fillStyle = "#fbf9f2";
  x.beginPath(); x.moveTo(352, 520); x.lineTo(400, 625); x.lineTo(362, 705); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(448, 520); x.lineTo(400, 625); x.lineTo(438, 705); x.closePath(); x.fill();
  x.fillStyle = "#b3252e"; x.beginPath(); x.arc(400, 662, 22, 0, 7); x.fill();
  x.fillStyle = "#8e1b23"; x.beginPath(); x.arc(393, 655, 9, 0, 7); x.fill();
  // scritte
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = "bold 92px Arial"; x.fillText("IMMAGINIA", 400, 150);
  x.font = "bold 34px Arial"; x.fillText("studio creativo", 400, 205);
  x.font = "bold 84px Arial"; x.fillText("IMMAGINIA", 400, 618);
  x.font = "bold 88px Arial"; x.fillText("IMMAGINIA", 400, 1108);
  window.__poster = c.toDataURL("image/png");
});

// ── A) MOTORE TESTO REALE sul poster ───────────────────────────────────────
{
  const r = await pg.evaluate(async () => {
    const el = new Image();
    el.src = window.__poster;
    await el.decode();
    const t0 = performance.now();
    let out = null;
    let err = "";
    try {
      out = await window.__decompose(window.__poster, undefined, el);
    } catch (e) {
      err = e instanceof Error ? e.message : String(e);
    }
    return {
      ms: Math.round(performance.now() - t0),
      err,
      blocks: out ? out.blocks.map((b) => ({ text: b.text.slice(0, 40), x: b.x, y: b.y, w: b.w, h: b.h })) : null,
    };
  });
  console.log(`  · OCR reale sul poster (${r.ms}ms):`, JSON.stringify(r.blocks ?? r.err ?? "null"));
  check(!r.err, "motore testo: nessun errore sul poster fotografico");
  // informativo, non bloccante: quante scritte trova DAVVERO tesseract qui
  const found = (r.blocks ?? []).map((b) => b.text.toUpperCase()).join(" ");
  console.log(`  · scritte estratte: ${r.blocks ? r.blocks.length : 0} → ${JSON.stringify(found.slice(0, 80))}`);
  // asticella fissata da Marco (21/7): "manca studio creativo" → ora l'OCR V2
  // (PaddleOCR self-hostato) DEVE leggerlo, insieme ad almeno 2 IMMAGINIA
  check(/STUDIO CREATIVO/.test(found), "OCR V2: legge 'studio creativo' (il caso che mancava)");
  check((found.match(/MMAGINIA/g) || []).length >= 2, "OCR V2: legge almeno 2 titoli IMMAGINIA");
}

// ── B) CATENA RICOSTRUZIONE SFONDO: la matte della donna → inpaint ─────────
{
  const r = await pg.evaluate(async () => {
    const el = new Image();
    el.src = window.__poster;
    await el.decode();
    // matte della donna (testa+giacca), come uscirebbe dallo scontorno
    const W = el.naturalWidth, H = el.naturalHeight;
    const mask = document.createElement("canvas");
    mask.width = W; mask.height = H;
    const mx = mask.getContext("2d");
    mx.fillStyle = "#ffffff";
    mx.beginPath(); mx.ellipse(400, 400, 60, 75, 0, 0, 7); mx.fill();
    mx.beginPath(); mx.moveTo(255, H); mx.lineTo(282, 565); mx.quadraticCurveTo(400, 468, 518, 565); mx.lineTo(545, H); mx.closePath(); mx.fill();

    const before = (() => {
      const p = document.createElement("canvas"); p.width = W; p.height = H;
      const px = p.getContext("2d"); px.drawImage(el, 0, 0);
      return px.getImageData(395, 795, 1, 1).data.slice(0, 3); // giacca crema
    })();

    const t0 = performance.now();
    const outUrl = window.__inpaint.inpaintMasked(el, mask);
    const ms = Math.round(performance.now() - t0);

    const outEl = new Image();
    outEl.src = outUrl;
    await outEl.decode();
    const p2 = document.createElement("canvas"); p2.width = W; p2.height = H;
    const p2x = p2.getContext("2d"); p2x.drawImage(outEl, 0, 0);
    const after = p2x.getImageData(395, 795, 1, 1).data.slice(0, 3);
    const sky = p2x.getImageData(60, 80, 1, 1).data.slice(0, 3);
    window.__rebuiltBg = outUrl; // per la fase C
    return { ms, before: Array.from(before), after: Array.from(after), sky: Array.from(sky) };
  });
  console.log(`  · inpaint donna: ${r.ms}ms · giacca prima=${r.before} dopo=${r.after} · cielo=${r.sky}`);
  const changed = Math.abs(r.before[0] - r.after[0]) + Math.abs(r.before[1] - r.after[1]) + Math.abs(r.before[2] - r.after[2]) > 40;
  check(changed, "sfondo RICOSTRUITO: sotto la donna i pixel cambiano davvero");
  check(r.ms < 30_000, `la ricostruzione resta sotto i 30s (${(r.ms / 1000).toFixed(1)}s)`);
}

// ── C) FLUSSO COMPLETO + soggetto SPOSTATO per mostrare lo sfondo ──────────
{
  await pg.evaluate(async () => {
    window.__ed.addImage(window.__poster);
    await new Promise((r) => setTimeout(r, 700));
  });
  await scattoDiagnostico(pg, { path: "/tmp/poster-1-prima.png" });

  // scomposizione con la matte "vera" (soggetto = donna ritagliata dal poster)
  await pg.evaluate(async () => {
    const el = new Image();
    el.src = window.__poster;
    await el.decode();
    const W = el.naturalWidth, H = el.naturalHeight;
    // cutout della donna: poster mascherato dalla stessa matte
    const cut = document.createElement("canvas");
    cut.width = W; cut.height = H;
    const cx = cut.getContext("2d");
    cx.beginPath(); cx.ellipse(400, 400, 60, 75, 0, 0, 7);
    cx.moveTo(255, H); cx.lineTo(282, 565); cx.quadraticCurveTo(400, 468, 518, 565); cx.lineTo(545, H); cx.closePath();
    cx.clip();
    cx.drawImage(el, 0, 0);
    const target = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    window.__ed.canvas.setActiveObject(target);
    let blocks = [];
    try {
      const dec = await window.__decompose(window.__poster, undefined, el);
      if (dec) blocks = dec.blocks;
    } catch {}
    window.__ed.replaceWithDecomposition(
      {
        backgroundUrl: window.__rebuiltBg,
        subjectUrl: cut.toDataURL("image/png"),
        blocks,
        naturalWidth: W,
        naturalHeight: H,
      },
      target,
    );
    await new Promise((r) => setTimeout(r, 900));
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length === 2,
    undefined,
    { timeout: 15_000 },
  );
  await scattoDiagnostico(pg, { path: "/tmp/poster-2-scomposto.png" });

  // SPOSTA il soggetto a destra: sotto deve apparire lo sfondo RICOSTRUITO
  const r = await pg.evaluate(async () => {
    const ed = window.__ed;
    ed.canvas.discardActiveObject();
    const imgs = ed.canvas.getObjects().filter((o) => o.type === "image");
    const subj = imgs.find((o) => o.label === "Soggetto");
    const bg = imgs.find((o) => o.label === "Sfondo (ricostruito)");
    if (subj) {
      subj.set({ left: (subj.left ?? 0) + 430 });
      subj.setCoords();
      ed.canvas.setActiveObject(subj);
      ed.canvas.renderAll();
    }
    await new Promise((r) => setTimeout(r, 400));
    return {
      hasSubj: !!subj,
      hasBg: !!bg,
      texts: ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
    };
  });
  await scattoDiagnostico(pg, { path: "/tmp/poster-3-soggetto-spostato.png" });
  check(r.hasSubj && r.hasBg, "flusso: livelli Soggetto + Sfondo (ricostruito) presenti");
  console.log(`  · textbox creati: ${r.texts}`);
  console.log("  · screenshot: /tmp/poster-1-prima.png · poster-2-scomposto.png · poster-3-soggetto-spostato.png");
}

// ── D) FLUSSO REALE COMPLETO con BiRefNet 512 SELF-HOSTED ─────────────────
// Qui niente matte finte: OCR vero + scontorno vero + inpaint vero, dal
// BOTTONE. È il collaudo che mancava dall'inizio.
{
  const ctx2 = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  const pg2 = await ctx2.newPage();
  await pg2.route("**/api/auth/session**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "e2e", name: "T", email: "e@t.local" }, expires: "2027-01-01T00:00:00Z" }) }),
  );
  await pg2.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
  );
  await pg2.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
  // Il modello arriva dal CDN soltanto al primo uso e resta nella cache del browser.
  await pg2.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg2.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  const modelOk = await pg2.evaluate(async () => {
    try {
      const r = await fetch(
        "https://huggingface.co/studioludens/birefnet-lite-512/resolve/4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7/onnx/model_fp16.onnx",
        { method: "HEAD" },
      );
      return r.ok;
    } catch {
      return false;
    }
  });
  check(modelOk, "BiRefNet 512 versionato raggiungibile dal CDN");

  // stesso poster replica (rigenerato in questo contesto)
  await pg2.evaluate(async () => {
    const W = 800, H = 1200;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    const sky = x.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#9fc0dc"); sky.addColorStop(0.5, "#c9dcea"); sky.addColorStop(1, "#e8eef4");
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    let seed = 42;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const range = (baseY, amp, color) => {
      x.beginPath(); x.moveTo(0, H);
      for (let px = 0; px <= W; px += 12) {
        const y = baseY + Math.sin(px / 47) * amp * 0.5 + (rnd() - 0.5) * amp;
        x.lineTo(px, y);
      }
      x.lineTo(W, H); x.closePath(); x.fillStyle = color; x.fill();
    };
    range(430, 190, "#5d6b7a"); range(570, 220, "#8fa3b5"); range(780, 200, "#dfe8f0");
    const id = x.getImageData(0, 0, W, H);
    for (let i = 0; i < id.data.length; i += 4) { const n = (rnd() - 0.5) * 16; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
    x.putImageData(id, 0, 0);
    x.strokeStyle = "#ffffff"; x.lineWidth = 6; x.strokeRect(180, 260, 440, 700);
    x.fillStyle = "#3a2e28"; x.beginPath(); x.ellipse(400, 385, 46, 58, 0, 0, 7); x.fill();
    x.fillStyle = "#d9b39c"; x.beginPath(); x.ellipse(400, 402, 36, 46, 0, 0, 7); x.fill();
    x.fillStyle = "#efe8d6"; x.beginPath(); x.moveTo(255, H); x.lineTo(282, 565); x.quadraticCurveTo(400, 468, 518, 565); x.lineTo(545, H); x.closePath(); x.fill();
    x.fillStyle = "#fbf9f2";
    x.beginPath(); x.moveTo(352, 520); x.lineTo(400, 625); x.lineTo(362, 705); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(448, 520); x.lineTo(400, 625); x.lineTo(438, 705); x.closePath(); x.fill();
    x.fillStyle = "#b3252e"; x.beginPath(); x.arc(400, 662, 22, 0, 7); x.fill();
    x.fillStyle = "#ffffff"; x.textAlign = "center";
    x.font = "bold 92px Arial"; x.fillText("IMMAGINIA", 400, 150);
    x.font = "bold 34px Arial"; x.fillText("studio creativo", 400, 205);
    x.font = "bold 84px Arial"; x.fillText("IMMAGINIA", 400, 618);
    x.font = "bold 88px Arial"; x.fillText("IMMAGINIA", 400, 1108);
    window.__ed.addImage(c.toDataURL("image/png"));
    await new Promise((r) => setTimeout(r, 700));
  });
  await pg2.waitForSelector('[data-testid="toolbar-magic-layers"]', { timeout: 10_000 });
  await pg2.click('[data-testid="toolbar-magic-layers"]');
  await pg2.waitForSelector('[data-testid="magic-layers-run"]', { timeout: 10_000 });
  const t0 = Date.now();
  await pg2.click('[data-testid="magic-layers-run"]');
  // OCR (2 passate) + BiRefNet WASM single-thread + inpaint: tempo generoso (CI lenta)
  await pg2.waitForFunction(
    () =>
      Array.from(document.querySelectorAll("[data-sonner-toast]")).some((n) =>
        /editable layers|livelli modificabili|split the image/i.test(n.textContent || ""),
      ),
    undefined,
    { timeout: 300_000 },
  );
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  await pg2.waitForTimeout(600);
  const r = await pg2.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const toasts = Array.from(document.querySelectorAll("[data-sonner-toast]"))
      .map((n) => n.textContent || "")
      .join(" | ");
    return {
      images: objs.filter((o) => o.type === "image").length,
      labels: objs.filter((o) => o.type === "image").map((o) => o.label || "?"),
      texts: objs.filter((o) => o.type === "textbox").map((o) => (o.text || "").slice(0, 20)),
      toasts: toasts.slice(0, 140),
    };
  });
  console.log(`  · FLUSSO REALE in ${secs}s → immagini=${JSON.stringify(r.labels)} testi=${JSON.stringify(r.texts)}`);
  console.log("  · toast:", JSON.stringify(r.toasts));
  check(
    /editable layers|livelli modificabili/i.test(r.toasts),
    "flusso REALE: la scomposizione completa RIESCE (toast di successo)",
  );
  // ── IL TETTO A DUE IMMAGINI ERA LA REGOLA DI IERI (29/7, dopo la voce 2i) ──
  // Fin qui il limite era «1 o 2 immagini»: sfondo ricostruito piu', al
  // massimo, UN soggetto — perche' la matte di BiRefNet veniva incollata
  // sempre in un livello solo. Dal 29/7 non e' piu' vero: le macchie separate
  // della matte diventano livelli distinti («Oggetto 1», «Oggetto 2»…), ed e'
  // esattamente la funzione che la voce 2i ha consegnato. Su questo poster ne
  // escono quattro, e il tetto vecchio le dichiarava un difetto.
  //
  // Il messaggio era anche PEGGIO del controllo: diceva «soggetto scartato
  // dalla guardia» — una diagnosi inventata, che con cinque livelli non
  // c'entrava niente. Un test che fallisce dando la causa sbagliata fa cercare
  // il difetto dove non e'.
  //
  // La regola nuova segue il fatto: mai zero, lo sfondo ricostruito c'e'
  // sempre, gli altri livelli si chiamano come impone la voce 2i, e sopra otto
  // oggetti il modulo torna a uno solo — quindi nove e' il massimo possibile.
  const sfondi = r.labels.filter((l) => /sfondo/i.test(l)).length;
  const nominatiBene = r.labels.every((l) => /sfondo|soggetto|oggetto \d+/i.test(l));
  check(
    r.images >= 1 && r.images <= 9 && sfondi === 1 && nominatiBene,
    `flusso REALE: sfondo ricostruito + oggetti separati (immagini=${r.images}, livelli=${JSON.stringify(r.labels)})`,
  );
  check(
    r.texts.some((t) => /IMMAGINIA/i.test(t)),
    "flusso REALE: almeno una IMMAGINIA come testo modificabile",
  );
  // il soggetto spostato per la prova visiva
  await pg2.evaluate(() => {
    const ed = window.__ed;
    ed.canvas.discardActiveObject();
    const subj = ed.canvas.getObjects().find((o) => o.type === "image" && o.label === "Soggetto");
    if (subj) {
      subj.set({ left: (subj.left ?? 0) + 430 });
      subj.setCoords();
      ed.canvas.setActiveObject(subj);
      ed.canvas.renderAll();
    }
  });
  await pg2.waitForTimeout(400);
  await scattoDiagnostico(pg2, { path: "/tmp/poster-4-birefnet-vero.png" });
  console.log("  · screenshot: /tmp/poster-4-birefnet-vero.png");
  await ctx2.close();
}

await browser.close();

for (const f of ["/tmp/poster-1-prima.png", "/tmp/poster-2-scomposto.png", "/tmp/poster-3-soggetto-spostato.png", "/tmp/poster-4-birefnet-vero.png"]) {
  if (!fs.existsSync(f)) console.log("  (manca screenshot:", f, ")");
}

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Poster reale: ${total - failures.length}/${total} verifiche superate`);
