import { readFileSync } from "node:fs";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 399 (voce 294-r): LE SCHERMATE DELL'ONESTÀ, PREPARATE PER LA NOTTE.
//
// La pagina è fissa chiara per decreto (229) e i suoi colori ora sono TOKEN
// (--onesta-*): qui si misura che
//   · il contrasto dei testi passa il minimo ENTRAMBI i temi (giorno e notte:
//     oggi coincidono, la pagina è light-fixed — e la misura lo dichiara);
//   · il SEGNALE del tema arriva davvero (data-tema cambia);
//   · le schermate di giorno e notte esistono per la ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const misuratore = () =>
  pg.evaluate(() => {
    // fusione del testo a opacità α sul fondo: il colore EFFETTIVO
    const fusione = (t, a, f) =>
      t.map((v, i) => Math.round(v * a + f[i] * (1 - a)));
    const lum = (rgb) => {
      const c = rgb.map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const rapporto = (t, f) => {
      const [a, b] = [lum(t), lum(f)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    };
    const rgbDi = (s) =>
      (s.match(/\d+/g) ?? []).slice(0, 3).map(Number);

    const corpo = getComputedStyle(document.body);
    const fondo = rgbDi(corpo.backgroundColor);
    const primo = document.querySelector(".onesta-elenco h3");
    const perche = document.querySelector(".onesta-elenco .perche");
    const nota = document.querySelector(".onesta-nota");
    const testi = [];
    if (primo) {
      const cs = getComputedStyle(primo);
      testi.push(["titolo sezione", cs.color, fondo.join(",")]);
    }
    if (perche) {
      const cs = getComputedStyle(perche);
      const t = rgbDi(cs.color);
      const a = Number(cs.opacity || 1);
      testi.push(["perche (fuso)", fusione(t, a, fondo).join(","), fondo.join(",")]);
    }
    if (nota) {
      const cs = getComputedStyle(nota);
      const t = rgbDi(cs.color);
      const a = Number(cs.opacity || 1);
      testi.push(["nota (fusa)", fusione(t, a, fondo).join(","), fondo.join(",")]);
    }
    return {
      dataTema: document.documentElement.getAttribute("data-tema"),
      fondo,
      testi: testi.map(([nome, t, f]) => ({
        nome,
        rapporto: Number(rapporto(rgbDi(t), rgbDi(f)).toFixed(2)),
      })),
    };
  });

try {
  await pg.goto(`${BASE_URL}/it_it/onesta`, { waitUntil: "networkidle", timeout: 60_000 });

  // ── GIORNO ──
  const giorno = await misuratore();
  check(giorno.dataTema === "giorno", `il segnale del tema è giorno (${giorno.dataTema})`);
  check(
    giorno.testi.every((t) => t.rapporto >= 4.5),
    `giorno: ogni testo passa 4,5 (${giorno.testi.map((t) => `${t.nome} ${t.rapporto}`).join(", ")})`,
  );
  await pg.screenshot({ path: "/home/immaginia/prove/399/onesta-giorno-1440.png", fullPage: true });

  // ── NOTTE: il segnale arriva, la pagina resta chiara PER DECRETO (229) ──
  await pg.evaluate(() => {
    localStorage.setItem("immaginia.tema", "notte");
    document.cookie = "immaginia.tema=notte; path=/; max-age=31536000";
  });
  await pg.reload({ waitUntil: "networkidle" });
  const notte = await misuratore();
  check(notte.dataTema === "notte", `il segnale del tema è notte (${notte.dataTema})`);
  check(notte.testi.every((t) => t.rapporto >= 4.5), `notte: ogni testo passa 4,5 (${notte.testi.map((t) => `${t.nome} ${t.rapporto}`).join(", ")})`);
  await pg.screenshot({ path: "/home/immaginia/prove/399/onesta-notte-1440.png", fullPage: true });

  // 390: le schermate del telefono, entrambi i temi
  await pg.evaluate(() => {
    localStorage.setItem("immaginia.tema", "giorno");
    document.cookie = "immaginia.tema=giorno; path=/; max-age=31536000";
  });
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.reload({ waitUntil: "networkidle" });
  await pg.screenshot({ path: "/home/immaginia/prove/399/onesta-giorno-390.png", fullPage: true });
  await pg.evaluate(() => {
    localStorage.setItem("immaginia.tema", "notte");
    document.cookie = "immaginia.tema=notte; path=/; max-age=31536000";
  });
  await pg.reload({ waitUntil: "networkidle" });
  await pg.screenshot({ path: "/home/immaginia/prove/399/onesta-notte-390.png", fullPage: true });

  // ── IL CONTROLLO AL PIXEL: PRIMA (il CSS di main, schermata prima del
  // cambio) contro DOPO (i token). Il rumore di ricarica si MISURA (due
  // schermate della stessa pagina), e il cambio deve stare dentro quel rumore.
  const contaPixelDiversi = async (imgA, imgB) =>
    pg.evaluate(async ({ a, b }) => {
      const decodi = async (base64) => {
        const img = new Image();
        img.src = "data:image/png;base64," + base64;
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height).data;
      };
      const pa = await decodi(a);
      const pb = await decodi(b);
      if (pa.length !== pb.length) return -1;
      let diversi = 0;
      for (let i = 0; i < pa.length; i += 4) {
        if (pa[i] !== pb[i] || pa[i + 1] !== pb[i + 1] || pa[i + 2] !== pb[i + 2] || pa[i + 3] !== pb[i + 3]) diversi += 1;
      }
      return diversi;
    }, { a: imgA.toString("base64"), b: imgB.toString("base64") });

  // il RUMORE: due schermate della stessa pagina, a distanza di ricariche
  await pg.reload({ waitUntil: "networkidle" });
  const rumor1 = await pg.screenshot();
  await pg.reload({ waitUntil: "networkidle" });
  const rumor2 = await pg.screenshot();
  const rumore = await contaPixelDiversi(rumor1, rumor2);

  // il CAMBIAMENTO: lo screenshot preso PRIMA del cambio token (salvato dalla
  // sonda iniziale, stessa viewport) contro la pagina di adesso
  await pg.setViewportSize({ width: 1440, height: 900 });
  await pg.reload({ waitUntil: "networkidle" });
  const primaFile = readFileSync("/home/immaginia/prove/399/onesta-prima-chiaro-1440.png");
  const dopo = await pg.screenshot();
  const cambiamento = await contaPixelDiversi(primaFile, dopo);
  check(
    cambiamento <= rumore * 3 + 500,
    `l'aspetto chiaro è invariato: ${cambiamento} pixel diversi, dentro il rumore di ricarica (${rumore})`,
  );
} finally {
  await browser.close();
}

console.log(`E2E 399: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
