// ─────────────────────────────────────────────────────────────────────────────
// VOCE 152 — IL CAMBIO FORMATO RIFLUSSA: NIENTE TAGLI, NESSUNA SOVRAPPOSIZIONE.
//
// ── CHE COSA SI PROVA ──
// Un progetto nasce con il difetto reale: il testo del corpo cavalca il
// titolo. Poi:
//   PRIMA — il comportamento com'era (scala uniforme, il ripiego di oggi
//           richiamato com'è esposto: `changeSizeMagic`): cambiando formato
//           la sovrapposizione SOPRAVVIVE, perché una scala uniforme
//           conserva la geometria relativa.
//   DOPO  — il cambio formato dalla UI (pannello Ridimensiona, misure a mano
//           + CTA): il riflusso ricolloca tutto — nessuna sovrapposizione,
//           tutto dentro il formato, nessun testo sotto 13px, e la firma
//           della colonna al margine (x≈65) che la scala uniforme non sa
//           lasciare.
//
// La geometria si legge dal PROGETTO SALVATO (la busta che l'editor spedisce
// in PATCH): misura nera, passa dalla pipeline vera del salvataggio.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));

// ── le stesse regole del nucleo (riflusso-formato.ts), rilette dal salvato ──
const tocchi = (oggetti) => {
  const contenuto = oggetti.filter((o) => o.tipo === "contenuto");
  const elenco = [];
  for (let i = 0; i < contenuto.length; i++)
    for (let j = i + 1; j < contenuto.length; j++) {
      const a = contenuto[i], b = contenuto[j];
      const siToccano =
        a.x < b.x + b.larghezza - 0.5 && b.x < a.x + a.larghezza - 0.5 &&
        a.y < b.y + b.altezza - 0.5 && b.y < a.y + a.altezza - 0.5;
      if (siToccano) elenco.push(`${a.nome} × ${b.nome}`);
    }
  return elenco;
};
const fuori = (oggetti, w, h) =>
  oggetti
    .filter((o) => o.x < -0.5 || o.y < -0.5 || o.x + o.larghezza > w + 0.5 || o.y + o.altezza > h + 0.5)
    .map((o) => o.nome);

/** La tela dal progetto salvato: busta {v:2,pages} → fabric JSON → geometria
    di PAGINA (l'offset del foglio centrato si toglie). */
const parseTela = (salvato) => {
  if (!salvato) return null;
  let busta;
  try { busta = JSON.parse(salvato); } catch { return null; }
  const pagina = busta?.v === 2 ? busta.pages?.[0] : { json: salvato };
  if (!pagina?.json) return null;
  let tela;
  try { tela = JSON.parse(pagina.json); } catch { return null; }
  const clip = (tela.objects ?? []).find((o) => o.name === "clip");
  if (!clip) return null;
  const ox = clip.left ?? 0, oy = clip.top ?? 0;
  const oggetti = (tela.objects ?? [])
    .filter((o) => o.name !== "clip" && o.name !== "guide" && o.name !== "note")
    .map((o) => {
      const eTesto = ["textbox", "i-text", "text"].includes(o.type);
      const eImmagine = o.type === "image";
      return {
        nome: eTesto
          ? `testo "${String(o.text ?? "").slice(0, 16)}…"`
          : eImmagine ? "immagine" : `forma(${o.type})`,
        tipo: eTesto || eImmagine ? "contenuto" : "forma",
        x: (o.left ?? 0) - ox,
        y: (o.top ?? 0) - oy,
        larghezza: Math.max(1, (o.width ?? 1) * (o.scaleX ?? 1)),
        altezza: Math.max(1, (o.height ?? 1) * (o.scaleY ?? 1)),
        font: eTesto ? (o.fontSize ?? 0) * (o.scaleY ?? 1) : null,
      };
    });
  return {
    larghezza: Math.round((clip.width ?? 0) * (clip.scaleX ?? 1)),
    altezza: Math.round((clip.height ?? 0) * (clip.scaleY ?? 1)),
    oggetti,
  };
};
const geometria = (tela) =>
  tela.oggetti
    .map((o) => `${o.nome} (${Math.round(o.x)},${Math.round(o.y)} ${Math.round(o.larghezza)}×${Math.round(o.altezza)}${o.font ? ` ${Math.round(o.font)}px` : ""})`)
    .join("\n   ");

const browser = await chromium.launch(launchOptions);
const contesto = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const p = await contesto.newPage();
const guasti = [];
p.on("pageerror", (e) => guasti.push(String(e).slice(0, 140)));
await p.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

