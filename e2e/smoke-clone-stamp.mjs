import { chromium } from "playwright";

// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE — la prova che nessun test faceva, e che sarebbe servita.
//
// Il timbro è stato consegnato tre volte e tre volte Marco ha trovato qualcosa
// che non andava: la prima non aveva un pulsante che lo aprisse, la seconda
// spostava l'immagine invece di dipingerci sopra, la terza riscriveva la foto
// originale e non mostrava niente sotto il puntatore.
//
// Tutte e tre le volte `tsc` era pulito, i test unitari verdi e il contratto dei
// plugin al completo. Perché nessuno di quei controlli guarda la sola cosa che
// conta davvero: **che lo strumento faccia qualcosa di visibile, e che non
// rompa quello che c'era**.
//
// Questa prova apre l'editor vero, mette una foto, timbra, e verifica tre
// promesse:
//
//   1. il tondo del pennello SI VEDE, anche prima di scegliere la sorgente;
//   2. timbrando nasce un LIVELLO NUOVO;
//   3. la foto di partenza NON viene toccata.
//
// La terza è quella che vale di più: è la promessa scritta in sei documenti, e
// se un giorno il timbro tornasse distruttivo questa riga se ne accorgerebbe
// prima dell'utente.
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
  await pg.goto("http://localhost:3000/demo", {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // Una foto finta ma vera: due metà di colore diverso, così una pennellata
  // dall'una all'altra si vede sul serio.
  const src = await pg.evaluate(async () => {
    const el = document.createElement("canvas");
    el.width = 400;
    el.height = 300;
    const c = el.getContext("2d");
    c.fillStyle = "#1d4ed8";
    c.fillRect(0, 0, 200, 300);
    c.fillStyle = "#f59e0b";
    c.fillRect(200, 0, 200, 300);
    const url = el.toDataURL("image/png");
    window.__ed.addImage(url);
    return url;
  });

  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    undefined,
    { timeout: 20_000 },
  );

  const prima = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    window.__ed.canvas.setActiveObject(img);
    window.__ed.canvas.requestRenderAll();
    return { src: img.getSrc(), oggetti: window.__ed.canvas.getObjects().length };
  });
  check(Boolean(prima.src), "la foto di prova è sul foglio ed è selezionata");

  // ── Si apre il timbro dalla barra. Se il pulsante non c'è, lo strumento è
  //    irraggiungibile: è esattamente il difetto della prima consegna. ──
  const pulsante = pg.locator('[data-testid="toolbar-clone-stamp"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 });
  await pulsante.click();
  await pg.locator('[data-testid="clone-stamp-sidebar"]').waitFor({
    state: "visible",
    timeout: 10_000,
  });
  check(true, "il pulsante nella barra apre il pannello del timbro");

  // Il centro del foglio, in coordinate di pagina.
  const centro = await pg.evaluate(() => {
    const el = document.querySelector("canvas.upper-canvas");
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  });

  // ── 1 · IL TONDO SI VEDE, ANCHE SENZA SORGENTE ──
  await pg.mouse.move(centro.x, centro.y);
  await pg.mouse.move(centro.x + 4, centro.y + 4);
  await pg.waitForTimeout(200);
  const veloDisegnato = await pg.evaluate(() => {
    const ctxTop = window.__ed.canvas.contextTop;
    const d = ctxTop.getImageData(0, 0, ctxTop.canvas.width, ctxTop.canvas.height).data;
    let opachi = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) opachi++;
    return opachi;
  });
  check(veloDisegnato > 50, `il tondo del pennello si vede (${veloDisegnato} pixel disegnati)`);

  // ── 2 · SI SCEGLIE LA SORGENTE E SI TIMBRA ──
  await pg.locator('[data-testid="stamp-pick"]').click();
  await pg.mouse.click(centro.x - 80, centro.y);
  await pg.waitForTimeout(150);

  await pg.mouse.move(centro.x + 60, centro.y);
  await pg.mouse.down();
  for (let i = 0; i <= 10; i++) {
    await pg.mouse.move(centro.x + 60 + i * 4, centro.y + i * 2);
  }
  await pg.mouse.up();
  await pg.waitForTimeout(600);

  const dopo = await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const img = objs.find((o) => o.type === "image" && !o.retouchOf);
    const retouch = objs.find((o) => o.retouchOf);
    return {
      src: img?.getSrc(),
      ritocco: Boolean(retouch),
      legato: retouch?.retouchOf === img?.objectId,
      oggetti: objs.length,
    };
  });

  check(dopo.ritocco, "timbrando nasce un livello di ritocco nuovo");
  check(dopo.legato, "il livello di ritocco è legato alla sua foto");
  check(
    dopo.oggetti === prima.oggetti + 1,
    `è nato UN livello, non uno per pennellata (${prima.oggetti} → ${dopo.oggetti})`,
  );

  // ── 3 · LA PROMESSA CHE VALE DI PIÙ ──
  check(
    dopo.src === prima.src,
    "la foto di partenza NON è stata toccata: il ritocco è tutto sul livello nuovo",
  );

  // ── 4 · E il ritocco segue la foto, anche col pannello chiuso ──
  await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const img = objs.find((o) => o.type === "image" && !o.retouchOf);
    img.set({ left: (img.left ?? 0) + 120, top: (img.top ?? 0) + 40 });
    window.__ed.canvas.fire("object:modified", { target: img });
  });
  const incollato = await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const img = objs.find((o) => o.type === "image" && !o.retouchOf);
    const retouch = objs.find((o) => o.retouchOf);
    return retouch && img && retouch.left === img.left && retouch.top === img.top;
  });
  check(incollato, "spostando la foto il ritocco la segue, invece di restare indietro");
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} timbro clone: ${total - failures.length}/${total}`,
);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
