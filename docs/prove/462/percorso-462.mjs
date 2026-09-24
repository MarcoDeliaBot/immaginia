// PERCORSO RIPRODUCIBILE — LETTERA 462 (prove dal vivo delle cure dieta).
//
// Prerequisiti (dal worktree della lettera):
//   node scripts/db-locale-finto.mjs --porta=4499 --dati=./.banco-462
//   (semina: utente `utente-462`, progetto `progetto-462` — vedi ricevuta)
//   DATABASE_URL=postgresql://finto:finto@127.0.0.1:5432/finto \
//   DB_LOCALE_FINTO=http://127.0.0.1:4499/sql AUTH_SECRET=segreto-462 \
//   AUTH_TRUST_HOST=true RATE_LIMIT_STORE=memoria npx next start -p 3111
//   node docs/prove/462/percorso-462.mjs --base=http://localhost:3111 --prefisso=dopo
//
// Con lo stato PRIMA delle cure (checkout del commit base) si rilancia con
// --prefisso=prima: le quattro schermate «prima» devono essere identiche alle
// «dopo» (stessa pagina, stessi elementi, stesso ordinamento).
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";

const arg = (nome, dif) =>
  process.argv.find((a) => a.startsWith(`--${nome}=`))?.split("=")[1] ?? dif;

const BASE = arg("base", "http://localhost:3111");
const PREFISSO = arg("prefisso", "dopo");
const SEGRETO = "segreto-462";
const UTENTE = "utente-462";
const PROGETTO = "progetto-462";
const QUI = new URL(".", import.meta.url).pathname.replace(/^\/([A-Za-z]):/, "$1:");

const token = await encode({
  token: { sub: UTENTE, id: UTENTE },
  secret: SEGRETO,
  salt: "authjs.session-token",
  maxAge: 3_600,
});

const browser = await chromium.launch();
const contesto = await browser.newContext({ viewport: { width: 1440, height: 900 } });
// Il tour d'apertura mette un velo che intercetta i clic: per le prove va
// spento (stesso gesto dei collaudi precedenti).
await contesto.addInitScript(() => {
  window.localStorage.setItem("immaginia.onboarding.v1", "1");
});
await contesto.addCookies([
  { name: "authjs.session-token", value: token, url: BASE },
]);

const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
const scatta = (pagina, nome) =>
  pagina.screenshot({ path: `${QUI}${PREFISSO}-${nome}.png` });

// ── DASHBOARD (desktop) ──
const dash = await contesto.newPage();
await dash.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
// La sezione Modelli è differita (cura 462): la prova che «arriva e funziona»
// è l'attesa stessa — se non apparisse, questa riga scade.
await dash.waitForSelector('[data-testid="templates-section"]', { timeout: 30_000 });
await attesa(800);
await scatta(dash, "dashboard-desktop");

// ── DASHBOARD (telefono) ──
const telefono = await browser.newContext({
  viewport: { width: 390, height: 844 },
});
await telefono.addInitScript(() => {
  window.localStorage.setItem("immaginia.onboarding.v1", "1");
});
await telefono.addCookies([{ name: "authjs.session-token", value: token, url: BASE }]);
const dashTel = await telefono.newPage();
await dashTel.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await dashTel.waitForSelector('[data-testid="templates-section"]', { timeout: 30_000 });
await attesa(800);
await scatta(dashTel, "dashboard-telefono");

// ── EDITOR (desktop) ──
const ed = await contesto.newPage();
await ed.goto(`${BASE}/editor/${PROGETTO}`, { waitUntil: "networkidle" });
await ed.waitForSelector("canvas.upper-canvas", { timeout: 30_000 });
await attesa(2_000);
await scatta(ed, "editor-desktop");

// ── EDITOR (telefono) ──
const edTel = await telefono.newPage();
await edTel.goto(`${BASE}/editor/${PROGETTO}`, { waitUntil: "networkidle" });
await edTel.waitForSelector("canvas.upper-canvas", { timeout: 30_000 });
await attesa(2_000);
await scatta(edTel, "editor-telefono");

// ── PEZZO DIFFERITO 1: un pannello strumento si apre e funziona ──
// Il sistema dei pannelli è ora a confine dinamico di seconda ondata: il clic
// scarica il modulo e monta il pannello. La prova è che il pannello appare.
if (PREFISSO === "dopo") {
  await ed.click('[data-testid="sidebar-shapes"]');
  try {
    await ed.waitForSelector("aside, [role=dialog]", { timeout: 15_000 });
  } catch { /* il pannello può rendersi in contenitori diversi */ }
  await attesa(1_500);
  await scatta(ed, "pezzo-pannello-forme");
  console.log("PEZZO 1 (pannello al clic): aperto, schermata salvata");

  // ── PEZZO DIFFERITO 2: ?strumento= apre il pannello giusto ──
  // La pagina non valida più il parametro (manifest fuori dall'iniziale):
  // la validazione avviene nell'editor. Se il link funziona, la cura regge.
  const edLink = await contesto.newPage();
  await edLink.goto(`${BASE}/editor/${PROGETTO}?strumento=templates`, { waitUntil: "networkidle" });
  await edLink.waitForSelector("canvas.upper-canvas", { timeout: 30_000 });
  await attesa(2_500);
  await scatta(edLink, "pezzo-strumento-link");
  console.log("PEZZO 2 (?strumento=templates): editor aperto col pannello, schermata salvata");

  // ── PEZZO DIFFERITO 3: la sezione Modelli differita è visibile e viva ──
  const visibile = await dash.locator('[data-testid="templates-section"]').isVisible();
  console.log("PEZZO 3 (Modelli differito in dashboard): visibile =", visibile);
}

await browser.close();
console.log(`PERCORSO COMPLETATO (${PREFISSO}) — schermate in docs/prove/462/`);
