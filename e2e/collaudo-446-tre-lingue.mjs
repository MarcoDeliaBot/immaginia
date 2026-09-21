// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 446 — COLLAUDO DAL VIVO, VOCE 156: TRE LINGUE, TRE ALFABETI.
//
// Il giro utente tre volte, su immagini FRESCE (il disegno della voce: la
// traduzione rimpiazza l'immagine con sfondo+caselle, quindi ogni lingua
// riparte da un'immagine nuova con le stesse TRE scritte italiane):
//   it → inglese    (alfabeto latino, con una traduzione INFEDELE in agguato)
//   it → arabo      (alfabeto right-to-left)
//   it → giapponese (silabari, niente spazi)
//
// La rotta di traduzione è IN SCATOLA nel browser (Playwright route): su
// questa macchina non c'è OPENROUTER_API_KEY e la lettera VIETA le chiamate
// a pagamento. Tutto il resto è vero — OCR Paddle nel browser, protocollo
// della rotta, verificaFedelta, adattaDimensione, la transazione fabric con
// un solo annulla. Il QUARTO giro non mette in scatola niente: parla con la
// rotta vera del server (che qui non ha chiave) e prova il ripiego onesto:
// servizio assente → l'originale resta, mai una traduzione inventata.
//
// Schermate: docs/prove/156/{inglese,arabo,giapponese,servizio-assente}.png
// ─────────────────────────────────────────────────────────────────────────────
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

mkdirSync("docs/prove/156", { recursive: true });

// Le traduzioni in scatola arrivano PER ID (c0, c1, c2 = ordine di lettura
// del quaderno): robuste al rumore d'OCR di questa macchina, che legge con i
// bordi sporchi («GRANDE APERTURA» → «RANDEAPERTUF»). L'idioma dell'e2e-156
// di casa è la regex sul testo; qui il traduttore finto traduce ciò che riceve.
const PER_LINGUA = {
  inglese: ["GRAND OPENING", "Only 9,99 € today", "Do not miss the offer"],
  // la TRAPPOLA inglese: alla casella del prezzo (c1) il prezzo SPARISCE
  trappola: ["GRAND OPENING", "Only € today", "Do not miss the offer"],
  arabo: ["افتتاح كبير", "اليوم فقط 9,99 يورو", "لا تفوّت العرض"],
  giapponese: ["グランドオープン", "今日だけ9,99ユーロ", "オファーをお見逃しなく"],
};

const traduttore = (traduzioni) => (testo, id) => {
  const i = Number(String(id).replace(/\D/g, "")) || 0;
  return traduzioni[i] ?? testo;
};

const SCritte = ["GRANDE APERTURA", "Solo 9,99 € oggi", "Non perdere l'offerta"];

const guasti = [];
const chiamateRotta = { count: 0 };

const jsonOk = (corpo) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });

const nuovaPagina = async (browser) => {
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const pg = await context.newPage();
  pg.on("pageerror", (e) => guasti.push(String(e).slice(0, 160)));
  await pg.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });
  await pg.route("**/api/subscriptions/**", jsonOk({ data: { active: true } }));
  await pg.route("**/api/admin/me**", jsonOk({ role: "user" }));
  await pg.route("**/api/brand/**", jsonOk([]));
  await pg.route("**/api/quality/**", jsonOk({}));
  await pg.route("**/api/activity**", jsonOk({}));
  return pg;
};

const caricaImmagine = async (pg) => {
  await pg.goto(`${BASE_URL}/demo?strumento=ai`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await pg.evaluate((scritte) => {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 900;
    const x = c.getContext("2d");
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, 900, 900);
    x.fillStyle = "#000000";
    x.textAlign = "center";
    x.font = "bold 110px sans-serif";
    x.fillText(scritte[0], 450, 200);
    x.font = "bold 80px sans-serif";
    x.fillText(scritte[1], 450, 460);
    x.font = "bold 70px sans-serif";
    x.fillText(scritte[2], 450, 720);
    window.__ed.addImage(c.toDataURL("image/png"));
  }, SCritte);
  await pg.waitForFunction(() => {
    const o = window.__ed.canvas.getActiveObject();
    return o && o.type === "image";
  }, undefined, { timeout: 20_000 });
};

const traduci = async (pg, lingua) => {
  await pg.click('[data-testid="ai-entra-traduci"]');
  await pg.waitForSelector('[data-testid="traduci-panel"]', { timeout: 15_000 });
  await pg.locator('[data-testid="traduci-lingua"]').selectOption(lingua);
  await pg.locator('[data-testid="traduci-avvia"]').click();
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length >= 3,
    undefined,
    { timeout: 240_000 },
  );
  return pg.evaluate(() => {
    const tela = window.__ed.canvas;
    const sfondo = tela.getObjects().find((o) => o.type === "image");
    const x0 = Number(sfondo?.left ?? 0);
    const y0 = Number(sfondo?.top ?? 0);
    const largh = Number(sfondo?.width ?? 900) * Number(sfondo?.scaleX ?? 1);
    const altez = Number(sfondo?.height ?? 900) * Number(sfondo?.scaleY ?? 1);
    return tela.getObjects().filter((o) => o.type === "textbox").map((o) => ({
      testo: String(o.text),
      pos: [Math.round(o.left ?? 0), Math.round(o.top ?? 0), Math.round(o.width ?? 0), Math.round(o.height ?? 0)],
      dentro:
        (o.left ?? 0) >= x0 - 2 &&
        (o.top ?? 0) >= y0 - 2 &&
        (o.left ?? 0) + (o.width ?? 0) * (o.scaleX ?? 1) <= x0 + largh + 2 &&
        (o.top ?? 0) + (o.height ?? 0) * (o.scaleY ?? 1) <= y0 + altez + 2,
    }));
  });
};

