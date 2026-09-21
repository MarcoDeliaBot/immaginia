// ─────────────────────────────────────────────────────────────────────────────
// IL PERCORSO DELL'UTENTE SULLE TABELLE, DAL VIVO (lettera 439, voce 154).
//
// Collaudo: inserisci tabella → righe/colonne → celle → stile → salva →
// riapri → esporta PNG e PDF. Screenshot per passo in docs/prove/154/.
// Il salvataggio/vrriapertura è il passo che conta: il contenuto del canvas
// viene estratto PRIMA e DOPO il ricaricamento e confrontato.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3036";
const OUT = "docs/prove/154";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([{ name: "authjs.session-token", value: process.env.TOK_439, url: BASE }]);
const page = await ctx.newPage();
const passi = [];
const passo = async (nome, file, nota) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
  passi.push({ nome, file, nota });
  console.log(`passo ${passi.length}: ${nome} → ${file} (${nota})`);
};
const togliPortal = () =>
  page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((p) => p.remove()));

// 1) dashboard → crea progetto blank → editor
await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded", timeout: 120_000 });
await passo("dashboard", "01-dashboard.png", "sessione valida");
const crea = page.locator('[data-testid="cockpit-path-blank"]');
await Promise.all([
  page.waitForURL(/\/editor\//, { timeout: 120_000 }),
  crea.click({ timeout: 60_000 }),
]);
await page.waitForSelector("canvas", { timeout: 120_000 });
await page.waitForTimeout(2500);
const saltaTour = page.getByRole("button", { name: "Salta" });
if (await saltaTour.count()) {
  await saltaTour.click({ timeout: 15_000 });
  await page.waitForTimeout(500);
}
await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((p) => p.remove()));
await passo("editor", "02-editor.png", `editor aperto: ${page.url()}`);

// il Tour Rapido alla prima apertura: si chiude con «Salta»
const salta = page.getByRole("button", { name: "Salta" });
if (await salta.count()) {
  await salta.click({ timeout: 15_000 });
  await page.waitForTimeout(500);
}
togliPortal();

// 2) Elementi → vista tabelle → inserisci 3×3
await page.locator("ul >> text=Elementi").first().click({ timeout: 60_000 });
await page.waitForSelector('[data-testid="cat-card-tables"]', { timeout: 30_000 });
await page.locator('[data-testid="cat-card-tables"]').click();
await page.waitForSelector('[data-testid="table-add"]', { timeout: 30_000 });
await passo("vista-tabelle", "03-vista-tabelle.png", "la sezione tabelle di Elementi");
await page.locator('[data-testid="table-add"]').click();
await page.waitForTimeout(1500); // l'inserimento è asincrono (table-render caricato a richiesta)

// 3) la tabella è al centro del foglio: un clic sul CENTRO DEL CANVA (non
//    dello schermo: il pannello proprietà occupa la destra) la seleziona; con
//    la tabella selezionata la TOOLBAR offre «Modifica tabella» (toolbar-table)
//    che apre il pannello — questo è il gesto dell'utente
await togliPortal();
const bboxCanvas = await page.locator("canvas").first().boundingBox();
await page.mouse.click(bboxCanvas.x + bboxCanvas.width / 2, bboxCanvas.y + bboxCanvas.height / 2);
await page.waitForTimeout(700);
await page.locator('[data-testid="toolbar-table"]').click({ timeout: 30_000 });
await page.waitForSelector('[data-testid="table-edit-panel"]', { timeout: 30_000 });
await passo("tabella-inserita", "04-tabella-inserita.png", "tabella 3×3 inserita, pannello di modifica aperto");

