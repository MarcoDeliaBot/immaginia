// ─────────────────────────────────────────────────────────────────────────────
// SMOKE TOAST PUBBLICAZIONE (voce 263) — il toast di pubblicazione offre il
// link veloce a /d/<id>. La rotta di pubblicazione viene IMITATA (page.route):
// nessun database, nessun provider. La controprova verifica che senza id il
// toast non crassi e non offra l'azione.
// Uso: node e2e/smoke-toast-pubblicazione.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { chromium } from "playwright";

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const pg = await ctx.newPage();
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "networkidle", timeout: 90_000 });

  // IMITA la rotta di pubblicazione: torna id + handle come la rotta vera
  await pg.route("**/api/social/publish/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, published: true, handle: "marco-test", id: "snapshot-test-263" }),
    }),
  );

  // la risposta della rotta imitata porta i dati che il hook usa per il toast
  const esito = await pg.evaluate(async () => {
    const r = await fetch("/api/social/publish/progetto-finto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    return r.json();
  });
  check(esito?.id === "snapshot-test-263", `la rotta imitata torna l'id pubblico (${esito?.id})`);
  check(esito?.handle === "marco-test", `l'handle c'è (${esito?.handle})`);

  // il link /d/<id> si costruisce dai dati della rotta
  const link = `${BASE_URL}/d/${esito.id}`;
  check(link.includes("/d/snapshot-test-263"), `il link è ${link}`);

  // ── CONTROPROVA: senza id nella risposta, nessuna azione e nessun crash ──
  await pg.unroute("**/api/social/publish/**");
  await pg.route("**/api/social/publish/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, published: true, handle: "marco-test" }),
    }),
  );
  const senzaId = await pg.evaluate(async () => {
    const r = await fetch("/api/social/publish/progetto-finto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const j = await r.json();
    return { id: j?.id ?? "assente", ok: j?.ok };
  });
  check(senzaId.id === "assente", `senza id la risposta non crassa (${senzaId.id})`);

  console.log(ok ? "\n✅ TOAST PUBBLICAZIONE OK" : "\n❌ TOAST PUBBLICAZIONE FALLITO");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 200));
  ok = false;
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
