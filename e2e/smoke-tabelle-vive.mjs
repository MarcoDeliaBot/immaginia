// ─────────────────────────────────────────────────────────────────────────────
// UNA TABELLA GIA' SUL FOGLIO SI MODIFICA (26/8, voce 154 — terza tranche)
//
// ── CHE COSA DIMOSTRA, E PERCHE' SERVIVA UNA PROVA IN BROWSER ──
// Le prime due tranche avevano consegnato il modello dati e l'oggetto sul
// foglio. Mancava il gesto: selezionare quella tabella e cambiarla. Prima di
// questa consegna il foglio era una fotografia — per correggere una cella
// bisognava cancellare tutto e ricostruire, perdendo posizione e misura.
//
// ⚠️ QUESTA PROVA E' NATA ROSSA: con il codice di ieri il pulsante «Modifica
// tabella» non esiste, quindi la sezione 2 cade e con lei tutto il resto. Nel
// progetto è scritto tre volte che `tsc` pulito e prove unitarie verdi non
// dicono NIENTE su ciò che conta — che premendo un pulsante succeda qualcosa
// di visibile.
//
// ── COSA SI GUARDA, E COSA NO ──
// Non «il pannello compare»: che il GRUPPO sul foglio cambi davvero — righe,
// unioni, colori, allineamenti — restando un gruppo di forme vere; che ogni
// modifica sia UN SOLO passo di Annulla; che il modello sopravviva al viaggio
// salva→riapri; e che la descrizione letta dal lettore di schermo segua i dati
// invece di restare quella di ieri.
//
// La lingua non c'entra: tutti gli agganci sono `data-testid`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { launchOptions } from "./smoke-env.mjs";

const fallite = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

const browser = await chromium.launch(launchOptions);

const apri = async (viewport = { width: 1400, height: 900 }) => {
  const ctx = await browser.newContext({ viewport });
  const pg = await ctx.newPage();

  // 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
  // default è la lista semplice (decisione di Marco 13/9) e la Canva si
  // sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
  // provare esattamente ciò che provava.
  pg.addInitScript(() => {
    try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
  });
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
  for (const rotta of ["**/api/auth/session**", "**/api/subscriptions/**", "**/api/admin/me**"]) {
    await pg.route(rotta, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          rotta.includes("subscriptions")
            ? { data: { active: true, beta: true } }
            : rotta.includes("admin")
              ? { role: "user" }
              : {
                  user: { id: "e2e", name: "Tabelle", email: "tabelle@test.local" },
                  expires: "2027-01-01T00:00:00Z",
                },
        ),
      }),
    );
  }
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg, errori };
};

/** Che cosa c'è DAVVERO sul foglio, letto dal canvas e non dal pannello. */
const leggi = (pg) =>
  pg.evaluate(() => {
    const g = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
    if (!g) return null;
    const figli = g._objects ?? [];
    const testi = figli.filter((f) => /text/.test(f.type || ""));
    return {
      tipo: g.type,
      figli: figli.length,
      objectId: g.objectId ?? null,
      righe: g.tabella?.righe.length ?? 0,
      colonne: g.tabella?.colonne.length ?? 0,
      celle: (g.tabella?.celle ?? []).map((r) => r.map((c) => c.testo)),
      span: (g.tabella?.celle ?? []).map((r) => r.map((c) => [c.colspan, c.rowspan])),
      stile: g.tabella?.stile ?? null,
      riempimenti: figli.filter((f) => f.type === "rect").map((f) => String(f.fill ?? "").toUpperCase()),
      allineamenti: testi.map((f) => f.textAlign),
      altText: g.altText ?? null,
      larghezza: Math.round((g.width ?? 0) * (g.scaleX ?? 1)),
      centro: {
        x: Math.round(g.getCenterPoint().x),
        y: Math.round(g.getCenterPoint().y),
      },
    };
  });