const inScatola = (pg, regole) => {
  return pg.route("**/api/traduzione-immagine**", (r) => {
    chiamateRotta.count += 1;
    const testi = JSON.parse(r.request().postData() || "{}")?.testi ?? {};
    const traduzioni = {};
    for (const [id, testo] of Object.entries(testi)) traduzioni[id] = traduttore(regole)(String(testo).trim(), id);
    console.log("  quaderno:", JSON.stringify(testi), "→", JSON.stringify(traduzioni));
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ traduzioni, servizioAssente: false }),
    });
  });
};

const browser = await chromium.launch(launchOptions);

// ── 1 · INGLESE, con l'infedele in agguato: il prezzo SPARISCE ──
{
  const pg = await nuovaPagina(browser);
  await inScatola(pg, PER_LINGUA.trappola);
  await caricaImmagine(pg);
  const caselle = await traduci(pg, "inglese");
  const testi = caselle.map((c) => c.testo);
  console.log("  caselle:", JSON.stringify(caselle, null, 0));
  check(testi.some((t) => /grand opening/i.test(t)), "IT→EN: «GRANDE APERTURA» → «GRAND OPENING» entra come casella");
  check(testi.some((t) => /do not miss/i.test(t)), "IT→EN: la negazione preservata «Do not miss…» entra");
  check(!testi.some((t) => /only € today/i.test(t)), "IT→EN: l'infedele (9,99 sparito) è RESPINTA da verificaFedelta");
  check(testi.some((t) => /9,99/.test(t) && !/only/i.test(t)), "IT→EN: la casella infedele mostra l'ORIGINALE (l'OCR aveva già perso l'€), dichiarato");
  await pg.screenshot({ path: "docs/prove/156/inglese.png" });
  await pg.context().close();
}

// ── 2 · ARABO ──
{
  const pg = await nuovaPagina(browser);
  await inScatola(pg, PER_LINGUA.arabo);
  await caricaImmagine(pg);
  const caselle = await traduci(pg, "arabo");
  const testi = caselle.map((c) => c.testo);
  console.log("  caselle:", JSON.stringify(caselle, null, 0));
  check(testi.some((t) => /افتتاح/.test(t)), "IT→AR: «افتتاح كبير» entra");
  check(testi.some((t) => /لا تفوّت/.test(t)), "IT→AR: la negazione «لا» passa la fedeltà e entra");
  check(testi.some((t) => /9,99/.test(t)), "IT→AR: il prezzo resta");
  check(caselle.every((c) => c.dentro), "IT→AR: tutte le caselle stanno dentro il formato");
  await pg.screenshot({ path: "docs/prove/156/arabo.png" });
  await pg.context().close();
}

// ── 3 · GIAPPONESE ──
{
  const pg = await nuovaPagina(browser);
  await inScatola(pg, PER_LINGUA.giapponese);
  await caricaImmagine(pg);
  const caselle = await traduci(pg, "giapponese");
  const testi = caselle.map((c) => c.testo);
  console.log("  caselle:", JSON.stringify(caselle, null, 0));
  check(testi.some((t) => /グランドオープン/.test(t)), "IT→JA: «グランドオープン» entra");
  check(testi.some((t) => /お見逃しなく/.test(t)), "IT→JA: la negazione «ない» (dentro お見逃しなく) passa la fedeltà");
  check(testi.some((t) => /9,99/.test(t)), "IT→JA: il prezzo resta");
  check(caselle.every((c) => c.dentro), "IT→JA: tutte le caselle stanno dentro il formato");
  await pg.screenshot({ path: "docs/prove/156/giapponese.png" });
  await pg.context().close();
}

// ── 4 · SERVIZIO ASSENTE: rotta VERA (qui senza chiave) → il ripiego onesto ──
{
  const pg = await nuovaPagina(browser);
  await caricaImmagine(pg);
  await traduci(pg, "inglese");
  await pg.waitForTimeout(1200);
  const letto = await pg.evaluate(() => {
    const testi = window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").map((o) => String(o.text));
    return {
      testi,
      originali: testi.some((t) => /APERTU/i.test(t)) && testi.some((t) => /9,99/.test(t)),
    };
  });
  const avviso = await pg.getByText(/offline|originali/i).count();
  check(letto.originali, "SERVIZIO ASSENTE: le caselle mostrano le scritte ORIGINALI (niente inventato)");
  check(avviso > 0, "SERVIZIO ASSENTE: l'avviso onesto arriva all'utente (toast «Servizio di traduzione offline»)");
  await pg.screenshot({ path: "docs/prove/156/servizio-assente.png" });
  await pg.context().close();
}

check(guasti.length === 0, `nessun pageerror${guasti.length ? `: ${guasti.slice(0, 2).join(" | ")}` : ""}`);
console.log(`POST alla rotta /api/traduzione-immagine contati dal banco (tre giri in scatola): ${chiamateRotta.count}`);
await browser.close();
console.log(ok ? "\nVERDE · collaudo-446-tre-lingue" : "\nROSSO · collaudo-446-tre-lingue");
process.exit(ok ? 0 : 1);
