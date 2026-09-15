// ─────────────────────────────────────────────────────────────────────────────
// TRANCHE 3 (voce 302, lettera 384): QUALUNQUE SVG DELL'UTENTE DIVENTA CORNICE.
//
// Tre SVG utente, nello stesso idioma della smoke fusa (302, incarico 240):
//   (1) multi-sottotracciato con un <g> annidato (matrici composte) → si
//       unisce in UN tracciato e diventa cornice; la foto entra;
//   (2) aperto (senza Z) → rifiutato col messaggio che esiste già;
//   (3) trasformazioni annidate (rotate dentro translate dentro scale) →
//       la geometria preservata.
// ARRESTO dichiarato: un SVG con un figlio non-tracciato (circle) è fuori
// portata — la promozione torna null e il gruppo resta intatto.
// Lancio: E2E_BASE_URL=http://localhost:3002 node e2e/smoke-svg-cornice-t3-384.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
};

const finte = (pg) => {
  pg.route("**/api/auth/session**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true } }),
    }),
  );
  pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
};

const SVG_MULTIPLO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <g transform="translate(20,10) scale(0.8)">
    <path d="M10 10 L190 10 L190 90 L10 90 Z" fill="#0ea5e9"/>
    <path d="M40 120 Q100 60 160 120 Q100 180 40 120 Z" fill="#7C3AED"/>
  </g>
  <path d="M20 170 L180 170 L180 190 L20 190 Z" fill="#16a34a"/>
</svg>`;

const SVG_APERTO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path d="M10 10 L90 10 L90 90" fill="none" stroke="#111111" stroke-width="4"/>
</svg>`;

const SVG_ANNIDATO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <g transform="translate(10,10) scale(0.9)">
    <g transform="rotate(12 50 50)">
      <path d="M10 10 L110 10 L110 50 L10 50 Z" fill="#f59e0b"/>
      <path d="M10 60 L110 60 L110 110 L10 110 Z" fill="#0ea5e9"/>
    </g>
  </g>
</svg>`;

const SVG_CON_CERCHIO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path d="M10 10 L90 10 L90 90 L10 90 Z" fill="#0ea5e9"/>
  <circle cx="50" cy="50" r="20" fill="#7C3AED"/>
</svg>`;

const b = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage();
finte(pg);
await apriEditorReale(pg);

const contaSvg = () =>
  pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.type === "group").length);

// ── (1) IL MULTI-SOTTOTRACCIATO: entra come SVG, diventa cornice ──
await pg.evaluate(async (svg) => {
  await window.__ed.addSvg(svg, { left: 100, top: 100 });
}, SVG_MULTIPLO);
await pg.waitForTimeout(400);
const prima = await pg.evaluate(() => {
  const g = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  return { gruppo: Boolean(g), figli: g ? g.getObjects().length : 0 };
});
check(prima.gruppo && prima.figli === 3, `l'SVG entra come gruppo di ${prima.figli} tracciati`);

// il menu VERO offre la riga (il gruppo è promuovibile)
const centro = await pg.evaluate(() => {
  const g = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  g.setCoords();
  const tela = window.__ed.canvas.getElement().getBoundingClientRect();
  const r = g.getBoundingRect(false, true);
  return { x: tela.left + r.left + r.width / 2, y: tela.top + r.top + r.height / 2 };
});
await pg.mouse.click(centro.x, centro.y, { button: "right" });
await pg.locator('[data-testid="ctx-make-frame"]').waitFor({ state: "visible", timeout: 10_000 });
check(true, "il menu contestuale offre «Trasforma in cornice» sull'SVG");
await pg.click('[data-testid="ctx-make-frame"]');
await pg.waitForTimeout(400);

const dopoCornice = await pg.evaluate(() => {
  const cornice = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  return {
    c: Boolean(cornice),
    tipo: cornice?.type,
    comandi: cornice?.path?.map((c2) => c2[0]).join("") ?? "",
    gruppoRimasto: window.__ed.canvas.getObjects().some((o) => o.type === "group"),
    nome: cornice?.name,
  };
});
check(dopoCornice.c && dopoCornice.tipo === "path", "il gruppo diventa UN tracciato cornice");
check(dopoCornice.comandi.includes("Z") && (dopoCornice.comandi.match(/M/g) ?? []).length >= 3, `i tre sottotracciati sono nell'ordine (${dopoCornice.comandi})`);
check(!dopoCornice.gruppoRimasto, "il gruppo è stato sostituito (non duplicato)");
check(dopoCornice.nome === "picture-frame", "il nome è picture-frame (stessa legge delle forme)");