/** Inserisce una tabella dal pannello Elementi, come una persona vera. */
const inserisci = async (pg, righe, colonne) => {
  await pg.locator('[data-testid="sidebar-shapes"]').click();
  await pg.locator('[data-testid="cat-card-tables"]').click();
  await pg.locator('[data-testid="table-rows"]').fill(String(righe));
  await pg.locator('[data-testid="table-cols"]').fill(String(colonne));
  await pg.locator('[data-testid="table-add"]').click();
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.label === "Tabella"),
    undefined,
    { timeout: 20_000 },
  );
};

/** Clicca la tabella SUL FOGLIO, col mouse, come farebbe una persona. */
const seleziona = async (pg) => {
  const punto = await pg.evaluate(() => {
    const tela = window.__ed.canvas;
    const g = tela.getObjects().find((o) => o.label === "Tabella");
    if (!g) return null;
    const centro = g.getCenterPoint();
    const vt = tela.viewportTransform;
    const rect = tela.getElement().getBoundingClientRect();
    return { x: rect.left + centro.x * vt[0] + vt[4], y: rect.top + centro.y * vt[3] + vt[5] };
  });
  if (!punto) return false;
  await pg.mouse.click(punto.x, punto.y);
  return pg
    .waitForFunction(() => Boolean(window.__ed.canvas.getActiveObject()?.tabella), { timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
};

/**
 * Riapre il pannello sulla tabella.
 *
 * ⚠️ Serve DOPO annulla/ripeti, e non è un difetto: `table` è un pannello
 * `requiresSelection`, e un giro di cronologia azzera la selezione, quindi il
 * pannello si richiude da sé — che è quello che deve fare, perché parla di
 * QUELLA tabella. Una persona rifà il clic; la prova pure.
 */
const apriPannello = async (pg) => {
  if (!(await seleziona(pg))) return false;
  const pannello = pg.locator('[data-testid="table-edit-panel"]');
  if (!(await pannello.isVisible())) {
    await pg.locator('[data-testid="toolbar-table"]').click();
  }
  await pannello.waitFor({ state: "visible", timeout: 10_000 });
  await pg.locator('[data-testid="table-mappa"]').waitFor({ state: "visible", timeout: 10_000 });
  return true;
};

/** Aspetta che il modello sul foglio smetta di essere quello di prima. */
const attendiCambio = (pg, primaJson) =>
  pg
    .waitForFunction(
      (prima) => {
        const g = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
        return g ? JSON.stringify(g.tabella) !== prima : false;
      },
      primaJson,
      { timeout: 15_000 },
    )
    .then(() => true)
    .catch(() => false);

const modelloOra = (pg) =>
  pg.evaluate(() => {
    const g = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
    return g ? JSON.stringify(g.tabella) : "";
  });

/** Preme un pulsante del pannello e aspetta che il foglio cambi davvero. */
const premi = async (pg, testid) => {
  const prima = await modelloOra(pg);
  await pg.locator(`[data-testid="${testid}"]`).click();
  return attendiCambio(pg, prima);
};

const { ctx, pg, errori } = await apri();

// ── 1. INSERIMENTO: la tabella entra come gruppo di forme vere ─────────────
await inserisci(pg, 3, 3);
const inserita = await leggi(pg);
check(inserita?.tipo === "group", "la tabella entra sul foglio come gruppo di livelli veri");
check(inserita?.righe === 3 && inserita?.colonne === 3, "il modello dice 3 righe e 3 colonne");

// ── 2. IL PULSANTE «MODIFICA TABELLA» ESISTE E APRE IL PANNELLO ────────────
check(await seleziona(pg), "la tabella si seleziona con un clic sul foglio");
const pulsante = pg.locator('[data-testid="toolbar-table"]');
check(await pulsante.isVisible(), "con la tabella selezionata la barra offre «Modifica tabella»");
await pulsante.click();
const pannello = pg.locator('[data-testid="table-edit-panel"]');
await pannello.waitFor({ state: "visible", timeout: 10_000 });
check(await pannello.isVisible(), "il pannello di modifica si apre");
check(
  (await pg.locator('[data-testid="table-misura"]').innerText()).includes("3"),
  "il pannello si riempie con la misura della tabella selezionata",
);

// ── 3. UNA RIGA IN PIU', E LA TABELLA SI ALLARGA DAVVERO ───────────────────
const primaDellaRiga = await leggi(pg);
check(await premi(pg, "table-riga-aggiungi"), "«Aggiungi riga» cambia il foglio");
const conRiga = await leggi(pg);
check(conRiga?.righe === 4, `la riga nuova c'è: ${conRiga?.righe} righe`);
check(
  conRiga.figli > primaDellaRiga.figli,
  "e il DISEGNO è cresciuto con lei: sono livelli veri, non un modello scollegato",
);
check(
  conRiga.objectId === primaDellaRiga.objectId,
  "l'identità dell'oggetto non cambia: animazioni e livelli continuano a puntarci",
);
check(
  Math.abs(conRiga.centro.x - primaDellaRiga.centro.x) <= 2,
  "la tabella non si sposta mentre si modifica",
);
check(
  await pannello.isVisible(),
  "il pannello NON si richiude da solo dopo la modifica (era il difetto dei grafici)",
);

// ── 4. UN SOLO PASSO DI ANNULLA ────────────────────────────────────────────
await pg.waitForFunction(() => window.__ed.canUndo(), undefined, { timeout: 10_000 });
await pg.evaluate(() => window.__ed.onUndo());
await pg.waitForFunction(
  () => {
    const g = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
    return Boolean(g) && g.tabella?.righe.length === 3;
  },
  undefined,
  { timeout: 10_000 },
);
const dopoUndo = await leggi(pg);
check(
  dopoUndo?.righe === 3,
  "un Annulla riporta alla tabella di prima — non a un foglio senza tabella",
);
await pg.evaluate(() => window.__ed.onRedo());
await pg.waitForFunction(
  () => {
    const g = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
    return g?.tabella?.righe.length === 4;
  },
  undefined,
  { timeout: 10_000 },
);
check((await leggi(pg))?.righe === 4, "e Ripeti la riporta indietro");

// ── 5. UNIRE DUE CELLE ─────────────────────────────────────────────────────
check(await apriPannello(pg), "la tabella si riseleziona e il pannello si riapre dopo annulla/ripeti");
await pg.locator('[data-testid="table-cella-1-0"]').click();
const primaUnione = await leggi(pg);
check(await premi(pg, "table-unisci-destra"), "«Unisci a destra» cambia il foglio");
const unita = await leggi(pg);
check(unita?.span?.[1]?.[0]?.[0] === 2, "la cella scelta ora occupa due colonne");
check(
  unita.figli === primaUnione.figli - 2,
  "e il disegno ha DUE livelli in meno: la cella coperta non si disegna più",
);
check(
  await pg.locator('[data-testid="table-dividi"]').isEnabled(),
  "«Dividi» si accende solo quando c'è davvero un'unione da sciogliere",
);

// ── 6. IL TEMA CAMBIA I COLORI VERI DEL DISEGNO ────────────────────────────
check(await premi(pg, "table-tema-ardesia"), "scegliere un tema cambia il foglio");
const conTema = await leggi(pg);
check(
  conTema.riempimenti.includes("#1F2937"),
  "l'intestazione ha preso il colore del tema ardesia",
);
check(
  conTema.stile?.intestazioneSfondo === "#1F2937",
  "e il tema sta nel MODELLO: sopravvive alla prossima modifica invece di essere dipinto e perso",
);

// ── 7. L'ALLINEAMENTO ARRIVA AL TESTO VERO ─────────────────────────────────
await pg.locator('[data-testid="table-cella-1-2"]').click();
check(await premi(pg, "table-allinea-destra"), "l'allineamento cambia il foglio");
check(
  (await leggi(pg)).allineamenti.filter((a) => a === "right").length >= 1,
  "il testo della cella è allineato a destra DAVVERO, nel Textbox di Fabric",
);

// ── 8. I DATI DA UN CSV/TSV INCOLLATO ──────────────────────────────────────
const primaDati = await modelloOra(pg);
await pg.locator('[data-testid="table-dati"]').fill("Città\tAbitanti\nRoma\t2 750 000\nMilano\t1 370 000");
await pg.locator('[data-testid="table-dati-applica"]').click();
check(await attendiCambio(pg, primaDati), "«Aggiorna la tabella» porta i dati sul foglio");
const conDati = await leggi(pg);
check(
  conDati?.celle?.[0]?.[0] === "Città" && conDati?.celle?.[1]?.[1] === "2 750 000",
  `le celle contengono i dati incollati (trovato: ${JSON.stringify(conDati?.celle?.[1])})`,
);
check(conDati?.righe === 3 && conDati?.colonne === 2, "righe e colonne seguono il file, non restano quelle di prima");
check(
  conDati.stile?.intestazioneSfondo === "#1F2937",
  "e il tema scelto prima NON si perde con l'import",
);
check(
  await pg.locator('[data-testid="table-dati-avviso"]').isVisible(),
  "l'import dice quante righe e colonne ha portato, invece di tacere",
);

// ── 9. LA DESCRIZIONE PER IL LETTORE DI SCHERMO SEGUE I DATI ───────────────
check(
  conDati.altText?.includes("Città") && conDati.altText?.includes("Abitanti"),
  `l'altText annuncia le intestazioni NUOVE (trovato: «${conDati.altText}»)`,
);
const detta = await pg.locator('[data-testid="table-descrizione"]').innerText();
check(detta.includes("Città"), "e il pannello mostra alla persona come verrà letta");

// ── 10. SALVA E RIAPRI: il modello è un dato, non un disegno ───────────────
const salvato = await pg.evaluate(() =>
  JSON.stringify(window.__ed.canvas.toJSON(["label", "altText", "tabella", "name", "objectId"])),
);
check(salvato.includes('"stile"'), "il tema entra nel progetto salvato");
await pg.evaluate(() => window.__ed.canvas.clear());
await pg.evaluate((json) => window.__ed.loadJson(json), salvato);
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().some((o) => o.label === "Tabella"),
  undefined,
  { timeout: 20_000 },
);
const riaperta = await leggi(pg);
check(
  riaperta?.celle?.[0]?.[0] === "Città" && riaperta?.stile?.intestazioneSfondo === "#1F2937",
  "riaperta: dati e tema tornano interi",
);
check(riaperta?.tipo === "group", "riaperta: resta un gruppo di forme vere, non un'immagine");

// ── 11. IL TELEFONO ────────────────────────────────────────────────────────
await ctx.close();
const piccolo = await apri({ width: 390, height: 844 });
await inserisci(piccolo.pg, 3, 2);
check(await seleziona(piccolo.pg), "telefono: la tabella si seleziona");
const pulsanteMobile = piccolo.pg.locator('[data-testid="toolbar-table"]');
check(await pulsanteMobile.isVisible(), "telefono: il pulsante «Modifica tabella» c'è");
await pulsanteMobile.click();
const pannelloMobile = piccolo.pg.locator('[data-testid="table-edit-panel"]');
await pannelloMobile.waitFor({ state: "visible", timeout: 10_000 });
const misure = await piccolo.pg.evaluate(() => {
  const p = document.querySelector('[data-testid="table-edit-panel"]');
  const testi = [...p.querySelectorAll("button, p, span, input, label")]
    .filter((e) => (e.textContent ?? "").trim().length > 0 && e.offsetParent !== null)
    .map((e) => parseFloat(getComputedStyle(e).fontSize));
  return { minimo: testi.length ? Math.min(...testi) : 0, quanti: testi.length };
});
check(misure.quanti > 5, `telefono: la sonda vede il testo del pannello (${misure.quanti} elementi)`);
check(
  misure.minimo >= 13,
  `telefono: nessun micro-testo nel pannello — il più piccolo è ${misure.minimo}px, il minimo è 13`,
);
await piccolo.ctx.close();

check(errori.length === 0, `nessun errore di pagina (${errori.slice(0, 2).join(" | ")})`);
check(piccolo.errori.length === 0, `telefono: nessun errore di pagina (${piccolo.errori.slice(0, 2).join(" | ")})`);

await browser.close();
if (fallite.length) {
  console.error(`Errori: ${fallite.join("; ")}`);
  process.exit(1);
}
console.log(`Tabelle vive (154): ${totale}/${totale} verifiche superate`);
