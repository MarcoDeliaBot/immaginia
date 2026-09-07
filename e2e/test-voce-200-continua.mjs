// ─────────────────────────────────────────────────────────────────────────────
// VOCE 200 — il pulsante «Continua» si cancella sotto il mouse.
//
// Misurato il 22/8 a mano, mai provato in automatico: a riposo la pastiglia è
// bianca fissa (`bg-su-scuro`) con la scritta viola, ma nell'hover il fondo
// diventava `bg-primary/10` — un velo al 10% che lasciava trasparire la carta:
// la scritta restava viola sopra il viola. E di NOTTE il testo
// `text-marchio-testo` schiarisce apposta per i fondi scuri, restando su una
// pastiglia bianca che non si scurisce: già a RIPOSO il contrasto cadde a 2,56.
//
// La cura (stessa legge dei tre gemelli di `816ebb2c`): sopra un fondo fisso
// l'inchiostro è fisso — `text-su-chiaro-marchio`, il viola del marchio fatto
// per le superfici chiare fisse — e l'hover resta nella famiglia della
// pastiglia — `hover:bg-su-scuro/90` — invece di prendere in prestito un velo
// altrui.
//
// La prova accende il tema nei DUE posti che legge `src/lib/tema/nucleo.ts`
// (localStorage + cookie), apre il Cockpit dalla pagina-arnese
// `/dev/dashboard-preview` (come fa `test-cockpit.mjs`), e misura il contrasto
// WCAG della scritta contro il fondo EFFETTIVO in riposo e in hover, nei due
// temi: quattro numeri, tutti sopra 4,5. L'hover è semitrasparente: si compone
// sopra il fondo della carta, un gradiente — si prende il PEGGIOR contrasto
// fra le sue estremità. Stesso gesto per il gemello `quest-toggle`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1100 } });

// Le stesse misure del precedente `test-voce-201-aiuto.mjs`.
const rgba = (s) => {
  const m = String(s).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g);
  if (!m) return [];
  return m.map((t) => {
    const n = t.match(/([\d.]+)/g).map(Number);
    return { r: n[0], g: n[1], b: n[2], a: n[3] === undefined ? 1 : n[3] };
  });
};
const lin = (c) => {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};
const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
const componi = (sopra, sotto) => ({
  r: sopra.r * sopra.a + sotto.r * (1 - sopra.a),
  g: sopra.g * sopra.a + sotto.g * (1 - sotto.a),
  b: sopra.b * sopra.a + sotto.b * (1 - sopra.a),
  a: 1,
});
const rapporto = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// Il fondo EFFETTIVO dietro un elemento, camminando verso l'alto: la prima
// superficie con un gradiente (se ne leggono le estremità) o con un colore
// pieno. Il velo dell'hover si compone sopra ognuna delle estremità del
// gradiente, e il contrasto è il peggiore dei due.
const misura = async (page, testid) =>
  page.evaluate(async (testid) => {
    const rgb = (s) => {
      const tutte = String(s).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g);
      if (!tutte) return null;
      const n = tutte[0].match(/([\d.]+)/g).map(Number);
      return { r: n[0], g: n[1], b: n[2], a: n[3] === undefined ? 1 : n[3] };
    };
    const lin = (c) => {
      const x = c / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    const componi = (sopra, sotto) => ({
      r: sopra.r * sopra.a + sotto.r * (1 - sopra.a),
      g: sopra.g * sopra.a + sotto.g * (1 - sotto.a),
      b: sopra.b * sopra.a + sotto.b * (1 - sotto.a),
      a: 1,
    });
    const rapporto = (a, b) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };

    const btn = document.querySelector(`[data-testid="${testid}"]`);
    if (!btn) return { assente: true };
    const stili = getComputedStyle(btn);
    const testo = rgb(stili.color);
    const fondoRiposo = rgb(stili.backgroundColor);

    // cammina verso l'alto: la prima superficie con gradiente o piena
    let fondiSotto = [];
    let nodo = btn.parentElement;
    while (nodo && nodo !== document.documentElement) {
      const s = getComputedStyle(nodo);
      const immagine = s.backgroundImage;
      if (immagine && immagine !== "none") {
        const fermate = String(immagine).match(/rgba?\(([\d.]+,\s*[\d.]+,\s*[\d.]+(?:,\s*[\d.]+)?)\)/g);
        if (fermate && fermate.length) {
          fondiSotto = fermate.map((t) => {
            const n = t.match(/([\d.]+)/g).map(Number);
            return { r: n[0], g: n[1], b: n[2], a: n[3] === undefined ? 1 : n[3] };
          });
          break;
        }
      }
      const pieno = rgb(s.backgroundColor);
      if (pieno && pieno.a === 1) {
        fondiSotto = [pieno];
        break;
      }
      nodo = nodo.parentElement;
    }
    if (!fondiSotto.length) fondiSotto = [{ r: 255, g: 255, b: 255, a: 1 }];

    const contrastoSuFondi = (velo) =>
      Math.min(...fondiSotto.map((fondo) => rapporto(testo, componi(velo, fondo))));

    const riposo = rapporto(testo, fondoRiposo.a === 1 ? fondoRiposo : componi(fondoRiposo, fondiSotto[0]));

    return {
      assente: false,
      testo: stili.color,
      fondoRiposo: stili.backgroundColor,
      riposo,
      hoverFondoAtteso: stili.backgroundColor, // ricontrollato dopo l'hover
      contrastoSuFondi: (velo) => contrastoSuFondi(velo),
      fondiSotto,
    };
  }, testid);

