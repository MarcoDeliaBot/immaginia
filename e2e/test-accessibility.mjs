// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ IL TEMA ERA UN PUNTO CIECO SILENZIOSO, E NON LO E' PIU' (22/8)
//
// Fino al 22/8 questo audit girava **solo di giorno**: nessuna riga accendeva
// il tema notte, quindi axe guardava decine di pagine alla luce e zero al buio.
// Non era scritto da nessuna parte — e un punto cieco che tace e' un verde
// falso: tre difetti di contrasto notturni sono passati sotto questo audit,
// uno a 1,08 di contrasto, e li ha trovati una persona a mano.
//
// Adesso ogni pagina si audita due volte, `giorno` e `notte`. La scelta si
// impone dove la scriverebbe una persona vera: il ricordo in `localStorage` e
// il cookie `immaginia.tema`, i due posti che legge `src/lib/tema/nucleo.ts`.
//
// ⚠️ E SI CONTROLLA CHE SIA ARRIVATA, prima di far girare axe. Auditare una
// pagina chiara credendo di auditarla al buio sarebbe il difetto di oggi con
// parole nuove. La controprova e' doppia, perche' i due segnali si rompono
// separatamente:
//   · sul DOCUMENTO — `data-tema`, `data-scelta-tema`, la classe `dark`,
//     `color-scheme`;
//   · sul CSS — il token `--background` risolto dev'essere DIVERSO da quello
//     letto di giorno sulla stessa pagina. E' la direzione negativa: se il
//     blocco `.dark` di `globals.css` smettesse di dipingere, i quattro
//     segnali sopra resterebbero verdi e i colori sarebbero quelli del giorno.
// Se una delle due non torna, la pagina si dichiara FALLITA e non si stampa
// nessun esito suo.
//
// ⚠️ La controprova NON pretende che la pagina sia scura, ed e' voluto: il 22/8
// si e' misurato che `immaginia-landing.css` tiene la carta chiara anche in
// tema notte (`body{background:var(--bg)}` fuori da `@layer`, senza
// corrispettivo scuro). Pretendere un fondo scuro farebbe fallire proprio le
// pagine piu' rotte, nascondendone l'audit.
// ─────────────────────────────────────────────────────────────────────────────
import AxeBuilder from "@axe-core/playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { chromium } from "playwright";

// Blocco 2 (24/7): l'audit copriva quattro pagine su un solo viewport; ora
// copre tutte quelle che un ospite raggiunge senza account — più la nuova
// pagina degli attestati di Quest V2 — su desktop E su telefono.
// ── PERCHÉ QUESTO ELENCO È CAMBIATO (28/7, punto 1i) ────────────────────────
// C'era `/support`, presentato come «pagina che un ospite raggiunge senza
// account». Non lo è: sta dentro `(dashboard)` e chiama `protectServer()`,
// quindi da ospite rimanda al login. L'audit stampava «PASS · /support»
// **senza aver mai visto /support**: misurava la schermata d'accesso.
//
// E siccome il rimando a volte portava con sé `?error=` e a volte no, la stessa
// build dava esiti diversi — i «tre risultati» del punto 1i. Non era un test
// ballerino: era un test che guardava una pagina diversa da quella dichiarata.
// È lo stesso difetto del gate SEO che leggeva la sitemap invece delle rotte
// (27/7): un controllo vede solo dove lo si punta.
//
// Al suo posto c'è la schermata d'accesso **con l'errore visibile**: è uno
// stato vero del prodotto, ed è proprio lì che stava una violazione di
// contrasto rimasta in piedi finché nessuno l'ha guardata apposta.
//
// ── DUE TIPI DI RIMANDO, E NON VANNO CONFUSI ────────────────────────────────
// Il controllo aggiunto qui sotto ha subito pescato un secondo caso: `/` manda
// a `/en_us`. Ma quello è **voluto** — la root riconosce la lingua del browser
// e porta al mercato giusto — mentre `/support` mandava al login perché la
// pagina non è per ospiti. Il primo va dichiarato, il secondo era un errore.
// Trattarli allo stesso modo produrrebbe un rosso permanente che nessuno legge
// più: `redirect: true` significa «so dove va a finire e voglio auditare
// quello», e il nome stampato lo dice.
const routes = [
  { path: "/", redirect: true },
  "/gallery",
  "/sign-in",
  "/sign-in?error=CredentialsSignin",
  "/sign-up",
  // Voce 183 (19/8): /roadmap porta al percorso della lingua di chi legge
  // (la prova e' italiana -> /percorso). Si dichiara il rimando e si audita
  // dove si ATERRA: stessa pagina, indirizzo della lingua.
  { path: "/roadmap", redirect: true },
  "/modelli",
  // ⚠️ AGGIUNTA L'8/8, ED È UN BUCO CHE C'ERA DA SEMPRE. `/prezzi` è la pagina
  // su cui si decide di pagare — la più importante del sito dopo la home — e
  // non è mai passata sotto axe: né prima né dopo la riscrittura. Il controllo
  // esisteva, ma non era puntato lì. È la stessa lezione del 27/7 con `/video`
  // fuori dalla sitemap: averne uno non basta, va guardato l'elenco a cui è
  // puntato. Qui sotto ci sono un selettore, una tabella e sette `<details>`:
  // roba che senza contrasto e senza nomi accessibili non si usa.
  "/prezzi",
  // ⚠️ La schermata d'ordine (8/8): due caselle di spunta e un pulsante, cioe'
  // esattamente il tipo di pagina dove un'etichetta mancante rende impossibile
  // comprare a chi usa un lettore di schermo — e dove un contrasto debole sulla
  // riga del prezzo fa firmare al buio. Si apre senza account, perche' oggi
  // mostra «i piani non sono ancora attivi», che e' vero per chiunque.
  "/acquista?piano=pro&periodicita=mensile",
  "/termini",
  "/privacy",
  "/attestato/token-non-valido",
];
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

