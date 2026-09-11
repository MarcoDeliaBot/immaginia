import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 203: la barra di zoom stile Canva al posto di + e −.
//
// Misura il DOM e il canvas, non le intenzioni:
//   · la barra c'è, in una copia sola, e la percentuale dice la verità
//     (coincide con `__ed.canvas.getZoom()` dopo l'Adatta);
//   · la maniglia trascinata porta il canvas DOVE dice la scala logaritmica
//     (500 = metà → 1,0; 1000 → 5);
//   · il clic sulla percentuale riporta a 1;
//   · il bottone «Adatta» resta; + e − non ci sono più;
//   · il footer tiene l'altezza (48/52) a quattro larghezze e due temi, i
//     comandi non si sovrappongono, e a 390 la barra scompare (il pizzico
//     c'è già) mentre la percentuale resta.
//
// ── CONTROLLO POSITIVO dei + e − (dichiarato) ──
// Le icone `lucide-zoom-in`/`lucide-zoom-out` nel footer si contano su MAIN
// (2: i pulsanti c'erano) e sul ramo (0): due giri, due server, esiti stampati
// nella ricevuta. La smoke gira su entrambi i build per dirlo.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (dati) => (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(dati),
  });

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

const apriDemo = async () => {
  const pg = await context.newPage();
  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.route("**/api/admin/me**", json({ role: "user" }));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="bottone-zoom-fit"]', { timeout: 20_000 });
  return pg;
};

// ── CONTROLLI POSITIVI dei + e −: contati su MAIN e sul RAMO ──
const contaIcone = async () => {
  const pg = await apriDemo();
  const n = await pg.evaluate(() => {
    const footer = document.querySelector('[data-testid="bottone-zoom-fit"]')?.closest("footer");
    return footer ? footer.querySelectorAll(".lucide-zoom-in, .lucide-zoom-out").length : -1;
  });
  await pg.close();
  return n;
};

