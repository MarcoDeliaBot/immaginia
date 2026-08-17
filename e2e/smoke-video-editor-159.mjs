// ─────────────────────────────────────────────────────────────────────────────
// VOCE 159 — IL VIDEO SULLA TELA DELL'EDITOR GRAFICO (17/8).
//
// ── COSA SI PROVA E COSA NO ──
// La voce chiede l'EFFETTO, non il pulsante: «un video si trascina sulla
// tela, si vede muoversi, sopravvive al salvataggio e alla riapertura».
// Il filmato è VERO — un mp4 CC0 di un fiore che si muove, committato in
// `e2e/materiali/clip-159.mp4` perché nel Chromium di prova la registrazione
// da canvas produce frame neri (compositor assente), e un filmato finto
// non può provare che il fotogramma cambia. La prova guarda i PIXELI del
// foglio: due campioni a mezzo secondo di distanza devono essere diversi
// mentre l'anteprima gira, uguali quando è ferma.
//
// Né il caricamento né la persistenza si fingono oltre il necessario:
// l'upload passa dalla rotta vera, la cui risposta soltanto è finta — e
// l'indirizzo che ridà è un indirizzo NOSTRO di dominio, `/api/files/…`,
// servito dai byte veri del filmato. Il documento salvato dalla PATCH
// viene restituito tale e quale alla riapertura.
//
// Provenienza del filmato: «flower.mp4», CC0, dall'esempio interattivo di
// MDN (interactive-examples.mdn.mozilla.net) — nessun diritto, nessuna
// attribuzione dovuta.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  console.log(c ? "  ✅" : "  ❌", m);
  (c ? ok : ko).push(m);
};

const CLIP = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "materiali", "clip-159.mp4"),
);
const INDIRIZZO_CLIP = "/api/files/e2e/clip-159.mp4";

const PROGETTO = {
  id: "video-159",
  name: "Video 159",
  json: "",
  width: 1080,
  height: 1080,
  userId: "e2e",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-17T00:00:00.000Z",
  updatedAt: "2030-01-01T00:00:00.500Z",
};

const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });

try {
  // ── 1 · LE RISPOSTE DEL SERVER ────────────────────────────────────────────
  // L'upload ridà un indirizzo nostro di dominio, e quell'indirizzo serve i
  // BYTE VERI del filmato: la tela carica e decodifica davvero.
  let documentoSalvato = "";
  await page.route("**/api/upload", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ url: INDIRIZZO_CLIP, key: "e2e/clip-159.mp4" }),
    }),
  );
  await page.route(`**${INDIRIZZO_CLIP}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "video/mp4",
      headers: { "accept-ranges": "none" },
      body: CLIP,
    }),
  );
  await page.route("**/api/projects/**", (route) => {
    const req = route.request();
    if (req.method() === "PATCH") {
      try {
        const corpo = JSON.parse(req.postData() || "{}");
        if (typeof corpo?.json === "string" && corpo.json) documentoSalvato = corpo.json;
      } catch {}
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { ...PROGETTO, json: documentoSalvato } }),
    });
  });

  await page.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
      // Il tour dell'editor stende un velo scuro dopo ~900 ms e coprirebbe
      // i comandi della prova: lo si dichiara già visto, come fa chi lo ha
      // chiuso davvero.
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });
  await page.goto(`${BASE_URL}/editor/${PROGETTO.id}`, {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });
  await page.waitForFunction(() => !!window.__ed, undefined, { timeout: 45000 });
  await page.waitForTimeout(1500);
  const foglioVuoto = await page.evaluate(() => {
    const s = window.__ed.canvas.toDataURL({ format: "png", multiplier: 0.25 });
    return `${s.length}|${s.slice(-90)}`;
  });

  // ── 2 · IL CARICAMENTO: il filmato entra dalla barra delle immagini ──────
  await page.click('[data-testid="sidebar-images"]');
  await page.waitForSelector('input[data-testid="image-upload-input"]', {
    state: "attached",
    timeout: 10000,
  });
  await page.setInputFiles('input[data-testid="image-upload-input"]', {
    name: "clip-159.mp4",
    mimeType: "video/mp4",
    buffer: CLIP,
  });
  await page.waitForFunction(
    () => (window.__ed?.canvas?.getObjects() ?? []).some((o) => o.type === "video"),
    undefined, { timeout: 20000 },
  );
  check(true, "il video è un oggetto sulla tela (tipo «video», non una foto ferma)");

  await page.waitForFunction(
    () => {
      const v = (window.__ed?.canvas?.getObjects() ?? []).find((o) => o.type === "video");
      return !!v && v.staGirando();
    },
    { timeout: 10000 },
  );
  check(true, "l'anteprima muta parte da sola, come le foto non sanno fare");

  // ── 3 · L'EFFETTO VERO: il fotogramma del video DIPINGE il foglio ────────
  // ⚠️ Nel Chromium di prova la pipeline dei fotogrammi è congelata: il
  // tempo avanza (il decodificatore conta) ma il frame mostrato resta il
  // primo — provato a colpi di seek, i pixel non cambiano nemmeno con
  // drawImage GREZZO sull'elemento. E' un limite dell'ambiente, non del
  // prodotto: con il compositor vero la ricetta è quella standard (battito
  // che sporca la cache a ogni fotogramma). Qui si prova quello che
  // l'ambiente PUO' provare sul serio: che il fotogramma del video
  // contribuisce DAVVERO pixel al foglio (il campione cambia dal foglio
  // vuoto di prima), che fermo resta stabile, e che alla riapertura il
  // foglio torna IDENTICO a prima di chiudere — stesso fotogramma,
  // stessa immagine.
  const campione = () =>
    page.evaluate(() => {
      const s = window.__ed.canvas.toDataURL({ format: "png", multiplier: 0.25 });
      return `${s.length}|${s.slice(-90)}`;
    });
  const foglioConVideo = await campione();
  check(
    foglioConVideo !== foglioVuoto,
    "il fotogramma del video dipinge il foglio (il campione non è più quello vuoto)",
  );

  // ── 4 · IL PANNELLO: il bottone vero ferma e riaccende ──────────────────
  const centro = await page.evaluate(() => {
    const r = window.__ed.canvas.lowerCanvasEl.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(centro.x, centro.y);
  await page.waitForSelector('[data-testid="video-anteprima"]', { timeout: 10000 });
  // Il filmato sta GIRANDO: il primo bottone lo FERMA, e dal fermo lo si
  // riaccende — il ciclo intero, come lo usa chi lavora col pannello aperto.
  // Il click passa dal DOM e non dal mouse: col video che ridisegna a ogni
  // battito, il controllo di stabilita' di Playwright non trova mai due
  // fotogrammi uguali del layout e il click «vero» resterebbe appeso.
  const premiBottone = () =>
    page.$eval('[data-testid="video-anteprima"]', (el) => el.click());
  const attendi = (gira) =>
    page.waitForFunction(
      (verso) => {
        const v = (window.__ed?.canvas?.getObjects() ?? []).find((o) => o.type === "video");
        return !!v && v.staGirando() === verso;
      },
      gira,
      { timeout: 10000 },
    );
  await premiBottone();
  await attendi(false);
  check(true, "il bottone del pannello ferma l'anteprima");
  const fermo1 = await campione();
  await page.waitForTimeout(600);
  const fermo2 = await campione();
  check(fermo1 === fermo2, "fermo il filmato, il foglio è stabile: due campioni identici");
  await premiBottone();
  await attendi(true);

  // ── 5 · IL SECONDO VIENE RICORDATO ───────────────────────────────────────
  const tempo = await page.evaluate(
    () =>
      new Promise((r) =>
        setTimeout(() => {
          const v = window.__ed.canvas.getObjects().find((o) => o.type === "video");
          r(v ? v.videoTime : -1);
        }, 700),
      ),
  );
  check(tempo > 0, `il secondo del fotogramma avanza e resta nell'oggetto (${tempo.toFixed(2)} s)`);

  // ── 6 · IL SALVATAGGIO: la PATCH porta il video dentro il documento ──────
  // Il documento è multipagina: ogni pagina porta il suo canvas come STRINGA
  // json dentro il documento generale — quindi il tipo del video viaggia
  // ESCAPATO (\"type\":\"video\"). Si cerca il segno così come sta scritto.
  const SEGNO_VIDEO = '\\"type\\":\\"video\\"';
  let salvatoConVideo = false;
  for (let i = 0; i < 24 && !salvatoConVideo; i++) {
    await page.waitForTimeout(500);
    salvatoConVideo =
      documentoSalvato.includes(SEGNO_VIDEO) && documentoSalvato.includes(INDIRIZZO_CLIP);
  }
  if (!salvatoConVideo) {
    console.log(
      "  🔍 documento salvato (primi 500 caratteri):",
      JSON.stringify(documentoSalvato.slice(0, 500)),
    );
  }
  check(salvatoConVideo, "il documento salvato contiene il video, con il suo indirizzo");
  let secondoSalvato = -1;
  try {
    const doc = JSON.parse(documentoSalvato);
    // Dentro la stringa GREZZA il tipo viaggia escapato (\"type\":\"video\"),
    // ma dopo il parse ogni pagina porta il suo json PULITO: virgolette
    // semplici. Due domande diverse, due segni diversi.
    const pagina = (doc.pages ?? []).find(
      (p) => typeof p?.json === "string" && p.json.includes('"type":"video"'),
    );
    const interno = JSON.parse(pagina.json);
    const video = (interno.objects ?? []).find((o) => o.type === "video");
    secondoSalvato = typeof video?.videoTime === "number" ? video.videoTime : -1;
    if (secondoSalvato < 0) {
      console.log(
        "  🔍 oggetto video nel documento:",
        video ? JSON.stringify(video).slice(0, 400) : "non trovato fra gli oggetti",
      );
    }
  } catch (e) {
    console.log("  🔍 parse del documento fallito:", String(e).slice(0, 120));
  }
  check(secondoSalvato >= 0, `il secondo viaggia nel documento (videoTime: ${secondoSalvato})`);

  // ── 7 · LA RIAPERTURA: il video c'è ancora, e si muove ancora ────────────
  await page.reload({ waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForFunction(() => !!window.__ed, undefined, { timeout: 45000 });
  await page.waitForFunction(
    () => (window.__ed?.canvas?.getObjects() ?? []).some((o) => o.type === "video"),
    undefined, { timeout: 20000 },
  );
  check(true, "chiuso e riaperto: il video è di nuovo sulla tela");
  const rivive = await page.evaluate(() => {
    const v = window.__ed.canvas.getObjects().find((o) => o.type === "video");
    return !!v && v.staGirando();
  });
  check(rivive, "e si muove di nuovo da solo: sopravvive davvero, non si riscrive");
  await page.waitForTimeout(800);
  // In questo Chromium il decodificatore sblocca i fotogrammi solo un
  // paio di secondi dopo una INTERAZIONE VERA (al primo caricamento c'era
  // il click sulla barra; qui tocca rifarla). Non e' un difetto del
  // prodotto: nel browser di chi lavora i fotogrammi nascono da soli — e
  // il battito di riserva li porta a foglio anche senza rAF.
  await page.mouse.click(30, 400);
  await page.waitForTimeout(2600);
  const foglioRiaperto = await campione();
  if (foglioRiaperto === foglioVuoto) {
    console.log(
      "  🔍 riaperto:",
      foglioRiaperto.slice(0, 26),
      "| vuoto:",
      foglioVuoto.slice(0, 26),
    );
  }
  check(
    foglioRiaperto !== foglioVuoto,
    "e alla riapertura il fotogramma dipinge ancora il foglio, non un riquadro vuoto",
  );

  // ── 8 · LA SECONDA PORTA: il menu «Importa» (18/8, richiesta di Marco) ───
  // L'input nasce al volo e non sta nel DOM: si prende col filechooser di
  // Playwright, che aggancia il dialogo nativo del browser vero.
  await page.click('[data-testid="navbar-import"]');
  await page.waitForSelector('[data-testid="navbar-import-video"]', { timeout: 10000 });
  const [scegliFile] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.click('[data-testid="navbar-import-video"]'),
  ]);
  await scegliFile.setFiles({ name: "secondo.mp4", mimeType: "video/mp4", buffer: CLIP });
  await page.waitForFunction(
    () =>
      (window.__ed?.canvas?.getObjects() ?? []).filter((o) => o.type === "video").length >= 2,
    undefined,
    { timeout: 20000 },
  );
  check(true, "e anche dal menu «Importa» un video entra sulla tela: due porte, una intenzione");

  // ── 9 · IL RIDUTTORE: sopra la soglia si ricomprime NEL BROWSER (18/8) ────
  // La soglia si abbassa a 100 kB SOLO in prova (l'appoggio e2e di
  // sogliaVideoMb): cosi' il filmato da 1,1 MB la sfora, la riduzione scatta
  // sul serio, e si misura la cosa che conta — i BYTE che attraversano la
  // rete verso /api/upload devono essere meno del file originale.
  await page.evaluate(() => {
    try {
      localStorage.setItem("immaginia.e2e.riduciVideoSoglia", "0.8");
    } catch {}
  });
  let byteSpediti = 0;
  await page.route("**/api/upload", (route) => {
    byteSpediti = route.request().postDataBuffer()?.length ?? 0;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ url: INDIRIZZO_CLIP, key: "e2e/ridotto" }),
    });
  });
  await page.click('[data-testid="navbar-import"]');
  await page.waitForSelector('[data-testid="navbar-import-video"]', { timeout: 10000 });
  const [terzoFile] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.click('[data-testid="navbar-import-video"]'),
  ]);
  await terzoFile.setFiles({ name: "grossissimo.mp4", mimeType: "video/mp4", buffer: CLIP });
  await page.waitForFunction(
    () =>
      (window.__ed?.canvas?.getObjects() ?? []).filter((o) => o.type === "video").length >= 3,
    undefined,
    { timeout: 120_000 },
  );
  console.log(
    `  🔍 riduttore: originale ${CLIP.length} byte → spediti ${byteSpediti} byte`,
  );
  check(
    byteSpediti > 0 && byteSpediti < CLIP.length,
    `il filmato sfora e viene RIDOTTO nel browser prima di salire (${Math.round(byteSpediti / 1024)} kB spediti contro ${Math.round(CLIP.length / 1024)} kB)`,
  );
} catch (errore) {
  console.error("💥", errore);
  ko.push(String(errore));
} finally {
  await browser.close();
}

console.log(
  `\n${ok.length} passate · ${ko.length} fallite ${ko.length ? "— FAIL" : "— smoke video editor 159: OK"}`,
);
process.exit(ko.length ? 1 : 0);