/**
 * ⚠️ DUE TEMI (22/8). Le due tavolozze sono due CSS diversi — `globals.css` ha
 * un blocco `.dark` con altri valori per ogni token — quindi un audit verde di
 * giorno non dice niente sul suo gemello notturno.
 *
 * Il giorno NON prende un suffisso: l'etichetta di prima del 22/8 resta
 * identica, cosi' i confronti con i rapporti di ieri reggono e le firme del
 * debito qui sotto non si staccano. La notte prende un suffisso suo.
 */
const TEMI = [
  { nome: "giorno", schema: "light" },
  { nome: "notte", schema: "dark" },
];

// ─────────────────────────────────────────────────────────────────────────────
// IL DEBITO DELLA NOTTE, MISURATO IL 22/8 ALLA PRIMA ACCENSIONE DELL'AUDIT.
//
// ⚠️ NON E' UN PERDONO: E' UN CRICCHETTO, lo stesso di
// `test-contrasto-marketing.mjs`. Accendendo il tema notte axe ha trovato
// **cinque nodi su tre pagine**, tutti preesistenti e nessuno introdotto qui.
// Sono scritti invece di essere riparati per due motivi, tutti e due misurati:
//  · questa consegna doveva MISURARE, e correggerli vuol dire scegliere un
//    colore nuovo su tre pagine pubbliche — una decisione di prodotto;
//  · l'alternativa, tenere l'audit spento finche' non e' tutto verde, e' quella
//    che ha lasciato il buio senza sorveglianza per settimane. Una prova che
//    arriva «quando avremo tempo» non arriva.
// Da oggi il debito non puo' crescere: un nodo NUOVO e' rosso, un nodo noto che
// PEGGIORA e' rosso, un nodo noto che sparisce si stampa «toglila» e basta —
// chi corregge un contrasto non deve trovarsi i controlli rossi per il disturbo.
//
// ── LA CAUSA, ED E' UNA SOLA ──
// Tre colori di Tailwind scritti a mano (`text-amber-900`, `text-violet-700`)
// dentro superfici che invece seguono i token del tema. Di giorno il fondo e'
// chiaro e passano; di notte il fondo diventa #2B1E25 / #141028 e il testo
// resta quello di prima. Nessuna di queste righe ha una variante `dark:`.
// ─────────────────────────────────────────────────────────────────────────────
const DEBITO_NOTO = [
  {
    pagina: "/acquista?piano=pro&periodicita=mensile",
    tema: "notte",
    regola: "color-contrast",
    bersaglio: "p",
    rapporto: 1.76,
    cosa: "l'avviso «i piani a pagamento non sono ancora attivi»: #78350F (text-amber-900) sopra #2B1E25 — la carta d'avviso ambra segue il tema, il testo no",
  },
  {
    pagina: "/termini",
    tema: "notte",
    regola: "color-contrast",
    bersaglio: ".inline-flex",
    rapporto: 2.6,
    cosa: "il collegamento di ritorno alla home: #6D28D9 (text-violet-700) sopra #141028",
  },
  {
    pagina: "/termini",
    tema: "notte",
    regola: "color-contrast",
    bersaglio: 'a[href$="privacy"]',
    rapporto: 2.6,
    cosa: "il rimando all'informativa sulla privacy in fondo alla pagina, stesso viola",
  },
  {
    pagina: "/privacy",
    tema: "notte",
    regola: "color-contrast",
    bersaglio: ".inline-flex",
    rapporto: 2.6,
    cosa: "il collegamento di ritorno alla home: #6D28D9 (text-violet-700) sopra #141028",
  },
  {
    pagina: "/privacy",
    tema: "notte",
    regola: "color-contrast",
    bersaglio: 'a[href$="termini"]',
    rapporto: 2.6,
    cosa: "il rimando ai termini di servizio in fondo alla pagina, stesso viola",
  },
];

