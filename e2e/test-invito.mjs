// INVITI PER CHI NON HA ANCORA UN ACCOUNT (26/7, punto 2 della coda).
//
// Le regole del token hanno i test unitari (tests/team-invite.test.ts): firma,
// scadenza, ruolo «owner» rifiutato, email vincolante. Qui si verifica la
// pagina, che è il posto dove un errore costa l'accesso a un progetto di
// qualcun altro.
//
// I token li costruisce il server, quindi il test li chiede a `/dev/invito-token`
// invece di rifarne la firma a mano: un test che reimplementa la firma
// verificherebbe la propria copia, non il codice vero.
import { chromium } from "playwright";

const ok = [];
const ko = [];
const check = (c, m) => {
  (c ? ok : ko).push(m);
  console.log(c ? "  ✅" : "  ❌", m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1000 } });

const sessione = (page, user) =>
  page.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: user ? JSON.stringify({ user, expires: "2999-01-01T00:00:00Z" }) : "{}",
    }),
  );

// Token veri, firmati dal server.
const tokenPage = await ctx.newPage();
const tokenDi = async (query) => {
  const res = await tokenPage.goto(`http://localhost:3000/dev/invito-token?${query}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  if (!res?.ok()) return null;
  return (await tokenPage.textContent('[data-testid="token"]'))?.trim() ?? null;
};

try {
  const valido = await tokenDi("email=bea@example.com&role=editor&projectId=p-1");
  const scaduto = await tokenDi("email=bea@example.com&role=editor&projectId=p-1&scaduto=1");
  check(Boolean(valido && scaduto), "il server produce i token di prova");

  // ── 1. Link scaduto: si dice che è scaduto, non un generico «non valido» ──
  {
    const page = await ctx.newPage();
    await sessione(page, null);
    await page.goto(`http://localhost:3000/invito/${encodeURIComponent(scaduto)}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="invito-non-valido"]', { timeout: 30_000 });
    check(
      (await page.getAttribute('[data-testid="invito-non-valido"]', "data-motivo")) ===
        "scaduto",
      "un invito scaduto è riconosciuto come scaduto",
    );
    const testo = await page.textContent('[data-testid="invito-non-valido"]');
    check(/rifarlo|sette giorni/i.test(testo), "e si dice che si può chiederne uno nuovo");
    await page.close();
  }

  // ── 2. Token manomesso: nessun indizio, nessuna offerta ──
  {
    const page = await ctx.newPage();
    await sessione(page, null);
    // Si cambia una lettera del payload: la firma non torna più.
    const rotto = `${valido.slice(0, 10)}X${valido.slice(11)}`;
    await page.goto(`http://localhost:3000/invito/${encodeURIComponent(rotto)}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="invito-non-valido"]', { timeout: 30_000 });
    check(
      (await page.getAttribute('[data-testid="invito-non-valido"]', "data-motivo")) !==
        "scaduto",
      "un token manomesso non viene chiamato «scaduto», che sarebbe un indizio",
    );
    check(
      (await page.locator('[data-testid="invito-registrati"]').count()) === 0,
      "e non si offre nessuna via per entrare",
    );
    await page.close();
  }

  // ── 3. Visitatore senza account: registrazione con l'email già compilata ──
  {
    const page = await ctx.newPage();
    await sessione(page, null);
    await page.goto(`http://localhost:3000/invito/${encodeURIComponent(valido)}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="invito-valido"]', { timeout: 30_000 });
    check(
      (await page.textContent('[data-testid="invito-email"]')) === "bea@example.com",
      "si dice per QUALE indirizzo è l'invito, prima di premere qualcosa",
    );
    const href = await page.getAttribute('[data-testid="invito-registrati"]', "href");
    check(
      href.includes("email=bea%40example.com"),
      "la registrazione parte con l'email già compilata",
    );
    check(
      href.includes("next=") && href.includes("%2Finvito%2F"),
      "e dopo la registrazione si torna all'invito, invece di perderlo",
    );
    check(
      (await page.locator('[data-testid="invito-accetta"]').count()) === 0,
      "senza account non si offre un pulsante che fallirebbe",
    );
    await page.close();
  }

  // ── 4. Entrato con l'ALTRO indirizzo: si blocca ──
  // È il caso vero: il link finisce in una chat di gruppo. Senza questo
  // controllo chiunque lo apra entra nel progetto col ruolo scritto dentro.
  //
  // Si passa dall'anteprima isolata perché su `/invito/[token]` la sessione la
  // legge il SERVER: una sessione finta nel browser non verrebbe guardata, e un
  // test che finge di provare qualcosa è peggio di un test che manca.
  {
    const page = await ctx.newPage();
    await page.goto(
      "http://localhost:3000/dev/invito-preview?sessionEmail=altro%40example.com&invitoEmail=bea%40example.com",
      { waitUntil: "domcontentloaded", timeout: 60_000 },
    );
    await page.waitForSelector('[data-testid="invito-altra-email"]', { timeout: 30_000 });
    check(
      (await page.locator('[data-testid="invito-accetta"]').count()) === 0,
      "con un altro account il pulsante per entrare non c'è",
    );
    const avviso = await page.textContent('[data-testid="invito-altra-email"]');
    check(
      avviso.includes("altro@example.com") && avviso.includes("bea@example.com"),
      "e si dicono entrambi gli indirizzi, così si capisce cosa fare",
    );
    await page.close();
  }

  // ── 5. Entrato con l'indirizzo giusto: un pulsante e si è dentro ──
  {
    const page = await ctx.newPage();
    let chiamato = null;
    await page.route("**/api/team/invito/**", (r) => {
      chiamato = r.request().url();
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, projectId: "p-1", role: "editor" }),
      });
    });
    await page.route("**/api/projects**", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) }),
    );
    await page.goto(
      `http://localhost:3000/dev/invito-preview?sessionEmail=bea%40example.com&invitoEmail=bea%40example.com&token=${encodeURIComponent(valido)}`,
      { waitUntil: "domcontentloaded", timeout: 60_000 },
    );
    await page.waitForSelector('[data-testid="invito-accetta"]', { timeout: 30_000 });
    await page.click('[data-testid="invito-accetta"]');
    await page.waitForFunction(() => location.pathname.startsWith("/board"), {
      timeout: 20_000,
    });
    check(Boolean(chiamato), "accettare chiama il server col token");
    check(page.url().includes("/board"), "e porta alla bacheca dei progetti");
    await page.close();
  }
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${ok.length}/${ok.length + ko.length} verifiche superate ═══`);
if (ko.length) {
  console.log("FALLITE:", ko.join(" | "));
  process.exit(1);
}
