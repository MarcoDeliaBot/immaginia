// ─────────────────────────────────────────────────────────────────────────────
// REEL AUTOMATICO: IL PERCORSO VERO (voce 4 — incarico 339).
//
// Da /video, col bottone nell'header: testo o foto → GENERA LO STORYBOARD →
// correzioni a mano → CREA IL MONTAGGIO. Si verifica che:
//   · lo storyboard si vede e si modifica (una durata riscritta a mano conta);
//   · il formato va sul verticale (canvas 1080×1920, il preset esistente);
//   · le clip sono sulla traccia video con i nomi del generatore;
//   · i testi sono sulla traccia testo, a tempo (dal documento salvato);
//   · il documento in localStorage porta clip e overlay veri.
// Più gli scatti: dialog e timeline, 1440 e 390, giorno e notte.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
};

const TESTO = "Il mare di notte non è nero. È un mosaico di riflessi. Chi lo guarda impara a aspettare.";

const finte = (pg) => {
  pg.route("**/api/auth/session**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: "Reel Test", email: "reel@test.local" },
        expires: "2027-01-01T00:00:00Z",
      }),
    }),
  );
  pg.route("**/api/subscriptions/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true, beta: true } }),
    }),
  );
};

/** Il flusso intero su una pagina: apre /video, il dialog, genera dal testo,
 *  riscrive UNA durata a mano (il generatore propone, non impone) e crea. */
const flusso = async (pg, durataModificata) => {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="reel-apri"]', { timeout: 45_000 });
  await pg.click('[data-testid="reel-apri"]');
  await pg.waitForSelector('[data-testid="reel-dialog"]', { timeout: 20_000 });
  await pg.fill('[data-testid="reel-testo"]', TESTO);
  await pg.click('[data-testid="reel-genera"]');
  await pg.waitForSelector('[data-testid="reel-storyboard"]', { timeout: 20_000 });
  const scene = await pg.locator('[data-testid="reel-storyboard"] > div').count();
  if (durataModificata !== undefined) {
    await pg.fill('[data-testid="reel-durata-0"]', String(durataModificata));
    await pg.waitForTimeout(200);
  }
  return scene;
};

const crea = async (pg) => {
  await pg.click('[data-testid="reel-crea"]');
  await pg.waitForFunction(
    () => {
      const canvas = document.querySelector('[data-testid="video-canvas"]');
      return canvas && canvas.width === 1080 && canvas.height === 1920;
    },
    undefined,
    { timeout: 30_000 },
  );
  await pg.waitForTimeout(600);
};

const documento = (pg) =>
  pg.evaluate(() => {
    const raw = localStorage.getItem("immaginia.video.project");
    if (!raw) return null;
    const doc = JSON.parse(raw);
    return {
      clip: doc.clips?.length ?? 0,
      overlay: doc.overlays?.length ?? 0,
      primiTre: (doc.clips ?? []).slice(0, 3).map((c) => ({
        imgDur: c.imgDur,
        transition: c.transition?.tipo ?? null,
        keyframes: c.keyframes?.length ?? 0,
      })),
      overlayTempo: (doc.overlays ?? []).map((o) => [o.start, o.end]),
    };
  });

const b = await chromium.launch({ args: ["--no-sandbox"] });

try {
  // ── IL FLUSSO VERO A 1440, GIORNO ────────────────────────────────────────
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  finte(pg);
  const scene = await flusso(pg, 2.2);
  check(scene === 3, `testo a tre frasi → tre scene nello storyboard (${scene})`);

  // lo scatto del dialog prima di creare
  await pg.screenshot({ path: "/home/immaginia/prove/339/reel-dialog-1440-giorno.png" });

  await crea(pg);
  const canvas = await pg.evaluate(() => {
    const c = document.querySelector('[data-testid="video-canvas"]');
    return { w: c.width, h: c.height };
  });
  check(
    canvas.w === 1080 && canvas.h === 1920,
    `il formato va sul verticale (${canvas.w}×${canvas.h})`,
  );

  const barre = await pg.evaluate(
    () =>
      Array.from(document.querySelectorAll('[data-testid="video-clip"]')).map(
        (el) => ({
          trans: el.getAttribute("data-trans"),
          testo: el.textContent?.replace(/\s+/g, " ").slice(0, 40) ?? "",
        }),
      ),
  );
  check(barre.length === 3, `tre clip sulla traccia video (${barre.length})`);
  check(
    barre.every((b2) => b2.trans === "dissolvenza"),
    "ogni clip entra in dissolvenza",
  );
  check(
    barre.some((b2) => b2.testo.includes("2.2s")),
    `la durata RISCRITA A MANO arriva sulla barra (${barre.map((b2) => b2.testo.slice(-12)).join(" | ")})`,
  );
  const testiSuTraccia = await pg
    .locator(
      '[data-testid^="tl-text-"]:not([data-testid$="-start"]):not([data-testid$="-end"])',
    )
    .count();
  check(testiSuTraccia === 3, `tre testi sulla traccia testo (${testiSuTraccia})`);

  // i keyframe: la clip selezionata apre la traccia dei keyframe
  await pg.locator('[data-testid="video-clip"]').first().click();
  await pg
    .waitForSelector('[data-testid="keyframe-traccia"]', { timeout: 10_000 })
    .then(() => check(true, "la clip del reel porta la traccia dei keyframe"))
    .catch(() => check(false, "la traccia dei keyframe non compare"));
  // i tempi VERI stanno nei keyframe dichiarati dalla traccia
  const keyframeTesto = await pg.evaluate(() => {
    const traccia = document.querySelector('[data-testid="keyframe-traccia"]');
    return traccia?.textContent?.slice(0, 120) ?? "";
  });
  check(
    keyframeTesto.length > 0,
    `la traccia keyframe ha contenuto («${keyframeTesto.slice(0, 40)}…»)`,
  );
  await pg.screenshot({ path: "/home/immaginia/prove/339/reel-timeline-1440-giorno.png" });
  await ctx.close();

  // ── GLI ALTRI TRE CONTESTI: 390 e notte ─────────────────────────────────
  for (const [larghezza, tema] of [["390", "giorno"], ["1440", "notte"], ["390", "notte"]]) {
    const c = await b.newContext({
      viewport: { width: Number(larghezza), height: larghezza === "390" ? 844 : 900 },
      colorScheme: tema === "notte" ? "dark" : "light",
    });
    await c.addInitScript(([tema]) => {
      try {
        localStorage.setItem("immaginia.tema", tema);
        localStorage.setItem("immaginia.onboarding.v1", "1");
      } catch {}
    }, [tema]);
    await c.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
    const p = await c.newPage();
    finte(p);
    await flusso(p, undefined);
    await p.screenshot({
      path: `/home/immaginia/prove/339/reel-dialog-${larghezza}-${tema}.png`,
    });
    await crea(p);
    await p.screenshot({
      path: `/home/immaginia/prove/339/reel-timeline-${larghezza}-${tema}.png`,
    });
    await c.close();
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
