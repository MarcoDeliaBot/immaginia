// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS PER CHI CREA (28/7, blocco 1d) — la prova nel browser.
//
// Le cose verificate NON sono «i numeri compaiono». Sono le tre decisioni che
// distinguono questo cruscotto da un pannello di vanità:
//
// 1. **«Non lo sappiamo» non diventa una pagina di zeri.** Se la telemetria non
//    risponde si dichiara che i numeri mancano. Una pagina di zeri, davanti a
//    chi ha pubblicato dieci lavori, si legge come «nessuno ti guarda» — falso,
//    e la lettura più scoraggiante possibile.
// 2. **Si mostra anche ciò che non ha funzionato**: i lavori che nessuno ha
//    aperto hanno un riquadro proprio, sopra l'elenco, non una nota in fondo.
// 3. **Senza impressioni il tasso di apertura non è 0%**, è «nessuno l'ha visto
//    passare»: sono due problemi diversi con due rimedi diversi.
//
// Uso: app in ascolto su :3000, poi `node e2e/test-analytics-mie.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || `${BASE_URL}`;
const URL_ANTEPRIMA = `${BASE}/dev/analytics-preview`;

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
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

const design = (id, titolo, impressioni, aperture, riusi, cuori) => ({
  id,
  titolo,
  thumbnailUrl: null,
  impressioni,
  aperture,
  riusi,
  cuori,
  pubblicatoIl: "2026-07-10",
});

const apri = async (dati, periodoAtteso) => {
  const page = await context.newPage();
  const chiamate = [];
  await page.route("**/api/analytics/mine*", (route) => {
    chiamate.push(route.request().url());
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: dati }),
    });
  });
  await page.goto(URL_ANTEPRIMA, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="analytics"]', { timeout: 40_000 });
  if (periodoAtteso) {
    await page.waitForFunction(
      () => !document.querySelector('[data-testid="analytics-skeleton"]'),
      { timeout: 20_000 },
    );
  }
  return { page, chiamate };
};