// la foto entra nella cornice SVG (lo stesso riempimento delle forme)
const riempita = await pg.evaluate(() => {
  const cornice = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  const c = document.createElement("canvas");
  c.width = 400; c.height = 200;
  const g = c.getContext("2d");
  g.fillStyle = "#111111"; g.fillRect(0, 0, 200, 200);
  g.fillStyle = "#dc2626"; g.fillRect(200, 0, 200, 200);
  return Boolean(window.__ed.fillFrameWithImage(c.toDataURL("image/png"), cornice));
});
check(riempita, "la foto riempie la cornice SVG via API");

await pg.evaluate(() => window.__ed.canvas.getObjects().forEach((o) => window.__ed.canvas.remove(o)));
await pg.waitForTimeout(200);

// ── (2) TRASFORMAZIONI ANNIDATE: la geometria preservata ──
await pg.evaluate(async (svg) => { await window.__ed.addSvg(svg, { left: 80, top: 80 }); }, SVG_ANNIDATO);
await pg.waitForTimeout(400);
const prima2 = await pg.evaluate(() => {
  const g = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const r = g.getBoundingRect(true, true);
  return { w: Math.round(r.width), h: Math.round(r.height) };
});
await pg.evaluate(() => window.__ed.trasformaInCornice());
await pg.waitForTimeout(300);
const dopo2 = await pg.evaluate(() => {
  const cornice = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  const r = cornice.getBoundingRect(true, true);
  return { w: Math.round(r.width), h: Math.round(r.height), tipo: cornice.type, comandi: cornice.path.map((c) => c[0]).join("") };
});
check(
  Math.abs(dopo2.w - prima2.w) <= 2 && Math.abs(dopo2.h - prima2.h) <= 2,
  `le trasformazioni annidate reggono: gruppo ${prima2.w}×${prima2.h} → cornice ${dopo2.w}×${dopo2.h}`,
);
check(dopo2.comandi.includes("M") && !dopo2.comandi.includes("A"), "nessun comando d'arco inventato");
await pg.evaluate(() => window.__ed.canvas.getObjects().forEach((o) => window.__ed.canvas.remove(o)));
await pg.waitForTimeout(150);

// ── (3) L'APERTO È RIFIUTATO COL MESSAGGIO CHE ESISTE ──
await pg.evaluate(async (svg) => { await window.__ed.addSvg(svg, { left: 100, top: 100 }); }, SVG_APERTO);
await pg.waitForTimeout(400);
const rifiuto = await pg.evaluate(() => {
  const g = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const esito = window.__ed.trasformaInCornice(g);
  return {
    gruppo: g ? g.type : null,
    esitoTipo: esito ? esito.type : "null",
    esitoFrame: esito ? Boolean(esito.isFrame) : null,
    nessunaCornice: !window.__ed.canvas.getObjects().some((o) => o.isFrame),
  };
});
console.log("  (debug rifiuto:", JSON.stringify(rifiuto), ")");
check(
  rifiuto.gruppo === null && rifiuto.esitoTipo === "null" && rifiuto.nessunaCornice,
  "l'SVG aperto è rifiutato: nessuna cornice creata (il toast esistente lo annuncia)",
);
await pg.evaluate(() => window.__ed.canvas.getObjects().forEach((o) => window.__ed.canvas.remove(o)));
await pg.waitForTimeout(150);

// ── (4) ARRESTO: l'SVG con un figlio non-tracciato è fuori portata ──
await pg.evaluate(async (svg) => { await window.__ed.addSvg(svg, { left: 100, top: 100 }); }, SVG_CON_CERCHIO);
await pg.waitForTimeout(400);
const arresto = await pg.evaluate(() => {
  const g = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const primaG = g.getObjects().length;
  const esito = window.__ed.trasformaInCornice(g);
  return { primaG, esito, gruppoIntatto: window.__ed.canvas.getObjects().some((o) => o.type === "group") };
});
check(arresto.esito === null && arresto.gruppoIntatto && arresto.primaG === 2, `ARRESTO: il cerchio dichiara l'SVG fuori portata (2 figli intatti, promozione null)`);

await b.close();
console.log(`\nsmoke svg-cornice t3: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
