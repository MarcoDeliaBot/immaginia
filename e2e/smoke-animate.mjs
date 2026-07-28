import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// ANIMAZIONI ED EXPORT (A1) — la prova che lo strumento FA qualcosa.
//
// Due cose vanno verificate, e la seconda è quella che di solito si salta:
//   1. che durante l'anteprima gli oggetti si MUOVANO davvero;
//   2. che finita l'anteprima tornino ESATTAMENTE dov'erano.
//
// La seconda conta di più. Un'anteprima che lascia gli elementi dove li ha
// portati non è un'anteprima: è una modifica non richiesta al disegno, e chi la
// subisce se ne accorge molto dopo — quando ha già salvato.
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

  await pg.evaluate(() => {
    const el = document.createElement("canvas");
    el.width = 300;
    el.height = 300;
    const c = el.getContext("2d");
    c.fillStyle = "#22c55e";
    c.fillRect(0, 0, 300, 300);
    window.__ed.addImage(el.toDataURL("image/png"));
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    undefined,
    { timeout: 20_000 },
  );
  await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    window.__ed.canvas.setActiveObject(img);
    window.__ed.canvas.requestRenderAll();
  });

  const pulsante = pg.locator('[data-testid="sidebar-animate"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 });
  await pulsante.click();
  await pg.locator('[data-testid="animate-sidebar"]').waitFor({ state: "visible", timeout: 10_000 });
  check(true, "il pulsante nella barra apre il pannello delle animazioni");

  // ── L'animazione si assegna all'oggetto selezionato ──
  await pg.locator('[data-testid="animate-entry"]').selectOption("scorri-su");
  await pg.waitForTimeout(400);
  const assegnata = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { entry: img?.anim?.entry ?? null, conta: window.__ed.animatedCount() };
  });
  check(assegnata.entry === "scorri-su", `l'animazione finisce sull'oggetto (${assegnata.entry})`);
  check(assegnata.conta === 1, `il pannello sa che c'e' un elemento animato (${assegnata.conta})`);

  // ── L'animazione sopravvive al salvataggio ──
  // Senza la chiave nel JSON, riaperto il progetto ogni entrata sarebbe persa,
  // e non ci sarebbe nessun errore a dirlo: solo un filmato tornato immobile.
  const salvata = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return JSON.stringify(img.toObject(["anim"])).includes("scorri-su");
  });
  check(salvata, "l'animazione entra nella serializzazione: riaperto il progetto c'e' ancora");

  const prima = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { left: img.left, top: img.top, opacity: img.opacity, scaleX: img.scaleX };
  });

  // ── 1 · durante l'anteprima gli oggetti si MUOVONO ──
  await pg.evaluate(() => window.__ed.animPlay(2));
  await pg.waitForTimeout(250);
  const durante = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { left: img.left, top: img.top, opacity: img.opacity, playing: window.__ed.animPlaying() };
  });
  check(durante.playing, "l'anteprima e' in corso");
  check(
    Math.abs(durante.top - prima.top) > 1 || Math.abs(durante.opacity - prima.opacity) > 0.05,
    `durante l'anteprima l'elemento si muove davvero (top ${Math.round(durante.top)} vs ${Math.round(prima.top)}, opacita' ${durante.opacity.toFixed(2)})`,
  );

  // ── 2 · LA VERIFICA CHE CONTA: finita l'anteprima torna dov'era ──
  await pg.evaluate(() => window.__ed.animStop());
  await pg.waitForTimeout(200);
  const dopo = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { left: img.left, top: img.top, opacity: img.opacity, scaleX: img.scaleX };
  });
  check(
    Math.abs(dopo.left - prima.left) < 0.01 && Math.abs(dopo.top - prima.top) < 0.01,
    `finita l'anteprima l'elemento e' tornato dov'era (${Math.round(dopo.left)},${Math.round(dopo.top)})`,
  );
  check(
    Math.abs(dopo.opacity - prima.opacity) < 0.01 && Math.abs(dopo.scaleX - prima.scaleX) < 0.001,
    "e con l'opacita' e l'ingrandimento di prima: l'anteprima non lascia tracce",
  );

  // ── 3 · l'anteprima finisce da sola ──
  await pg.evaluate(() => window.__ed.animPlay(0.6));
  await pg.waitForFunction(() => !window.__ed.animPlaying(), undefined, { timeout: 8000 });
  check(true, "l'anteprima si ferma da sola alla fine della durata");

  // ── 4 · la strada dell'export e' cablata e il browser sa che formato usare ──
  //
  // ── QUELLO CHE QUESTA PROVA NON PUO' FARE, DETTO CHIARO ──
  // La registrazione vera manda in CRASH il guscio senza interfaccia con cui
  // girano le prove: prima con H.264 (OpenH264 va in eccezione), poi anche in
  // WebM, perche' li' la scheda grafica e' emulata via software. Non e' un
  // difetto del codice — su un browser vero funziona — ma non e' verificabile
  // QUI, e far girare una prova che fa cadere il browser sarebbe peggio che non
  // averla.
  //
  // Quindi si verifica tutto cio' che PUO' essere verificato senza invocare il
  // codificatore: che il browser dichiari un formato, che il canvas sappia
  // farsi filmare, e che la funzione esista con la firma giusta. Il resto e'
  // scritto qui sopra invece che nascosto sotto un verde.
  const strada = await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const el = canvas.lowerCanvasEl;
    const formati = [
      "video/mp4;codecs=avc1",
      "video/mp4",
      "video/webm;codecs=vp9",
      "video/webm",
    ];
    return {
      registratore: typeof MediaRecorder !== "undefined",
      formato: formati.find((m) => MediaRecorder.isTypeSupported(m)) ?? null,
      filmabile: typeof el?.captureStream === "function",
      funzione: typeof window.__ed.animExport === "function",
    };
  });
  check(strada.registratore, "il browser ha un registratore");
  check(Boolean(strada.formato), `sa scrivere un formato video (${strada.formato})`);
  check(strada.filmabile, "il canvas del foglio si sa far filmare (captureStream)");
  check(strada.funzione, "l'export e' agganciato all'editor");

  // ── 5 · dopo tutto questo il foglio e' intatto ──
  const finale = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    return { left: img.left, top: img.top, opacity: img.opacity };
  });
  check(
    Math.abs(finale.left - prima.left) < 0.01 && Math.abs(finale.opacity - prima.opacity) < 0.01,
    "il disegno e' esattamente quello di partenza",
  );
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(`\n${failures.length ? "✗" : "✓"} animazioni: ${total - failures.length}/${total}`);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