/** Quanto puo' scendere un rapporto noto prima di essere «peggiorato». */
const TOLLERANZA = 0.05;

// Le voci senza `tema` sono del giorno e conservano la chiave nuda: e' la sola
// forma che non stacca quello che era gia' registrato prima del 22/8.
const chiaveDebito = (d) =>
  `${d.pagina}${d.tema === "notte" ? " [notte]" : ""} · ${d.regola} · ${d.bersaglio}`;
const DEBITO_PER_FIRMA = new Map(DEBITO_NOTO.map((d) => [chiaveDebito(d), d]));
const debitoVisto = new Set();

/** Il rapporto di contrasto che axe allega al nodo, se la regola ce l'ha. */
const rapportoDi = (nodo) => {
  for (const c of [...(nodo.any ?? []), ...(nodo.all ?? [])]) {
    if (c?.data && typeof c.data.contrastRatio === "number") return c.data.contrastRatio;
  }
  return null;
};

const failures = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

/**
 * Il token `--background` letto di giorno, pagina per pagina e schermo per
 * schermo: e' il metro con cui la notte dimostra di essere un'altra tavolozza.
 * Per questo il giorno gira PRIMA — non e' un ordine estetico.
 */
const fondoDiGiorno = new Map();
/** Quante pagine ha auditato ogni tema. Prima del 22/8 la notte era zero. */
const auditatePerTema = new Map(TEMI.map((t) => [t.nome, 0]));

/** I segnali del tema sul documento, piu' il token risolto dal CSS. */
const STATO_TEMA = () => ({
  tema: document.documentElement.dataset.tema,
  scelta: document.documentElement.dataset.sceltaTema,
  dark: document.documentElement.classList.contains("dark"),
  schema: document.documentElement.style.colorScheme,
  fondoToken: getComputedStyle(document.documentElement)
    .getPropertyValue("--background")
    .trim(),
});

