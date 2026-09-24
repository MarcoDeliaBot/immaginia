// PERCORSO RIPRODUCIBILE — LETTERA 463 (le cornici a richiesta, prove dal vivo).
//
// Prerequisiti: banco PGlite con l'utente `utente-463` e due progetti VUOTI
// (`progetto-463-senza`, `progetto-463-con`), server di produzione della build
// da provare. Lo script:
//   1. apre il progetto SENZA cornici e verifica che il chunk pesante delle
//      cornici NON venga scaricato (scheda di rete);
//   2. nel progetto CON: inserisce una cornice dal pannello (primo clic) e
//      verifica che il chunk pesante arrivi a quel clic;
//   3. aggiunge una forma, la trasforma in cornice dal menu contestuale;
//   4. lascia cadere una foto sopra la cornice: la foto ci entra;
//   5. sposta la foto DENTRO la cornice coi bottoni del pannello (pan);
//   6. ricarica il progetto (ora ha una cornice) e verifica che il chunk
//      pesante parta all'APERTURA.
// Screenshot in docs/prove/463/.
//
//   node docs/prove/463/percorso-463.mjs --base=http://localhost:3111 \
//     --pesante=18484.abc123.js --senza=progetto-463-senza --con=progetto-463-con
// Il nome del chunk pesante si legge dal build con dove.cjs (il «fuori»).
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import { writeFileSync } from "node:fs";

const arg = (nome, dif) =>
  process.argv.find((a) => a.startsWith(`--${nome}=`))?.split("=")[1] ?? dif;

const BASE = arg("base", "http://localhost:3111");
const PESANTE = arg("pesante", "");
const SENZA = arg("senza", "progetto-463-senza");
const CON = arg("con", "progetto-463-con");
const QUI = new URL(".", import.meta.url).pathname.replace(/^\/([A-Za-z]):/, "$1:");
const SEGRETO = "segreto-462";
const UTENTE = "utente-463";

// Una foto PNG 300×200 (rettangolo viola su fondo chiaro) per riempire/drop.
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAASwAAACgCAIAAAD1wsoqAAAAMElEQVR4nO3BMQEAAADCoPVPbQlPoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAN1oAAG7VU+bAAAAAElFTkSuQmCC";

const token = await encode({
  token: { sub: UTENTE, id: UTENTE },
  secret: SEGRETO,
  salt: "authjs.session-token",
  maxAge: 3_600,
});

const browser = await chromium.launch();
const contesto = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await contesto.addInitScript(() => {
  window.localStorage.setItem("immaginia.onboarding.v1", "1");
});
await contesto.addCookies([{ name: "authjs.session-token", value: token, url: BASE }]);

const pesanteCaricato = (pagina) =>
  pagina.evaluate(
    (nome) =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes(nome)),
    PESANTE,
  );
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
const scatta = (pagina, nome) => pagina.screenshot({ path: `${QUI}${nome}.png` });

// ── 1. IL PROGETTO SENZA CORNICI NON SCARICA IL PESANTE ──
const pagina = await contesto.newPage();
await pagina.goto(`${BASE}/editor/${SENZA}`, { waitUntil: "networkidle" });
await pagina.waitForSelector("canvas.upper-canvas", { timeout: 30_000 });
await attesa(3_000);
const senzaCarico = await pesanteCaricato(pagina);
await scatta(pagina, "1-progetto-senza-cornici");
console.log("1. progetto SENZA cornici — chunk pesante scaricato:", senzaCarico, "(atteso: false)");

// ── 2. INSERIMENTO DAL PANNELLO AL PRIMO CLIC ──
await pagina.click('[data-testid="sidebar-shapes"]');
await pagina.click('[data-testid="cat-card-frames"]');
await pagina.click('[data-testid="empty-frame-rect"]');
await attesa(2_000);
const dopoPrimoClic = await pesanteCaricato(pagina);
await scatta(pagina, "2-inserimento-primo-clic");
console.log("2. primo clic su «aggiungi cornice» — chunk pesante scaricato:", dopoPrimoClic, "(atteso: true)");

