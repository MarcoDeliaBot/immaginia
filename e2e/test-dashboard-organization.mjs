import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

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
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const url = `${BASE_URL}/dev/dashboard-preview`;
// ─────────────────────────────────────────────────────────────────────────────
// RIPORTARE LA PAGINA ALLO STATO INIZIALE (28/7, punto 1j della coda).
//
// Il 27/7 questa suite e' caduta UNA volta in parallelo — `projects-view` non
// visibile entro 30s dopo un `reload` — e ha fatto 21/21 al ritentativo
// seriale. L'ipotesi ovvia era la contesa di CPU. **L'ho misurata, e non e'
// quella**: con otto browser in parallelo sulla stessa build, 64 reload di fila
// danno mediana 310ms e massimo 455ms, zero fallimenti. Da sola: 98ms.
//
// Con un'occorrenza sola e nessuna riproduzione, alzare il timeout sarebbe
// stato mettere un cerotto su una diagnosi che non ho. E un timeout piu' alto
// non risolve un blocco: lo fa aspettare di piu'.
//
// Quello che si puo' fare onestamente e' **rendere la prossima occorrenza
// leggibile**: qui il caricamento si ritenta UNA volta e, se il primo giro
// fallisce, si stampa cosa c'era davvero nella pagina — indirizzo, presenza
// della radice, stato di idratazione, errori di console. Cosi' la volta
// successiva il registro dice *perche'*, invece di ripetere «timeout».
//
// Il ritentativo non nasconde niente: la riga «RESET LENTO» resta nel log
// anche quando il secondo giro riesce. Un caricamento che non arriva non e' il
// comportamento sotto esame — qui si provano cartelle, filtri e cestino — ma
// non deve nemmeno sparire in silenzio.
// ─────────────────────────────────────────────────────────────────────────────
const erroriConsole = [];
page.on("console", (m) => {
  if (m.type() === "error") erroriConsole.push(m.text().slice(0, 120));
});

const caricaPagina = async () => {
  if (page.url() === url) {
    await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  } else {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  }
  await page.locator('[data-testid="projects-view"]').waitFor({
    state: "visible",
    timeout: 30_000,
  });
  await page.locator('[data-testid="dashboard-preview-root"][data-hydrated="true"]').waitFor({
    state: "attached",
    timeout: 30_000,
  });
};

const reset = async () => {
  erroriConsole.length = 0;
  const inizio = Date.now();
  try {
    await caricaPagina();
  } catch (primoErrore) {
    // Le prove raccolte SUL POSTO: dopo un secondo tentativo la pagina e'
    // un'altra, e queste informazioni non esistono piu'.
    let stato = {};
    try {
      stato = await page.evaluate(() => ({
        indirizzo: location.pathname,
        radice: !!document.querySelector('[data-testid="dashboard-preview-root"]'),
        idratata: document
          .querySelector('[data-testid="dashboard-preview-root"]')
          ?.getAttribute("data-hydrated"),
        elenco: !!document.querySelector('[data-testid="projects-view"]'),
        titolo: document.title,
        corpo: (document.body.innerText || "").trim().slice(0, 120),
      }));
    } catch {
      stato = { nonInterrogabile: true };
    }
    console.log(
      `  RESET LENTO dopo ${Date.now() - inizio}ms — ${String(primoErrore).slice(0, 90)}`,
    );
    console.log(`  stato pagina: ${JSON.stringify(stato)}`);
    if (erroriConsole.length) {
      console.log(`  errori di console: ${erroriConsole.slice(0, 3).join(" | ")}`);
    }
    // Secondo tentativo con un caricamento pulito, non un `reload`: se la
    // pagina era rimasta in uno stato strano, ricominciare da capo e' piu'
    // affidabile che ricaricare quello stato.
    await page.goto("about:blank", { timeout: 30_000 });
    await caricaPagina();
    console.log("  (il secondo tentativo e' riuscito: annotato, non nascosto)");
  }
};
const card = (name) =>
  page.locator('[data-testid="project-card"]', { hasText: name });

console.log("— cartelle: crea, rinomina, sposta e filtra —");
await reset();
await page.locator('[data-testid="folder-new"]').click();
await page.locator('[data-testid="folder-name-input"]').fill("Progetti 2026");
await page.locator('[data-testid="folder-create"]').click();
check(
  (await page.locator('[data-testid="folder-chip-Progetti 2026"]').count()) === 1,
  "una cartella nuova compare subito",
);
await page.locator('[data-testid="folder-chip-Progetti 2026"]').click();
await page.locator('[data-testid="folder-rename"]').click();
await page.locator('[data-testid="folder-rename-input"]').fill("Clienti VIP");
await page.locator('[data-testid="folder-rename-save"]').click();
check(
  (await page.locator('[data-testid="folder-chip-Clienti VIP"]').count()) === 1,
  "la cartella viene rinominata",
);
await page.locator('[data-testid="folder-all"]').click();
await page.locator('[data-testid="select-toggle"]').click();
await card("Post saldi estate").click();
await page.locator('[data-testid="bulk-move"]').click();
await page.getByRole("menuitem", { name: "Clienti VIP" }).click();
await page.locator('[data-testid="folder-chip-Clienti VIP"]').click();
check(
  (await page.locator('[data-testid="project-card"]').count()) === 1 &&
    (await card("Post saldi estate").count()) === 1,
  "lo spostamento multiplo alimenta il filtro cartella",
);
check(
  /Clienti VIP/.test((await card("Post saldi estate").textContent()) || ""),
  "la card mostra la cartella corrente",
);

