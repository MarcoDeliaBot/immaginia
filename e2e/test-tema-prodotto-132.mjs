// ─────────────────────────────────────────────────────────────────────────────
// IL TEMA SUL PRODOTTO (voce 132, tranche 1 — incarico 209).
//
// Le sonne di contrasto emulano il sistema operativo; `smoke-tema` misura solo
// /dev/tema. Questa prova apre le pagine DEL PRODOTTO con la scelta di una
// persona — il cookie `immaginia.tema` (CHIAVE_TEMA di nucleo.ts) — e guarda:
//   (a) l'HTML del SERVER porta già `data-tema` (attributiPerIlServer,
//       layout.tsx): senza, c'è il lampo;
//   (b) dopo il carico, `dataset.tema` e la classe `dark` sono coerenti;
//   (c) I PIXEL: luminanza del fondo in tre punti, letta da screenshot
//       decodificati nel browser — non `getComputedStyle` (idioma smoke-tema);
//   (d) nell'editor, il selettore del pannello Impostazioni scrive cookie e
//       localStorage e la scelta sopravvive alla ricarica.
// Cinque pagine × due temi (cookie) × due schermi = venti combinazioni, una
// schermata ciascuna. Su `/` il tema NON arriva (voce 199: marketing sempre
// chiaro) e la prova lo pretende chiara in ENTRAMBI i temi.
//
// SOLO=demo riduce le pagine a una sola: serve ai controlli positivi.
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

const CHIAVE_TEMA = "immaginia.tema";
const TUTTE = [
  { nome: "demo", percorso: "/demo", editor: true },
  { nome: "editor", percorso: "/editor/e2e-reale", apriEditorReale: true },
  { nome: "dashboard-vera", percorso: "/dev/dashboard-vera" },
  { nome: "roadmap", percorso: "/roadmap" },
  { nome: "marketing", percorso: "/", sempreChiaro: true },
];
const PAGINE =
  process.env.SOLO === "demo" ? TUTTE.filter((p) => p.nome === "demo") : TUTTE;
const SCHERMI = [
  { nome: "1440", width: 1440, height: 900 },
  { nome: "390", width: 390, height: 844 },
];
const TEMI = [
  { nome: "giorno", valore: "giorno" },
  { nome: "notte", valore: "notte" },
];

// I tre punti di misura del fondo: alto-sinistra, pannello laterale
// dell'editor, fondo pagina. A 390 nell'editor il «pannello laterale» è la
// barra in basso (l'app è a bottom-sheet) e l'angolo alto-destro è la navbar:
// i punti campionano il FONDO dell'app, mai il foglio (la carta è bianca di
// proposito, anche di notte).
const punti = (nome, schermo, W, H) => {
  if (schermo === "390") {
    return [
      // a 390 i punti sono tutti sui BORDI: al centro c'e' il CONTENUTO
      // (il foglio, le card), e il contenuto e' colorato di proposito
      [0, 0, 140, 140],
      [W - 150, 0, 150, 140],
      [0, H - 140, 140, 140],
    ];
  }
  return [
    [0, 0, 140, 140],
    [0, Math.round(H * 0.35), 120, 120],
    [0, H - 140, 140, 140],
  ];
};

/** Luminanza media relativa di una zona: screenshot → decodifica nel browser
 *  → campionamento dei pixel (la via di smoke-tema, senza getComputedStyle). */
const luminanza = async (pg, [x, y, w, h]) => {
  const buffer = await pg.screenshot({ clip: { x, y, width: w, height: h } });
  const base64 = buffer.toString("base64");
  return pg.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await new Promise((fatto, rovescio) => {
      img.onload = fatto;
      img.onerror = rovescio;
    });
    const cv = document.createElement("canvas");
    cv.width = img.width;
    cv.height = img.height;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const f = (x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    let somma = 0;
    let n = 0;
    for (let i = 0; i + 2 < d.length; i += 40) {
      somma += 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]);
      n += 1;
    }
    return +(somma / n).toFixed(3);
  }, base64);
};

/** Le finte: la sessione per le pagine che la chiedono, i bit del progetto
 *  finto per l'editor (stesso idioma di dodici suite). */
const finte = (pg) => {
  pg.route("**/api/auth/session**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: "Tema Test", email: "tema@test.local" },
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
  pg.route("**/api/preferenze/tema", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    }),
  );
};

