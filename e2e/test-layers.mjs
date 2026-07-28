import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// PANNELLO POSIZIONE/LIVELLI migliorato (richiesta Marco 22/7, screenshot Canva):
// anteprime del contenuto, gruppi con sottogruppi espandibili, tab
// "Tutti / Sovrapposizione".

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }));
await pg.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  // aggiungi: un testo + un rettangolo che lo tocca + un gruppo lontano
  await pg.evaluate(() => {
    const ed = window.__ed;
    const f = window.__fabric;
    const c = ed.canvas;
    const tb = new f.Textbox("13 GIUGNO", { left: 100, top: 100, width: 220, fontSize: 40, fill: "#ffffff" });
    const rect = new f.Rect({ left: 130, top: 130, width: 200, height: 160, fill: "#123456" });
    const g1 = new f.Rect({ left: 600, top: 600, width: 80, height: 80, fill: "#ee1111" });
    const g2 = new f.Rect({ left: 640, top: 640, width: 80, height: 80, fill: "#1111ee" });
    const grp = new f.Group([g1, g2], { left: 600, top: 600 });
    // Un prezzo e una linea di separazione: sono i due casi della schermata di
    // Marco (26/7) — il prezzo arrivava tagliato («€4.5C») e la linea dava un
    // riquadro grigio vuoto.
    const prezzo = new f.Textbox("€4.50", { left: 400, top: 100, width: 90, fontSize: 40 });
    const linea = new f.Rect({ left: 100, top: 400, width: 500, height: 1, fill: "#999999" });
    c.add(tb);
    c.add(rect);
    c.add(grp);
    c.add(prezzo);
    c.add(linea);
    c.setActiveObject(tb);
    c.fire("selection:created", { selected: [tb] });
    c.requestRenderAll();
  });

  // apri il pannello Livelli dalla toolbar flottante: Posizione → Livelli
  await pg.waitForSelector('[data-testid="ft-position"]', { timeout: 8_000 });
  await pg.locator('[data-testid="ft-position"]').click();
  await pg.locator('[data-testid="ft-show-layers"]').click();
  await pg.waitForSelector('[data-testid="layers-tabs"]', { timeout: 8_000 });
  check(true, "il pannello Livelli si apre con i tab");

  // 1) tre livelli top-level (testo, rettangolo, gruppo)
  const rows = await pg.locator('[data-testid="layer-row"][data-depth="0"]').count();
  check(rows === 5, `cinque livelli in cima — trovati ${rows}`);

  // 2) ANTEPRIME: almeno un thumbnail è un'immagine reale del contenuto
  const imgs = await pg.locator('[data-testid="layer-thumb"] img').count();
  check(imgs >= 1, `le anteprime mostrano il contenuto reale (${imgs} immagini)`);

  // 2-bis) I TESTI SI LEGGONO PER INTERO (26/7, schermata di Marco).
  // Rasterizzarli tagliava l'ultimo carattere: «€4.50» diventava «€4.5C».
  // Ora sono testo vero, e il controllo è sul contenuto, non sull'aspetto.
  const testi = await pg.locator('[data-testid="layer-text"]').allTextContents();
  check(testi.includes("€4.50"), `il prezzo si legge intero (${JSON.stringify(testi)})`);
  check(testi.includes("13 GIUGNO"), "anche il testo lungo si legge intero");
  check(
    (await pg.locator('[data-testid="layer-thumb"][data-modo="testo"] img').count()) === 0,
    "un livello di testo non viene più rasterizzato",
  );

  // 2-ter) LE LINEE SOTTILI non lasciano più un riquadro vuoto: icona e nome.
  const linee = pg.locator('[data-testid="layer-thumb"][data-modo="icona"]');
  check((await linee.count()) >= 1, "la linea di separazione usa l'icona, non un'anteprima invisibile");
  check(
    (await linee.first().textContent()).trim().length > 0,
    "e la riga della linea dice qualcosa, invece di restare vuota",
  );

  // 3) GRUPPI CON SOTTOGRUPPI: il gruppo ha la freccia; espandendolo appaiono i figli
  const expandBtns = await pg.locator('[data-testid="layer-expand"]').count();
  check(expandBtns === 1, `solo il gruppo ha la freccia di espansione (${expandBtns})`);
  await pg.locator('[data-testid="layer-expand"]').first().click();
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-testid="layer-row"][data-depth="1"]').length >= 2,
    undefined,
    { timeout: 8_000 },
  );
  check(true, "espandendo il gruppo compaiono i sottogruppi (figli, depth=1)");

  // 4) SOVRAPPOSIZIONE: col testo selezionato mostra solo testo + rettangolo (non il gruppo lontano)
  // (le righe ora sono anteprime-immagine: selezioniamo il testo via editor)
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const tb = c.getObjects().find((o) => o.text === "13 GIUGNO");
    if (tb) {
      c.setActiveObject(tb);
      c.requestRenderAll();
    }
  });
  await pg.locator('[data-testid="layers-tab-overlap"]').click();
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-testid="layer-row"][data-depth="0"]').length === 2,
    undefined,
    { timeout: 8_000 },
  );
  check(true, "la vista Sovrapposizione mostra solo i livelli che si toccano (testo + rettangolo)");

  // torna a Tutti → di nuovo 5
  await pg.locator('[data-testid="layers-tab-all"]').click();
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-testid="layer-row"][data-depth="0"]').length === 5,
    undefined,
    { timeout: 8_000 },
  );
  check(true, "il tab 'Tutti' ripristina l'elenco completo");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await browser.close();
console.log(`\n${failures.length ? "✗" : "✓"} layers: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