console.log("— preferiti e filtro formato —");
await reset();
// ── NON SI DA' PER SCONTATO CHI E' GIA' PREFERITO (29/7) ────────────────────
// Questa prova dava per scontato che «Post saldi estate» partisse SENZA stella:
// la premeva e si aspettava un preferito. Il 29/7 la release 50 ha messo
// `starred: true` proprio su quel progetto — serviva alla vista «Preferiti»,
// che fino a quel giorno era finta — e da quel momento il clic **toglieva** la
// stella invece di metterla. Risultato: filtro Preferiti vuoto, e `main` rosso
// per cinque commit senza che la release 50 se ne accorgesse, perche' la sua
// suite nuova era verde.
//
// La lezione e' la stessa gia' pagata sull'anteprima: una prova che dipende da
// uno stato iniziale NON dichiarato e' verde per un dato, non per un
// comportamento. Adesso lo stato di partenza si **legge**, si sceglie una
// scheda che NON e' preferita, e si verifica la TRANSIZIONE: uno in piu', ed e'
// quello giusto.
const stellata = async (nome) =>
  (await card(nome).locator('[data-testid="star-toggle"] svg.fill-amber-400').count()) > 0;
const daStellare = (await stellata("Menu ristorante")) ? "Biglietto auguri" : "Menu ristorante";
// Dal 27/7 i filtri stanno in un menu solo: si apre, si sceglie, si chiude.
// Il comportamento verificato e' lo stesso — cambia solo come ci si arriva.
const apriFiltri = async () => {
  await page.locator('[data-testid="filter-menu"]').click();
  await page.locator('[data-testid="filter-panel"]').waitFor({ state: "visible" });
};
const conFiltroPreferiti = async () => {
  await apriFiltri();
  await page.locator('[data-testid="filter-starred"]').click();
  await page.keyboard.press("Escape");
  const n = await page.locator('[data-testid="project-card"]').count();
  await apriFiltri();
  await page.locator('[data-testid="filter-starred"]').click();
  await page.keyboard.press("Escape");
  return n;
};
const preferitiPrima = await conFiltroPreferiti();
const nuovaCard = card(daStellare);
await nuovaCard.hover();
await nuovaCard.locator('[data-testid="star-toggle"]').click();
await apriFiltri();
await page.locator('[data-testid="filter-starred"]').click();
await page.keyboard.press("Escape");
check(
  (await page.locator('[data-testid="project-card"]').count()) === preferitiPrima + 1 &&
    (await card(daStellare).count()) === 1,
  "la stella aggiorna la vista Preferiti",
);
check(
  (await page.locator('[data-testid="filter-count"]').innerText()) === "1",
  "il pulsante dice quanti filtri sono attivi, o uno dimenticato resta invisibile",
);
await apriFiltri();
await page.locator('[data-testid="filter-starred"]').click();
await page.locator('[data-testid="filter-kind-dash.preset.story"]').click();
await page.keyboard.press("Escape");
check(
  (await page.locator('[data-testid="project-card"]').count()) === 1 &&
    (await card("Storia prodotto").count()) === 1,
  "il formato viene dedotto e filtrato senza tag manuali",
);
// L'etichetta dice QUALE filtro, non solo quanti: e' la difesa contro il
// «non trovo piu' il volantino» causato da un filtro dimenticato.
check(
  (await page.locator('[data-testid="active-filters"]').count()) === 1,
  "le etichette dicono quali filtri sono attivi",
);
await page.locator('[data-testid="filter-clear-all"]').click();
check(
  (await page.locator('[data-testid="filter-count"]').count()) === 0,
  "«togli i filtri» li azzera tutti in un colpo",
);

