// ─────────────────────────────────────────────────────────────────────────────
// DAL TESTO AL DIAGRAMMA (2/8, voce 5) — la prova dell'EFFETTO.
//
// Le regole del formato intermedio hanno gia' le loro prove unitarie
// (`tests/diagramma-da-testo.test.ts`, 17). Quelle dicono che una struttura
// sbagliata viene rifiutata: non dicono NIENTE su cio' che conta, cioe' che
// premendo il pulsante sul foglio compaiano delle caselle con dentro il testo e
// delle frecce che le collegano. E' la regola del 27/7, costata tre consegne col
// timbro clone: «una funzione senza prova in browser non e' consegnata».
//
// L'assistente e' finto (`page.route`): qui si prova il NOSTRO pezzo — dal JSON
// al foglio — non la bravura di un modello, che cambierebbe risposta a ogni
// corsa e renderebbe la prova instabile per costruzione.
// ─────────────────────────────────────────────────────────────────────────────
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
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
// La lingua va fissata: su una macchina col browser in inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallirebbe senza difetto.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

/** La risposta dell'assistente, decisa da qui: cambia fra un caso e l'altro. */
let risposta = { status: 200, body: { data: null, motivo: "non-e-un-oggetto" } };
await pg.route("**/api/ai/diagramma", (r) =>
  r.fulfill({
    status: risposta.status,
    contentType: "application/json",
    body: JSON.stringify(risposta.body),
  }),
);

/** Che cosa c'e' davvero sul foglio: gruppi «diagram», testi dentro, frecce. */
const statoFoglio = () =>
  pg.evaluate(() => {
    const canvas = window.__ed?.canvas;
    if (!canvas) return null;
    const objects = canvas.getObjects();
    const caselle = objects.filter((o) => o.name === "diagram");
    const testoDi = (g) =>
      (g._objects || []).find((o) => o.type === "textbox")?.text ?? null;
    return {
      caselle: caselle.length,
      testi: caselle.map(testoDi),
      cime: caselle.map((g) => Math.round(g.top)),
      // linea + punta sono due oggetti dello STESSO legame: si contano i
      // legami distinti, o due frecce sembrerebbero quattro.
      legami: new Set(
        objects.filter((o) => o.connector).map((o) => o.connector.id),
      ).size,
      etichette: objects
        .filter((o) => o.connector?.kind === "label")
        .map((o) => o.text ?? null),
    };
  });

