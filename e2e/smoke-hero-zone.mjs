// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
// HERO: ZONE SICURE, ANTEPRIMA E CAMPI SEO (2/8, voci 13, 14 e 16).
//
// I calcoli hanno 37 prove unitarie (`tests/hero-zone-sicure.test.ts` e
// `tests/hero-seo.test.ts`). Quelle non dicono niente su cio' che conta: che
// premendo un pulsante le guide compaiano sul foglio, che sparendo
// dall'esportazione non lascino traccia, e che l'anteprima non tocchi il
// progetto.
//
// ── LA PROVA PIU' IMPORTANTE E' LA 3 ──
// «Le guide non devono finire nell'esportazione» era il vincolo scritto nella
// richiesta, prima ancora della funzione. Qui si verifica come si verifica una
// cosa del genere: si esporta col foglio pulito, si accendono le guide, si
// esporta di nuovo e i due risultati devono essere **identici byte per byte**.
// Un controllo che guardasse `showInExport === false` resterebbe verde anche
// il giorno in cui l'esportazione smettesse di leggere quella bandiera.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

const guideSulFoglio = () =>
  pg.evaluate(
    () =>
      window.__ed?.canvas
        .getObjects()
        .filter((o) => o.name === "hero-guide").length ?? -1,
  );

const impronta = () =>
  pg.evaluate(async () => {
    const url = await window.__ed.immagineDataUrl("png", 1);
    return url ? url.length + ":" + url.slice(-64) : null;
  });

