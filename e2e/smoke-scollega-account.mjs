import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// «SCOLLEGA» IN SCHERMATA: CONFERMA, STATI, E IL NO DEL SERVER (voce 57, 13/8)
//
// ── CHE COSA PROVA QUESTO FILE, E CHE COSA NON PROVA ──
// Prova la SCHERMATA: che la conferma ci sia, che il fuoco vada dove deve, che
// il doppio clic non parta due volte, che il no del server si veda.
//
// ⚠️ **NON prova il divieto.** Qui le risposte del server sono finte: se il
// divieto fosse rotto, questo file resterebbe verde. Il divieto lo prova
// `scripts/prova-scollega-concorrenza.ts` contro Postgres vero, ed e' la' che
// va guardato. Tenerlo scritto qui serve a non far credere a chi legge il
// registro delle prove che «scollega: tutto verde» voglia dire «l'account e'
// al sicuro».
//
// ── PERCHE' SI SIMULA `/api/users/me` E NON LA SESSIONE ──
// `/dev/account-preview` porta gia' la sua sessione finta (un `SessionProvider`
// annidato: simulare `/api/auth/session` non funziona, ed e' scritto la'). Ma i
// provider collegati la schermata li chiede con una `fetch` dal browser: quella
// si puo' intercettare, ed e' l'unico modo per disegnare i tre casi che
// contano senza un database.
//
// ⚠️ **SOLO `data-testid`, MAI IL TESTO.** Il runner gira in inglese e la
// schermata e' tradotta in 36 lingue: una prova agganciata a una parola del
// dizionario e' verde qui e rossa in CI. E' successo tre volte in questo
// progetto, l'ultima il 7 agosto.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
const check = (ok, msg) => {
  console.log(ok ? `  OK ${msg}` : `  FAIL ${msg}`);
  if (!ok) fallite.push(msg);
};

const browser = await chromium.launch(launchOptions);
const errori = [];

/** Le cancellazioni partite verso il server: si registrano, non si suppongono. */
let partite = [];

/**
 * Una scheda con lo stato dell'account gia' deciso.
 *
 * @param collegati  i provider che il server dice collegati
 * @param haPassword se esiste una password
 * @param rispostaDelete come risponde il server alla cancellazione
 */
const apri = async ({ collegati, haPassword, rispostaDelete }) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "en-US",
  });
  ctx.on("weberror", (e) => errori.push(String(e.error())));

  await ctx.route("**/api/users/me/collegamenti/**", async (rotta) => {
    const req = rotta.request();
    partite.push({ metodo: req.method(), url: req.url() });
    const r = rispostaDelete ?? { status: 200, body: { esito: "fatto", metodiRimasti: 1 } };
    await rotta.fulfill({
      status: r.status,
      contentType: "application/json",
      body: JSON.stringify(r.body),
    });
  });

  await ctx.route("**/api/users/me", async (rotta) => {
    await rotta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          name: "Anteprima",
          email: "anteprima@immaginia.test",
          image: null,
          emailVerified: null,
          links: [],
          linkedProviders: collegati,
          hasPassword: haPassword,
        },
      }),
    });
  });

  const page = await ctx.newPage();
  page.on("pageerror", (e) => errori.push(String(e)));
  await page.goto(`${BASE_URL}/dev/account-preview`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="metodi-accesso"]');
  return { ctx, page };
};

const visibile = (page, id) => page.locator(`[data-testid="${id}"]`).isVisible().catch(() => false);