const apri = async (pg, pagina) => {
  if (pagina.apriEditorReale) {
    await apriEditorReale(pg);
    return;
  }
  await pg.goto(`${BASE_URL}${pagina.percorso}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  if (pagina.editor) {
    await pg.waitForFunction(() => Boolean(window.__ed), undefined, {
      timeout: 45_000,
    });
  } else {
    await pg.waitForTimeout(800);
  }
};

const b = await chromium.launch({ args: ["--no-sandbox"] });
let primoErrore = null;

try {
  for (const tema of TEMI) {
    for (const schermo of SCHERMI) {
      const ctx = await b.newContext({
        viewport: { width: schermo.width, height: schermo.height },
      });
      // la scelta di una persona: il COOKIE, non il sistema operativo
      await ctx.addCookies([
        { name: CHIAVE_TEMA, value: tema.valore, url: BASE_URL },
      ]);

      const pg = await ctx.newPage();
      finte(pg);

      for (const pagina of PAGINE) {
        const etichetta = `${pagina.nome} · ${tema.nome} · ${schermo.nome}`;
        try {
          // (a) l'HTML del SERVER: il tema senza lampo
          const risposta = await pg.request.get(
            `${BASE_URL}${pagina.percorso}`,
          );
          const html = await risposta.text();
          const serverOk = html.includes(`data-tema="${tema.valore}"`);
          check(
            serverOk,
            `(a) HTML del server con data-tema=${tema.valore} · ${etichetta}`,
          );

          // (b) il documento vivo: dataset e classe coerenti
          await apri(pg, pagina);
          // ⚠️ SOLO PER IL CONTROLLO POSITIVO (FORZA_TEMA=giorno): impone il
          // tema DOPO il carico, come farebbe chi lo sovrascrive a runtime —
          // con cookie notte le verifiche (b) e (c) devono arrossire. Prima
          // del carico non si può: lo script del tema riallinea al cookie
          // prima del primo disegno, ed è esattamente il suo mestiere.
          if (process.env.FORZA_TEMA) {
            await pg.evaluate((v) => {
              document.documentElement.dataset.tema = v;
              document.documentElement.classList.toggle("dark", v === "notte");
            }, [process.env.FORZA_TEMA]);
          }
          const vivo = await pg.evaluate(() => ({
            tema: document.documentElement.dataset.tema,
            dark: document.documentElement.classList.contains("dark"),
          }));
          const vivoOk =
            vivo.tema === tema.valore &&
            vivo.dark === (tema.valore === "notte");
          check(vivoOk, `(b) dataset+dark coerenti (${vivo.tema}/${vivo.dark}) · ${etichetta}`);

          // (c) i pixel: tre zone; notte < 0.3, giorno > 0.7, e su `/` > 0.7
          // in ENTRAMBI i temi (voce 199: il marketing resta sempre chiaro)
          const zone = punti(pagina.nome, schermo.nome, schermo.width, schermo.height);
          const misure = [];
          for (const zona of zone) {
            misure.push(await luminanza(pg, zona));
          }
          const attesaBuia = tema.valore === "notte" && !pagina.sempreChiaro;
          const pixelOk = attesaBuia
            ? misure.every((m) => m < 0.3)
            : misure.every((m) => m > 0.7);
          check(
            pixelOk,
            `(c) luminanza [${misure.join(", ")}] (attesa ${attesaBuia ? "< 0.3" : "> 0.7"}) · ${etichetta}`,
          );

          await pg.screenshot({
            path: `/home/immaginia/prove/209/${pagina.nome}-${tema.nome}-${schermo.nome}.png`,
            fullPage: false,
          });
        } catch (errore) {
          primoErrore = primoErrore ?? `${etichetta}: ${String(errore).slice(0, 200)}`;
          check(false, `(eccezione) · ${etichetta}: ${String(errore).slice(0, 80)}`);
        }
      }

      // (d) solo una volta: l'interruttore dell'editor scrive e ricorda
      if (schermo.nome === "1440" && tema.nome === "giorno") {
        const paginaEditor = PAGINE.find((p) => p.nome === "editor");
        if (paginaEditor) {
          await apri(pg, paginaEditor);
          await pg.click('[data-testid="sidebar-settings"]');
          await pg.waitForSelector('[data-testid="editor-tema"] [data-scelta="notte"]', {
            timeout: 20_000,
          });
          await pg.click('[data-testid="editor-tema"] [data-scelta="notte"]');
          await pg.waitForTimeout(400);
          const stato = await pg.evaluate((chiave) => ({
            tema: document.documentElement.dataset.tema,
            dark: document.documentElement.classList.contains("dark"),
            cookie: /(?:^|; )immaginia\.tema=([^;]*)/.exec(document.cookie)?.[1] ?? null,
            ricordo: localStorage.getItem(chiave),
          }), CHIAVE_TEMA);
          check(
            stato.tema === "notte" && stato.dark && stato.cookie === "notte" && stato.ricordo === "notte",
            "(d) la scelta Scuro nell'editor scrive cookie e localStorage",
          );
          await pg.reload({ waitUntil: "domcontentloaded" });
          await pg.waitForTimeout(800);
          const resta = await pg.evaluate(() => document.documentElement.dataset.tema);
          check(resta === "notte", "(d) dopo la ricarica la scelta resta");
        }
      }
      await ctx.close();
    }
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
if (primoErrore) console.log("prima eccezione:", primoErrore);
process.exit(ko.length === 0 ? 0 : 1);