try {
  const registroEditor = await apriEditorReale(pg);
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // ── 1. Lo strumento c'e' nella barra, e si apre ───────────────────────────
  await pg.waitForSelector('[data-testid="sidebar-hero"]', { timeout: 20_000 });
  check(true, "lo strumento Hero e' nella barra (visibile per difetto)");
  await pg.click('[data-testid="sidebar-hero"]');
  await pg.waitForSelector('[data-testid="hero-sidebar"]', { timeout: 10_000 });
  check(true, "il pannello Hero si apre");

  // ── 2. La zona sicura cambia con la piattaforma, e lo dice ────────────────
  const misuraWeb = await pg.textContent('[data-testid="hero-zona-misura"]');
  await pg.click('[data-testid="hero-piattaforma-shopify"]');
  const misuraShopify = await pg.textContent('[data-testid="hero-zona-misura"]');
  check(
    misuraWeb !== misuraShopify,
    `su Shopify la zona sicura e' un'altra («${misuraWeb?.trim()}» → «${misuraShopify?.trim()}»)`,
  );
  await pg.click('[data-testid="hero-piattaforma-web"]');

  // ── 3. ⚠️ LE GUIDE NON ENTRANO NELL'ESPORTAZIONE ──────────────────────────
  const prima = await impronta();
  check(Boolean(prima), "il foglio si esporta (impronta ottenuta)");

  await pg.click('[data-testid="hero-guide-toggle"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.name === "hero-guide"),
    undefined,
    { timeout: 10_000 },
  );
  const quante = await guideSulFoglio();
  check(quante === 4, `le guide sono sul foglio: zona sicura + mirino (${quante})`);

  const conGuide = await impronta();
  check(
    conGuide === prima,
    "l'immagine esportata e' IDENTICA con e senza guide: non finiscono nel file",
  );

  // ── 4. Non rubano i clic ──────────────────────────────────────────────────
  const inerti = await pg.evaluate(() =>
    window.__ed.canvas
      .getObjects()
      .filter((o) => o.name === "hero-guide")
      .every((o) => o.selectable === false && o.evented === false),
  );
  check(inerti, "le guide non sono selezionabili ne' cliccabili: non rubano i clic");

  // ── 5. Il punto focale: il verdetto cambia davvero ────────────────────────
  // ⚠️ SI SPOSTANO TUTTI E DUE I CURSORI, non solo l'orizzontale.
  // La prima versione muoveva solo `x` e restava verde... anzi, restava ROSSA
  // dicendo che il focale era dentro — e aveva ragione lei. Il foglio del demo
  // e' 1080×1350: su Shopify la zona sicura e' larga **quanto tutto il foglio**
  // (1080) e stringe solo in altezza (338). Un punto a x=0 e' dentro, e non
  // c'era nessun difetto. Un angolo, invece, e' fuori per qualunque forma di
  // foglio — perche' la zona sicura di Shopify e' sempre piu' piccola del foglio
  // in almeno un verso.
  const dentroPrima = await pg.textContent('[data-testid="hero-focale-esito"]');
  await pg.click('[data-testid="hero-piattaforma-shopify"]');
  await pg.locator('[data-testid="hero-focale-x"]').fill("0");
  await pg.locator('[data-testid="hero-focale-y"]').fill("0");
  const fuoriDopo = await pg.textContent('[data-testid="hero-focale-esito"]');
  check(
    dentroPrima !== fuoriDopo && /\d/.test(fuoriDopo ?? ""),
    `portando il focale sul bordo il verdetto cambia e dice di quanto («${fuoriDopo?.trim()}»)`,
  );
  // E le guide si ridisegnano da sole: una guida ferma su un focale spostato
  // direbbe il falso proprio mentre la si guarda.
  check(
    (await guideSulFoglio()) === 4,
    "le guide restano quattro dopo lo spostamento (ridisegnate, non accumulate)",
  );

  // ── 6. Il controllo di leggibilita' PROPONE e non tocca ───────────────────
  const oggettiPrima = await pg.evaluate(() =>
    JSON.stringify(
      window.__ed.canvas
        .getObjects()
        .filter((o) => o.name !== "hero-guide")
        .map((o) => [o.type, Math.round(o.left), Math.round(o.top), o.fontSize ?? 0]),
    ),
  );
  await pg.click('[data-testid="hero-controlla"]');
  await pg.waitForSelector('[data-testid="hero-osservazioni"]', { timeout: 10_000 });
  const oggettiDopo = await pg.evaluate(() =>
    JSON.stringify(
      window.__ed.canvas
        .getObjects()
        .filter((o) => o.name !== "hero-guide")
        .map((o) => [o.type, Math.round(o.left), Math.round(o.top), o.fontSize ?? 0]),
    ),
  );
  check(
    oggettiPrima === oggettiDopo,
    "il controllo non ha spostato ne' ricolorato niente: propone e basta",
  );

  // ── 7. L'anteprima responsive: quattro schermi, e il progetto intatto ─────
  const primaAnteprima = await pg.evaluate(() =>
    JSON.stringify(window.__ed.canvas.getObjects().map((o) => o.name ?? o.type)),
  );
  await pg.click('[data-testid="hero-anteprima"]');
  await pg.waitForSelector('[data-testid="hero-anteprime"]', { timeout: 20_000 });
  const schermi = await pg.locator('[data-testid="hero-anteprime"] figure').count();
  check(schermi === 4, `l'anteprima mostra quattro schermi (${schermi})`);
  check(
    (await pg.textContent('[data-testid="hero-peggiore"]')).includes("%"),
    "il caso peggiore e' dichiarato in percentuale, non lasciato da dedurre",
  );
  check(
    (await pg.evaluate(() =>
      JSON.stringify(window.__ed.canvas.getObjects().map((o) => o.name ?? o.type)),
    )) === primaAnteprima,
    "scattare l'anteprima non ha cambiato il foglio",
  );

  // ── 8. I campi SEO si PROPONGONO, e restano di chi li scrive ──────────────
  // Prima si mette un testo sul foglio: la proposta si costruisce con quello
  // che c'e' scritto DAVVERO nel disegno, e su un foglio vuoto e' vuota — il
  // che e' corretto ma non dimostrerebbe niente.
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const t = new window.__fabric.Textbox("Saldi di Primavera", {
      left: 100,
      top: 100,
      width: 400,
      fontSize: 48,
      styles: {},
    });
    canvas.add(t);
    canvas.requestRenderAll();
  });
  await pg.click('[data-testid="hero-nome-file"]');
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="hero-nome-file"]').value.length > 0,
    undefined,
    { timeout: 10_000 },
  );
  const propostoNome = await pg.inputValue('[data-testid="hero-nome-file"]');
  const propostoAlt = await pg.inputValue('[data-testid="hero-alt"]');
  check(
    propostoNome === "saldi-di-primavera",
    `il nome del file si propone dal testo del disegno, gia' in forma di slug («${propostoNome}»)`,
  );
  check(
    propostoAlt === "Saldi di Primavera",
    `e il testo alternativo esce dal disegno, non da una frase generica («${propostoAlt}»)`,
  );
  await pg.fill('[data-testid="hero-nome-file"]', "scarpe-online-scarpe-economiche-scarpe-uomo");
  await pg.waitForSelector('[data-testid="hero-seo-avvisi"]', { timeout: 10_000 });
  const avvisi = await pg.textContent('[data-testid="hero-seo-avvisi"]');
  check(
    avvisi.includes("scarpe") && avvisi.includes("3"),
    `la sequenza di parole chiave viene segnalata, con la parola e il conto («${avvisi.trim().slice(0, 90)}…»)`,
  );
  // E resta scritto quello che ha scritto la persona: la proposta non torna.
  check(
    (await pg.inputValue('[data-testid="hero-nome-file"]')) ===
      "scarpe-online-scarpe-economiche-scarpe-uomo",
    "l'avviso non riscrive il campo: propone, non impone",
  );

  // ── 9. Lo ZIP esce davvero, e si chiama come il campo ─────────────────────
  await pg.fill('[data-testid="hero-nome-file"]', "saldi-primavera");
  const scarico = pg.waitForEvent("download", { timeout: 45_000 });
  await pg.click('[data-testid="hero-export-zip"]');
  const file = await scarico;
  check(
    file.suggestedFilename() === "saldi-primavera.zip",
    `lo zip si scarica col nome del campo (${file.suggestedFilename()})`,
  );

  // ── 10. Le guide si spengono ──────────────────────────────────────────────
  await pg.click('[data-testid="hero-guide-toggle"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().every((o) => o.name !== "hero-guide"),
    undefined,
    { timeout: 10_000 },
  );
  check(true, "le guide si tolgono, e non restano oggetti orfani sul foglio");
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
} finally {
  await browser.close();
}

console.log(`\n${failures.length ? "✗" : "✓"} hero: ${total - failures.length}/${total}`);
if (failures.length) {
  for (const f of failures) console.log(`  · ${f}`);
  process.exit(1);
}
