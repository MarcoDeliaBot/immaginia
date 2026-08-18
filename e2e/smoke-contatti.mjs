// ─────────────────────────────────────────────────────────────────────────────
// CONTATTO FRA CHI CREA E CHI CERCA — la prova in browser (voce 36).
//
// ── CHE COSA GUARDA, E PERCHÉ IN BROWSER ──
// Le regole del server hanno le loro prove in `tests/contatti.test.ts`, che
// contano le scritture e le campanelle. Qui si guarda l'altra metà, quella che
// un typecheck verde non dice: che premendo un pulsante succeda la cosa giusta
// sullo schermo. In particolare:
//  · chi ha spento i contatti NON mostra il bottone (e il server rifiuta lo
//    stesso: la prova forza la comparsa del bottone e controlla il rifiuto —
//    è il caso «aggiro l'interfaccia»);
//  · nella richiesta che parte NON c'è nessun indirizzo di posta;
//  · «bloccato» e «contatti chiusi» producono sullo schermo LA STESSA frase;
//  · una richiesta accettata non mostra più «accetta», e mostra la chat.
//
// ⚠️ Nessuna asserzione su testo tradotto: solo `data-testid` e confronti fra
// due testi resi dalla pagina (che restano uguali in tutte le lingue).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (condizione, messaggio) => {
  (condizione ? ok : ko).push(messaggio);
  console.log(condizione ? "  ✅" : "  ❌", messaggio);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 950 },
  locale: "en-US",
});

// ⚠️ `contatti` va ANNIDATO, come lo manda l'API vera (`profile.contatti.puoi`).
// Spargendolo dentro `profile` il bottone non compariva mai — e la prova
// dell'opt-out restava verde per il motivo sbagliato.
const profilo = (contatti) => ({
  profile: {
    name: "Ada Lovelace",
    image: null,
    handle: "ada",
    bio: "Illustrazioni e locandine",
    country: "IT",
    website: null,
    links: [],
    followerCount: 12,
    followingCount: 3,
    friendCount: 1,
    friendStatus: "none",
    isFollowing: false,
    isSelf: false,
    blockedByMe: false,
    mutedByMe: false,
    contatti,
  },
  designs: [],
  attestati: [],
});

const apriProfilo = async (page, contatti) => {
  await page.route("**/api/social/profile/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(profilo(contatti)),
    }),
  );
  await page.goto(`${BASE_URL}/u/ada`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector('[data-testid="profile-header"]', { timeout: 30000 });
};

// ═══ 1) Il bottone c'è quando i contatti sono aperti ═════════════════════════
console.log("— profilo: il bottone «Contatta» —");
{
  const page = await ctx.newPage();
  await apriProfilo(page, {
    aperti: true,
    puoi: true,
    inAttesa: false,
    accettata: false,
  });
  check(
    (await page.locator('[data-testid="contact-btn"]').count()) === 1,
    "contatti aperti → il bottone «Contatta» c'è",
  );
  await page.close();
}

// ═══ 2) OPT-OUT: chi ha spento i contatti non mostra niente ══════════════════
console.log("— opt-out: contatti spenti —");
{
  const page = await ctx.newPage();
  await apriProfilo(page, {
    aperti: false,
    puoi: false,
    inAttesa: false,
    accettata: false,
  });
  check(
    (await page.locator('[data-testid="contact-btn"]').count()) === 0,
    "contatti spenti → nessun bottone «Contatta»",
  );
  check(
    (await page.locator('[data-testid="contact-dialog"]').count()) === 0,
    "…e nessuna finestra aperta",
  );
  await page.close();
}

