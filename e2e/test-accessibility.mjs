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
const failures = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  await context.addInitScript(() => localStorage.setItem("immaginia.lang", "it"));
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
    let label = `${pathname} [${viewport.name}]`;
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
      label = `${pathname} → ${arrivo} [${viewport.name}]`;
    }

    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const blocking = result.violations.filter((violation) =>
      ["critical", "serious"].includes(violation.impact ?? ""),
    );
    if (blocking.length) {
      console.log(
        blocking
          .map(
            (violation) =>
              `  ${violation.id}: ${violation.nodes
                .map((node) => node.target.join(" "))
                .join(", ")}`,
          )
          .join("\n"),
      );
      failures.push(
        ...blocking.map(
          (violation) =>
            `${label}: ${violation.id} (${violation.nodes.length} nodi)`,
        ),
      );
    }
    console.log(
      `${blocking.length ? "FAIL" : "PASS"} · ${label}: ${blocking.length} violazioni serie/critiche`,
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

await browser.close();
if (failures.length) {
  console.error("\nProblemi di accessibilità:\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log(
  `\nAccessibilità: ${routes.length * VIEWPORTS.length} pagine controllate — audit WCAG, focus da tastiera e nessun overflow orizzontale.`,
);
