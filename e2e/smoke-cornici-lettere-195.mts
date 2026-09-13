// ─────────────────────────────────────────────────────────────────────────────
// LE ANTEPRIME DELLE CORNICI A LETTERA SI VEDONO — NEI PIXEL, NEI DUE TEMI
// (incarico 195; bug: nel pannello Cornici le lettere erano quasi bianche,
// sulla tela perfette).
//
// ── COSA PRETENDE, TUTTO MISURATO ──
// Per A, I, W (lettere) e 8 (cifra), alla larghezza reale del pannello:
//  · il tratto dichiarato è a spessore di SCHERMO (computed style ≥ 1,5 px,
//    `vector-effect: non-scaling-stroke` — prima la scala della cella lo
//    riduceva a 0,3-0,7 px);
//  · il tratto si VEDE nei pixel: riconosciuto per COLORE (non per luminanza —
//    di notte il fondo del pannello è scuro e ingannerebbe qualsiasi sonda di
//    luminanza), con spessore misurato ≥ 1,2 px (l'antialias erode ~0,4);
//  · il CONTRASTO tratto/velo è ≥ 3 (WCAG, dai pixel medi);
//  · la W non è più larga della A oltre il rapporto vero delle sagome
//    (474,4/337,6 ≈ 1,4): col riferimento della seconda più larga devono
//    essere quasi uguali — il bug del 24/8 non torna né in un verso né
//    nell'altro.
// NEI DUE TEMI (giorno e notte via `immaginia.tema`). Schermate in /tmp.
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite: string[] = [];
const check = (c: boolean, m: string) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${m}`);
  if (!c) fallite.push(m);
};

const RAPPORTO_VERO_W_A = 474.4 / 337.6;

const browser = await chromium.launch(launchOptions);

for (const tema of ["giorno", "notte"] as const) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const pg = await ctx.newPage();

  // 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
  // default è la lista semplice (decisione di Marco 13/9) e la Canva si
  // sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
  // provare esattamente ciò che provava.
  pg.addInitScript(() => {
    try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
  });
  const errori: string[] = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.addInitScript(
    ([tema]) => {
      try {
        localStorage.setItem("immaginia.lang", "it");
        localStorage.setItem("immaginia.onboarding.v1", "1");
        localStorage.setItem("immaginia.tema", tema as string);
      } catch {}
    },
    [tema] as const,
  );

  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-shapes"]');
  await pg.waitForSelector('[data-testid="cat-card-frames"]', { timeout: 30_000 });
  await pg.click('[data-testid="cat-card-frames"]');
  await pg.waitForSelector('[data-testid="frame-letter-A"]', { timeout: 30_000 });

  const larghezze: Record<string, number> = {};
  for (const nome of ["letter-A", "letter-I", "letter-W", "digit-8"]) {
    const card = pg.locator(`[data-testid="frame-${nome}"]`);
    const tratto = await card.evaluate((el) => {
      const p = el.querySelector("path[stroke-dasharray]");
      if (!p) return null;
      const cs = getComputedStyle(p);
      return {
        spessore: parseFloat(cs.strokeWidth),
        ve: cs.vectorEffect || p.getAttribute("vector-effect") || "",
        colore: cs.stroke,
      };
    });
    check(!!tratto, `[${tema}/${nome}] il tratto tratteggiato esiste`);
    if (!tratto) continue;
    check(
      tratto.spessore >= 1.5 && tratto.ve.includes("non-scaling"),
      `[${tema}/${nome}] spessore dichiarato ${tratto.spessore}px · vector-effect: ${tratto.ve} · colore ${tratto.colore}`,
    );

    const shot = await card.screenshot({ type: "png" });
    writeFileSync(`/tmp/195-${tema}-${nome}.png`, shot);
    const a = (await pg.evaluate(async (b64: string) => {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("niente contesto 2d");
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const w = c.width, h = c.height;
      // il tratto lo riconosce il COLORE, non la luminanza: di notte il fondo
      // del pannello è scuro e ingannerebbe qualsiasi sonda di luminanza.
      // Due obiettivi: il grigio-blu nuovo (dopo la cura) e l'azzurro vecchio
      // (la misura «prima»). Vince chi ha più pixel.
      const obiettivi: [string, number[], number[]][] = [
        ["nuovo-grigio", [0x66, 0x73, 0x99], [45, 45, 45]],
        ["vecchio-azzurro", [0x8c, 0xb8, 0xf5], [45, 45, 45]],
      ];
      let meglio = {
        nome: "-",
        n: -1,
        maxCol: 0,
        maxRiga: 0,
        somma: [0, 0, 0],
        minX: 0,
        maxX: -1,
      };
      for (const [nome, o, toll] of obiettivi) {
        let n = 0;
        let maxCol = 0, maxRiga = 0;
        let minX = w, maxX = -1;
        const somma = [0, 0, 0];
        for (let x = 0; x < w; x++) {
          let run = 0;
          for (let y = 0; y < h; y++) {
            const i = (y * w + x) * 4;
            if (
              Math.abs(d[i] - o[0]) <= toll[0] &&
              Math.abs(d[i + 1] - o[1]) <= toll[1] &&
              Math.abs(d[i + 2] - o[2]) <= toll[2]
            ) {
              run++;
              if (run > maxCol) maxCol = run;
              n++;
              somma[0] += d[i];
              somma[1] += d[i + 1];
              somma[2] += d[i + 2];
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
            } else run = 0;
          }
        }
        for (let y = 0; y < h; y++) {
          let run = 0;
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (
              Math.abs(d[i] - o[0]) <= toll[0] &&
              Math.abs(d[i + 1] - o[1]) <= toll[1] &&
              Math.abs(d[i + 2] - o[2]) <= toll[2]
            ) {
              run++;
              if (run > maxRiga) maxRiga = run;
            } else run = 0;
          }
        }
        if (n > meglio.n) meglio = { nome, n, maxCol, maxRiga, somma, minX, maxX };
      }
      // il velo: pixel chiari (luminanza alta) — la sfumatura è costante nei temi
      // niente funzioni nominate dentro evaluate: tsx compila con keep-names
      // e le avvolge in __name, che nel browser non esiste. Una tabella basta:
      // i canali arrivano sempre come interi 0..255.
      const LIN = new Float64Array(256);
      for (let v = 0; v < 256; v++) {
        const s = v / 255;
        LIN[v] = s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      }
      let chiaro = { n: 0, r: 0, g: 0, b: 0 };
      for (let i = 0; i < w * h; i++) {
        const L =
          0.2126 * LIN[d[i * 4]] + 0.7152 * LIN[d[i * 4 + 1]] + 0.0722 * LIN[d[i * 4 + 2]];
        if (L > 0.85) {
          chiaro.n++;
          chiaro.r += d[i * 4];
          chiaro.g += d[i * 4 + 1];
          chiaro.b += d[i * 4 + 2];
        }
      }
      const trattoMedio = meglio.n
        ? meglio.somma.map((v) => Math.round(v / meglio.n))
        : null;
      const veloMedio = chiaro.n
        ? [
            Math.round(chiaro.r / chiaro.n),
            Math.round(chiaro.g / chiaro.n),
            Math.round(chiaro.b / chiaro.n),
          ]
        : null;
      const lumT = trattoMedio
        ? 0.2126 * LIN[trattoMedio[0]] + 0.7152 * LIN[trattoMedio[1]] + 0.0722 * LIN[trattoMedio[2]]
        : 0;
      const lumV = veloMedio
        ? 0.2126 * LIN[veloMedio[0]] + 0.7152 * LIN[veloMedio[1]] + 0.0722 * LIN[veloMedio[2]]
        : 0;
      const contrasto =
        trattoMedio && veloMedio
          ? (Math.max(lumT, lumV) + 0.05) / (Math.min(lumT, lumV) + 0.05)
          : 0;
      return {
        trattoNome: meglio.nome,
        pixelTratto: meglio.n,
        spessorePixel: Math.min(meglio.maxCol, meglio.maxRiga),
        bboxLarghezza: meglio.maxX >= meglio.minX ? meglio.maxX - meglio.minX + 1 : 0,
        contrasto: Math.round(contrasto * 100) / 100,
        trattoMedio,
        veloMedio,
      };
    }, shot.toString("base64"))) as {
      trattoNome: string;
      pixelTratto: number;
      spessorePixel: number;
      bboxLarghezza: number;
      contrasto: number;
      trattoMedio: number[] | null;
      veloMedio: number[] | null;
    };

    check(
      a.pixelTratto >= 40,
      `[${tema}/${nome}] pixel di tratto «${a.trattoNome}»: ${a.pixelTratto}`,
    );
    check(
      a.spessorePixel >= 1.2,
      `[${tema}/${nome}] spessore misurato sui pixel: ${a.spessorePixel}px`,
    );
    check(
      a.contrasto >= 3,
      `[${tema}/${nome}] contrasto tratto/velo ${a.contrasto} (tratto ${JSON.stringify(a.trattoMedio)}, velo ${JSON.stringify(a.veloMedio)})`,
    );
    larghezze[nome] = a.bboxLarghezza;
  }

  const rapporto = larghezze["letter-W"] / larghezze["letter-A"];
  check(
    rapporto <= RAPPORTO_VERO_W_A * 1.05 && rapporto >= 0.9,
    `[${tema}] la W non schiaccia né esagera: larghezza W/A = ${Math.round(rapporto * 1000) / 1000} (rapporto vero ${Math.round(RAPPORTO_VERO_W_A * 1000) / 1000})`,
  );
  check(
    errori.length === 0,
    `[${tema}] nessun errore di pagina (${errori.slice(0, 2).join(" | ") || "zero"})`,
  );
  await ctx.close();
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} verifiche cadute`);
  process.exit(1);
}
console.log("\nVERDE: anteprime delle cornici leggibili nei due temi");