// ═══ 3) La finestra: privacy, lunghezza minima, corpo senza email ════════════
console.log("— la finestra di contatto —");
{
  const page = await ctx.newPage();
  const inviati = [];
  await page.route("**/api/contatti", (r) => {
    if (r.request().method() !== "POST") return r.continue();
    inviati.push(JSON.parse(r.request().postData() || "{}"));
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, id: "r1" }),
    });
  });
  await apriProfilo(page, { aperti: true, puoi: true, inAttesa: false, accettata: false });

  await page.click('[data-testid="contact-btn"]');
  await page.waitForSelector('[data-testid="contact-dialog"]', { timeout: 10000 });
  check(
    (await page.locator('[data-testid="contact-privacy"]').count()) === 1,
    "la finestra dice che l'email non viene mostrata",
  );
  check(
    await page.locator('[data-testid="contact-send"]').isDisabled(),
    "con il campo vuoto non si può inviare",
  );

  await page.fill('[data-testid="contact-text"]', "troppo corto");
  check(
    await page.locator('[data-testid="contact-send"]').isDisabled(),
    "sotto il minimo di caratteri l'invio resta spento",
  );

  await page.selectOption('[data-testid="contact-motivo"]', "preventivo");
  await page.fill(
    '[data-testid="contact-text"]',
    "Buongiorno, mi servirebbe una locandina per un concerto di maggio.",
  );
  check(
    !(await page.locator('[data-testid="contact-send"]').isDisabled()),
    "con un messaggio vero l'invio si accende",
  );

  await page.click('[data-testid="contact-send"]');
  await page.waitForTimeout(600);
  check(inviati.length === 1, "parte una sola richiesta");
  const corpo = inviati[0] ?? {};
  check(corpo.handle === "ada", "…verso l'@handle giusto");
  check(corpo.motivo === "preventivo", "…con il motivo scelto");
  check(
    !JSON.stringify(corpo).includes("@") || !/email/i.test(JSON.stringify(corpo)),
    "…e nel corpo non c'è nessun campo email",
  );
  check(
    !("email" in corpo) && !("mittente" in corpo),
    "il client non manda indirizzi di posta",
  );
  check(
    (await page.locator('[data-testid="contact-dialog"]').count()) === 0,
    "dopo l'invio la finestra si chiude",
  );
  await page.close();
}

// ═══ 4) AGGIRO L'INTERFACCIA: il server rifiuta lo stesso ═══════════════════
// La pagina riceve `puoi: true` (come se il bottone fosse stato forzato), ma
// l'API risponde 403. Deve comparire l'errore, e la finestra NON deve chiudersi.
console.log("— il rifiuto arriva dal server, non dal bottone —");
const frasi = {};
// ⚠️ La finzione manda lo STESSO corpo nei due casi, ed è il punto: dal 13/8
// il server non distingue più «bloccato» da «contatti chiusi» nemmeno nei dati,
// quindi il browser non ha modo di distinguerli nemmeno volendo. Se un giorno
// il corpo tornasse a portare il motivo vero, questa prova resterebbe verde —
// per quello ce n'è un'altra, in `tests/contatti.test.ts`, che guarda il codice
// che esce dal server invece della frase che arriva sullo schermo.
for (const caso of ["contatti-chiusi", "bloccato"]) {
  const page = await ctx.newPage();
  await page.route("**/api/contatti", (r) => {
    if (r.request().method() !== "POST") return r.continue();
    return r.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ error: "chiusi" }),
    });
  });
  await apriProfilo(page, { aperti: true, puoi: true, inAttesa: false, accettata: false });
  await page.click('[data-testid="contact-btn"]');
  await page.waitForSelector('[data-testid="contact-dialog"]', { timeout: 10000 });
  await page.fill(
    '[data-testid="contact-text"]',
    "Buongiorno, mi servirebbe una locandina per un concerto di maggio.",
  );
  await page.click('[data-testid="contact-send"]');
  await page.waitForSelector('[data-testid="contact-error"]', { timeout: 10000 });
  frasi[caso] = (await page.textContent('[data-testid="contact-error"]'))?.trim() ?? "";
  check(frasi[caso].length > 0, `${caso}: l'errore compare sullo schermo`);
  check(
    (await page.locator('[data-testid="contact-dialog"]').count()) === 1,
    `${caso}: la finestra resta aperta (il testo non si perde)`,
  );
  await page.close();
}
check(
  frasi["contatti-chiusi"] === frasi["bloccato"],
  "«bloccato» e «contatti chiusi» dicono la STESSA frase (non si scopre chi ti ha bloccato)",
);

