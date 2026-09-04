// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 75 — IL CASO 1: UN PROGETTO CHE NON SI APRE PARLA ITALIANO.
//
// Il progetto non esiste: la pagina editor mostra il blocco errore con il
// messaggio tradotto — NON il letterale inglese «Failed to fetch project»
// che l'utente riceveva prima della cura (voce 287).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) fallite.push(m); };

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});

// il progetto non esiste: la rotta API risponde 404
await pg.route("**/api/projects/progetto-rotto-75**", (r) =>
  r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) }),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/editor/progetto-rotto-75`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  // attesa del blocco errore, non di un tempo fisso: la prima compilazione
  // della rotta in dev puo' superare i sei secondi senza centare col codice.
  await pg.waitForSelector('a[href="/dashboard"]', { timeout: 60_000 });

  const corpo = (await pg.textContent("body"))?.replace(/\s+/g, " ") ?? "";
  console.log("DEBUG corpo primi 300:", corpo.slice(0, 300));
  console.log("DEBUG body children:", await pg.evaluate(() => document.body.children.length));
  check(
    corpo.includes("Non è stato possibile aprire il progetto"),
    "il blocco errore mostra il messaggio tradotto",
  );
  check(
    !corpo.includes("Failed to fetch project"),
    "il letterale inglese non compare più",
  );
  const link = await pg.locator('a[href="/dashboard"]').count();
  check(link >= 1, `il collegamento alla home c'è (${link})`);
  check(errori.length === 0, `nessun pageerror (${errori.join(" | ") || "nessuno"})`);
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
if (fallite.length) { console.error(`ROSSO: ${fallite.length}`); process.exit(1); }
console.log("VERDE: il progetto che non si apre parla italiano.");