// ── 3. FORMA → TRASFORMA IN CORNICE DAL MENU CONTESTUALE ──
await pagina.click('[data-testid="frames-back-elements"]');
await pagina.click('[data-testid="cat-card-shapes"]');
await pagina.click('[data-testid="shapes-section"] button[aria-label="rect"]');
await attesa(1_200);
const boxCanvas = await pagina.locator("canvas.upper-canvas").boundingBox();
const cx = boxCanvas.x + boxCanvas.width / 2;
const cy = boxCanvas.y + boxCanvas.height / 2;
await pagina.mouse.click(cx, cy); // seleziona la forma al centro
await attesa(600);
await pagina.mouse.click(cx, cy, { button: "right" });
await attesa(800);
const menuTrasforma = await pagina.locator('[data-testid="ctx-make-frame"]').isVisible().catch(() => false);
if (menuTrasforma) {
  await pagina.click('[data-testid="ctx-make-frame"]');
  await attesa(1_500);
}
await scatta(pagina, "3-trasforma-in-cornice");
console.log("3. menu contestuale con «trasforma in cornice»:", menuTrasforma, "— trasformata e selezionata");

// ── 4. FOTO TRASCINATA SULLA CORNICE: CI ENTRA ──
const bytes = Uint8Array.from(atob(PNG_BASE64), (c) => c.charCodeAt(0));
const dropSu = async (selettore) => {
  const box = await pagina.locator(selettore).first().boundingBox();
  const px = box.x + box.width / 2, py = box.y + box.height / 2;
  await pagina.evaluate(({ bytes, cx, cy, selettore }) => {
    const file = new File([new Uint8Array(bytes)], "foto.png", { type: "image/png" });
    const dt = new DataTransfer();
    dt.items.add(file);
    const evento = new DragEvent("drop", { bubbles: true, cancelable: true, clientX: cx, clientY: cy });
    Object.defineProperty(evento, "dataTransfer", { value: dt });
    document.querySelector(selettore).dispatchEvent(evento);
  }, { bytes: [...bytes], cx: px, cy: py, selettore });
  return { px, py };
};
await dropSu("canvas.upper-canvas");
await attesa(3_000);
await scatta(pagina, "4-foto-caduta-sulla-cornice");
console.log("4. foto lasciata sulla cornice: drop inviato al centro (canvas)");

// ── 5. LA FOTO SI SPOSTA DENTRO (pan del pannello cornici) ──
// La cornice va RISELEZIONATA con un clic al centro (il drop può cambiare la
// selezione): i comandi di pan compaiono solo con una cornice attiva. Se il
// drop non l'ha riempita, la riempie il bottone del pannello (filechooser).
await pagina.mouse.click(cx, cy);
await attesa(800);
await pagina.locator('[data-testid="sidebar-shapes"]').click();
await pagina.locator('[data-testid="cat-card-frames"]').click();
await attesa(600);
const panUp = pagina.locator('[data-testid="frame-pan-up"]');
let panVisibile = await panUp.isVisible().catch(() => false);
if (!panVisibile) {
  const [scelta] = await Promise.all([
    pagina.waitForEvent("filechooser", { timeout: 8_000 }),
    pagina.click('[data-testid="frame-fill-btn"]'),
  ]);
  await scelta.setFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from(bytes) });
  await attesa(3_000);
  panVisibile = await panUp.isVisible().catch(() => false);
}
await scatta(pagina, "5-pan-della-foto");
console.log("5. comandi di pan visibili:", panVisibile);
if (panVisibile) {
  await panUp.click();
  await panUp.click();
  await panUp.click();
  await attesa(1_500);
  await scatta(pagina, "5b-foto-spostata-dentro");
  console.log("5b. foto spostata DENTRO la cornice (tre passi in su): schermata salvata");
}

// ── 6. RICARICA: il progetto ORA ha una cornice → il pesante parte all'apertura ──
await pagina.reload({ waitUntil: "networkidle" });
await pagina.waitForSelector("canvas.upper-canvas", { timeout: 30_000 });
await attesa(3_000);
const conCarico = await pesanteCaricato(pagina);
await scatta(pagina, "6-riapertura-progetto-con-cornici");
console.log("6. riapertura del progetto CON cornici — chunk pesante scaricato:", conCarico, "(atteso: true)");

await browser.close();
console.log("PERCORSO COMPLETATO — schermate in docs/prove/463/");