// ═══ 5) Limite raggiunto: messaggio diverso, finestra aperta ════════════════
console.log("— limite raggiunto —");
{
  const page = await ctx.newPage();
  await page.route("**/api/contatti", (r) => {
    if (r.request().method() !== "POST") return r.continue();
    return r.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: "limite", retryAfter: 3600 }),
    });
  });
  await apriProfilo(page, { aperti: true, puoi: true, inAttesa: false, accettata: false });
  await page.click('[data-testid="contact-btn"]');
  await page.waitForSelector('[data-testid="contact-dialog"]', { timeout: 10000 });
  await page.fill(
    '[data-testid="contact-text"]',
    "Buongiorno, mi servirebbe una locandina per un concerto di maggio.",
  );
  await page.click('[data-testid="contact-send"]');
  await page.waitForSelector('[data-testid="contact-error"]', { timeout: 10000 });
  const testo = (await page.textContent('[data-testid="contact-error"]'))?.trim() ?? "";
  check(testo.length > 0, "il limite si legge sullo schermo");
  check(
    testo !== frasi["bloccato"],
    "…ed è una frase diversa da «non riceve richieste»",
  );
  await page.close();
}

// ═══ 6) Una richiesta già in attesa non si ripete ═══════════════════════════
console.log("— richiesta già in attesa —");
{
  const page = await ctx.newPage();
  await apriProfilo(page, { aperti: true, puoi: false, inAttesa: true, accettata: false });
  check(
    (await page.locator('[data-testid="contact-btn"]').count()) === 0,
    "con una richiesta in attesa il bottone «Contatta» sparisce",
  );
  check(
    (await page.locator('[data-testid="contact-pending"]').count()) === 1,
    "…e al suo posto c'è lo stato «in attesa»",
  );
  await page.close();
}

// ═══ 7) /contatti — sloggato ═══════════════════════════════════════════════
console.log("— /contatti: senza accesso —");
{
  const page = await ctx.newPage();
  await page.route("**/api/contatti**", (r) =>
    r.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "Unauthorized" }),
    }),
  );
  await page.goto(`${BASE_URL}/contatti`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector('[data-testid="contatti-accesso"]', { timeout: 30000 });
  check(true, "senza accesso si vede l'invito a entrare");
  check(
    (await page.locator('[data-testid="contatto-item"]').count()) === 0,
    "…e nessuna richiesta",
  );
  await page.close();
}

