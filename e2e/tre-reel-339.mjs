// ─────────────────────────────────────────────────────────────────────────────
// TRE REEL GENERATI DAVVERO DA TRE INPUT VERI (ricevuta della 339):
//   1) un testo lungo (4 frasi)   2) un testo corto (una parola)   3) sei foto.
// Per ciascuno: i tempi dello storyboard (start/end di ogni scena) stampati,
// il montaggio creato sul verticale e un fotogramma dell'anteprima.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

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

const CASI = [
  {
    nome: "testo-lungo",
    testo:
      "Il mare di notte non è nero. È un mosaico di riflessi che si rompono sulla scogliera. " +
      "Chi lo guarda a lungo impara a aspettare. E l'attesa, in fondo, è l'unica cosa che non si compra.",
    foto: 0,
  },
  {
    nome: "testo-corto",
    testo: "Ciao.",
    foto: 0,
  },
  {
    nome: "sei-foto",
    testo: null,
    foto: 6,
  },
];

const b = await chromium.launch({ args: ["--no-sandbox"] });

try {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  finte(pg);
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="reel-apri"]', { timeout: 45_000 });

  for (const caso of CASI) {
    await pg.click('[data-testid="reel-apri"]');
    await pg.waitForSelector('[data-testid="reel-dialog"]', { timeout: 20_000 });
    if (caso.testo) {
      await pg.click('[data-testid="reel-scheda-testo"]');
      await pg.fill('[data-testid="reel-testo"]', caso.testo);
    } else {
      // sei foto generate in prova: PNG di colori diversi, come foto vere
      await pg.click('[data-testid="reel-scheda-foto"]');
      const files = await pg.evaluate((quante) => {
        const colori = ["#0F766E", "#B45309", "#7C3AED", "#BE123C", "#1D4ED8", "#166534"];
        return colori.slice(0, quante).map((colore, i) => {
          const c = document.createElement("canvas");
          c.width = 1200;
          c.height = 900;
          const ctx2 = c.getContext("2d");
          ctx2.fillStyle = colore;
          ctx2.fillRect(0, 0, 1200, 900);
          ctx2.fillStyle = "#ffffff";
          ctx2.fillRect(0, 800 + (i % 2) * 40, 1200, 100);
          return {
            nome: `foto-${i + 1}.png`,
            dati: c.toDataURL("image/png").split(",")[1],
          };
        });
      }, caso.foto);
      await pg.setInputFiles(
        '[data-testid="reel-foto"]',
        files.map((f) => ({
          name: f.nome,
          mimeType: "image/png",
          buffer: Buffer.from(f.dati, "base64"),
        })),
      );
    }
    await pg.click('[data-testid="reel-genera"]');
    await pg.waitForSelector('[data-testid="reel-storyboard"]', { timeout: 20_000 });

    const tempi = await pg.evaluate(
      () =>
        Array.from(
          document.querySelectorAll('[data-testid="reel-storyboard"] > div'),
        ).map((riga, i) => {
          const durata = riga.querySelector('[data-testid^="reel-durata-"]');
          return {
            scena: i + 1,
            durata: durata ? Number(durata.value) : null,
            testo: riga.querySelector('[data-testid^="reel-testo-"]')?.value ?? null,
          };
        }),
    );
    console.log(`\n── REEL «${caso.nome}» — ${tempi.length} scene ──`);
    let start = 0;
    tempi.forEach((t, i) => {
      const inizio = i === 0 ? 0 : start - 0.5;
      const fine = inizio + (t.durata ?? 0);
      start = fine;
      console.log(
        `   scena ${t.scena}: ${inizio.toFixed(2)}s → ${fine.toFixed(2)}s  (durata ${t.durata}s)${t.testo ? ` testo: «${t.testo.slice(0, 40)}»` : ""}`,
      );
    });
    console.log(`   totale: ${start.toFixed(2)}s`);

    await pg.click('[data-testid="reel-crea"]');
    await pg.waitForFunction(
      () => {
        const canvas = document.querySelector('[data-testid="video-canvas"]');
        return canvas && canvas.width === 1080 && canvas.height === 1920;
      },
      undefined,
      { timeout: 30_000 },
    );
    await pg.waitForTimeout(500);
    // il fotogramma dell'anteprima: il canvas è il render vero del montaggio
    const fotogramma = await pg.evaluate(() => {
      const tela = document.querySelector('[data-testid="video-canvas"]');
      return tela ? tela.toDataURL("image/png") : null;
    });
    const salvato = Buffer.from(
      (fotogramma ?? "").split(",")[1] ?? "",
      "base64",
    );
    const { writeFileSync } = await import("node:fs");
    writeFileSync(
      `/home/immaginia/prove/339/reel-${caso.nome}-fotogramma.png`,
      salvato,
    );
    const barre = await pg.evaluate(
      () => document.querySelectorAll('[data-testid="video-clip"]').length,
    );
    console.log(`   clip sul montaggio: ${barre} · fotogramma salvato`);
    // pulizia per il caso successivo: ricarico la pagina (progetto a zero)
    await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded" });
    await pg.waitForTimeout(500);
  }
  await ctx.close();
} finally {
  await b.close();
}
console.log("\nfine: tre reel generati");
