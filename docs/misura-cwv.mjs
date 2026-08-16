// ─────────────────────────────────────────────────────────────────────────────
// VOCE 63 — i Core Web Vitals VERI del sito vivo (17/8, notte).
//
// Chiesta il 25/7 insieme all'audit SEO, mai entrata in coda. Qui si misura
// davvero, dal Linux di casa, con lo stesso Chromium delle prove e2e: LCP,
// CLS e TTFB su sei pagine pubbliche, mobile e desktop, tre corse ciascuna,
// e si riporta la mediana. INP non si può leggere senza interazione reale:
// lo si dichiara invece di inventarlo.
// Nessun pacchetto nuovo: PerformanceObserver nel browser, mediana in JS.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

const SITO = "https://www.immaginia.com";
const PAGINE = ["/", "/prezzi", "/immaginia-vs-canva", "/genera-immagini", "/video", "/roadmap"];
const CORSE = 3;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const misure = [];

for (const [nome, viewport] of Object.entries({
  mobile: { width: 360, height: 800 },
  desktop: { width: 1280, height: 800 },
})) {
  for (const percorso of PAGINE) {
    const corse = [];
    for (let i = 0; i < CORSE; i++) {
      const pg = await browser.newPage({ viewport });
      try {
        await pg.goto(SITO + percorso, { waitUntil: "load", timeout: 60_000 });
        await pg.waitForTimeout(2500); // gli shift tardivi contano come CLS vera
        const m = await pg.evaluate(
          () =>
            new Promise((risolvi) => {
              const nav = performance.getEntriesByType("navigation")[0];
              let lcp = 0;
              let cls = 0;
              let visti = 0;
              const po = new PerformanceObserver((lista) => {
                for (const e of lista.getEntries()) {
                  if (e.entryType === "largest-contentful-paint") lcp = e.startTime;
                  if (e.entryType === "layout-shift" && !e.hadRecentInput) cls += e.value;
                }
                visti++;
              });
              try {
                po.observe({ type: "largest-contentful-paint", buffered: true });
                po.observe({ type: "layout-shift", buffered: true });
              } catch {}
              setTimeout(
                () => {
                  po.disconnect();
                  if (!visti) {
                    risolvi({
                      ttfb: Math.round(nav?.responseStart ?? 0),
                      lcp: -1,
                      cls: -1,
                    });
                    return;
                  }
                  risolvi({
                    ttfb: Math.round(nav?.responseStart ?? 0),
                    lcp: Math.round(lcp),
                    cls: Number(cls.toFixed(4)),
                  });
                },
                300,
              );
            }),
        );
        corse.push(m);
      } catch (e) {
        corse.push({ errore: String(e).slice(0, 80) });
      }
      await pg.close();
    }
    const buone = corse.filter((c) => !c.errore);
    const mediana = (chiave) => {
      if (!buone.length) return null;
      const valori = buone.map((c) => c[chiave]).sort((a, b) => a - b);
      return valori[Math.floor(valori.length / 2)];
    };
    misure.push({
      viewport: nome,
      pagina: percorso,
      corse: corse.length,
      riuscite: buone.length,
      ttfb: mediana("ttfb"),
      lcp: mediana("lcp"),
      cls: mediana("cls"),
    });
    console.log(`${nome} ${percorso}: TTFB=${mediana("ttfb")}ms LCP=${mediana("lcp")}ms CLS=${mediana("cls")} (${buone.length}/${corse.length})`);
  }
}

await browser.close();

// il documento che la voce chiede: misure vere, lette, registrate
const riga = (m) =>
  `| ${m.viewport} | ${m.pagina} | ${m.ttfb ?? "—"} | ${m.lcp ?? "—"} | ${m.cls ?? "—"} |`;
const doc = `# Core Web Vitals misurati sul vivo — 17 agosto 2026 (voce 63)

Strumento: Chromium delle prove e2e, PerformanceObserver, ${CORSE} corse per pagina, mediana riportata.
Sito: https://www.immaginia.com (versione v2026.08.17, deploy delle 00:18).
INP non misurato: richiede interazione reale e non si inventa.

| Vista | Pagina | TTFB (ms) | LCP (ms) | CLS |
|---|---|---|---|---|
${misure.map(riga).join("\n")}

## Come si leggono

- LCP «buono» per Google è sotto 2500 ms; CLS sotto 0,1; TTFB dipende dalla rete.
- Le pagine sono servite dal piano Vercel attuale; la misura vale per la rete di casa del Linux.

## Prossimo passo onesto

La misura va ripetuta dopo ogni pubblicazione che tocca la home o le pagine di
strumento: il numero che non si ri-misura è un numero che smette di essere vero.
`;

const { writeFileSync } = await import("node:fs");
writeFileSync(new URL("./cwv-misure-2026-08-17.md", import.meta.url), doc, "utf8");
console.log("\nDocumento scritto: docs/cwv-misure-2026-08-17.md");