// ═══ 8) /contatti — elenco, stati, azioni ══════════════════════════════════
console.log("— /contatti: elenco e azioni —");
{
  const page = await ctx.newPage();
  const azioni = [];
  const elenco = {
    ricevute: [
      {
        id: "r1",
        motivo: "lavoro",
        messaggio: "Buongiorno, cerco una locandina per il festival.",
        stato: "in_attesa",
        letta: false,
        createdAt: "2026-08-13T09:00:00Z",
        verso: "ricevuta",
        persona: { handle: "bruno", name: "Bruno", image: null },
      },
      {
        id: "r2",
        motivo: "preventivo",
        messaggio: "Grazie mille, ci sentiamo in chat.",
        stato: "accettata",
        letta: true,
        createdAt: "2026-08-12T09:00:00Z",
        verso: "ricevuta",
        persona: { handle: "carla", name: "Carla", image: null },
      },
    ],
    inviate: [
      {
        id: "r3",
        motivo: "collaborazione",
        messaggio: "Ciao, avrei una proposta per una copertina.",
        stato: "in_attesa",
        letta: false,
        createdAt: "2026-08-11T09:00:00Z",
        verso: "inviata",
        persona: { handle: "dina", name: "Dina", image: null },
      },
    ],
  };
  await page.route("**/api/contatti/*/*", (r) => {
    azioni.push(r.request().url());
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, stato: "accettata" }),
    });
  });
  await page.route("**/api/contatti", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(elenco),
    }),
  );

  await page.goto(`${BASE_URL}/contatti`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector('[data-testid="contatto-item"]', { timeout: 30000 });

  check(
    (await page.locator('[data-testid="contatto-item"]').count()) === 2,
    "la scheda «ricevute» mostra le due richieste ricevute",
  );
  const primaAttesa = page.locator('[data-testid="contatto-item"][data-stato="in_attesa"]');
  check(
    (await primaAttesa.locator('[data-testid="contatto-accetta"]').count()) === 1,
    "su una richiesta in attesa ci sono «accetta»…",
  );
  check(
    (await primaAttesa.locator('[data-testid="contatto-rifiuta"]').count()) === 1,
    "…«rifiuta»…",
  );
  check(
    (await primaAttesa.locator('[data-testid="contatto-segnala"]').count()) === 1,
    "…«segnala»…",
  );
  check(
    (await primaAttesa.locator('[data-testid="contatto-blocca"]').count()) === 1,
    "…e «blocca»",
  );

  const accettata = page.locator('[data-testid="contatto-item"][data-stato="accettata"]');
  check(
    (await accettata.locator('[data-testid="contatto-accetta"]').count()) === 0,
    "una richiesta già accettata non si accetta di nuovo",
  );
  check(
    (await accettata.locator('[data-testid="contatto-chat"]').count()) === 1,
    "…e porta alla conversazione",
  );

  await primaAttesa.locator('[data-testid="contatto-accetta"]').click();
  await page.waitForTimeout(600);
  check(
    azioni.some((u) => /\/api\/contatti\/r1\/accetta$/.test(u)),
    "«accetta» chiama la rotta giusta",
  );

  await page.click('[data-testid="tab-inviate"]');
  await page.waitForTimeout(300);
  check(
    (await page.locator('[data-testid="contatto-item"][data-verso="inviata"]').count()) === 1,
    "la scheda «inviate» mostra la richiesta partita",
  );
  check(
    (await page.locator('[data-testid="contatto-ritira"]').count()) === 1,
    "…che si può ritirare",
  );
  check(
    (await page.locator('[data-testid="contatto-accetta"]').count()) === 0,
    "…e che NON si può accettare da soli",
  );
  await page.close();
}

// ═══ 9) /contatti — elenco vuoto ═══════════════════════════════════════════
console.log("— /contatti: nessuna richiesta —");
{
  const page = await ctx.newPage();
  await page.route("**/api/contatti", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ricevute: [], inviate: [] }),
    }),
  );
  await page.goto(`${BASE_URL}/contatti`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector('[data-testid="contatti-vuoto"]', { timeout: 30000 });
  check(true, "senza richieste si vede il messaggio di elenco vuoto");
  await page.close();
}