for (const viewport of VIEWPORTS) {
  for (const tema of TEMI) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      // Il sistema operativo finto va d'accordo con la scelta: se un giorno il
      // cookie non arrivasse, la pagina finirebbe comunque nel tema atteso
      // invece di scivolare nell'altro in silenzio.
      colorScheme: tema.schema,
    });
    // ⚠️ SI SCRIVE DOVE LEGGE IL PRODOTTO. Lo script in cima al `<body>` legge
    // prima `localStorage`, poi il cookie; il cookie e' anche l'unica copia che
    // vede il SERVER, quindi l'HTML esce gia' del colore giusto.
    await context.addInitScript(
      ([lang, scelta]) => {
        localStorage.setItem("immaginia.lang", lang);
        localStorage.setItem("immaginia.tema", scelta);
      },
      ["it", tema.nome],
    );
    await context.addCookies([
      { name: "immaginia.tema", value: tema.nome, url: BASE_URL },
    ]);
    await context.route("**/api/analytics/events", (route) =>
      route.fulfill({ status: 202, contentType: "application/json", body: "{}" }),
    );
    await context.route("**/api/social/explore**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], nextPage: null }),
      }),
    );

    for (const voce of routes) {
      const pathname = typeof voce === "string" ? voce : voce.path;
      const rimandoAtteso = typeof voce === "string" ? false : !!voce.redirect;
      // ⚠️ L'etichetta del giorno resta LETTERALMENTE quella di prima del 22/8.
      const suffisso = tema.nome === "notte" ? " · notte" : "";
      let label = `${pathname} [${viewport.name}${suffisso}]`;
      const page = await context.newPage();
      await page.goto(`${BASE_URL}${pathname}`, {
        waitUntil: "domcontentloaded",
        timeout: 60_000,
      });
      await page.waitForTimeout(750);

      // LA PAGINA CONTROLLATA È QUELLA CHIESTA? Se reindirizza, l'audit
      // misurerebbe un'altra schermata e stamperebbe PASS col nome sbagliato:
      // un verde guadagnato su una pagina mai vista vale meno di un rosso.
      const arrivo = new URL(page.url()).pathname;
      const atteso = new URL(pathname, BASE_URL).pathname;
      if (arrivo !== atteso) {
        if (!rimandoAtteso) {
          failures.push(
            `${label}: reindirizza a ${arrivo} — l'audit stava guardando un'altra pagina`,
          );
          console.log(`FAIL · ${label}: reindirizza a ${arrivo}, non controllata`);
          await page.close();
          continue;
        }
        // Rimando dichiarato: si audita dove si arriva, e il nome lo DICE. Prima
        // stampava il nome di partenza, ed è così che «PASS · /support» ha
        // coperto per mesi una pagina mai vista.
        label = `${pathname} → ${arrivo} [${viewport.name}${suffisso}]`;
      }

      // ── LA CONTROPROVA DEL TEMA, PRIMA DI AXE ───────────────────────────────
      // Un audit «verde di notte» fatto su una pagina chiara e' la peggiore delle
      // bugie: somiglia a una buona notizia.
      const stato = await page.evaluate(STATO_TEMA);
      const chiaveFondo = `${pathname}|${viewport.name}`;
      const sbagliati = [];
      if (stato.tema !== tema.nome) sbagliati.push(`data-tema=${stato.tema} invece di ${tema.nome}`);
      if (stato.scelta !== tema.nome) sbagliati.push(`data-scelta-tema=${stato.scelta} invece di ${tema.nome}`);
      if (stato.dark !== (tema.nome === "notte")) {
        sbagliati.push(`classe dark=${stato.dark} (di ${tema.nome} deve essere ${tema.nome === "notte"})`);
      }
      if (stato.schema !== tema.schema) sbagliati.push(`color-scheme=${stato.schema} invece di ${tema.schema}`);
      if (!stato.fondoToken) sbagliati.push("il token --background non e' risolto: il CSS del tema non c'e'");
      if (tema.nome === "giorno") {
        fondoDiGiorno.set(chiaveFondo, stato.fondoToken);
      } else {
        const diGiorno = fondoDiGiorno.get(chiaveFondo);
        if (diGiorno === undefined) {
          sbagliati.push("manca la misura del giorno con cui confrontare (la pagina di giorno e' fallita?)");
        } else if (diGiorno === stato.fondoToken) {
          sbagliati.push(
            `--background identico al giorno (${stato.fondoToken}): la classe c'e' ma la tavolozza notturna non e' arrivata al CSS`,
          );
        }
      }
      if (sbagliati.length) {
        failures.push(`${label}: TEMA NON APPLICATO — ${sbagliati.join(" · ")}`);
        console.log(`FAIL · ${label}: il tema ${tema.nome} non e' sulla pagina, nessun esito e' affidabile`);
        for (const riga of sbagliati) console.log(`         ${riga}`);
        await page.close();
        continue;
      }
      auditatePerTema.set(tema.nome, auditatePerTema.get(tema.nome) + 1);

      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const blocking = result.violations.filter((violation) =>
        ["critical", "serious"].includes(violation.impact ?? ""),
      );

      // ⚠️ IL CRICCHETTO GUARDA IL NODO, NON LA VIOLAZIONE. axe raggruppa per
      // regola: «color-contrast (2 nodi)» diventerebbe una firma sola, e
      // correggerne uno solo dei due la farebbe sembrare risolta. La firma e'
      // pagina + tema + regola + bersaglio.
      let noti = 0;
      const daSegnalare = [];
      for (const violazione of blocking) {
        for (const nodo of violazione.nodes) {
          const bersaglio = nodo.target.join(" ");
          const rapporto = rapportoDi(nodo);
          const firma = chiaveDebito({
            pagina: pathname,
            tema: tema.nome,
            regola: violazione.id,
            bersaglio,
          });
          const noto = DEBITO_PER_FIRMA.get(firma);
          const riga = { regola: violazione.id, bersaglio, rapporto, nodo };
          if (noto) {
            debitoVisto.add(firma);
            // «E' in elenco» non vuol dire «fate quello che volete»: se il
            // contrasto scende ancora e' un peggioramento, e va fermato come
            // una novita'. Per le regole senza numero basta la presenza.
            if (noto.rapporto == null || rapporto == null || rapporto >= noto.rapporto - TOLLERANZA) {
              noti += 1;
              continue;
            }
            daSegnalare.push({ ...riga, motivo: `PEGGIORATO: era ${noto.rapporto} il 22/8, adesso ${rapporto}` });
            continue;
          }
          daSegnalare.push({ ...riga, motivo: `NUOVO: non c'era il 22/8 (tema ${tema.nome})` });
        }
      }

      for (const r of daSegnalare) {
        // Chi legge deve poter aprire il file giusto senza rimisurare niente.
        failures.push(`${label}: ${r.regola} su ${r.bersaglio}${r.rapporto == null ? "" : ` — ${r.rapporto}`} · ${r.motivo}`);
        console.log(`  ${r.motivo}`);
        console.log(`     ${r.regola} · ${r.bersaglio}`);
        console.log(`     ${(r.nodo.any?.[0]?.message ?? r.nodo.failureSummary ?? "").replace(/\n/g, " | ")}`);
        console.log(`     ${r.nodo.html.slice(0, 160)}`);
      }

      console.log(
        `${daSegnalare.length ? "FAIL" : "PASS"} · ${label}: ${blocking.length} violazioni serie/critiche` +
          `${noti ? `, ${noti} nodi a debito noto` : ""}`,
      );

      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return false;
        const style = getComputedStyle(element);
        return style.visibility !== "hidden" && style.display !== "none";
      });
      if (!focused) failures.push(`${label}: navigazione da tastiera senza focus`);

      // Nessuna pagina deve scorrere in orizzontale: è la prima cosa che rompe
      // la lettura su un telefono, e nessun audit WCAG la segnala da solo.
      const overflow = await page.evaluate(
        () => document.body.scrollWidth > window.innerWidth + 1,
      );
      if (overflow) failures.push(`${label}: scorrimento orizzontale`);

      await page.close();
    }

    await context.close();
  }
}

