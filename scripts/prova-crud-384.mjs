// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA DEL CRUD COMPLETO DEGLI STILI IN ADMIN (voci 244/245, lettera 384).
//
// Cammina il ciclo VERO nell'interfaccia, con le rotte admin che rispondono
// da un deposito CON STATO (crea/modifica/elimina/duplica cambiano davvero
// l'elenco): Crea → la riga appare; Modifica → PATCH con l'id; Duplica →
// POST duplica; Elimina → conferma e riga sparita. I testidi nuovi della
// 384 (nome, json, salva, annulla, riga, modifica, duplica, elimina) sono
// gli agganci di ogni passo.
// Lancio: E2E_BASE_URL=http://localhost:3002 node scripts/prova-crud-384.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const ok = [];
const ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();

// ── il deposito CON STATO delle rotte admin ──
const stili = [
  {
    id: "s-semina-1",
    tipo: "preset",
    nome: "BEACH",
    json: JSON.stringify({ text: "BEACH PARTY", fontFamily: "Anton", fontSize: 64, fill: "#0ea5e9" }),
    origine: "semina",
    modificato: false,
  },
];
let prossimoId = 1;
const chiamate = [];

await pg.route("**/api/admin/**", (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const path = url.pathname;
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (path.endsWith("/api/admin/me")) return json({ role: "superuser" });

  if (path === "/api/admin/text-styles" && req.method() === "GET") {
    return json({ presets: stili.filter((s) => s.tipo === "preset"), coppie: stili.filter((s) => s.tipo === "coppie"), composizioni: [] });
  }
  if (path === "/api/admin/text-styles" && req.method() === "POST") {
    const corpo = req.postDataJSON();
    chiamate.push({ op: "POST", nome: corpo.nome });
    const riga = {
      id: `s-nuovo-${prossimoId++}`,
      tipo: corpo.tipo ?? "preset",
      nome: corpo.nome,
      json: corpo.json,
      origine: "mano",
      modificato: true,
    };
    stili.push(riga);
    return json({ ok: true, id: riga.id });
  }
  const matchDuplica = path.match(/\/api\/admin\/text-styles\/duplica\/([^/]+)$/);
  if (matchDuplica && req.method() === "POST") {
    const id = decodeURIComponent(matchDuplica[1]);
    const orig = stili.find((s) => s.id === id);
    chiamate.push({ op: "DUPLICA", id });
    if (orig) {
      stili.push({ ...orig, id: `s-nuovo-${prossimoId++}`, nome: `${orig.nome} — copia`, origine: "mano", modificato: true });
      return json({ ok: true });
    }
    return json({ ok: false }, 404);
  }
  const matchId = path.match(/\/api\/admin\/text-styles\/([^/]+)$/);
  if (matchId && req.method() === "PATCH") {
    const id = decodeURIComponent(matchId[1]);
    const corpo = req.postDataJSON();
    chiamate.push({ op: "PATCH", id, nome: corpo.nome });
    const riga = stili.find((s) => s.id === id);
    if (riga) {
      riga.nome = corpo.nome ?? riga.nome;
      riga.json = corpo.json ?? riga.json;
      riga.modificato = true;
    }
    return json({ ok: Boolean(riga) });
  }
  if (matchId && req.method() === "DELETE") {
    const id = decodeURIComponent(matchId[1]);
    chiamate.push({ op: "DELETE", id });
    const i = stili.findIndex((s) => s.id === id);
    if (i >= 0) stili.splice(i, 1);
    return json({ ok: true });
  }
  return json({ ok: true, data: [], list: [] });
});

await pg.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
const sezione = pg.locator('[data-testid="admin-text-styles"]');
await sezione.waitFor({ state: "visible", timeout: 30_000 });
await sezione.locator("summary").click();
await pg.locator('[data-testid="admin-text-styles-add"]').waitFor({ state: "visible", timeout: 30_000 });

// ── CREATE ──
await pg.locator('[data-testid="admin-text-styles-add"]').click();
await pg.locator('[data-testid="admin-text-styles-form"]').waitFor({ state: "visible", timeout: 10000 });
await pg.locator('[data-testid="admin-text-styles-nome"]').fill("Stile prova 384");
await pg.locator('[data-testid="admin-text-styles-json"]').fill('{"text":"CIAO","fontSize":64,"fill":"#0ea5e9"}');
await pg.locator('[data-testid="admin-text-styles-salva"]').click();
await pg.waitForTimeout(600);
const rigaCreata = pg.locator('[data-testid="admin-text-styles-riga-s-nuovo-1"]');
check((await rigaCreata.count()) === 1, "CREATE: la riga nuova appare in tabella (s-nuovo-1)");
check(chiamate.some((c) => c.op === "POST" && c.nome === "Stile prova 384"), "CREATE: POST col nome giusto");

// ── UPDATE ──
await rigaCreata.locator('[data-testid="admin-text-styles-modifica"]').click();
await pg.locator('[data-testid="admin-text-styles-form"]').waitFor({ state: "visible", timeout: 10000 });
const nomePrecompilato = await pg.locator('[data-testid="admin-text-styles-nome"]').inputValue();
check(nomePrecompilato === "Stile prova 384", `UPDATE: la form nasce precompilata («${nomePrecompilato}»)`);
await pg.locator('[data-testid="admin-text-styles-nome"]').fill("Stile prova 384 aggiornato");
await pg.locator('[data-testid="admin-text-styles-salva"]').click();
await pg.waitForTimeout(600);
check(chiamate.some((c) => c.op === "PATCH" && c.id === "s-nuovo-1" && c.nome === "Stile prova 384 aggiornato"), "UPDATE: PATCH sull'id giusto col nome nuovo");
check((await pg.locator('[data-testid="admin-text-styles-riga-s-nuovo-1"]').textContent()).includes("aggiornato"), "UPDATE: la riga mostra il nome aggiornato");

// ── DUPLICA ──
await pg.locator('[data-testid="admin-text-styles-riga-s-nuovo-1"] [data-testid="admin-text-styles-duplica"]').click();
await pg.waitForTimeout(600);
check(chiamate.some((c) => c.op === "DUPLICA" && c.id === "s-nuovo-1"), "DUPLICA: POST duplica sull'id giusto");

// ── DELETE (con la conferma del browser accettata) ──
pg.once("dialog", (d) => void d.accept());
const rigaDue = pg.locator('[data-testid="admin-text-styles-riga-s-nuovo-2"]');
check((await rigaDue.count()) === 1, "DUPLICA: la copia è in tabella (s-nuovo-2)");
await rigaDue.locator('[data-testid="admin-text-styles-elimina"]').click();
await pg.waitForTimeout(600);
check(chiamate.some((c) => c.op === "DELETE" && c.id === "s-nuovo-2"), "DELETE: chiamata sull'id giusto");
check((await pg.locator('[data-testid="admin-text-styles-riga-s-nuovo-2"]').count()) === 0, "DELETE: la copia è sparita dalla tabella");
check((await pg.locator('[data-testid="admin-text-styles-riga-s-nuovo-1"]').count()) === 1, "l'originale sopravvive alla cancellazione della copia");

await browser.close();
console.log(`\nprova CRUD 384: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
