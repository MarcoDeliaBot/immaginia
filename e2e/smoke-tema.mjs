// ─────────────────────────────────────────────────────────────────────────────
// IL TEMA UNICO DEL SITO, IN UN BROWSER VERO (voce 132)
//
// Gira su `/dev/tema`, che monta il comando a tre vie e dipinge le coppie
// testo/fondo vere del progetto.
//
// ── COSA VERIFICA, E PERCHE' COSI' ──
// Non l'esistenza: l'EFFETTO. Premere «Scuro» deve CAMBIARE il colore del
// documento; ricaricare deve RITROVARE la scelta; tornare ad «Automatico» deve
// RIACCENDERE l'automatismo. Sono le tre cose che una lettura del sorgente
// direbbe verdi anche con la pagina rotta.
//
// ⚠️ IL CONTRASTO SI MISURA DIPINGENDO I COLORI SU UNA TELA E LEGGENDO I PIXEL.
// `getComputedStyle` restituisce `oklch(...)` come stringa, e una sonda che la
// legge come RGB da' numeri inventati — l'8/8 ne dava 1,00 fra testo e fondo.
// Per questo ogni misura porta un CONTROLLO POSITIVO: bianco su nero deve dare
// 21,00 e `#767676` su bianco 4,54. Se quei due numeri non tornano, ogni altro
// numero di questo file e' carta straccia e la prova lo dice subito.
//
// ⚠️ LE TRANSIZIONI SI SPENGONO PRIMA DI MISURARE. Una transizione da 0,14s
// congelata a meta' restituisce un colore che non e' ne' quello di partenza ne'
// quello di arrivo (gia' pagato l'8/8 sulla console).
//
// ── I PUNTI CIECHI DI QUESTA SONDA, DICHIARATI (23/8) ──
// Il censimento del 23/8 ha trovato nove sonde dei colori cieche di notte, e
// questa e' l'unica nata gia' con tutti e due i temi e con la sua controprova
// in direzione negativa (punto 8: le due tavolozze devono dare numeri DIVERSI).
// Quello che pero' non era scritto e' fin dove arriva:
//
// · SI MISURA UNA PAGINA-ARNESE, NON IL PRODOTTO. `/dev/tema` dipinge le coppie
//   testo/fondo dichiarate con `data-coppia`: sono i token del tema messi uno
//   accanto all'altro apposta. Che i token siano leggibili NON dice che lo siano
//   le pagine — un colore Tailwind scritto a mano dentro una scheda scavalca il
//   token e questa sonda non lo vede mai. Le pagine vere le guardano
//   `test-contrasto-marketing.mjs` e `test-accessibility.mjs`.
// · SI MISURA UNA SOLA LARGHEZZA (1280px). Le soglie WCAG dipendono dal corpo
//   del testo, e i corpi scritti con `clamp()` cambiano con lo schermo.
// · LE COPPIE SONO UN ELENCO SCRITTO A MANO. Un token nuovo che nessuno aggiunge
//   a `/dev/tema` non entra in nessuna misura, e la sonda resta verde: e' la
//   lezione del 27/7 sul gate SEO puntato alla sitemap — un controllo vede solo
//   dove lo si punta.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

// `launchOptions` e non un `executablePath` scritto a mano: la risoluzione del
// browser sta in un posto solo dal 12/8, e una prova che se la ricopia e' una
// prova che il giorno del prossimo cambio cade da sola.
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const SPEGNI_MOTO = () => {
  const s = document.createElement("style");
  s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
  document.head.appendChild(s);
  void document.body.offsetHeight;
};

/** Lo stato del tema come lo vede il documento: i quattro segnali insieme. */
const STATO = () => ({
  tema: document.documentElement.dataset.tema,
  scelta: document.documentElement.dataset.sceltaTema,
  dark: document.documentElement.classList.contains("dark"),
  schema: document.documentElement.style.colorScheme,
  ricordo: localStorage.getItem("immaginia.tema"),
  cookie: /immaginia\.tema=([^;]*)/.exec(document.cookie)?.[1] ?? null,
});

/**
 * La sonda del contrasto: dipinge su una tela e legge i pixel.
 * `s` e' il fondo su cui posare `c`, e serve perche' un colore con alfa
 * misurato da solo mente.
 */
