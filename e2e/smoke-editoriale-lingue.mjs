import { chromium } from "playwright";

import { launchOptions } from "./e2e-base.mjs";

const base = process.env.BASE_URL || "http://localhost:3100";
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const failures = [];
const check = (ok, label) => { if (!ok) failures.push(label); };

// Le etichette VISIBILI della barra in alto, nell'ordine in cui si leggono.
// Si legge il testo reso, non il sorgente: il difetto del 7/8 nasceva dalla
// traduzione, quindi guardare l'HTML statico non l'avrebbe mai visto.
const etichetteMenu = () =>
  page.$$eval('nav[data-od-id="mainnav"] a', (links) =>
    links.map((a) => a.textContent.replace(/\s+/g, " ").trim()).filter(Boolean),
  );
const destinazioniMenu = () =>
  page.$$eval('nav[data-od-id="mainnav"] a', (links) =>
    links.map((a) => a.getAttribute("href")),
  );

const markets = [
  ["en_us", "ltr", "Professional tools"],
  ["pt_pt", "ltr", "Ferramentas profissionais"],
  ["ru_ru", "ltr", "Профессиональные инструменты"],
  ["ar_sa", "rtl", "أدوات احترافية"],
  ["zh_cn", "ltr", "专业工具"],
  ["zh_tw", "ltr", "專業工具"],
  ["ja_jp", "ltr", "プロ向けツール"],
  ["ko_kr", "ltr", "전문 도구"],
];

for (const [locale, dir, nativeText] of markets) {
  const response = await page.goto(`${base}/${locale}`, { waitUntil: "networkidle" });
  check(response?.status() === 200, `${locale}: risponde 200`);
  check(await page.locator("html").getAttribute("lang") !== "it-IT", `${locale}: lang non italiano`);
  check(await page.locator("html").getAttribute("dir") === dir, `${locale}: dir=${dir}`);
  check(await page.locator(`[dir="${dir}"]`).count() > 0, `${locale}: wrapper direzionale`);
  check((await page.locator("body").innerText()).toLocaleLowerCase().includes(nativeText.toLocaleLowerCase()), `${locale}: testo nativo visibile`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${locale}: nessun overflow mobile`);

  // ── IL MENU (7/8) — il difetto segnalato da Marco, e quello che stava sotto ─
  // Marco: «nel menu c'e' scritto "beta gratuita" due volte». Era vero su tutte
  // e nove le home dal 30 luglio (rel. 67). Sotto ce n'era un secondo, che lui
  // non poteva vedere dall'italiano: due voci restavano IN ITALIANO in arabo,
  // giapponese e cinese, perche' `navOriginal` elenca sei etichette e la barra
  // ne aveva sette.
  const etichette = await etichetteMenu();
  const destinazioni = await destinazioniMenu();
  check(
    etichette.length === new Set(etichette).size,
    `${locale}: nessuna etichetta ripetuta nel menu (lette: ${etichette.join(" | ")})`,
  );
  check(
    !destinazioni.includes("/immaginia-vs-canva") && !destinazioni.includes("/beta"),
    `${locale}: niente link a pagine che esistono solo in italiano`,
  );
}

await page.goto(`${base}/ar_sa`, { waitUntil: "networkidle" });
const rtlGeometry = await page.evaluate(() => {
  const root = document.querySelector('[data-writing-system="arabic"]');
  const style = root ? getComputedStyle(root) : null;
  return { direction: style?.direction, textAlign: style?.textAlign };
});
check(rtlGeometry.direction === "rtl", "arabo: direzione CSS realmente RTL");
check(rtlGeometry.textAlign === "start" || rtlGeometry.textAlign === "right", "arabo: testo allineato sul lato iniziale");

// ── E LA DIREZIONE OPPOSTA, SULL'ITALIANO (7/8) ────────────────────────────
// Senza questo blocco la correzione passerebbe anche cancellando i due link da
// TUTTE le home, italiana compresa: le prove qui sopra sono tutte negative, e
// una prova che chiede solo «non c'e'» e' verde pure quando non c'e' piu'
// niente. Qui si pretende che in italiano ci siano davvero.
await page.goto(`${base}/it_it`, { waitUntil: "networkidle" });
const etichetteIt = await etichetteMenu();
const destinazioniIt = await destinazioniMenu();
check(
  etichetteIt.length === new Set(etichetteIt).size,
  `it_it: nessuna etichetta ripetuta nel menu (lette: ${etichetteIt.join(" | ")})`,
);
check(destinazioniIt.includes("/immaginia-vs-canva"), "it_it: il confronto con Canva e' nel menu");
check(destinazioniIt.includes("/beta"), "it_it: «Diventa beta tester» e' nel menu");
// ⚠️ Si guarda l'ATTRIBUTO sul nodo, non la stringa dentro `page.content()`:
// scritta cosi' la prima volta, questa riga e' diventata rossa per il commento
// HTML che spiegava l'attributo — il file `_landing.html` serve i suoi commenti
// al pubblico, quindi cercare il nome nel testo grezzo pesca la spiegazione
// invece del difetto. E' la stessa trappola del 27/7 («cercare la stringa nel
// sorgente pesca il commento che spiega perche' e' stata tolta»).
check(
  !(await page.$$eval('nav[data-od-id="mainnav"] a', (links) =>
    links.some((a) => a.hasAttribute("data-solo-it")),
  )),
  "it_it: l'attributo di servizio non resta sui link",
);

// ── ⚠️ LA CIFRA DEL CONCORRENTE DICE DI CHI E' (9/8) ────────────────────────
// «Altrove 12€/mese» era vera — Canva Pro mensile in Italia costa esattamente
// 12 € — ma era scritta a mano, senza fonte nel codice, e «Altrove» accanto a
// una scheda sullo scontorno si legge come «lo scontorno altrove costa 12 al
// mese». Adesso nomina Canva e il suo piano. Si misura sul testo RESO: nel
// sorgente la stessa frase vive anche nei due prototipi in `design/`.
const testoIt = (await page.locator("body").innerText()).replace(/\s+/g, " ");
check(
  /Su Canva serve il Pro: ?12 ?€\/mese/.test(testoIt),
  "it_it: la cifra di Canva dice di quale piano parla e in quale unita'",
);
check(!/Altrove 12/.test(testoIt), "it_it: e non c'e' piu' la versione senza padrone");

await browser.close();
if (failures.length) {
  console.error(`Editoriale lingue: ${failures.length} rosse\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
const totale = markets.length * 8 + 2 + 4;
console.log(`Editoriale lingue: ${totale}/${totale} verifiche verdi`);