const scrivi = async (testo) => {
  await pg.fill('[data-testid="diagram-ai-input"]', testo);
};
const premi = () => pg.click('[data-testid="diagram-ai-run"]');
const messaggio = () => pg.textContent('[data-testid="diagram-ai-message"]');

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await pg.click('[data-testid="sidebar-diagram"]');
  await pg.waitForSelector('[data-testid="diagram-ai-input"]', { timeout: 15_000 });
  check(true, "il riquadro «dal testo al diagramma» c'e', ed e' in cima al pannello");

  // ── 1. Senza descrizione non parte, e lo dice ─────────────────────────────
  await premi();
  await pg.waitForSelector('[data-testid="diagram-ai-message"]', { timeout: 8_000 });
  check(
    (await messaggio()).toLowerCase().includes("scrivi"),
    "a campo vuoto chiede di scrivere, invece di chiamare il server a vuoto",
  );

  // ── 2. UNA CASELLA A MANO, che poi NON deve muoversi ──────────────────────
  // E' il confine dichiarato in `diagram-build.ts`: la disposizione automatica
  // riguarda SOLO le caselle nuove. Chi ha gia' un diagramma a mano non deve
  // vederselo spostare da una funzione che non ha toccato.
  await pg.click('[data-testid="diagram-shape-processo"]');
  const primaAMano = await pg.evaluate(() => {
    const forma = window.__ed.canvas
      .getObjects()
      .find((o) => o.name === "diagram");
    forma.set({ left: 40, top: 40 });
    forma.setCoords();
    return { left: Math.round(forma.left), top: Math.round(forma.top) };
  });

  // ── 3. IL CASO VERO: da uno schema valido nascono caselle e frecce ────────
  risposta = {
    status: 200,
    body: {
      data: {
        nodi: [
          { id: "start", testo: "Carica la foto", tipo: "inizio" },
          { id: "check", testo: "Il formato va bene?", tipo: "decisione" },
          { id: "salva", testo: "Elabora e salva", tipo: "processo" },
          { id: "errore", testo: "Mostra l'errore", tipo: "processo" },
        ],
        archi: [
          { da: "start", a: "check" },
          { da: "check", a: "salva", etichetta: "sì" },
          { da: "check", a: "errore", etichetta: "no" },
        ],
      },
      scartati: [],
    },
  };
  await scrivi("l'utente carica una foto, se il formato va bene la salvo");
  await premi();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas.getObjects().filter((o) => o.name === "diagram").length >= 5,
    undefined,
    { timeout: 15_000 },
  );
  const dopo = await statoFoglio();
  check(dopo.caselle === 5, `le quattro caselle nuove sono sul foglio (${dopo.caselle} con quella a mano)`);
  check(dopo.legami === 3, `le tre frecce collegano le caselle (${dopo.legami})`);

  // ⚠️ IL CONTENUTO, non il conteggio. Cinque rettangoli vuoti passerebbero il
  // controllo di sopra e non sarebbero un diagramma: sono un disegno astratto.
  check(
    dopo.testi.includes("Carica la foto") &&
      dopo.testi.includes("Il formato va bene?") &&
      dopo.testi.includes("Mostra l'errore"),
    "dentro le caselle c'e' il testo, non solo la forma",
  );

  // Le etichette delle biforcazioni: senza, un diagramma con un «se» non si
  // legge — si vede la forma, non la regola.
  check(
    dopo.etichette.includes("sì") && dopo.etichette.includes("no"),
    `il «sì» e il «no» sono sulle frecce (${dopo.etichette.join(", ")})`,
  );

  // La disposizione ha funzionato: quattro caselle su livelli diversi non
  // possono avere tutte la stessa cima. Se fossero impilate nello stesso punto
  // il conteggio sarebbe identico e il diagramma illeggibile.
  check(
    new Set(dopo.cime).size >= 3,
    `le caselle stanno su livelli diversi (${new Set(dopo.cime).size} altezze distinte)`,
  );

  // ── 4. IL CONFINE: la casella disegnata a mano NON si e' mossa ────────────
  const restata = await pg.evaluate(() => {
    const forma = window.__ed.canvas
      .getObjects()
      .find((o) => o.name === "diagram");
    return { left: Math.round(forma.left), top: Math.round(forma.top) };
  });
  check(
    restata.left === primaAMano.left && restata.top === primaAMano.top,
    `la casella disegnata a mano e' rimasta dov'era (${restata.left},${restata.top})`,
  );

  // ── 5. Il messaggio dice i numeri VERI ────────────────────────────────────
  const testoEsito = await messaggio();
  check(
    testoEsito.includes("4") && testoEsito.includes("3"),
    `l'esito dichiara quante caselle e quante frecce sono nate («${testoEsito}»)`,
  );

  // ── 6. QUELLO CHE SI SCARTA SI DICE ───────────────────────────────────────
  // Scartare in silenzio e' il difetto peggiore dei due: si vede un diagramma
  // plausibile a cui manca un passaggio, e nessuno lo sapra' mai.
  risposta = {
    status: 200,
    body: {
      data: {
        nodi: [{ id: "a", testo: "Solo questa", tipo: "processo" }],
        archi: [],
      },
      scartati: [{ motivo: "arco-verso-il-nulla", descrizione: "a → fantasma" }],
    },
  };
  await scrivi("un passo solo, con una freccia rotta");
  await premi();
  await pg.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="diagram-ai-message"]');
      return el && el.textContent.includes("scartat");
    },
    undefined,
    { timeout: 15_000 },
  );
  check(true, "i collegamenti buttati vengono dichiarati, non nascosti");

  // ── 7. IL RIFIUTO PORTA IL SUO MOTIVO, non un errore generico ─────────────
  risposta = { status: 200, body: { data: null, motivo: "troppi-nodi" } };
  await scrivi("descrivi tutta l'azienda");
  await premi();
  await pg.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="diagram-ai-message"]');
      return el && el.textContent.includes("40");
    },
    undefined,
    { timeout: 15_000 },
  );
  check(true, "il motivo «troppi nodi» arriva col numero, non come «errore»");

  // ── 8. E il testo scritto NON viene cancellato da un errore ───────────────
  check(
    (await pg.inputValue('[data-testid="diagram-ai-input"]')) ===
      "descrivi tutta l'azienda",
    "dopo un rifiuto la descrizione e' ancora nel campo: non si riscrive da capo",
  );

  // ── 9. Il server caduto non lascia il pannello a girare a vuoto ───────────
  risposta = { status: 500, body: { data: null } };
  await scrivi("qualcosa");
  await premi();
  await pg.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="diagram-ai-message"]');
      const bottone = document.querySelector('[data-testid="diagram-ai-run"]');
      return el && el.textContent.includes("non ha risposto") && !bottone.disabled;
    },
    undefined,
    { timeout: 15_000 },
  );
  check(true, "col server caduto lo dice e il pulsante torna premibile");
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
} finally {
  await browser.close();
}

console.log(`\n${failures.length ? "✗" : "✓"} diagramma dal testo: ${total - failures.length}/${total}`);
if (failures.length) {
  for (const f of failures) console.log(`  · ${f}`);
  process.exit(1);
}
