import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// IL DIAMANTE STA SEMPRE (incarico 272 — regola di Marco, 12/9).
//
// La corona dice «questa funzione è a pagamento», non «tu non sei Pro».
// Con la risposta di /api/quota-ai RITARDATA di 1,5 s (il lampeggio era il
// sintomo: il segno spariva quando la risposta arrivava), si misura:
//   · a ~200 ms  → il diamante c'è su Livelli Magici, Espandi, Schizzo;
//   · a 2 s      → c'è ANCORA, con piano free, pro E ultra;
//   · aria-label «Funzione Pro» (non «passa a Pro»);
//   · l'export PSD nel menu Esporta porta il segno col piano pro.
// Schermate 1440 px, chiaro e scuro, col piano pro.
//
// CONTROLLO POSITIVO (in ricevuta): su main puro la lettura a 2 s col piano
// pro è ROSSA — il segno spariva.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const QUOTA = (piano) => ({
  data: { usate: 1, quota: 40, restanti: 39, percentuale: 3, esaurita: false, piano },
});

const browser = await chromium.launch(launchOptions);

const apriConPiano = async (piano) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
      localStorage.setItem("immaginia.onboarding.v1", "1");
      localStorage.setItem("imm-rail-prefs", JSON.stringify({ stickers: true }));
    } catch {}
  });
  // ⚠️ la risposta RITARDA: è il gesto che faceva lampeggiare il diamante
  await pg.route("**/api/quota-ai", async (r) => {
    await new Promise((ri) => setTimeout(ri, 1500));
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(QUOTA(piano)) });
  });
  await pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }),
  );
  await pg.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));
  await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await pg.route("**/api/projects/prova-272**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "prova-272", name: "Prova 272", width: 1080, height: 1080,
          isTemplate: null, thumbnailUrl: null, json: "",
          createdAt: "2026-09-12T00:00:00.000Z", updatedAt: "2026-09-12T00:00:00.000Z",
        },
      }),
    }),
  );
  await pg.goto(`${BASE_URL}/demo?strumento=ai`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
  await pg.locator('[data-testid="ai-entra-livelli"]').waitFor({ state: "visible", timeout: 20_000 });
  return { ctx, pg };
};

const leggiSegni = (pg) =>
  pg.evaluate(() =>
    ["ai-entra-livelli", "ai-entra-espandi", "ai-entra-schizzo"].map((t) => {
      const card = document.querySelector(`[data-testid="${t}"]`);
      const segno = card?.querySelector('[role="img"]');
      return {
        voce: t,
        presente: Boolean(segno),
        visibile: segno ? segno.getBoundingClientRect().width > 0 : false,
        etichetta: segno?.getAttribute("aria-label") ?? null,
      };
    }),
  );

try {
  for (const piano of ["free", "pro", "ultra"]) {
    const { ctx, pg } = await apriConPiano(piano);

    // a ~200 ms la risposta del quota NON è ancora arrivata
    await pg.waitForTimeout(200);
    const presto = await leggiSegni(pg);
    check(
      presto.every((s) => s.presente && s.visibile),
      `[${piano}] a 200 ms il diamante c'è su tutte e tre le voci (${presto.map((s) => `${s.voce}:${s.presente ? "sì" : "NO"}`).join(", ")})`,
    );

    // a 2 s la risposta è arrivata da 0,5 s: qui il vecchio codice SPENGEVA
    await pg.waitForTimeout(2000);
    const tardi = await leggiSegni(pg);
    check(
      tardi.every((s) => s.presente && s.visibile),
      `[${piano}] a 2 s il diamante c'è ancora (risposta arrivata)`,
    );
    check(
      tardi.every((s) => s.etichetta === "Funzione Pro"),
      `[${piano}] l'etichetta dice «Funzione Pro» (${tardi[0]?.etichetta})`,
    );

    if (piano === "pro") {
      // l'export PSD: il menu Esporta si apre nel progetto, non in demo
      await pg.goto(`${BASE_URL}/editor/prova-272`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
      await pg.waitForTimeout(2000);
      await pg.locator('[data-testid="navbar-export"]').click();
      await pg.locator('[data-testid="export-psd-riga"]').waitFor({ state: "visible", timeout: 15_000 });
      const psd = await pg.evaluate(() => {
        const riga = document.querySelector('[data-testid="export-psd-riga"]');
        const segno = riga?.querySelector('[role="img"]');
        return { presente: Boolean(segno), etichetta: segno?.getAttribute("aria-label") ?? null };
      });
      check(
        psd.presente && psd.etichetta === "Funzione Pro",
        `[pro] l'export PSD porta il diamante («${psd.etichetta}»)`,
      );

      // le schermate della ricevuta: menu AI (riaperto) e PSD, due temi
      await pg.keyboard.press("Escape");
      await pg.locator('[data-testid="sidebar-aiuto"]').click().catch(() => {});
      await pg.locator('[data-testid="aiuto-ai"]').click().catch(() => {});
      await pg.locator('[data-testid="ai-entra-magic-start"]').click().catch(() => {});
      await pg.locator('[data-testid="ai-entra-magic-start"]').waitFor({ state: "visible", timeout: 20_000 }).catch(() => {});
      for (const tema of ["chiaro", "scuro"]) {
        await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema === "scuro");
        await pg.waitForTimeout(250);
        await pg.locator('[data-testid="ai-entra-livelli"]').scrollIntoViewIfNeeded().catch(() => {});
        await pg.screenshot({ path: `/home/immaginia/prove/272/diamante-1440-${tema}.png` });
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}

console.log(`E2E 272: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