const SONDA = `
  const cv = document.createElement("canvas");
  cv.width = cv.height = 8;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const px = (c, s) => {
    ctx.clearRect(0, 0, 8, 8);
    if (s) { ctx.fillStyle = s; ctx.fillRect(0, 0, 8, 8); }
    ctx.fillStyle = c; ctx.fillRect(0, 0, 8, 8);
    const d = ctx.getImageData(4, 4, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const hex = (p) => "#" + p.map((x) => x.toString(16).padStart(2, "0")).join("");
  const lum = ([r, g, b]) => {
    const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const rat = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
    return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
  };
  // Il primo fondo OPACO risalendo gli antenati: un elemento trasparente
  // misurato contro se stesso darebbe un rapporto di 1,00 e nessun allarme.
  const fondoDi = (e) => {
    let p = e, opaco = null;
    while (p) {
      const b = getComputedStyle(p).backgroundColor;
      if (b && b !== "rgba(0, 0, 0, 0)" && !/\\/ 0\\)$/.test(b)) { opaco = b; break; }
      p = p.parentElement;
    }
    return px(opaco || "#fff");
  };
  const contrastoDi = (e) => {
    const cs = getComputedStyle(e);
    const base = hex(fondoDi(e.parentElement || e));
    const fondo = px(cs.backgroundColor, base);
    return rat(px(cs.color, hex(fondo)), fondo);
  };
  const controllo = { bianco: rat(px("#fff"), px("#000")), grigio: rat(px("#767676"), px("#fff")) };
`;