try {
  console.log("— i numeri di chi pubblica —");
  const pieno = {
    disponibile: true,
    periodo: 30,
    pubblicati: 3,
    totali: { impressioni: 420, aperture: 63, riusi: 4, cuori: 11, esportazioni: 9 },
    perDesign: [
      design("d1", "Locandina concerto", 300, 50, 3, 8),
      design("d2", "Post saldi", 120, 13, 1, 3),
      design("d3", "Menu ristorante", 0, 0, 0, 0),
    ],
  };
  const { page, chiamate } = await apri(pieno, true);

  check(
    (await page.locator('[data-testid="analytics-riga"]').count()) === 3,
    "l'elenco mostra un lavoro per riga",
  );
  const aperture = await page.textContent('[data-testid="analytics-opens"]');
  check(
    (aperture || "").includes("63"),
    `il totale delle aperture e' quello vero (${(aperture || "").trim().split("\n")[0]})`,
  );
  const tasso = await page.textContent('[data-testid="analytics-tasso"]');
  check((tasso || "").includes("15"), `il tasso di apertura e' calcolato (${tasso?.trim()})`);
  check(
    (await page.textContent('[data-testid="analytics-esportazioni"]'))?.includes("9"),
    "le esportazioni proprie compaiono: valgono anche per chi non pubblica",
  );

  console.log("\n— quello che NON ha funzionato —");
  const maiAperti = page.locator('[data-testid="analytics-mai-aperti"]');
  check(await maiAperti.isVisible(), "i lavori che nessuno ha aperto hanno un riquadro proprio");
  check(
    (await maiAperti.textContent())?.includes("1"),
    "e dice quanti sono (uno su tre, in questo caso)",
  );
  // Sta SOPRA l'elenco: se fosse in fondo sarebbe una nota a piè di pagina.
  const yAvviso = (await maiAperti.boundingBox())?.y ?? 0;
  const yTabella = (await page.locator('[data-testid="analytics-riga"]').first().boundingBox())?.y ?? 0;
  check(yAvviso < yTabella, `il riquadro sta sopra l'elenco (${Math.round(yAvviso)} < ${Math.round(yTabella)})`);

  console.log("\n— cambiare periodo —");
  await page.click('[data-testid="analytics-periodo-7"]');
  await page.waitForTimeout(500);
  check(
    chiamate.some((u) => u.includes("periodo=7")),
    "il periodo passa davvero al server (periodo=7)",
  );
  await page.close();

  console.log("\n— «non lo sappiamo» NON e' una pagina di zeri —");
  const { page: guasto } = await apri(
    {
      disponibile: false,
      periodo: 30,
      pubblicati: 0,
      totali: { impressioni: 0, aperture: 0, riusi: 0, cuori: 0, esportazioni: 0 },
      perDesign: [],
    },
    true,
  );
  check(
    (await guasto.locator('[data-testid="analytics-unavailable"]').count()) === 1,
    "si dichiara che i numeri non sono disponibili",
  );
  check(
    (await guasto.locator('[data-testid="analytics-opens"]').count()) === 0,
    "e NON si disegna una fila di zeri, che si leggerebbe come «nessuno ti guarda»",
  );
  await guasto.close();

  console.log("\n— chi non ha ancora pubblicato —");
  const { page: vuoto } = await apri(
    {
      disponibile: true,
      periodo: 30,
      pubblicati: 0,
      totali: { impressioni: 0, aperture: 0, riusi: 0, cuori: 0, esportazioni: 2 },
      perDesign: [],
    },
    true,
  );
  check(
    (await vuoto.locator('[data-testid="analytics-empty"]').count()) === 1,
    "c'e' una spiegazione, non una tabella vuota",
  );
  const spiegazione = await vuoto.textContent('[data-testid="analytics-empty"]');
  check(
    (spiegazione || "").toLowerCase().includes("privat"),
    "e dice che i progetti privati non hanno numeri: senza, si conclude che non funzionano",
  );
  // Senza impressioni il tasso non deve essere «0%».
  const tassoVuoto = await vuoto.textContent('[data-testid="analytics-tasso"]');
  check(
    !(tassoVuoto || "").includes("0%"),
    `senza impressioni il tasso non e' 0% (${tassoVuoto?.trim()})`,
  );
  await vuoto.close();

  // ── LA VOCE DI MENU, SPOSTATA SOTTO L'AVATAR (3/8) ────────────────────────
  // Fino a ieri questo blocco contava `a[href="/analytics"]` sulla pagina e lo
  // trovava nella BARRA LATERALE. Marco l'ha chiesta sotto l'avatar, e da lì
  // quel selettore sarebbe sparito per due motivi indipendenti — chi ne
  // aggiusta uno solo resta rosso:
  //   1. le voci del menu avatar navigavano con `window.location.href`, quindi
  //      non erano collegamenti (risolto: quella voce ora è un `<a>` vero);
  //   2. `UserButton` non si disegna affatto senza sessione, e questa anteprima
  //      non ne aveva una.
  //
  // ⚠️ E IL SECONDO NON SI RISOLVE DA QUI. La strada ovvia era simulare
  // `/api/auth/session` con `page.route`, ed è ciò che fanno una quarantina di
  // suite in questa cartella. **Non funziona, ed è stato misurato**: contando
  // le richieste con `page.on("request")` ne partono ZERO. Il layout radice fa
  // `const session = await auth()` e la passa a `<SessionProvider session={…}>`,
  // quindi il client non chiede mai la sessione a nessuno. Intercettare una
  // richiesta che non parte non fallisce: non fa niente, e lascia credere di
  // aver preparato uno stato che non c'è.
  //
  // La sessione finta vive quindi nella PAGINA D'ANTEPRIMA — un
  // `SessionProvider` annidato, in una rotta che in produzione è 404.
  //
  // ⚠️ E si verifica ANCHE che non sia più nella barra laterale: senza, la voce
  // potrebbe restare in tutti e due i posti e il test direbbe comunque sì —
  // cioè non misurerebbe lo spostamento, solo l'esistenza.
  console.log("\n— la voce di menu, sotto l'avatar —");
  const menu = await context.newPage();
  await menu.route("**/api/analytics/mine*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: pieno }),
    }),
  );
  await menu.route("**/api/users/me**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { image: null, handle: "marco" } }),
    }),
  );
  await menu.route("**/api/admin/me**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: null }) }),
  );
  await menu.goto(URL_ANTEPRIMA, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await menu.waitForSelector('[data-testid="analytics"]', { timeout: 40_000 });

  // ⚠️ SI CONTA SU TUTTA LA PAGINA, NON DENTRO `aside`. La prima stesura
  // cercava `aside a[href="/analytics"]`: la barra laterale È un `<aside>`
  // (verificato), quindi avrebbe funzionato — ma sarebbe stata verde anche il
  // giorno in cui qualcuno cambia quel tag, senza che nulla si fosse spostato.
  // Un'asserzione che dipende dal nome di un elemento misura l'impaginazione.
  // A menu CHIUSO, Radix non ha ancora montato il contenuto: quindi qualunque
  // `a[href="/analytics"]` presente adesso viene da un'altra superficie.
  check(
    (await menu.locator('a[href="/analytics"]').count()) === 0,
    "a menu chiuso Analytics non compare da nessuna parte: non e' rimasta anche nella barra laterale",
  );

  // ── «PREMI» E «IMPOSTAZIONI» (5/8, chieste da Marco) ─────────────────────
  // Stesso mestiere, stesso rischio, stessa misura in DUE direzioni. Uno
  // spostamento verificato da un lato solo non e' uno spostamento: se si
  // controlla solo che la voce sia nel menu, la copia rimasta nella barra passa
  // inosservata e la pagina ha due porte da tenere allineate; se si controlla
  // solo che sia sparita dalla barra, si e' consegnato un buco.
  //
  // ⚠️ SI CONTA A MENU CHIUSO, e non e' un dettaglio: Radix monta il contenuto
  // del menu solo dopo l'apertura, quindi adesso qualunque `a[href="/premi"]`
  // o `a[href="/account"]` presente **viene per forza da un'altra superficie** —
  // cioe' dalla barra. E' lo stesso ragionamento gia' scritto sopra per
  // Analytics, ed e' l'unica ragione per cui questo conteggio significa
  // qualcosa.
  for (const [percorso, nome] of [["/premi", "Premi"], ["/account", "Impostazioni"]]) {
    check(
      (await menu.locator(`a[href="${percorso}"]`).count()) === 0,
      `a menu chiuso ${nome} non compare da nessuna parte: non e' rimasta anche nella barra laterale`,
    );
  }

  // Il menu si apre dal grilletto dell'avatar. Radix monta il contenuto solo
  // dopo l'apertura, quindi prima del clic la voce non esiste — ed è giusto
  // così: si sta verificando che sia RAGGIUNGIBILE, non che sia nel DOM.
  //
  // ⚠️ IL GRILLETTO SI CERCA PER `data-testid`, e la prima stesura no. Cercavo
  // `button:has(.size-10), [aria-haspopup='menu']` e il clic è andato in
  // timeout in CI: quei selettori descrivono l'ASPETTO (una classe di
  // dimensione) e un attributo che in quella testata ce l'hanno anche altri
  // menu. È la stessa famiglia dell'agganciarsi a una parola tradotta, che il
  // 27/7 aveva reso rosso il ramo principale — il testo cambia, la classe pure,
  // un `data-testid` no.
  const grilletto = menu.locator('[data-testid="menu-avatar"]');
  await grilletto.waitFor({ state: "visible", timeout: 30_000 });
  await grilletto.click({ timeout: 20_000 });
  const voce = menu.locator('[data-testid="menu-analytics"]');
  await voce.waitFor({ state: "visible", timeout: 20_000 });
  check(true, "il menu dell'avatar si apre e contiene la voce Analytics");
  check(
    (await menu.locator('[data-testid="menu-analytics"] a[href="/analytics"], a[data-testid="menu-analytics"][href="/analytics"]').count()) > 0,
    "«Analytics» e' un collegamento vero, non una scritta con «PRESTO»",
  );

  // ── L'ALTRA META' DELLO SPOSTAMENTO: adesso ci devono ESSERE ─────────────
  // Il menu e' aperto, quindi qui si misura la raggiungibilita' vera. E si
  // pretende che siano `<a href>`: le altre voci di questo menu navigano con
  // `window.location.href`, quindi non si aprono in una scheda nuova, il tasto
  // centrale non fa niente e un lettore di schermo le annuncia come pulsanti.
  // Contare il `<a>` e' l'unico modo di accorgersi se un domani qualcuno le
  // riscrivesse come le altre.
  for (const [testId, percorso, nome] of [
    // 8/8: «Community» entra in questo elenco lo stesso giorno in cui esce
    // dalla barra laterale. Le due meta' si scrivono INSIEME o lo spostamento
    // ha una finestra in cui la voce non e' da nessuna parte e nessun test se
    // ne accorge — la barra non sa niente di questo menu, e viceversa.
    ["menu-comunita", "/reputazione", "Community"],
    ["menu-premi", "/premi", "Premi"],
    ["menu-impostazioni", "/account", "Impostazioni"],
  ]) {
    const v = menu.locator(`[data-testid="${testId}"]`);
    await v.waitFor({ state: "visible", timeout: 20_000 });
    check(true, `il menu dell'avatar contiene la voce ${nome}`);
    check(
      (await menu
        .locator(
          `[data-testid="${testId}"] a[href="${percorso}"], a[data-testid="${testId}"][href="${percorso}"]`,
        )
        .count()) > 0,
      `«${nome}» e' un collegamento vero verso ${percorso}, non una voce che naviga a mano`,
    );
  }
  await menu.close();
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\nAnalytics: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