// il progetto di banco: nasce vuoto, cresce con ciò che l'editor salva
const progetto = {
  id: "riflusso-152", name: "Riflusso 152",
  width: 1080, height: 1080,
  isTemplate: null, thumbnailUrl: null,
  createdAt: "2026-09-05T00:00:00.000Z", updatedAt: "2026-09-05T00:00:00.000Z",
};
let jsonSalvato = "";
let giri = 0;
await p.route("**/api/projects/riflusso-152**", (r) => {
  const metodo = r.request().method();
  if (metodo === "GET") {
    return r.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify({ data: { ...progetto, json: jsonSalvato } }) });
  }
  if (metodo === "PATCH" || metodo === "PUT") {
    try {
      const corpo = JSON.parse(r.request().postData() || "{}");
      if (corpo.json) { jsonSalvato = corpo.json; giri += 1; }
      if (Number.isFinite(corpo.width)) progetto.width = corpo.width;
      if (Number.isFinite(corpo.height)) progetto.height = corpo.height;
    } catch {}
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
await p.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await p.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
await p.route("**/api/activity**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

const aspettaFoglio = async (w, h, msMax = 12_000) => {
  const scadenza = Date.now() + msMax;
  for (;;) {
    const adesso = await p.evaluate(() => {
      const spazio = window.__ed?.getWorkspace();
      return spazio ? { w: Math.round(spazio.width), h: Math.round(spazio.height) } : { w: 0, h: 0 };
    });
    if (adesso.w === w && adesso.h === h) return true;
    if (Date.now() >= scadenza) return false;
    await dormi(150);
  }
};
const aspettaSalvataggio = async (da, msMax = 12_000) => {
  const scadenza = Date.now() + msMax;
  for (;;) {
    const tela = parseTela(jsonSalvato);
    if (giri > da && tela && tela.oggetti.length >= 3 && jsonSalvato.includes("data:image")) return true;
    if (Date.now() >= scadenza) return false;
    await dormi(150);
  }
};

// ── IL BANCO: un progetto che nasce col difetto ─────────────────────────────
await p.goto(`${BASE_URL}/editor/riflusso-152`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
await p.evaluate(async () => {
  const ed = window.__ed;
  const ws = ed.getWorkspace();
  const ox = ws.left, oy = ws.top;
  // il titolo e il corpo SI CAVALCANO: nessuno oggi li separa
  ed.addText("Festa di quartiere", { fontSize: 64, width: 900, left: ox + 90, top: oy + 60 });
  ed.addText("Il racconto della giornata: dal banco dei dolci alla musica in piazza.", {
    fontSize: 24, width: 760, left: ox + 150, top: oy + 120,
  });
  const tela = document.createElement("canvas");
  tela.width = 320; tela.height = 200;
  const g = tela.getContext("2d");
  g.fillStyle = "#e11d48"; g.fillRect(0, 0, 320, 200);
  g.fillStyle = "#fafafa"; g.fillRect(40, 30, 240, 140);
  await ed.addImage(tela.toDataURL("image/png"));
});
check(await aspettaSalvataggio(0), "il banco è stato salvato (titolo, corpo, immagine)");
let tela = parseTela(jsonSalvato);
check(!!tela && tela.larghezza === 1080 && tela.altezza === 1080, `il banco nasce 1080×1080 (${tela?.larghezza}×${tela?.altezza})`);
const tocchiBanco = tela ? tocchi(tela.oggetti) : [];
check(tocchiBanco.length > 0, `il banco nasce col difetto: ${tocchiBanco.join(", ") || "nessuno"}`);

// ── PRIMA: com'era — la scala uniforme conserva la sovrapposizione ─────────
console.log("── PRIMA: il comportamento com'era (scala uniforme) ──");
const giriPrima = giri;
await p.evaluate(() => window.__ed.changeSizeMagic({ width: 1080, height: 720 }));
check(await aspettaFoglio(1080, 720), "il foglio è 1080×720");
await aspettaSalvataggio(giriPrima);
tela = parseTela(jsonSalvato);
const tocchiPrima = tela ? tocchi(tela.oggetti) : [];
check(tocchiPrima.length > 0, `PRIMA — la sovrapposizione sopravvive al cambio formato: ${tocchiPrima.join(", ")}`);
if (tela) console.log(`   geometria PRIMA (1080×720):\n   ${geometria(tela)}`);

// ── DOPO: dalla UI, il cambio formato passa dal riflusso ───────────────────
console.log("── DOPO: il cambio formato dalla UI passa dal riflusso ──");
await p.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
await p.locator('[data-testid="sidebar-resize"]').click();
await p.waitForSelector('[data-testid="resize-sidebar"]', { timeout: 10_000 });
await p.locator('[data-testid="resize-width"]').fill("1080");
await p.locator('[data-testid="resize-height"]').fill("1920");
const giriDopo = giri;
await p.locator('[data-testid="resize-apply"]').click();
check(await aspettaFoglio(1080, 1920), "il foglio è 1080×1920");
const salvatoDopo = await aspettaSalvataggio(giriDopo);
check(salvatoDopo, "il progetto riflussato è stato salvato");
tela = parseTela(jsonSalvato);
const tocchiDopo = tela ? tocchi(tela.oggetti) : [];
check(tocchiDopo.length === 0, `DOPO — nessuna sovrapposizione${tocchiDopo.length ? `: resta ${tocchiDopo.join(", ")}` : ""}`);
const fuoriDopo = tela ? fuori(tela.oggetti, 1080, 1920) : ["tela indecifrabile"];
check(fuoriDopo.length === 0, `tutto dentro il formato${fuoriDopo.length ? `: fuori ${fuoriDopo.join(", ")}` : ""}`);
const piccoli = tela ? tela.oggetti.filter((o) => o.font !== null && o.font < 13).map((o) => o.nome) : [];
check(piccoli.length === 0, `nessun testo sotto 13px${piccoli.length ? `: ${piccoli.join(", ")}` : ""}`);
const margine = 65; // blocca(round(min(1080,1920)*0.06), 16, 96)
const inColonna = !!tela &&
  tela.oggetti.filter((o) => o.tipo === "contenuto").every((o) => Math.abs(o.x - margine) < 3);
check(inColonna, `i blocchi di contenuto sono in colonna al margine (x≈${margine}): la firma del riflusso`);
if (tela) console.log(`   geometria DOPO (1080×1920):\n   ${geometria(tela)}`);
check(guasti.length === 0, `nessun pageerror${guasti.length ? `: ${guasti.slice(0, 2).join(" | ")}` : ""}`);

await browser.close();
console.log(ok ? "\nVERDE · e2e-riflusso-152" : "\nROSSO · e2e-riflusso-152");
process.exit(ok ? 0 : 1);
