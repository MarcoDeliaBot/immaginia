// ─────────────────────────────────────────────────────────────────────────────
// UN ACCOUNT LIMITATO SA DI ESSERLO (1/8, rel. 86).
//
// ── IL DIFETTO CHE QUESTA PROVA ESISTE PER TENERE CHIUSO ──
// La rel. 85 ha messo il blocco sulla strada: `publish` e `comments` rispondono
// **403 `account-limitato`**. Nessuno dei due chiamanti lo leggeva. Chi era
// stato limitato premeva «Pubblica» e leggeva «Pubblicazione non riuscita»;
// scriveva un commento e leggeva «Non è stato possibile pubblicare il
// commento». Sono i messaggi di un GUASTO: la persona conclude che il sito è
// rotto e riprova, invece di scrivere a Supporto. Una moderazione che non si
// spiega non è moderazione, è un difetto travestito.
//
// ── PERCHÉ LA CONTROPROVA È META' DELLA PROVA ──
// Un test che verifica solo «compare il messaggio giusto» diventa verde anche
// se il messaggio giusto comparisse SEMPRE — cioè anche quando il server è
// davvero caduto. Qui, sulla stessa pagina e con lo stesso gesto, si fa
// rispondere **500** e si pretende il messaggio generico. Se i due casi non si
// distinguono, la prova cade. È la lezione del 27/7 sul proxy immagini: quando
// un endpoint ha più motivi per fallire, si guarda il CORPO, non il numero.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

// Le tre frasi che contano, in italiano. Si citano per intero: una prova che
// cerca «limitato» sarebbe verde anche col testo sbagliato che contiene quella
// parola per caso.
const LIMITATO = "Il tuo account è limitato";
const COMMENTO_GENERICO = "Non è stato possibile pubblicare il commento";
const PUBBLICA_GENERICO = "Pubblicazione non riuscita";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});

const sessione = (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "me", name: "Marco", email: "marco.delia@gmail.com" },
      expires: "2027-01-01T00:00:00Z",
    }),
  });

const design = {
  id: "d1", projectId: "p1", title: "Locandina concerto", thumbnailUrl: null,
  width: 800, height: 1000, likeCount: 3, liked: false, useCount: 1,
  authorName: "Marco", authorHandle: "marco", authorImage: null,
};

/** Il testo del toaster, non della pagina intera: un falso positivo in meno. */
const avviso = async (page) => {
  await page.waitForSelector("[data-sonner-toast]", { timeout: 10_000 });
  return (await page.locator("[data-sonner-toast]").allTextContents()).join(" · ");
};

// ═══ 1) COMMENTO · l'account è limitato → deve dirlo, e non perdere il testo ═══
console.log("— /d/<id>: commentare da limitato —");
{
  const page = await ctx.newPage();
  await page.route("**/api/auth/session**", sessione);
  await page.route("**/api/social/design/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/comments/**", (r) => {
    if (r.request().method() === "POST") {
      return r.fulfill({
        status: 403,
        contentType: "application/json",
        // `motivo` c'è nella risposta vera e NON deve arrivare all'utente: è una
        // nota interna del moderatore, non un messaggio per chi la subisce.
        body: JSON.stringify({ error: "account-limitato", motivo: "like comprati" }),
      });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [] }) });
  });

  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="comments-section"]', { timeout: 30_000 });
  await page.fill('[data-testid="comment-text"]', "Bello!");
  await page.click('[data-testid="comment-add"]');

  const testo = await avviso(page);
  check(testo.includes(LIMITATO), "commentare da limitato: l'avviso dice che l'account è limitato");
  check(
    !testo.includes(COMMENTO_GENERICO),
    "⚠️ e NON dice «non è stato possibile»: quello è il messaggio di un guasto",
  );
  check(
    !testo.includes("like comprati"),
    "⚠️ il motivo scritto dal moderatore resta interno: non finisce sullo schermo di chi è stato limitato",
  );
  check(
    (await page.inputValue('[data-testid="comment-text"]')) === "Bello!",
    "il testo scritto torna nella casella invece di sparire",
  );
  check(
    (await page.locator('[data-testid="comment-item"]').count()) === 0,
    "e il commento ottimistico viene tolto: non resta a fingere di essere stato pubblicato",
  );
  await page.close();
}

// ═══ 2) CONTROPROVA · stesso gesto, server caduto → messaggio generico ═══
// Se questo caso dicesse anche lui «sei limitato», la prova sopra sarebbe verde
// per il motivo sbagliato — e mostrerebbe una moderazione che non c'è.
console.log("— /d/<id>: controprova, 500 dal server —");
{
  const page = await ctx.newPage();
  await page.route("**/api/auth/session**", sessione);
  await page.route("**/api/social/design/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/comments/**", (r) => {
    if (r.request().method() === "POST") {
      return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "boom" }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ comments: [] }) });
  });

  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="comments-section"]', { timeout: 30_000 });
  await page.fill('[data-testid="comment-text"]', "Bello!");
  await page.click('[data-testid="comment-add"]');

  const testo = await avviso(page);
  check(testo.includes(COMMENTO_GENERICO), "un guasto vero resta un guasto: messaggio generico");
  check(
    !testo.includes(LIMITATO),
    "⚠️ e NON accusa di essere limitato chi non lo è: i due casi si distinguono davvero",
  );
  await page.close();
}

// ═══ 3) PUBBLICARE dall'editor · stessa regola, altra superficie ═══
// Il blocco della rel. 85 sta su DUE rotte. Provarne una sola lascerebbe l'altra
// a dire «Pubblicazione non riuscita» per sempre, senza che nessuno se ne accorga.
console.log("— /editor/<id>: pubblicare da limitato —");
{
  const page = await ctx.newPage();
  await page.route("**/api/auth/session**", sessione);
  await page.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
  await page.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));
  await page.route("**/api/users/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { name: "Marco", email: "marco.delia@gmail.com", links: [] } }) }));
  await page.route("**/api/projects/test123**", (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "test123", name: "Il mio poster", json: "", width: 1080, height: 1350, userId: "me", thumbnailUrl: null, isTemplate: null, createdAt: "2026-07-19T10:00:00Z", updatedAt: "2026-07-19T10:00:00Z" } }) });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "test123" } }) });
  });
  await page.route("**/api/social/publish/**", (r) =>
    r.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ error: "account-limitato", motivo: "like comprati" }),
    }));

  await page.goto(`${BASE_URL}/editor/test123`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="navbar-share"]', { timeout: 45_000 });
  await page.waitForTimeout(600);
  await page.click('[data-testid="navbar-share"]');
  await page.waitForSelector('[data-testid="navbar-publish"]', { timeout: 10_000 });
  await page.click('[data-testid="navbar-publish"]');

  const testo = await avviso(page);
  check(testo.includes(LIMITATO), "pubblicare da limitato: l'avviso dice che l'account è limitato");
  check(
    !testo.includes(PUBBLICA_GENERICO),
    "⚠️ e NON dice «Pubblicazione non riuscita», che è il messaggio di un guasto",
  );
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exitCode = 1;
}
await browser.close();
