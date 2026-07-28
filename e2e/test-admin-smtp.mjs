// IMPOSTAZIONI SMTP NEL PANNELLO ADMIN (26/7, richiesta di Marco).
//
// Le regole di validazione hanno i loro test unitari (tests/smtp-config.test.ts);
// qui si verifica il pannello: che la password non torni mai indietro, che il
// campo vuoto significhi «lascia quella che c'è» e non «cancellala», che la
// prova di invio riporti il messaggio del server di posta invece di un generico
// «non riuscito», e che si dica da dove arriva la configurazione attiva.
//
// Aggiunto il 26/7 dopo una segnalazione di Marco: il pannello mostrava
// «salvate» e sotto «nessun server configurato». Il mock precedente rispondeva
// sempre bene al salvataggio, quindi il difetto non poteva emergere. Ora c'è
// anche il caso in cui la SCRITTURA riesce ma la RILETTURA no — il vero
// scenario che era sfuggito.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

import { apriBlocco } from "./admin-blocchi.mjs";

const ok = [];
const ko = [];
const check = (cond, m) => {
  (cond ? ok : ko).push(m);
  console.log(cond ? "  ✅" : "  ❌", m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });

// Lo stato del «server»: parte dalle variabili d'ambiente, senza password
// impostata da noi.
let stored = {
  host: "smtp.vecchio.it",
  port: 587,
  user: "info@vecchio.it",
  from: "Immaginia <info@vecchio.it>",
  secure: false,
  allowSelfSigned: false,
  hasPassword: true,
  configured: true,
};
let source = "ambiente";
let lastPost = null;
let testTo = null;
let testMode = "ok";
// Quando è true il server accetta la scrittura ma non ritrova la
// configurazione: è ciò che succedeva davvero con la tabella non migrata.
let rereadFails = false;

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const method = route.request().method();
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (url.pathname.endsWith("/me")) return json({ role: "superuser" });

  // Lo stato reale di immaginia.com il 26/7: nessuna autenticazione, ed è il
  // motivo per cui Gmail rimbalzava la prova con «sender is unauthenticated».
  if (url.pathname.endsWith("/smtp/dns")) {
    return json({
      ok: true,
      dominio: "immaginia.com",
      ip: "77.39.213.118",
      checks: [
        {
          id: "spf",
          label: "SPF",
          stato: "assente",
          // Il caso vero del 26/7: l'SPF era in Plesk, non nella zona
          // autoritativa. Il pannello deve dire «spostalo», non «scrivilo».
          trovato: "v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com -all",
          spiegazione:
            "Il record SPF esiste sul server di posta ma non nella zona DNS che il mondo interroga: da lì non lo legge nessuno.",
          daScrivere: "v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com ~all",
        },
        {
          id: "dkim",
          label: "DKIM",
          stato: "assente",
          spiegazione: "Nessuna firma DKIM pubblicata. La chiave la genera il server di posta.",
        },
        {
          id: "dmarc",
          label: "DMARC",
          stato: "assente",
          spiegazione: "Nessun DMARC.",
          daScrivere: "v=DMARC1; p=none; rua=mailto:postmaster@immaginia.com",
        },
      ],
      verdetto: {
        grave: true,
        testo:
          "L'SPF è scritto nel pannello del server di posta, ma non nella zona DNS autoritativa: da lì non lo legge nessuno. Non va riscritto — va spostato.",
      },
    });
  }

  if (url.pathname.endsWith("/smtp/test")) {
    testTo = JSON.parse(route.request().postData() || "{}").to;
    if (rereadFails) {
      return json(
        {
          ok: false,
          error:
            "La tabella delle impostazioni non esiste ancora: premi «Esegui la migrazione» qui sopra, poi salva di nuovo.",
        },
        400,
      );
    }
    if (testMode === "ko") {
      return json({
        ok: false,
        error:
          "Il server ha rifiutato l'invio: 535 Authentication credentials invalid",
      });
    }
    return json({ ok: true, message: `Email inviata a ${testTo}. Controlla lo spam.` });
  }

  if (url.pathname.endsWith("/smtp")) {
    if (method === "POST") {
      lastPost = JSON.parse(route.request().postData() || "{}");
      if (rereadFails) {
        return json(
          {
            ok: false,
            errors: [
              "Scritto, ma la tabella delle impostazioni non si rilegge: esegui «Esegui la migrazione» qui sopra e salva di nuovo.",
            ],
            settings: { ...stored, host: "", configured: false },
            source: "nessuna",
            lettura: "tabella-assente",
          },
          503,
        );
      }
      // Il vero server fa `mergeSmtp`: password vuota = si tiene quella che c'è.
      stored = {
        host: lastPost.host,
        port: lastPost.port,
        user: lastPost.user,
        from: lastPost.from,
        secure: lastPost.port === 465,
        allowSelfSigned: lastPost.allowSelfSigned === true,
        hasPassword: stored.hasPassword || Boolean(lastPost.pass),
        configured: true,
      };
      source = "database";
      // Il vero server aggiunge l'avviso via `smtpWarnings`: qui si riproduce,
      // perché il punto del controllo è che la deroga non resti silenziosa.
      return json({
        ok: true,
        settings: stored,
        warnings: stored.allowSelfSigned
          ? [
              "Stai accettando un certificato non verificato: la connessione resta cifrata, ma nessuno garantisce che dall'altra parte ci sia il tuo server.",
            ]
          : [],
        source,
        lettura: "ok",
      });
    }
    return json({ ok: true, settings: stored, warnings: [], source });
  }

  if (url.pathname.endsWith("/abuse")) {
    return json({ available: false, entries: [], counts: {}, rateLimit: null });
  }
  if (url.pathname.endsWith("/tickets/count")) return json({ ok: true, open: 0, working: 0, urgent: 0 });
  if (url.pathname.endsWith("/stats")) return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
  return json({ ok: true, data: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await apriBlocco(page, "admin-smtp");
  check(true, "il pannello SMTP è presente in /admin");

  // ── 1. Da dove arriva la configurazione attiva ──
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="smtp-source"]')
        ?.textContent?.includes("Vercel"),
    { timeout: 10_000 },
  );
  check(true, "dice che la configurazione attiva viene dalle variabili su Vercel");

  // ── 2. I valori arrivano dal server, la password no ──
  check(
    (await page.inputValue('[data-testid="smtp-host"]')) === "smtp.vecchio.it",
    "il server di posta salvato viene mostrato",
  );
  check(
    (await page.inputValue('[data-testid="smtp-pass"]')) === "",
    "la password non torna mai indietro dal server",
  );
  const passPlaceholder = await page.getAttribute('[data-testid="smtp-pass"]', "placeholder");
  check(
    passPlaceholder === "••••••••",
    "si vede che una password c'è, senza mostrarla",
  );
  check(
    (await page.getAttribute('[data-testid="smtp-pass"]', "type")) === "password",
    "il campo password non è in chiaro",
  );

  // ── 3. Salvare senza toccare la password non la cancella ──
  await page.fill('[data-testid="smtp-host"]', "smtp.serverplan.com");
  await page.selectOption('[data-testid="smtp-port"]', "465");
  await page.fill('[data-testid="smtp-from"]', "Immaginia <info@immaginia.com>");
  await page.click('[data-testid="smtp-save"]');
  await page.waitForSelector('[data-testid="smtp-message"]', { timeout: 10_000 });

  check(lastPost?.host === "smtp.serverplan.com", "l'host modificato arriva al server");
  check(lastPost?.port === 465, "la porta scelta arriva come numero, non come testo");
  check(
    lastPost?.pass === "",
    "campo password vuoto: si manda vuoto, che il server legge come «non cambiarla»",
  );
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="smtp-source"]')
        ?.textContent?.includes("impostata da qui"),
    { timeout: 10_000 },
  );
  check(true, "dopo il salvataggio la configurazione risulta impostata dal pannello");

  // ── 4. La prova di invio serve a distinguere «salvato» da «funziona» ──
  const disabled = await page.getAttribute('[data-testid="smtp-test-send"]', "disabled");
  check(disabled !== null, "senza destinatario la prova di invio non è cliccabile");

  await page.fill('[data-testid="smtp-test-to"]', "marco@example.com");
  await page.click('[data-testid="smtp-test-send"]');
  await page.waitForSelector('[data-testid="smtp-test-result"]', { timeout: 15_000 });
  check(testTo === "marco@example.com", "la prova viene mandata all'indirizzo indicato");
  check(
    (await page.textContent('[data-testid="smtp-test-result"]')).includes("✅"),
    "un invio riuscito si vede a colpo d'occhio",
  );

  // ── 5. Se il server rifiuta, si legge il SUO messaggio ──
  testMode = "ko";
  await page.click('[data-testid="smtp-test-send"]');
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="smtp-test-result"]')
        ?.textContent?.includes("535"),
    { timeout: 15_000 },
  );
  check(true, "il rifiuto del server di posta viene riportato per esteso, codice compreso");

  // ── 5-bis. La deroga sul certificato: spenta per default, e mai muta ──
  check(
    (await page.isChecked('[data-testid="smtp-allow-self-signed"]')) === false,
    "la deroga sul certificato parte spenta",
  );
  check(
    lastPost?.allowSelfSigned === false,
    "se non la si tocca, al server arriva un no esplicito",
  );

  await page.check('[data-testid="smtp-allow-self-signed"]');
  await page.click('[data-testid="smtp-save"]');
  await page.waitForSelector('[data-testid="smtp-warnings"]', { timeout: 10_000 });
  check(
    lastPost?.allowSelfSigned === true,
    "quando la si sceglie, la deroga arriva al server",
  );
  const avviso = await page.textContent('[data-testid="smtp-warnings"]');
  check(
    /cifrata/i.test(avviso) && /nessuno garantisce/i.test(avviso),
    "accesa, il pannello dice che cosa si sta perdendo — non solo che è accesa",
  );
  check(
    (await page.isChecked('[data-testid="smtp-allow-self-signed"]')) === true,
    "la scelta resta visibile dopo il salvataggio",
  );

  // Si rimette come prima: gli scenari seguenti non devono ereditarla.
  await page.uncheck('[data-testid="smtp-allow-self-signed"]');

  // ── 5-ter. «Accettata» non è «consegnata» ──
  // Il 26/7 il pannello diceva «Email inviata» e Gmail l'aveva rimbalzata:
  // Marco ha cercato in una casella vuota. Il messaggio non deve più
  // promettere una consegna che non può conoscere.
  const esito = await page.textContent('[data-testid="smtp-test-result"]');
  check(
    !/^✅\s*Email inviata/.test(esito),
    "non si dichiara «inviata» ciò che il server ha soltanto accettato",
  );

  // ── 5-quater. Il controllo DNS spiega perché un'email accettata sparisce ──
  await page.click('[data-testid="smtp-dns-check"]');
  await page.waitForSelector('[data-testid="smtp-dns-verdict"]', { timeout: 15_000 });
  const verdetto = await page.textContent('[data-testid="smtp-dns-verdict"]');
  check(
    /spostato|spostare/i.test(verdetto),
    "un SPF scritto nel pannello sbagliato va SPOSTATO, e il verdetto lo dice",
  );
  check(
    !/Mancano sia SPF sia DKIM/.test(verdetto),
    "non si dice «manca» di un record che esiste: manderebbe a riscriverlo nello stesso posto",
  );
  check(
    (await page.getAttribute('[data-testid="smtp-dns-spf"]', "data-stato")) === "assente",
    "l'SPF mancante è segnalato voce per voce",
  );
  const spfBlocco = await page.textContent('[data-testid="smtp-dns-spf"]');
  check(
    spfBlocco.includes("v=spf1") && spfBlocco.includes("~all"),
    "viene mostrato il record da incollare, con ~all e non -all",
  );
  check(
    spfBlocco.includes("ServerPlan"),
    "si dice in quale pannello va scritto: la zona autoritativa non è Plesk",
  );
  check(
    (await page.locator('[data-testid="smtp-dns-checks"] > li').count()) === 3,
    "SPF, DKIM e DMARC hanno ciascuno la sua riga",
  );

  // ── 6. Scritto ma non rileggibile: MAI dire «salvato» ──
  // È il difetto segnalato da Marco. Il salvataggio andava a buon fine, la
  // rilettura no, e il pannello mostrava comunque la conferma verde.
  rereadFails = true;
  testMode = "ok";
  await page.fill('[data-testid="smtp-host"]', "mail.immaginia.com");
  await page.click('[data-testid="smtp-save"]');
  await page.waitForSelector('[data-testid="smtp-errors"]', { timeout: 10_000 });
  check(
    (await page.textContent('[data-testid="smtp-errors"]')).includes("migrazione"),
    "se la rilettura fallisce si dice di eseguire la migrazione, non «salvato»",
  );
  check(
    (await page.locator('[data-testid="smtp-message"]').count()) === 0,
    "nessuna conferma verde quando la configurazione non è stata riletta",
  );
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="smtp-source"]')
        ?.textContent?.includes("non leggibile"),
    { timeout: 10_000 },
  );
  check(true, "lo stato dichiara che la configurazione non è leggibile");

  // ── 7. E la prova d'invio spiega lo STESSO problema, non un altro ──
  await page.click('[data-testid="smtp-test-send"]');
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="smtp-test-result"]')
        ?.textContent?.includes("migrazione"),
    { timeout: 15_000 },
  );
  check(
    !(await page.textContent('[data-testid="smtp-test-result"]')).includes(
      "salva prima le impostazioni",
    ),
    "non si chiede di salvare ciò che è già stato salvato: si dice il problema vero",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${ok.length}/${ok.length + ko.length} verifiche superate ═══`);
if (ko.length) {
  console.log("FALLITE:", ko.join(" | "));
  process.exit(1);
}