// La seconda metà della misura va fatta DOPO l'hover vero: il `:hover` esiste
// solo con il puntatore sopra, e la `transition` del pulsante ha bisogno di un
// respiro perché il fondo calcolato sia quello nuovo.
const misuraHover = async (page, testid) =>
  page.evaluate((testid) => {
    const btn = document.querySelector(`[data-testid="${testid}"]`);
    const stili = getComputedStyle(btn);
    const rgb = (s) => {
      const tutte = String(s).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g);
      if (!tutte) return null;
      const n = tutte[0].match(/([\d.]+)/g).map(Number);
      return { r: n[0], g: n[1], b: n[2], a: n[3] === undefined ? 1 : n[3] };
    };
    const lin = (c) => {
      const x = c / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    const componi = (sopra, sotto) => ({
      r: sopra.r * sopra.a + sotto.r * (1 - sotto.a),
      g: sopra.g * sopra.a + sotto.g * (1 - sotto.a),
      b: sopra.b * sopra.a + sotto.b * (1 - sotto.a),
      a: 1,
    });
    const rapporto = (a, b) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };
    const testo = rgb(stili.color);
    const velo = rgb(stili.backgroundColor);
    const fondiSotto = [];
    let nodo = btn.parentElement;
    while (nodo && nodo !== document.documentElement) {
      const s = getComputedStyle(nodo);
      const immagine = s.backgroundImage;
      if (immagine && immagine !== "none") {
        const fermate = String(immagine).match(/rgba?\(([\d.]+,\s*[\d.]+,\s*[\d.]+(?:,\s*[\d.]+)?)\)/g);
        if (fermate && fermate.length) {
          fermate.forEach((t) => {
            const n = t.match(/([\d.]+)/g).map(Number);
            fondiSotto.push({ r: n[0], g: n[1], b: n[2], a: n[3] === undefined ? 1 : n[3] });
          });
          break;
        }
      }
      const pieno = rgb(s.backgroundColor);
      if (pieno && pieno.a === 1) {
        fondiSotto.push(pieno);
        break;
      }
      nodo = nodo.parentElement;
    }
    if (!fondiSotto.length) fondiSotto.push({ r: 255, g: 255, b: 255, a: 1 });
    const peggiore = Math.min(...fondiSotto.map((fondo) => rapporto(testo, componi(velo, fondo))));
    return { velo: stili.backgroundColor, peggiore };
  }, testid);

const PAYLOAD_QUEST = {
  ok: true,
  version: "quest-v2.0",
  quest: {
    xp: 291,
    level: { name: "quest.level.artigiano", xp: 200 },
    nextLevel: { name: "quest.level.autore", xp: 500 },
    paths: [
      { path: "create", achieved: 5, total: 9, xp: 180 },
      { path: "explore", achieved: 2, total: 10, xp: 60 },
      { path: "contribute", achieved: 1, total: 10, xp: 30 },
      { path: "work", achieved: 0, total: 8, xp: 0 },
    ],
    next: { id: "quest.opens.100", progress: 44, target: 100, ratio: 0.44 },
    achievements: [],
  },
};

const PULSANTI = [
  { testid: "cockpit-resume-continue", nome: "Continua (cockpit)" },
  { testid: "quest-toggle", nome: "Apri/Chiudi Quest (gemello)" },
];

const numeri = {};
for (const tema of ["giorno", "notte"]) {
  await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
  const pagina = await ctx.newPage();
  await pagina.addInitScript((t) => {
    try {
      localStorage.setItem("immaginia.tema", t);
      localStorage.setItem("immaginia.onboarding.v1", "1");
      localStorage.setItem("immaginia.lang", "it");
    } catch {}
  }, tema);
  await pagina.route("**/api/quest", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(PAYLOAD_QUEST),
    }),
  );
  await pagina.goto(`${BASE_URL}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await pagina.waitForSelector('[data-testid="cockpit-resume-continue"]', { timeout: 40_000 });
  await pagina.waitForTimeout(600);

  for (const { testid, nome } of PULSANTI) {
    // il pannello Quest arriva con la sua fetch: si aspetta il suo bottone,
    // altrimenti la misura del gemello corre su una pagina ancora in corsa
    await pagina.waitForSelector(`[data-testid="${testid}"]`, { timeout: 15_000 }).catch(() => {});
    await pagina.waitForTimeout(200);
    const a = await misura(pagina, testid);
    if (a.assente) {
      check(false, `${nome} (${tema}): pulsante assente dalla pagina-arnese`);
      continue;
    }
    await pagina.locator(`[data-testid="${testid}"]`).hover();
    await pagina.waitForTimeout(500);
    const h = await misuraHover(pagina, testid);
    numeri[`${nome} · ${tema}`] = { riposo: a.riposo, hover: h.peggiore, velo: h.velo };
    console.log(
      `  ${nome} · ${tema}: riposo ${a.riposo.toFixed(2)} · hover ${h.peggiore.toFixed(2)} (velo ${h.velo})`,
    );
    check(a.riposo > 4.5, `${nome} · ${tema}: il contrasto a RIPOSO passa 4,5 (${a.riposo.toFixed(2)})`);
    check(h.peggiore > 4.5, `${nome} · ${tema}: il contrasto in HOVER passa 4,5 (${h.peggiore.toFixed(2)})`);
  }
  await pagina.close();
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log(
  "\nVERDE: la scritta del pulsante tiene sopra 4,5 in riposo e hover, di giorno e di notte.",
);