try {
  // ── CASO A: due provider, nessuna password. Si puo' togliere l'uno o l'altro
  {
    partite = [];
    const { ctx, page } = await apri({ collegati: ["google", "github"], haPassword: false });

    await page.waitForSelector('[data-testid="scollega-google"]');
    check(await visibile(page, "scollega-google"), "due provider: c'e' «scollega» su Google");
    check(await visibile(page, "scollega-github"), "due provider: c'e' «scollega» su GitHub");
    check(
      !(await visibile(page, "ultimo-metodo-google")),
      "due provider: nessuna spiegazione di ultimo metodo",
    );

    // ── LA CONFERMA ──
    await page.click('[data-testid="scollega-google"]');
    await page.waitForSelector('[data-testid="conferma-scollega-google"]');
    check(true, "il clic apre la conferma, non scollega subito");
    check(partite.length === 0, `prima della conferma NON parte niente (${partite.length})`);

    // ⚠️ Il fuoco deve stare sull'ANNULLA: chi arriva da tastiera ha appena
    // premuto Invio su «Scollega», e un secondo Invio involontario deve
    // annullare. Una conferma che si supera per inerzia non e' una conferma.
    const conIlFuoco = await page.evaluate(() =>
      document.activeElement?.getAttribute("data-testid"),
    );
    check(
      conIlFuoco === "annulla-scollega-google",
      `il fuoco e' sull'annulla (${conIlFuoco})`,
    );

    // La conferma e' agganciata alla domanda, per chi usa un lettore di schermo.
    const etichettaOk = await page.evaluate(() => {
      const g = document.querySelector('[data-testid="conferma-scollega-google"]');
      const id = g?.getAttribute("aria-labelledby");
      return Boolean(id && document.getElementById(id)?.textContent?.trim());
    });
    check(etichettaOk, "la conferma e' annunciata dalla domanda (aria-labelledby)");

    // Escape chiude senza fare niente.
    await page.keyboard.press("Escape");
    await page.waitForSelector('[data-testid="conferma-scollega-google"]', { state: "detached" });
    check(partite.length === 0, `Escape annulla e non manda niente (${partite.length})`);

    // ── IL DOPPIO CLIC ──
    await page.click('[data-testid="scollega-google"]');
    await page.waitForSelector('[data-testid="conferma-scollega-si-google"]');
    // Due clic nello STESSO giro di eventi: e' il doppio clic vero, non due
    // clic distanti mezzo secondo che il browser gestisce comunque bene.
    //
    // ⚠️ La funzione torna QUANTI clic ha davvero mandato. Senza questo numero,
    // «e' partita una sola cancellazione» si potrebbe avverare anche perche' il
    // secondo clic non e' mai avvenuto — per esempio se il selettore fosse
    // sbagliato: una prova che si autoassolve e' peggio di una che manca.
    const clicMandati = await page.evaluate(() => {
      const b = document.querySelector('[data-testid="conferma-scollega-si-google"]');
      if (!b) return 0;
      let n = 0;
      b.click(); n += 1;
      b.click(); n += 1;
      return n;
    });
    check(clicMandati === 2, `i clic mandati sono due (${clicMandati})`);
    await page.waitForSelector('[data-testid="scollega-stato"]:not(:empty)');
    check(
      partite.length === 1,
      `due clic sincroni = ESATTAMENTE una cancellazione (${partite.length})`,
    );
    check(
      partite[0]?.metodo === "DELETE" && partite[0]?.url.endsWith("/collegamenti/google"),
      `parte una DELETE sul provider giusto (${partite[0]?.metodo} ${partite[0]?.url ?? "-"})`,
    );

    // ── L'ESITO ──
    const stato = await page.textContent('[data-testid="scollega-stato"]');
    check(Boolean(stato?.trim()), "l'esito buono e' scritto a schermo");
    const erroreVuoto = await page.textContent('[data-testid="scollega-errore"]');
    check(!erroreVuoto?.trim(), "e non c'e' nessun errore acceso");
    check(
      !(await visibile(page, "collegato-google")),
      "Google sparisce dai collegati senza ricaricare la pagina",
    );

    // Le due regioni sono separate e coi ruoli giusti: un ruolo che cambia
    // sotto i piedi del lettore di schermo puo' non essere riannunciato.
    const ruoli = await page.evaluate(() => ({
      stato: document.querySelector('[data-testid="scollega-stato"]')?.getAttribute("role"),
      vivo: document.querySelector('[data-testid="scollega-stato"]')?.getAttribute("aria-live"),
      errore: document.querySelector('[data-testid="scollega-errore"]')?.getAttribute("role"),
    }));
    check(ruoli.stato === "status" && ruoli.vivo === "polite", `l'esito e' una regione status (${ruoli.stato}/${ruoli.vivo})`);
    check(ruoli.errore === "alert", `l'errore e' una regione alert (${ruoli.errore})`);

    await ctx.close();
  }

  // ── CASO B: un solo provider e nessuna password: e' l'ULTIMA porta ──
  {
    partite = [];
    const { ctx, page } = await apri({ collegati: ["google"], haPassword: false });
    await page.waitForSelector('[data-testid="ultimo-metodo-google"]');
    check(
      !(await visibile(page, "scollega-google")),
      "ultimo metodo: il pulsante «scollega» NON c'e'",
    );
    const spiega = await page.textContent('[data-testid="ultimo-metodo-google"]');
    check(Boolean(spiega?.trim()), "ultimo metodo: c'e' scritto PERCHE' non si puo'");
    await ctx.close();
  }

  // ── CASO C: un provider PIU' la password: si puo' togliere ──
  {
    partite = [];
    const { ctx, page } = await apri({ collegati: ["google"], haPassword: true });
    await page.waitForSelector('[data-testid="scollega-google"]');
    check(true, "con la password, l'unico provider si puo' togliere");
    check(
      !(await visibile(page, "ultimo-metodo-google")),
      "con la password, nessuna spiegazione di ultimo metodo",
    );
    await ctx.close();
  }

  // ── CASO D: IL SERVER DICE DI NO, E LA SCHERMATA UBBIDISCE ──
  // La schermata credeva di poterlo togliere (due provider). Il server risponde
  // 409: e' il caso in cui i due disaccordano — per esempio perche' un'altra
  // scheda ha gia' tolto l'altro provider un istante prima.
  {
    partite = [];
    const { ctx, page } = await apri({
      collegati: ["google", "github"],
      haPassword: false,
      rispostaDelete: { status: 409, body: { esito: "ultimo-metodo", metodiRimasti: 1 } },
    });
    await page.click('[data-testid="scollega-google"]');
    await page.click('[data-testid="conferma-scollega-si-google"]');
    await page.waitForSelector('[data-testid="scollega-errore"]:not(:empty)');
    const err = await page.textContent('[data-testid="scollega-errore"]');
    check(Boolean(err?.trim()), "il no del server e' scritto a schermo");
    check(
      await visibile(page, "collegato-google"),
      "e Google RESTA collegato: la schermata non finge che sia andata",
    );
    const st = await page.textContent('[data-testid="scollega-stato"]');
    check(!st?.trim(), "e non compare nessun messaggio di successo");
    await ctx.close();
  }

  // ── CASO E: il server e' rotto ──
  {
    partite = [];
    const { ctx, page } = await apri({
      collegati: ["google", "github"],
      haPassword: false,
      rispostaDelete: { status: 503, body: { error: "unavailable" } },
    });
    await page.click('[data-testid="scollega-google"]');
    await page.click('[data-testid="conferma-scollega-si-google"]');
    await page.waitForSelector('[data-testid="scollega-errore"]:not(:empty)');
    check(true, "un guasto del server diventa un messaggio, non una schermata muta");
    check(await visibile(page, "collegato-google"), "e Google resta collegato");
    await ctx.close();
  }

  check(
    errori.length === 0,
    `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`,
  );
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nScollega account: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nScollega account: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