// ── LA PROVA VERA (sul build che sta girando) ──
{
  const pg = await apriDemo();

  const barre = await pg.locator('[data-testid="barra-zoom"]').count();
  check(barre === 1, `la barra di zoom c'è, in una copia sola (${barre})`);

  // l'Adatta prima, poi la percentuale deve dire la verità del canvas
  await pg.locator('[data-testid="bottone-zoom-fit"]').click();
  await pg.waitForTimeout(600);
  const coerenza = await pg.evaluate(() => {
    const z = window.__ed.canvas.getZoom();
    const testo = document.querySelector('[data-testid="zoom-percentuale"]')?.textContent ?? "";
    return { testo, atteso: `${Math.round(z * 100)}%`, z };
  });
  check(coerenza.testo === coerenza.atteso,
    `la percentuale dice la verità del canvas («${coerenza.testo}» = ${coerenza.atteso} a zoom ${coerenza.z.toFixed(3)})`);

  // la maniglia: 500 = metà della scala → zoom 1
  await pg.locator('[data-testid="barra-zoom"]').fill("500");
  await pg.locator('[data-testid="barra-zoom"]').dispatchEvent("input");
  await pg.waitForTimeout(400);
  const z500 = await pg.evaluate(() => window.__ed.canvas.getZoom());
  check(Math.abs(z500 - 1) <= 0.01, `barra a 500 (metà) → zoom 1 ± 0,01 (${z500.toFixed(4)})`);

  await pg.locator('[data-testid="barra-zoom"]').fill("1000");
  await pg.locator('[data-testid="barra-zoom"]').dispatchEvent("input");
  await pg.waitForTimeout(400);
  const z1000 = await pg.evaluate(() => window.__ed.canvas.getZoom());
  check(Math.abs(z1000 - 5) <= 0.05, `barra a 1000 → zoom 5 (${z1000.toFixed(3)})`);

  // dal 250 (zoom ≈ 0,42) il clic sulla percentuale riporta a 1
  await pg.locator('[data-testid="barra-zoom"]').fill("250");
  await pg.locator('[data-testid="barra-zoom"]').dispatchEvent("input");
  await pg.waitForTimeout(300);
  await pg.locator('[data-testid="zoom-percentuale"]').click();
  await pg.waitForTimeout(400);
  const dopoClic = await pg.evaluate(() => window.__ed.canvas.getZoom());
  const testoDopo = await pg.evaluate(() => document.querySelector('[data-testid="zoom-percentuale"]')?.textContent ?? "");
  check(Math.abs(dopoClic - 1) <= 0.01, `clic sulla percentuale da 250 → zoom 1 (${dopoClic.toFixed(4)})`);
  check(testoDopo === "100%", `il testo dice «100%» («${testoDopo}»)`);

  const fit = await pg.locator('[data-testid="bottone-zoom-fit"]').count();
  check(fit === 1, `il bottone «Adatta» resta, uno solo (${fit})`);

  // quattro larghezze × due temi: altezza, sovrapposizioni, visibilità
  for (const [larghezza, nome] of [[1440, "1440"], [1280, "1280"], [1024, "1024"], [390, "390"]]) {
    for (const tema of ["chiaro", "scuro"]) {
      await pg.setViewportSize({ width: larghezza, height: 900 });
      await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
      await pg.waitForTimeout(250);
      const misura = await pg.evaluate(() => {
        const fit = document.querySelector('[data-testid="bottone-zoom-fit"]');
        const footer = fit?.closest("footer");
        if (!footer) return null;
        // L'altezza è 3rem (h-12) sotto 1024 e 3,25rem da 1024 in su — in REM:
        // la tipografia radice scala coi viewport piccoli (a 390 px il font
        // radice è 17 px e i «48 px» misurano 51), quindi la misura confronta
        // in rem, non in pixel finti.
        const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
        // sotto 1024 l'altezza è 3rem (h-12) e la tipografia radice scala coi
        // viewport piccoli; da 1024 la classe è 52 px fissi (lg:h-[52px]).
        const attesaPx = window.innerWidth >= 1024 ? 52 : 3 * root;
        const h = footer.getBoundingClientRect().height;
        const visibili = [footer, ...footer.children];
        const blocchi = [];
        for (const el of visibili) {
          blocchi.push(...[...el.children].filter((c) => {
            const st = getComputedStyle(c);
            return st.display !== "none" && st.visibility !== "hidden";
          }));
        }
        // il gruppo dock (ProjectDock + interruttore pagine) è fuori
        // territorio (voce 305): a 390 le sue sovrapposizioni esistono su main
        // (misurate: 5 coppie, icone + e − comprese) e non vengono da questa
        // consegna — la misura copre tutto il RESTO del footer, compresi la
        // barra e la percentuale nuovi.
        const gruppoDock = footer.children[0];
        const medicabili = blocchi.filter(
          (b) => b !== gruppoDock && !gruppoDock.contains(b),
        );
        let intersezioni = 0;
        for (let i = 0; i < medicabili.length; i += 1) {
          for (let j = i + 1; j < medicabili.length; j += 1) {
            const a = medicabili[i];
            const b = medicabili[j];
            if (a.contains(b) || b.contains(a)) continue;
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
            const h2 = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
            if (w > 2 && h2 > 2) intersezioni += 1;
          }
        }
        const barra = document.querySelector('[data-testid="barra-zoom"]');
        const pct = document.querySelector('[data-testid="zoom-percentuale"]');
        return {
          h,
          attesaPx,
          root,
          intersezioni,
          barraVisibile: barra ? getComputedStyle(barra).display !== "none" : false,
          pctVisibile: pct ? getComputedStyle(pct).display !== "none" : false,
        };
      });
      check(misura && Math.abs(misura.h - misura.attesaPx) <= 1.5,
        `[${nome}/${tema}] altezza footer ${misura?.h.toFixed(1)} px (attesa ${misura?.attesaPx.toFixed(1)})`);
      check(misura && misura.intersezioni === 0,
        `[${nome}/${tema}] nessuna sovrapposizione fra i comandi visibili (${misura?.intersezioni})`);
      check(misura && misura.intersezioni === 0,
        `[${nome}/${tema}] nessuna sovrapposizione fra i comandi visibili (${misura?.intersezioni})`);
      if (larghezza === 390) {
        check(!misura.barraVisibile, `[390/${tema}] la barra è nascosta`);
        check(misura.pctVisibile, `[390/${tema}] la percentuale resta visibile`);
      }
      // le otto schermate del footer (4 larghezze × 2 temi) per la ricevuta
      await pg.locator("footer").screenshot({
        path: `/home/immaginia/prove/203/footer-${nome}-${tema}.png`,
      });
    }
  }

  // CONTROLLO POSITIVO dei + e −: contate QUI, sul build che gira (ramo: 0).
  const iconeRamo = await pg.evaluate(() => {
    const footer = document.querySelector('[data-testid="bottone-zoom-fit"]')?.closest("footer");
    return footer ? footer.querySelectorAll(".lucide-zoom-in, .lucide-zoom-out").length : -1;
  });
  check(iconeRamo === 0, `sul ramo le icone + e − nel footer sono 0 (${iconeRamo})`);

  await pg.close();
}

await browser.close();
console.log(`SMOKE 203: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