console.log("— cestino recuperabile —");
await reset();
const trashCard = card("Post saldi estate");
await trashCard.hover();
await trashCard.locator('[data-testid="card-menu"]').click();
await page.locator('[data-testid="move-to-trash"]').click();
// Archiviati e Cestino stanno dentro «Filtra» dal 27/7: non sono piu' tab
// primarie della Dashboard. Il menu va aperto prima.
await page.locator('[data-testid="filter-menu"]').click();
await page.locator('[data-testid="tab-trash"]').click();
check((await card("Post saldi estate").count()) === 1, "elimina sposta nel cestino");
await card("Post saldi estate").hover();
await card("Post saldi estate").locator('[data-testid="card-menu"]').click();
await page.locator('[data-testid="trash-restore"]').click();
// ⚠️ SI GUARDA QUEL PROGETTO, NON IL CESTINO INTERO (7/8, voce 79).
// Qui c'era `project-card').count() === 0`, cioe' «il cestino e' vuoto». Era
// verde per una ragione che non ha niente a che vedere col ripristino: il
// cestino dell'anteprima era vuoto in partenza, quindi l'asserzione parlava
// del DATO D'ESEMPIO invece che del comportamento. Aggiungendo alla preview un
// progetto stabilmente nel cestino — serve al conto alla rovescia della voce
// 79 — e' diventata rossa senza che il ripristino avesse smesso di funzionare.
// La versione qui sotto e' piu' STRETTA, non piu' larga: pretende che sia
// sparito **quel** progetto, che e' la cosa che il pulsante promette.
check(
  (await card("Post saldi estate").count()) === 0,
  "ripristina rimuove il progetto dal cestino",
);
await page.locator('[data-testid="filter-menu"]').click();
await page.locator('[data-testid="tab-active"]').click();
check((await card("Post saldi estate").count()) === 1, "il progetto ripristinato torna tra gli attivi");

console.log("— selezione multipla in griglia e lista —");
await reset();
await page.locator('[data-testid="select-toggle"]').click();
await card("Post saldi estate").click();
await card("Storia prodotto").click();
check(
  (await page.locator('[data-testid="card-checked"]').count()) === 2,
  "due card possono essere selezionate in griglia",
);
await page.locator('[data-testid="bulk-archive"]').click();
check(
  (await card("Post saldi estate").count()) === 0 &&
    (await card("Storia prodotto").count()) === 0,
  "l'archiviazione in blocco agisce su entrambe",
);
await page.locator('[data-testid="filter-menu"]').click();
await page.locator('[data-testid="tab-archived"]').click();
check(
  (await card("Post saldi estate").count()) === 1 &&
    (await card("Storia prodotto").count()) === 1,
  "i progetti archiviati restano recuperabili",
);

await reset();
await page.locator('[data-testid="view-list"]').click();
await page.locator('[data-testid="select-toggle"]').click();
const saleRow = page.locator('[data-testid="project-row"]', {
  hasText: "Post saldi estate",
});
await saleRow.click();
check(
  (await saleRow.locator('[data-testid="row-checked"]').count()) === 1,
  "in vista elenco il clic seleziona invece di aprire il progetto",
);
check(
  (await page.locator('[data-testid="bulk-bar"]').count()) === 1,
  "la barra azioni è disponibile anche in vista elenco",
);
await page.locator('[data-testid="filter-menu"]').click();
await page.locator('[data-testid="filter-panel"]').waitFor({ state: "visible" });
await page.locator('[data-testid="filter-kind-dash.preset.story"]').click();
await page.keyboard.press("Escape");
check(
  (await page.locator('[data-testid="bulk-bar"]').count()) === 0 &&
    (await page.locator('[data-testid="project-row"]').count()) === 1,
  "cambiare filtro azzera selezioni invisibili",
);

// ── BARRA LATERALE APRIBILE (27/7, Cockpit 3) ──
// Il tooltip funziona per chi gia' sa cosa cerca; chi sta imparando dove sono
// le cose ha bisogno delle parole. E la scelta deve RESTARE: chiederla a ogni
// apertura sarebbe una domanda ripetuta ogni giorno.
console.log("— barra laterale apribile —");
const barra = page.locator('[data-testid="dashboard-mobile-nav"]');
// APERTA di default dal 27/7 (riferimento desktop approvato): la barra
// sola-icone costringeva a ricordarsi cosa fa ogni simbolo. Chi la vuole
// stretta la chiude una volta, e la scelta resta — che è la verifica sotto.
await page.waitForFunction(
  () =>
    document
      .querySelector('[data-testid="dashboard-mobile-nav"]')
      ?.getAttribute("data-expanded") === "1",
  undefined,
  { timeout: 5000 },
).catch(() => {});
check(
  (await barra.getAttribute("data-expanded")) === "1",
  "si parte con la barra APERTA, con le parole accanto alle icone",
);
await page.locator('[data-testid="sidebar-toggle"]').click();
check(
  (await barra.getAttribute("data-expanded")) === "0",
  "l'interruttore la richiude per chi preferisce le sole icone",
);
await page.locator('[data-testid="sidebar-toggle"]').click();
await page.reload({ waitUntil: "domcontentloaded" });
await barra.waitFor({ state: "visible" });
await page.waitForFunction(
  () => document.querySelector('[data-testid="dashboard-mobile-nav"]')?.getAttribute("data-expanded") === "1",
  undefined,
  { timeout: 5000 },
).catch(() => {});
check(
  (await barra.getAttribute("data-expanded")) === "1",
  "la scelta resta dopo aver ricaricato: non si richiede ogni volta",
);

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(
  `Dashboard organizzazione: ${total - failures.length}/${total} verifiche superate`,
);
