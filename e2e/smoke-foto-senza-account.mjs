import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// LE FOTO SI VEDONO ANCHE SENZA ACCOUNT (9/8, Marco)
//
// `/demo` è l'unica superficie dell'editor senza account, ed è dove mandano le
// pagine-strumento e la pagina degli annunci `/prova`. Le due rotte di lettura
// avevano `verifyAuth()` — arrivato col fork iniziale, mai deciso per
// Immaginia — quindi chi arrivava lì apriva il pannello «Immagini» e non
// vedeva niente.
//
// ⚠️ Aprirle senza freno sarebbe stato peggio: spendono la nostra quota di
// Unsplash/Pexels/Pixabay, e su questo file non c'era nessun limitatore.
//
// ⚠️ E la terza verifica è qui per un motivo preciso: avevo riferito che il
// pannello «dà la colpa alla parola cercata» invece di dire che non riesce a
// caricare. **Era falso**: il ramo d'errore c'è e si accende. Avevo letto la
// frase del pannello SFONDI, che in italiano è identica a quella del pannello
// Immagini, e l'avevo attribuita a quest'ultimo. Le due etichette che questa
// prova usa sono nate per distinguerli, e restano.

const fallite = [];
let totale = 0;
const check = (c, m) => {
  totale += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

try {
  // ── 1 · SENZA NESSUNA SESSIONE: le rotte rispondono ──────────────────────
  // ⚠️ Niente finta della sessione, di proposito: è esattamente la condizione
  // di chi arriva dalla pubblicità. Con `page.route` su /api/auth/session
  // questa prova non misurerebbe la cosa per cui esiste.
  for (const [percorso, nome] of [
    ["/api/images?batch=1", "tendenza"],
    ["/api/images/search?q=gelato", "ricerca"],
  ]) {
    const r = await pg.request.get(`${BASE_URL}${percorso}`);
    check(r.status() === 200, `${nome}: risponde senza account (${r.status()})`);
    if (r.status() === 200) {
      const corpo = await r.json();
      check(
        Array.isArray(corpo.data) && corpo.data.length > 0,
        `${nome}: e torna delle foto (${corpo.data?.length ?? 0})`,
      );
    }
  }

  // ── 2 · IL PANNELLO LE MOSTRA, sulla demo ───────────────────────────────
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });
  await pg.click('[data-testid="sidebar-images"]');
  await pg.waitForSelector('[data-testid="image-item"], [data-testid="images-empty"], [data-testid="images-error"]', {
    timeout: 20_000,
  });
  const stato = await pg.evaluate(() => ({
    foto: document.querySelectorAll('[data-testid="image-item"]').length,
    vuoto: !!document.querySelector('[data-testid="images-empty"]'),
    errore: !!document.querySelector('[data-testid="images-error"]'),
  }));
  check(
    stato.foto > 0 && !stato.vuoto && !stato.errore,
    `il pannello mostra le foto a chi non ha un account (${stato.foto} foto)`,
  );

  // ── 3 · QUANDO IL FORNITORE TACE, LO DICE ───────────────────────────────
  // Regressione: è la cosa che avevo riferito come rotta e non lo era.
  const pg2 = await b.newPage({ viewport: { width: 1500, height: 1000 } });
  await pg2.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
    } catch {}
  });
  await pg2.route("**/api/images**", (r) =>
    r.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
  );
  await pg2.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg2.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });
  await pg2.click('[data-testid="sidebar-images"]');
  // ⚠️ I tentativi di React Query sono tre, con attesa crescente: l'errore
  // compare dopo ~8 secondi. Si aspetta l'ETICHETTA, non un tempo fisso.
  await pg2.waitForSelector('[data-testid="images-error"]', { timeout: 30_000 });
  check(true, "se il fornitore tace il pannello dice «non disponibili», non «prova un'altra parola»");
  check(
    (await pg2.locator('[data-testid="images-empty"]').count()) === 0,
    "e non mostra insieme anche il messaggio dei risultati vuoti",
  );
  await pg2.close();

  // ── 4 · IL FRENO ESISTE ─────────────────────────────────────────────────
  // ⚠️ Per ultima: consuma il limite dell'indirizzo, e le prove qui sopra
  // riceverebbero 429 invece della risposta vera.
  let ultimo = 200;
  for (let i = 0; i < 70 && ultimo !== 429; i += 1) {
    ultimo = (await pg.request.get(`${BASE_URL}/api/images?batch=1`)).status();
  }
  check(ultimo === 429, `il limitatore ferma chi raccoglie (arrivato a ${ultimo})`);
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${fallite.length ? "✗" : "✓"} foto senza account: ${totale - fallite.length}/${totale}`);
process.exit(fallite.length ? 1 : 0);