// ═══ 10) DUE ACCOUNT, UNO STATO SOLO ═══════════════════════════════════════
//
// ── CHE COS'È QUESTA PROVA, E CHE COSA NON È ──
// Le nove qui sopra guardano una schermata per volta, con una risposta finta
// scritta a mano accanto. Il difetto che NESSUNA di loro può vedere è quello in
// cui le due parti non parlano della stessa cosa: Bruno manda, e sulla pagina
// di Ada non compare niente; Ada accetta, e sul profilo di Bruno resta scritto
// «in attesa». Ogni schermata, da sola, sarebbe verde.
//
// Qui c'è UNO stato solo — `negozio` — e due contesti di browser separati, con
// due sessioni diverse, che lo leggono e lo scrivono attraverso le stesse
// chiamate che farebbero in produzione. Quello che Bruno scrive, Ada lo trova.
//
// ⚠️ `negozio` NON è il server: le regole vere (limiti, blocchi, duplicati,
// stati) stanno in `lib/contatti.ts` e in `contatti-store.ts`, e hanno le loro
// prove in `tests/contatti*.test.ts`, dove si contano le scritture che non
// devono avvenire. Su questa macchina il database non c'è, quindi qui il
// negozio riproduce **solo** le poche transizioni che servono a far parlare le
// due schermate — e in una cosa è severo apposta: rifiuta la seconda richiesta
// aperta della stessa coppia, che è il modo in cui si prova che l'interfaccia
// non lascia insistere.
console.log("— due account: Bruno scrive, Ada accetta —");
{
  const negozio = { richieste: [], prossimo: 1 };
  const AVANTI = { accetta: "accettata", rifiuta: "rifiutata", ritira: "ritirata" };

  /** Le richieste come le vede una certa persona, nei due versi. */
  const elencoDi = (chi) => ({
    ricevute: negozio.richieste
      .filter((r) => r.a === chi)
      .map((r) => ({ ...r.pubblica, verso: "ricevuta", stato: r.stato, letta: r.letta })),
    inviate: negozio.richieste
      .filter((r) => r.da === chi)
      .map((r) => ({
        ...r.pubblicaInviata,
        verso: "inviata",
        stato: r.stato,
        letta: r.letta,
      })),
  });

  /** Il finto server, agganciato a una pagina che agisce come `chi`. */
  const montaApi = async (page, chi) => {
    await page.route("**/api/contatti**", async (rotta) => {
      const url = new URL(rotta.request().url());
      const metodo = rotta.request().method();
      const rispondi = (corpo, status = 200) =>
        rotta.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(corpo),
        });

      if (url.pathname === "/api/contatti" && metodo === "GET") {
        return rispondi(elencoDi(chi));
      }
      if (url.pathname === "/api/contatti/conteggio") {
        return rispondi({
          daLeggere: negozio.richieste.filter(
            (r) => r.a === chi && r.stato === "in_attesa" && !r.letta,
          ).length,
        });
      }
      if (url.pathname === "/api/contatti/lette") {
        negozio.richieste.forEach((r) => {
          if (r.a === chi) r.letta = true;
        });
        return rispondi({ ok: true });
      }
      if (url.pathname === "/api/contatti" && metodo === "POST") {
        const corpo = JSON.parse(rotta.request().postData() || "{}");
        // ⚠️ Le due regole che il negozio applica sul serio, e la seconda è
        // arrivata perché questa prova l'ha trovata mancante nel server: una
        // richiesta aperta per coppia, e **nessuna richiesta nuova verso chi ti
        // ha già detto sì**. Da lì in poi si scrive in chat, e insistere con
        // altre richieste è solo un modo di far suonare una campanella.
        const gia = negozio.richieste.find(
          (r) =>
            r.da === chi &&
            r.aHandle === corpo.handle &&
            (r.stato === "in_attesa" || r.stato === "accettata"),
        );
        if (gia) {
          return rispondi(
            { error: gia.stato === "accettata" ? "gia-in-contatto" : "gia-in-attesa" },
            409,
          );
        }
        const id = `r${negozio.prossimo++}`;
        negozio.richieste.push({
          id,
          da: chi,
          daHandle: chi,
          a: "ada",
          aHandle: corpo.handle,
          stato: "in_attesa",
          letta: false,
          pubblica: {
            id,
            motivo: corpo.motivo,
            messaggio: corpo.messaggio,
            createdAt: "2026-08-15T09:00:00Z",
            persona: { handle: chi, name: "Bruno", image: null },
          },
          pubblicaInviata: {
            id,
            motivo: corpo.motivo,
            messaggio: corpo.messaggio,
            createdAt: "2026-08-15T09:00:00Z",
            persona: { handle: corpo.handle, name: "Ada Lovelace", image: null },
          },
        });
        return rispondi({ ok: true, id });
      }
      const azione = url.pathname.split("/").pop();
      const id = url.pathname.split("/").slice(-2)[0];
      const riga = negozio.richieste.find((r) => r.id === id);
      if (!riga || !AVANTI[azione]) return rispondi({ error: "non-trovata" }, 404);
      const attore = azione === "ritira" ? riga.da : riga.a;
      if (attore !== chi) return rispondi({ error: "non-trovata" }, 404);
      // La stessa idempotenza del server: se lo stato voluto c'è già, va bene,
      // ma `cambiata` dice che non è successo niente di nuovo.
      const cambiata = riga.stato === "in_attesa";
      if (!cambiata && riga.stato !== AVANTI[azione]) {
        return rispondi({ error: "stato-sbagliato" }, 409);
      }
      riga.stato = AVANTI[azione];
      riga.letta = true;
      return rispondi({ ok: true, stato: riga.stato, cambiata });
    });
  };

  /** Il profilo di Ada come lo vede Bruno, calcolato sullo stato condiviso. */
  const montaProfilo = async (page, chi) => {
    await page.route("**/api/social/profile/**", (r) => {
      const mia = negozio.richieste.find((x) => x.da === chi && x.aHandle === "ada");
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          profilo({
            aperti: true,
            puoi: !mia || (mia.stato !== "in_attesa" && mia.stato !== "accettata"),
            inAttesa: mia?.stato === "in_attesa",
            accettata: mia?.stato === "accettata",
          }),
        ),
      });
    });
  };

  const ctxBruno = await browser.newContext({
    viewport: { width: 1280, height: 950 },
    locale: "en-US",
  });
  const ctxAda = await browser.newContext({
    viewport: { width: 1280, height: 950 },
    locale: "en-US",
  });
  const bruno = await ctxBruno.newPage();
  const ada = await ctxAda.newPage();
  await montaApi(bruno, "bruno");
  await montaApi(ada, "ada");
  await montaProfilo(bruno, "bruno");

  // ── 1. Bruno apre il profilo di Ada e scrive ──
  await bruno.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await bruno.waitForSelector('[data-testid="contact-btn"]', { timeout: 30000 });
  await bruno.click('[data-testid="contact-btn"]');
  await bruno.waitForSelector('[data-testid="contact-dialog"]', { timeout: 15000 });
  await bruno.fill(
    '[data-testid="contact-text"]',
    "Buongiorno Ada, cerco una locandina per il festival di settembre.",
  );
  await bruno.click('[data-testid="contact-send"]');
  await bruno.waitForSelector('[data-testid="contact-pending"]', { timeout: 15000 });
  check(negozio.richieste.length === 1, "la richiesta di Bruno è arrivata al server finto");
  check(
    (await bruno.locator('[data-testid="contact-btn"]').count()) === 0,
    "dopo l'invio Bruno non vede più «Contatta»…",
  );
  check(
    (await bruno.locator('[data-testid="contact-pending"]').count()) === 1,
    "…ma «in attesa»: insistere non è un'azione",
  );

  // ── 2. Ada la trova, con il pallino acceso ──
  await ada.goto(`${BASE_URL}/contatti`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await ada.waitForSelector('[data-testid="contatto-item"]', { timeout: 30000 });
  const suAda = ada.locator('[data-testid="contatto-item"][data-stato="in_attesa"]');
  check(
    (await suAda.count()) === 1,
    "Ada trova sulla SUA pagina la richiesta che ha scritto Bruno",
  );
  check(
    (await suAda.first().textContent())?.includes("festival") === true,
    "…con dentro il testo che Bruno ha scritto davvero",
  );
  // ⚠️ Nessun indirizzo di posta attraversa le due schermate. Si guarda il
  // testo reso, non la risposta finta: è l'unico modo di accorgersi se un
  // giorno l'API cominciasse a mandarne uno e la pagina lo mostrasse.
  check(
    !/@[a-z0-9.-]+\.[a-z]{2,}/i.test((await suAda.first().textContent()) || ""),
    "…e nessun indirizzo email compare nella richiesta ricevuta",
  );

  // ── 3. Ada accetta ──
  await suAda.locator('[data-testid="contatto-accetta"]').click();
  await ada.waitForSelector('[data-testid="contatto-item"][data-stato="accettata"]', {
    timeout: 15000,
  });
  check(
    negozio.richieste[0].stato === "accettata",
    "«accetta» ha cambiato lo stato una volta sola",
  );
  check(
    (await ada.locator('[data-testid="contatto-accetta"]').count()) === 0,
    "una richiesta accettata non si accetta più",
  );
  check(
    (await ada.locator('[data-testid="contatto-chat"]').count()) === 1,
    "…e da lì in poi si passa alla conversazione",
  );

  // ── 4. Bruno ricarica: il profilo di Ada dice un'altra cosa ──
  await bruno.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
  await bruno.waitForSelector('[data-testid="profile-header"]', { timeout: 30000 });
  check(
    (await bruno.locator('[data-testid="msg-btn"]').count()) === 1,
    "dopo il sì di Ada, Bruno vede il bottone della conversazione",
  );
  check(
    (await bruno.locator('[data-testid="contact-pending"]').count()) === 0,
    "…e non vede più «in attesa»",
  );

  // ── 5. AGGIRO L'INTERFACCIA: una seconda richiesta a mano ──
  // ⚠️ Non si forza nessun clic: si fa la chiamata a mano, che è quello che
  // farebbe chi apre gli strumenti del browser. La risposta deve essere un no.
  const seconda = await bruno.evaluate(async () => {
    const r = await fetch("/api/contatti", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        handle: "ada",
        motivo: "lavoro",
        messaggio: "Ti riscrivo perché non mi hai ancora risposto, per favore.",
      }),
    });
    return r.status;
  });
  check(
    seconda !== 200 && negozio.richieste.length === 1,
    `una seconda richiesta a mano non apre una seconda riga (risposta ${seconda})`,
  );

  // ── 6. E nell'elenco delle inviate, Bruno vede il sì ──
  await bruno.goto(`${BASE_URL}/contatti`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await bruno.waitForSelector('[data-testid="tab-inviate"]', { timeout: 30000 });
  await bruno.click('[data-testid="tab-inviate"]');
  await bruno.waitForTimeout(300);
  check(
    (await bruno
      .locator('[data-testid="contatto-item"][data-verso="inviata"][data-stato="accettata"]')
      .count()) === 1,
    "Bruno ritrova la sua richiesta, accettata: le due schermate dicono la stessa cosa",
  );
  await ctxBruno.close();
  await ctxAda.close();
}