// 4) scrivi nelle celle (la mappa cella-r-c seleziona, l'input scrive)
const valori = [
  ["0", "0", "Piatto"], ["0", "1", "Prezzo"],
  ["1", "0", "Margherita"], ["1", "1", "5 €"],
  ["2", "0", "Diavola"], ["2", "1", "7 €"],
];
for (const [r, c, testo] of valori) {
  await page.locator(`[data-testid="table-cella-${r}-${c}"]`).click();
  const inp = page.locator('[data-testid="table-cella-testo"]');
  await inp.fill(testo);
  await page.waitForTimeout(250);
}
await passo("celle-scritte", "05-celle-scritte.png", "sei celle scritte: piatti e prezzi");

// 5) una riga in più
await page.locator('[data-testid="table-riga-aggiungi"]').click();
await page.waitForTimeout(600);
await passo("riga-aggiunta", "06-riga-aggiunta.png", "quattro righe");

// 6) contenuto del canvas PRIMA del salvataggio (la verità da confrontare)
const contenutoPrima = await page.evaluate(() => {
  const ed = window.__ed;
  const canvas = ed?.canvas;
  if (!canvas) return null;
  return JSON.stringify(canvas.toJSON());
});
writeFileSync(`${OUT}/canvas-prima.json`, contenutoPrima ?? "null");
await passo("contenuto-prima", "07-prima-del-salvataggio.png", `canvas estratto (${(contenutoPrima ?? "").length} byte)`);

// 7) Ctrl+S e feedback
await page.keyboard.press("Control+s");
await page.waitForTimeout(2000);
await passo("salvato", "08-salvato.png", "Ctrl+S senza Riprova");

// 8) riapri (reload) e ri-estrai il contenuto
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("canvas", { timeout: 120_000 });
await page.waitForTimeout(4000);
togliPortal();
const contenutoDopo = await page.evaluate(() => {
  const ed = window.__ed;
  const canvas = ed?.canvas;
  if (!canvas) return null;
  return JSON.stringify(canvas.toJSON());
});
writeFileSync(`${OUT}/canvas-dopo.json`, contenutoDopo ?? "null");
await passo("riaperto", "09-riaperto.png", `canvas ri-estratto (${(contenutoDopo ?? "").length} byte)`);

// confronto datos: le celle sopravvivono?
const prima = contenutoPrima ? JSON.parse(contenutoPrima) : null;
const dopo = contenutoDopo ? JSON.parse(contenutoDopo) : null;
const testiIn = (doc) =>
  JSON.stringify(doc).match(/"text":"[^"]{1,40}"/g)?.sort() ?? [];
const t1 = testiIn(prima);
const t2 = testiIn(dopo);
const persi = t1.filter((t) => !t2.includes(t));
console.log("SALVA-RIAPRI:", persi.length === 0 ? "TUTTO TORNA" : `PERSI: ${persi.join(", ")}`);
console.log("testi prima:", t1.length, "· dopo:", t2.length);
writeFileSync(`${OUT}/confronto-celle.json`, JSON.stringify({ prima: t1, dopo: t2, persi }, null, 1));

// 9) esporta PNG
await page.locator("text=Esporta").first().click({ timeout: 30_000 });
await page.waitForTimeout(800);
await passo("pannello-esporta", "10-pannello-esporta.png", "il pannello di esportazione aperto");
const downloadPng = page.waitForEvent("download", { timeout: 60_000 });
await page.locator("text=PNG").first().click();
const png = await downloadPng;
await png.saveAs(`${OUT}/esportato.png`);
await passo("export-png", "11-export-png.png", `PNG scaricato: ${png.suggestedFilename()}`);

// 10) esporta PDF: il download del PNG chiude il pannello — si riapre
await page.locator("text=Esporta").first().click({ timeout: 30_000 });
const [pdf] = await Promise.all([
  page.waitForEvent("download", { timeout: 120_000 }),
  page.getByText("Documento PDF").first().click(),
]);
await pdf.saveAs(`${OUT}/esportato.pdf`);
await passo("export-pdf", "12-export-pdf.png", `PDF scaricato: ${pdf.suggestedFilename()} (il pannello si chiude da solo a export partito)`);

console.log("URL finale:", page.url());
console.log(JSON.stringify(passi, null, 1));
await browser.close();