await browser.close();

// ⚠️ QUANTE PAGINE PER TEMA, SCRITTO A OGNI CORSA. Prima del 22/8 la riga della
// notte avrebbe detto «0», e nessuno se ne era accorto perche' il numero non
// c'era. Se un giorno la notte torna a zero, si legge qui.
console.log("\nPagine auditate per tema:");
for (const [nome, quante] of auditatePerTema) console.log(`  ${String(quante).padStart(3)} · tema ${nome}`);
for (const [nome, quante] of auditatePerTema) {
  // Zero pagine su un tema intero non e' «tutto verde»: e' «non ho guardato».
  if (quante === 0) failures.push(`tema ${nome}: ZERO pagine auditate — l'audit non ha guardato questo tema`);
}

// ⚠️ IL DEBITO SI STAMPA PER INTERO A OGNI CORSA, anche quando e' tutto verde.
// Un elenco di eccezioni che nessuno rilegge diventa il posto dove i difetti
// vanno a vivere.
const spariti = DEBITO_NOTO.filter((d) => !debitoVisto.has(chiaveDebito(d)));
console.log(
  `\nDebito noto: ${DEBITO_NOTO.length} nodi (tutti del 22/8, tema notte), ` +
    `${DEBITO_NOTO.length - spariti.length} ancora in pagina.`,
);
if (spariti.length) {
  // Non e' rosso, ed e' una scelta: chi corregge non deve trovarsi i controlli
  // rossi per il disturbo. Ma la riga va tolta, o l'elenco marcisce.
  console.log(`\n${spariti.length} nodi non si vedono piu' — CORRETTI: vanno tolti da DEBITO_NOTO in questo file:`);
  for (const d of spariti) console.log(`  · ${d.pagina} [${d.tema}] — ${d.regola} su ${d.bersaglio} (${d.cosa})`);
}
if (failures.length) {
  console.error("\nProblemi di accessibilità:\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log(
  `\nAccessibilità: ${routes.length * VIEWPORTS.length * TEMI.length} pagine controllate ` +
    `(${routes.length} rotte × ${VIEWPORTS.length} schermi × ${TEMI.length} temi: ${TEMI.map((t) => t.nome).join(" e ")}) — ` +
    `audit WCAG, focus da tastiera, nessun overflow orizzontale, e il tema verificato sul documento e sul CSS.`,
);