// ═══ 11) TASTIERA E TELEFONO ═══════════════════════════════════════════════
//
// ⚠️ Due cose che si MISURANO e non si deducono, e che erano tutte e due
// sbagliate prima di questa consegna.
//  · Il fuoco: una finestra modale che non trattiene la tastiera è modale solo
//    per chi usa il mouse. Con `Tab` si finiva sui pulsanti della pagina sotto,
//    che il velo nasconde ma non disattiva.
//  · La misura dei campi: sotto i 16px il Safari di iPhone ingrandisce la
//    pagina al tocco e non la rimpicciolisce più. Erano a 14.5. Il numero si
//    legge da `getComputedStyle`, cioè dai pixel veri, non dalla classe scritta
//    nel sorgente — una classe può essere sovrascritta da un'altra regola.
console.log("— la finestra da tastiera, e i campi da telefono —");
{
  const page = await ctx.newPage();
  await page.route("**/api/contatti", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  await apriProfilo(page, { aperti: true, puoi: true, inAttesa: false, accettata: false });

  await page.focus('[data-testid="contact-btn"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('[data-testid="contact-dialog"]', { timeout: 15000 });
  check(true, "la finestra si apre da tastiera, senza mouse");

  check(
    await page.evaluate(
      () => document.activeElement?.getAttribute("data-testid") === "contact-text",
    ),
    "all'apertura il fuoco è già nel campo del messaggio",
  );

  // Dieci `Tab` di fila: se il fuoco esce dalla finestra, uno dei dieci lo
  // trova fuori. È il modo onesto di provare un giro chiuso.
  let sempreDentro = true;
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press("Tab");
    sempreDentro =
      sempreDentro &&
      (await page.evaluate(() =>
        Boolean(
          document
            .querySelector('[data-testid="contact-dialog"]')
            ?.contains(document.activeElement),
        ),
      ));
  }
  check(sempreDentro, "dieci Tab di fila non portano il fuoco fuori dalla finestra");

  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check(
    (await page.locator('[data-testid="contact-dialog"]').count()) === 0,
    "Escape chiude la finestra",
  );
  check(
    await page.evaluate(
      () => document.activeElement?.getAttribute("data-testid") === "contact-btn",
    ),
    "…e il fuoco torna sul bottone da cui era partito",
  );
  await page.close();
}

{
  // Telefono: la stessa finestra, larga 375.
  const telefono = await browser.newContext({
    viewport: { width: 375, height: 780 },
    locale: "en-US",
    isMobile: true,
    hasTouch: true,
  });
  const page = await telefono.newPage();
  await page.route("**/api/contatti", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  await apriProfilo(page, { aperti: true, puoi: true, inAttesa: false, accettata: false });
  await page.click('[data-testid="contact-btn"]');
  await page.waitForSelector('[data-testid="contact-dialog"]', { timeout: 15000 });

  for (const campo of ["contact-text", "contact-motivo"]) {
    const px = await page.evaluate((id) => {
      const elemento = document.querySelector(`[data-testid="${id}"]`);
      return elemento ? parseFloat(getComputedStyle(elemento).fontSize) : 0;
    }, campo);
    check(px >= 16, `«${campo}» è a ${px}px: da 16 in su il telefono non ingrandisce`);
  }

  const largo = await page.evaluate(() => ({
    finestra: document.querySelector('[data-testid="contact-dialog"]')?.scrollWidth ?? 0,
    schermo: document.documentElement.clientWidth,
    pagina: document.documentElement.scrollWidth,
  }));
  check(
    largo.finestra <= largo.schermo,
    `la finestra sta nello schermo (${largo.finestra} ≤ ${largo.schermo})`,
  );
  check(
    largo.pagina <= largo.schermo,
    `e non fa scorrere la pagina di lato (${largo.pagina} ≤ ${largo.schermo})`,
  );
  await telefono.close();
}

// ═══ 12) IL GRUPPO «CHI TI PUÒ CONTATTARE» È UN GRUPPO ACCESSIBILE ═════════════
//
// ⚠️ Audit di Work (16/8): i tre radio avevano ognuno la sua label ma stavano in
// un <div> muto — uno screen reader li leggeva slegati, senza il nome della
// domanda che condividono. Qui si guarda l'ALBERO DI ACCESSIBILITÀ vero del
// browser, non il sorgente: il gruppo deve esistere come `role=group`, portare
// per nome il titolo visibile della sezione, e contenere DENTRO di sé i tre
// radio. `/dev/account-preview` monta l'AccountPage vera con una sessione finta,
// la stessa strada di `smoke-scollega-account`.
console.log("— «chi ti può contattare»: un gruppo con un nome, non tre radio sciolti —");
{
  const page = await ctx.newPage();
  // La preferenza si legge all'avvio: servirla evita che i radio restino
  // disabilitati in caricamento. Non cambia la STRUTTURA del gruppo.
  await page.route("**/api/preferenze/contatti", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: "nessuno" }),
    }),
  );
  await page.goto(`${BASE_URL}/dev/account-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector('[data-testid="account-contatti"]', { timeout: 30000 });

  const sezione = page.locator('[data-testid="account-contatti"]');
  const gruppo = sezione.locator("fieldset");
  check(
    (await gruppo.count()) === 1,
    "le scelte stanno in UN <fieldset>, non in un <div> muto",
  );

  // Il nome accessibile del gruppo, letto dall'albero di accessibilità del
  // browser (non dal sorgente): dev'essere il titolo VISIBILE della sezione.
  const titolo = (await sezione.locator("h2").first().textContent())?.trim() ?? "";
  const perNome = sezione.getByRole("group", { name: titolo, exact: false });
  check(
    titolo.length > 0 && (await perNome.count()) === 1,
    `il gruppo ha per nome accessibile il titolo visibile («${titolo}»)`,
  );

  // I tre radio stanno DENTRO il gruppo che li nomina, non solo nella pagina.
  const radioNelGruppo = await gruppo.getByRole("radio").count();
  check(
    radioNelGruppo === 3,
    `i tre radio stanno dentro il gruppo che li nomina (trovati ${radioNelGruppo})`,
  );
  await page.close();
}

await browser.close();
console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length ? 1 : 0);
