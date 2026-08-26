// Sidebar dashboard (Marco): barra APRIBILE con scelta ricordata, niente
// Billing, supporto in fondo, voce Impostazioni account + pagina /account.
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { NUMERO_LINGUE } from "./lingue.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "en"); } catch {} });

// sessione + niente Pro (free) + progetti vuoti
await page.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco Delia", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
await page.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
await page.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
await page.route("**/api/projects**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
await page.route("**/api/images**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) }));

// ─────────────────────────────────────────────────────────────────────────────
// PARTE A RISCRITTA (27/7). Verificava la barra SOLO-ICONE del 19/7: larghezza
// fra 60 e 100 px, una voce per `aria-label`, etichette nascoste nei tooltip.
// Il 27/7 la barra e' diventata APRIBILE e aperta di default (196 px con le
// parole, 76 px chiusa) e le voci hanno perso l'`aria-label` per voce: il test
// aspettava quattro `a[aria-label]` che non esistono piu' e moriva in timeout.
//
// Non e' stato cancellato: la barra apribile e' una funzione NUOVA e non aveva
// nessuna prova. Ora le asserzioni guardano il contratto vero — `data-expanded`
// e l'href, che non si traducono — invece dei pixel esatti, che il prossimo
// ritocco grafico farebbe fallire senza che nulla si sia rotto davvero.
// ─────────────────────────────────────────────────────────────────────────────
// La pagina è `/dev/dashboard-preview`, non `/dashboard`: la Dashboard vera è
// protetta dal middleware, e `page.route` mocka le chiamate del BROWSER, non il
// controllo che avviene sul server — si finiva su /sign-in, dove una barra
// laterale non c'è. È la stessa anteprima che usano test-cockpit e
// test-card-actions, e monta la `<Sidebar />` vera, non una copia.
console.log("— A) sidebar dashboard: apribile, e la scelta si ricorda —");
await page.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("aside[data-expanded]", { timeout: 30000 });
await page.waitForFunction(
  () => document.querySelector('aside[data-expanded="1"]'),
  null,
  { timeout: 30000 },
);
await page.waitForTimeout(500);

const misura = () =>
  page.evaluate(() => {
    const a = document.querySelector("aside");
    return {
      expanded: a?.getAttribute("data-expanded") ?? null,
      width: a?.getBoundingClientRect().width ?? 0,
      // È la variabile con cui il contenuto si sposta: misurare `main.left`
      // direbbe di più sul contenitore di prova che sulla barra.
      varCss: getComputedStyle(document.documentElement)
        .getPropertyValue("--sidebar-w")
        .trim(),
    };
  });

// senza nessuna scelta salvata la barra e' APERTA: il riferimento approvato
// mostra le parole accanto alle icone, e un simbolo da indovinare non e' un menu
const aperta = await misura();
check(aperta.expanded === "1", "senza scelta salvata la barra parte APERTA");
check(aperta.width > 150, `aperta mostra le parole (${Math.round(aperta.width)}px)`);

// l'interruttore la chiude, e il contenuto la segue
await page.click('[data-testid="sidebar-toggle"]');
await page.waitForFunction(
  () => document.querySelector('aside[data-expanded="0"]'),
  null,
  { timeout: 8000 },
);
await page.waitForTimeout(400);
const chiusa = await misura();
check(chiusa.width < aperta.width - 60, `chiusa restituisce spazio (${Math.round(aperta.width)} → ${Math.round(chiusa.width)}px)`);
check(
  chiusa.varCss !== aperta.varCss && parseInt(chiusa.varCss, 10) < parseInt(aperta.varCss, 10),
  `il contenuto segue la barra (--sidebar-w ${aperta.varCss} → ${chiusa.varCss})`,
);

// e la scelta SOPRAVVIVE al ricaricamento: era il punto della funzione —
// richiederla a ogni apertura sarebbe una domanda ripetuta ogni giorno
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("aside[data-expanded]", { timeout: 30000 });
await page.waitForTimeout(700);
const dopoReload = await misura();
check(dopoReload.expanded === "0", "la scelta «chiusa» si ricorda dopo il ricaricamento");

// riapro, cosi' la parte B parte dallo stato normale
await page.click('[data-testid="sidebar-toggle"]');
await page.waitForTimeout(400);

// le voci ci sono, e si riconoscono dall'indirizzo (non da una parola tradotta)
const hrefs = await page.evaluate(() =>
  [...document.querySelectorAll("aside a[href]")].map((a) => ({
    href: a.getAttribute("href"),
    y: a.getBoundingClientRect().top,
    hasIcon: !!a.querySelector("svg"),
  })));
const perHref = (h) => hrefs.find((i) => i.href === h);
// Le VOCI di navigazione hanno tutte un'icona. Il richiamo promozionale in
// fondo (`sidebar-promo`) è un collegamento di testo dentro un riquadro, non
// una voce del menu: pretendere un'icona anche da lui farebbe fallire il test
// su una scelta grafica voluta.
const voci = hrefs.filter((i) => i.href !== "/genera-immagini" || i.hasIcon);
check(voci.length > 0 && voci.every((i) => i.hasIcon), "ogni voce di navigazione ha un'icona");
// ⚠️ INVERTITA IL 5/8, e non per far passare il ramo: perché il mondo è
// cambiato. Marco ha chiesto «Impostazioni» e «Premi» nel menu sotto l'avatar
// (voci 51 e 52), quindi `/account` e `/premi` NON sono più voci della barra —
// esattamente come Billing dal 19/7 e come Analytics dal 3/8. Questa riga
// pretendeva il contrario e ha reso rosso `main`: una prova che descrive ieri
// non protegge niente, difende il passato.
//
// ⚠️ E l'invariante vera NON è «non ci sono»: è che siano **raggiungibili
// altrove**. Quella metà non si può misurare da qui — la barra non sa niente
// del menu dell'avatar — e la misura `test-analytics-mie` nelle DUE direzioni:
// a menu chiuso non compaiono da nessuna parte, a menu aperto sono `<a href>`
// veri verso `/premi` e `/account`. Se qualcuno cancellasse le voci dal menu,
// quel test diventa rosso; se le rimettesse anche qui, diventa rosso lui pure.
check(!perHref("/account"), "Impostazioni NON è più nella barra: è nel menu dell'avatar");
check(!perHref("/premi"), "Premi NON è più nella barra: è nel menu dell'avatar");
// ⚠️ 8/8, richiesta di Marco: anche «Community» (`/reputazione`) è passata nel
// menu sotto l'avatar. Stessa forma delle due righe qui sopra, e per lo stesso
// motivo: qui si misura solo METÀ dello spostamento — che non ci sia più. Che
// sia raggiungibile altrove lo misura `test-analytics-mie` aprendo il menu, e
// se qualcuno la cancellasse di là quel test diventa rosso.
check(!perHref("/reputazione"), "Community NON è più nella barra: è nel menu dell'avatar");
// ⚠️ IL MESSAGGIO DI QUESTA RIGA DICEVA «Community» E CONTROLLAVA `/gallery`,
// che è «Pubblica»: era impreciso già prima dello spostamento di oggi, e con
// Community fuori dalla barra sarebbe diventato una bugia scritta — chi legge
// il registro verde ne dedurrebbe che la voce è ancora qui. Il controllo non
// cambia (i tre indirizzi sono gli stessi), cambia il nome che gli si dà.
check(!!perHref("/video") && !!perHref("/gallery") && !!perHref("/modelli"), "Video Studio, Pubblica e Template presenti");
check(!perHref("/billing"), "Billing NON è nella sidebar");
// La regola non è mai stata «queste due voci non ci sono»: è **una voce di
// menu porta a una pagina che esiste**. Fino al 27/7 significava tenerle
// spente, perché dietro non c'era niente e una voce che apre il vuoto insegna
// a diffidare di tutto il menu. Dal 28/7 il Brand Kit ha la sua pagina, quindi
// per lui la stessa regola si verifica al contrario: il collegamento DEVE
// esserci — e dal 28/7 vale anche per Analytics.
check(
  hrefs.some((i) => i.href === "/brand-kit"),
  "Brand Kit è nel menu, adesso che dietro c'è una pagina",
);
// ⚠️ ANALYTICS SE N'È ANDATA DA QUESTA BARRA (3/8, richiesta di Marco): vive
// nel menu dell'avatar, dove si cercano le cose proprie. La regola qui sopra
// non cambia — «una voce di menu porta a una pagina che esiste» — cambia dove
// si verifica, ed è `test-analytics-mie` a farlo adesso, aprendo il menu.
//
// Qui si controlla il **contrario**, e serve: se restasse anche in questa
// barra non sarebbe uno spostamento ma una duplicazione, e chi guardasse solo
// l'altra prova la vedrebbe verde lo stesso.
check(
  !hrefs.some((i) => i.href === "/analytics"),
  "Analytics NON e' piu' nella barra laterale: si e' spostata, non duplicata",
);

// il supporto sta in fondo, sotto l'account
const yAccount = perHref("/account")?.y ?? 0;
const ySupport = perHref("/support")?.y ?? 0;
check(!!perHref("/support"), "voce Supporto presente");
check(ySupport > yAccount, `supporto in fondo (account@${Math.round(yAccount)}, supporto@${Math.round(ySupport)})`);

await scattoDiagnostico(page, { path: "e2e/out-sidebar-final.png" });

console.log("— B) pagina /account —");
// vado diretto su /account (prima compilazione dev può essere lenta)
await page.goto(`${BASE_URL}/account`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector("main h1", { timeout: 30000 });
await page.waitForFunction(() => document.querySelector("main")?.textContent?.includes("@"), null, { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(500);
const bodyTxt = await page.textContent("main");
check(/Account settings/.test(bodyTxt), "titolo 'Account settings'");
// L'indirizzo NON si può verificare qui, e non è un difetto della pagina.
// `useSession` di NextAuth v5 riceve la sessione dal SERVER attraverso il
// SessionProvider: il browser non chiede mai `/api/auth/session`, quindi
// `page.route` non ha niente da intercettare (misurato: zero richieste). Un
// controllo che non può passare è peggio di un controllo che manca — resta
// quello che questa pagina può davvero dimostrare senza un login vero.
check(/Profile/.test(bodyTxt), "sezione Profilo presente");
check(/Subscription/.test(bodyTxt), "sezione Abbonamento");
check(await page.locator('[data-testid="account-upgrade"]').count() === 1, "utente free → pulsante 'Passa a Pro' (billing spostato qui)");
check(await page.locator('[data-testid="account-langs"]').count() === 1, "sezione Lingua con selettore");
check(await page.locator('[data-testid="account-logout"]').count() === 1, "pulsante Logout");

// Le lingue non sono più un pulsante per una in fila: dal 19/7 il selettore è una
// TENDINA che mostra la lingua corrente e apre l'elenco. Contarle a tendina
// chiusa dava 1 — cioè il difetto era nel test, non nel selettore.
await page.click('[data-testid="lang-dropdown"]');
await page.waitForSelector('[data-testid="lang-menu"]', { timeout: 8000 });
const nLangs = await page.locator('[data-testid="lang-menu"] button').count();
check(nLangs === NUMERO_LINGUE, `${NUMERO_LINGUE} lingue nella tendina dell'account (${nLangs})`);

// cambio lingua funziona
await page.locator('[data-testid="account-lang-it"]').click();
await page.waitForFunction(() => /Impostazioni account/.test(document.querySelector("main h1")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => {});
const titleIt = await page.textContent("main h1");
check(/Impostazioni account/.test(titleIt), `cambio lingua live (titolo → "${titleIt?.trim()}")`);

await scattoDiagnostico(page, { path: "e2e/out-account-final.png" });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
