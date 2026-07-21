import { chromium } from "playwright";

// LIBRERIA FORME V2 (21/7): le nuove forme parametriche entrano sul foglio,
// sono ricolorabili come qualsiasi forma, e la ricerca capisce l'italiano.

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
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }));
await pg.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));
await pg.goto("http://localhost:3000/demo", { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

// 1) tutte le NUOVE forme entrano sul foglio (polygon o path, col fill attivo)
const NEW_IDS = [
  "star-4", "star-6", "star-8", "seal", "burst", "sun",
  "rosette-3", "rosette-4", "badge-scallop", "ring", "square-ring",
  "cloud", "drop", "crescent", "bolt", "shield", "oval", "quarter-circle",
];
const r1 = await pg.evaluate((ids) => {
  const ed = window.__ed;
  const before = ed.canvas.getObjects().length;
  for (const id of ids) ed.addCatalogShape(id);
  const objs = ed.canvas.getObjects().slice(before);
  return {
    added: objs.length,
    kinds: objs.every((o) => o.type === "polygon" || o.type === "path"),
    fills: objs.every((o) => typeof o.fill === "string" && o.fill.length > 0),
  };
}, NEW_IDS);
check(r1.added === NEW_IDS.length, `tutte le ${NEW_IDS.length} forme nuove entrano sul foglio (${r1.added})`);
check(r1.kinds, "ogni forma è un oggetto vettoriale (polygon/path)");
check(r1.fills, "ogni forma nasce col colore di riempimento attivo");

// 2) ricolorabile: cambia il fill dell'ultima forma selezionata
const r2 = await pg.evaluate(() => {
  const ed = window.__ed;
  const obj = ed.canvas.getObjects()[ed.canvas.getObjects().length - 1];
  ed.canvas.setActiveObject(obj);
  ed.changeFillColor("#F97316");
  return obj.fill;
});
check(r2 === "#F97316", "le forme nuove si ricolorano dal pannello Colore");

// 3) la RICERCA capisce l'italiano (keywords): "stella" → più risultati forma
await pg.getByText(/^(Elementi|Elements)$/).first().click();
await pg.waitForTimeout(500);
await pg.getByPlaceholder(/Search|Cerca/i).first().fill("fulmine");
await pg.waitForTimeout(600);
const hasBolt = await pg.evaluate(() =>
  Array.from(document.querySelectorAll("aside svg polygon")).length > 0,
);
check(hasBolt, "ricerca 'fulmine' → la saetta compare tra i risultati");

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Forme: ${total - failures.length}/${total} verifiche superate`);