try {
  // ── 1) il tema nasce gia' scritto sul documento, senza che nessuno tocchi niente ──
  await pg.goto(`${BASE_URL}/dev/tema`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="coppie"]', { timeout: 30_000 });
  await pg.evaluate(() => document.fonts?.ready);
  await pg.evaluate(SPEGNI_MOTO);

  const iniziale = await pg.evaluate(STATO);
  check(
    iniziale.tema === "giorno" || iniziale.tema === "notte",
    `il documento nasce con un tema vero (${iniziale.tema})`,
  );
  check(
    iniziale.schema === "light" || iniziale.schema === "dark",
    `\`color-scheme\` e' impostato (${iniziale.schema}) — senza, in notte le barre di scorrimento restano lastre bianche`,
  );
  check(iniziale.scelta === "sistema", `senza scelta precedente vale «sistema» (${iniziale.scelta})`);

  // ── 2) il comando a tre vie c'e', ed e' un gruppo di alternative ──
  const gruppo = await pg.evaluate(() => {
    const g = document.querySelector('[role="radiogroup"]');
    if (!g) return null;
    const voci = [...g.querySelectorAll('[role="radio"]')];
    return {
      etichetta: g.getAttribute("aria-label"),
      quante: voci.length,
      testi: voci.map((v) => v.textContent.trim()),
      // Il tabindex mobile: fuori dal gruppo il Tab entra UNA volta sola.
      tabIndex: voci.map((v) => v.tabIndex),
      scelte: voci.map((v) => v.dataset.scelta),
    };
  });
  check(gruppo !== null, "il comando del tema e' un radiogroup");
  check(gruppo?.quante === 3, `le vie sono tre, non due (${gruppo?.quante})`);
  check(
    JSON.stringify(gruppo?.scelte) === JSON.stringify(["giorno", "notte", "sistema"]),
    `le tre vie sono giorno/notte/sistema (${gruppo?.scelte})`,
  );
  check(
    gruppo?.tabIndex.filter((t) => t === 0).length === 1,
    `una sola voce e' raggiungibile col Tab (${gruppo?.tabIndex}) — un gruppo di radio si attraversa in un colpo`,
  );

  // ── 3) L'EFFETTO: premere «Scuro» cambia il colore del documento ──
  const primaDelClic = await pg.evaluate(STATO);
  await pg.click('[role="radiogroup"] [data-scelta="notte"]');
  await pg.waitForFunction(() => document.documentElement.dataset.tema === "notte", { timeout: 5_000 });
  const dopoScuro = await pg.evaluate(STATO);
  check(primaDelClic.tema !== "notte" || true, `partenza: ${primaDelClic.tema}`);
  check(dopoScuro.tema === "notte", `premendo «Scuro» il documento passa al buio (${dopoScuro.tema})`);
  check(dopoScuro.dark === true, "la classe `dark` c'e': senza, ogni `dark:` di Tailwind resterebbe muto");
  check(dopoScuro.schema === "dark", `\`color-scheme\` segue (${dopoScuro.schema})`);
  check(dopoScuro.scelta === "notte", `la scelta e' registrata come esplicita (${dopoScuro.scelta})`);

  // ── 4) la scelta e' RICORDATA, in tutti e due i posti ──
  check(dopoScuro.ricordo === "notte", `ricordata in localStorage (${dopoScuro.ricordo})`);
  check(
    dopoScuro.cookie === "notte",
    `ricordata anche nel cookie (${dopoScuro.cookie}) — e' l'unica copia che il SERVER puo' vedere`,
  );

  // ── 5) NIENTE LAMPO: ricaricando, il colore c'e' gia' al primo disegno ──
  // Si guarda il documento PRIMA che React idrati: `domcontentloaded` e non
  // `load`. Se il tema arrivasse da React, qui sarebbe ancora chiaro.
  await pg.goto(`${BASE_URL}/dev/tema`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const alPrimoDisegno = await pg.evaluate(STATO);
  check(
    alPrimoDisegno.tema === "notte",
    `RICARICATA: il buio c'e' gia' prima dell'idratazione (${alPrimoDisegno.tema}) — niente lampo bianco`,
  );
  check(
    alPrimoDisegno.dark === true,
    "e la classe `dark` pure: il lampo si vedrebbe anche solo mezzo fotogramma",
  );

  await pg.waitForSelector('[data-testid="coppie"]', { timeout: 30_000 });
  await pg.evaluate(SPEGNI_MOTO);

  // ── 6) IL CONTRASTO, MISURATO SU TELA, NEL TEMA NOTTE ──
  const notte = await pg.evaluate(`(() => {
    ${SONDA}
    const coppie = {};
    for (const e of document.querySelectorAll("[data-coppia]")) {
      coppie[e.dataset.coppia] = contrastoDi(e);
    }
    return { controllo, coppie };
  })()`);
  check(
    notte.controllo.bianco === 21 && notte.controllo.grigio === 4.54,
    `la sonda e' tarata (bianco/nero ${notte.controllo.bianco}, grigio ${notte.controllo.grigio})`,
  );
  const bassiNotte = Object.entries(notte.coppie).filter(([, v]) => v < 4.5);
  check(
    bassiNotte.length === 0,
    `tema NOTTE: ogni coppia sta sopra 4,5:1${bassiNotte.length ? " -> " + bassiNotte.map(([k, v]) => `${k} ${v}`).join(", ") : ""}`,
  );

  // ── 7) lo stesso, nel tema GIORNO ──
  await pg.click('[role="radiogroup"] [data-scelta="giorno"]');
  await pg.waitForFunction(() => document.documentElement.dataset.tema === "giorno", { timeout: 5_000 });
  const giorno = await pg.evaluate(`(() => {
    ${SONDA}
    const coppie = {};
    for (const e of document.querySelectorAll("[data-coppia]")) {
      coppie[e.dataset.coppia] = contrastoDi(e);
    }
    return { controllo, coppie };
  })()`);
  check(
    giorno.controllo.bianco === 21 && giorno.controllo.grigio === 4.54,
    `la sonda e' tarata anche qui (bianco/nero ${giorno.controllo.bianco}, grigio ${giorno.controllo.grigio})`,
  );
  const bassiGiorno = Object.entries(giorno.coppie).filter(([, v]) => v < 4.5);
  check(
    bassiGiorno.length === 0,
    `tema GIORNO: ogni coppia sta sopra 4,5:1${bassiGiorno.length ? " -> " + bassiGiorno.map(([k, v]) => `${k} ${v}`).join(", ") : ""}`,
  );

  // ── 8) LE DUE TAVOLOZZE SONO DAVVERO DUE ──
  // Controllo in direzione negativa: se `globals.css` avesse un blocco `.dark`
  // che non viene mai applicato, i numeri dei punti 6 e 7 sarebbero IDENTICI e
  // tutti e due verdi. E' esattamente il difetto di partenza della voce 132.
  const identiche = JSON.stringify(notte.coppie) === JSON.stringify(giorno.coppie);
  check(!identiche, "i due temi danno numeri DIVERSI: il tema notte viene applicato davvero");

  // ── 9) IL CONTRASTO SOTTO IL MOUSE, che e' il caso che sfugge sempre ──
  // Hover VERO del browser: `dispatchEvent` non attiva `:hover`, quindi una
  // prova che lo usasse misurerebbe lo stato a riposo credendo di misurare
  // l'altro.
  const nonScelta = '[role="radiogroup"] [data-scelta="notte"]';
  await pg.hover(nonScelta);
  await pg.waitForTimeout(120);
  const conMouse = await pg.evaluate(`(() => {
    ${SONDA}
    const e = document.querySelector('${nonScelta}');
    return { controllo, voce: contrastoDi(e) };
  })()`);
  check(
    conMouse.controllo.bianco === 21 && conMouse.controllo.grigio === 4.54,
    "la sonda e' tarata anche sull'hover",
  );
  check(
    conMouse.voce >= 4.5,
    `sotto il mouse la voce del comando sta a ${conMouse.voce}:1 (minimo 4,5)`,
  );

  // ── 10) DA TASTIERA: le frecce scelgono, e girano ──
  await pg.focus('[role="radiogroup"] [data-scelta="giorno"]');
  await pg.keyboard.press("ArrowLeft");
  await pg.waitForFunction(
    () => document.documentElement.dataset.sceltaTema === "sistema",
    { timeout: 5_000 },
  );
  const dopoFreccia = await pg.evaluate(STATO);
  check(
    dopoFreccia.scelta === "sistema",
    `freccia sinistra da «Chiaro» arriva ad «Automatico» (${dopoFreccia.scelta}) — il giro si chiude, non finisce a -1`,
  );
  const fuocoDove = await pg.evaluate(() => document.activeElement?.dataset.scelta);
  check(fuocoDove === "sistema", `e la messa a fuoco lo segue (${fuocoDove})`);

  // ── 11) tornati ad «Automatico», il sistema operativo torna a comandare ──
  await pg.emulateMedia({ colorScheme: "dark" });
  await pg.waitForTimeout(150);
  const conSistemaScuro = await pg.evaluate(STATO);
  check(
    conSistemaScuro.tema === "notte",
    `con «Automatico» il buio del sistema operativo arriva SUBITO, senza ricaricare (${conSistemaScuro.tema})`,
  );
  await pg.emulateMedia({ colorScheme: "light" });
  await pg.waitForTimeout(150);
  const conSistemaChiaro = await pg.evaluate(STATO);
  check(
    conSistemaChiaro.tema === "giorno",
    `e torna chiaro quando il sistema torna chiaro (${conSistemaChiaro.tema})`,
  );

  // ── 12) UNA SCELTA ESPLICITA E' UN ORDINE, non un suggerimento ──
  await pg.click('[role="radiogroup"] [data-scelta="giorno"]');
  await pg.waitForFunction(() => document.documentElement.dataset.sceltaTema === "giorno", { timeout: 5_000 });
  await pg.emulateMedia({ colorScheme: "dark" });
  await pg.waitForTimeout(200);
  const resta = await pg.evaluate(STATO);
  check(
    resta.tema === "giorno",
    `chi ha scelto «Chiaro» NON finisce al buio perche' il portatile passa in notte alle 19 (${resta.tema})`,
  );
  await pg.emulateMedia({ colorScheme: "light" });

  // ── 13) il comando della console è UN interruttore, e si accende via CSS ──
  // Marco, 29/8: «il pulsante è solo uno, non tre pulsanti» — la pillola-cielo
  // che al clic passa alla scelta successiva. Quale scena mostrare (sole/luna/A)
  // la dipinge SEMPRE il foglio leggendo `:root[data-scelta-tema]`, cosi' la
  // pillola non lampeggia in idratazione. Qui si verifica che quella pittura
  // ARRIVI davvero: a questo punto della prova la scelta è «giorno» (sez. 12).
  const console_ = await pg.evaluate(`(() => {
    ${SONDA}
    const zona = document.querySelector('[data-testid="zona-console"]');
    const bottoni = zona.querySelectorAll('button.adm-interruttore');
    const radio = zona.querySelectorAll('[role="radio"]');
    const giorno = zona.querySelector('.adm-interruttore-cielo-giorno');
    const notte = zona.querySelector('.adm-interruttore-cielo-notte');
    const manopola = zona.querySelector('.adm-interruttore-manopola');
    return {
      controllo,
      bottoni: bottoni.length,
      radio: radio.length,
      giorno: giorno ? getComputedStyle(giorno).opacity : 'manca',
      notte: notte ? getComputedStyle(notte).opacity : 'manca',
      manopola: manopola ? getComputedStyle(manopola).left : 'manca',
      scelta: document.documentElement.dataset.sceltaTema,
    };
  })()`);
  check(
    console_.controllo.bianco === 21 && console_.controllo.grigio === 4.54,
    "la sonda e' tarata sulla veste console",
  );
  check(
    console_.bottoni === 1,
    `un solo pulsante, non tre (${console_.bottoni}) — come chiesto da Marco`,
  );
  check(
    console_.radio === 0,
    "il gruppo di radio della console e' andato: al suo posto c'e' l'interruttore",
  );
  check(
    console_.scelta === "giorno" && console_.giorno === "1" && Number(console_.notte) === 0,
    `a «giorno» il cielo giorno e' acceso e quello notte spento, dipinti dal CSS (${console_.giorno}/${console_.notte})`,
  );
  check(
    console_.manopola !== "manca" && parseFloat(console_.manopola) < 20,
    `a «giorno» la manopola-sole sta a sinistra (${console_.manopola})`,
  );

  // ── 14) il bersaglio di tocco su telefono ──
  await pg.setViewportSize({ width: 375, height: 812 });
  await pg.waitForTimeout(200);
  const bersagli = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid="zona-console"] .adm-interruttore')].map(
      (v) => Math.round(v.getBoundingClientRect().height),
    ),
  );
  check(
    bersagli.every((h) => h >= 44),
    `su telefono l'interruttore e' alto almeno 44px (${bersagli.join(", ")})`,
  );

  check(errori.length === 0, `nessun errore in pagina${errori.length ? ": " + errori.join(" | ") : ""}`);
} finally {
  await browser.close();
}

if (fallite.length) {
  console.log(`\n${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nsmoke-tema: tutto verde");
