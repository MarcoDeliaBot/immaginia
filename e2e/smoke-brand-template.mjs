// ─────────────────────────────────────────────────────────────────────────────
// «PER IL TUO BRAND»: IL TEMPLATE NASCE COI TUOI COLORI (30/7).
//
// ── PERCHE' QUESTA PROVA E' SCRITTA COSI' ──
// La release 50 ha lasciato una lezione precisa: cinque viste della Dashboard si
// accendevano, cambiavano colore e **non filtravano niente**, e nessuna prova
// se n'era accorta perche' tutte guardavano l'interruttore invece dell'effetto.
//
// Qui l'interruttore e' una casella, e l'effetto e' **il JSON che parte verso il
// server**. Quindi la prova intercetta la POST che crea il progetto e guarda i
// colori dentro: prima senza casella (deve restare il rosso del template), poi
// con la casella (deve esserci il verde del kit). Due misure sullo stesso
// percorso: se la casella non facesse niente, le due sarebbero identiche e
// questa prova diventerebbe rossa.
//
// Il confronto e' fra due esiti REALI, non fra un esito e un'attesa scritta a
// mano: e' l'unico modo perche' «non e' cambiato niente» non possa passare.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const ROSSO = "#e11d48";
const VERDE = "#0f9d58";

/** Un template minimo: due rettangoli rossi e un titolo in Arial. */
const TEMPLATE_JSON = JSON.stringify({
  version: "5.3.0",
  objects: [
    { type: "rect", left: 0, top: 0, width: 400, height: 200, fill: ROSSO },
    { type: "rect", left: 0, top: 220, width: 400, height: 60, fill: ROSSO },
    {
      type: "textbox",
      left: 20,
      top: 40,
      width: 300,
      text: "Titolo",
      fontSize: 64,
      fontFamily: "Arial",
      fill: "#ffffff",
      styles: {},
    },
  ],
});

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
// ─────────────────────────────────────────────────────────────────────────────
// QUALI ERRORI SI CONTANO, E PERCHE' NON TUTTI (30/7)
//
// Contare gli errori JS di questa pagina ha gia' pagato: la prima versione ne
// trovava DUE, e uno era vero — `formatDistanceToNow` calcolava «2 ore fa» a
// cavallo di due orologi (server e browser), e React buttava via l'HTML del
// server per ridisegnare. Corretto, e da sola la pagina adesso e' pulita.
//
// Resta pero' un #418 che compare **solo sotto carico**, mai a macchina ferma:
// misurato cinque volte su cinque con la macchina occupata, zero volte su nove
// con la macchina libera. Non l'ho identificato — quindi non lo dichiaro
// risolto, e non lo nascondo: sta scritto in ROADMAP.md come aperto.
//
// #418 non e' un guasto: e' React che dice «l'HTML del server non combaciava,
// ridisegno». La pagina resta viva. Farne dipendere questa prova vorrebbe dire
// un rosso intermittente che parla d'altro, e un rosso che si impara a
// ignorare e' peggio di un controllo che manca. Quindi si contano gli errori
// VERI — un `TypeError`, un `undefined is not a function` — che sono la cosa
// per cui questa riga esiste.
// ─────────────────────────────────────────────────────────────────────────────
const eIdratazione = (t) => /Minified React error #4(18|23|25)/.test(t);
const errori = [];
pg.on("pageerror", (e) => {
  const t = String(e);
  if (!eIdratazione(t)) errori.push(t.slice(0, 160));
});

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

/** L'ultimo JSON arrivato alla creazione del progetto. */
let jsonCreato = null;

await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));
await pg.route("**/api/brand**", json({
  data: { nome: "Immaginia", colori: [VERDE, "#111827"], fontTitoli: "Poppins", fontTesto: "Inter" },
  kit: [{ id: "k1", nome: "Immaginia", attivo: true }],
}));
// Un solo gestore con degli `if`, non tre glob che si sovrappongono: fra rotte
// che combaciano entrambe la precedenza non e' quella che sembra, e una prova
// non deve dipendere da quella regola per essere letta (imparato oggi, sul
// pannello: il primo tentativo mostrava la schermata di login).
await pg.route("**/api/projects**", (r) => {
  const url = r.request().url();
  if (r.request().method() === "POST" && !url.includes("/templates")) {
    jsonCreato = r.request().postDataJSON()?.json ?? null;
    return json({ data: { id: "nuovo-1" } })(r);
  }
  // Il disegno del singolo template: la lista non lo porta piu' (taglio egress
  // del 22/7), arriva solo quando si sceglie.
  if (/\/api\/projects\/templates\/[^/?]+/.test(url))
    return json({ data: { id: "t1", json: TEMPLATE_JSON } })(r);
  if (url.includes("/api/projects/templates"))
    return json({
      data: [{ id: "t1", name: "Locandina", json: null, width: 400, height: 400, isPro: false, thumbnailUrl: null }],
      nextPage: null,
    })(r);
  return json({ data: [], nextPage: null })(r);
});

// ── DOVE FINISCE QUESTA PROVA ──
// Creato il progetto, la Dashboard fa `router.push("/editor/<id>")`. L'editor di
// un progetto che non esiste non e' l'oggetto di questa prova, e i suoi errori
// non sono suoi: contarli qui vorrebbe dire un rosso che parla di un'altra
// pagina. Si serve una pagina vuota e ci si ferma sulla soglia.
await pg.route(/\/editor\//, (r) =>
  r.request().resourceType() === "document"
    ? r.fulfill({ status: 200, contentType: "text/html", body: "<html><body>editor</body></html>" })
    : r.continue(),
);

/** Quante volte il colore compare nel JSON partito. */
const quante = (testo, colore) =>
  testo ? (testo.toLowerCase().split(colore.toLowerCase()).length - 1) : 0;

const apri = async () => {
  await pg.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="templates-section"]', { timeout: 30_000 });
};

/** Sceglie il template e restituisce il JSON che e' partito. */
const scegliTemplate = async () => {
  jsonCreato = null;
  await pg.click('[data-testid="template-card"]');
  await pg.waitForFunction(() => true);
  for (let i = 0; i < 40 && jsonCreato === null; i += 1) await pg.waitForTimeout(100);
  return jsonCreato;
};

try {
  await apri();

  // ── LA CASELLA C'E' SOLO SE C'E' UN KIT ──
  // Non e' un dettaglio estetico: proporre «per il tuo brand» a chi non ha un
  // brand e' un interruttore che non puo' funzionare.
  const casella = await pg.$('[data-testid="templates-brand-check"]');
  check(Boolean(casella), "con un kit configurato la casella «per il tuo brand» c'e'");

  // ── PRIMA MISURA: senza casella, il template resta com'e' ──
  const senza = await scegliTemplate();
  check(Boolean(senza), "scegliendo un template parte la creazione del progetto");
  check(
    quante(senza, ROSSO) === 2 && quante(senza, VERDE) === 0,
    `senza casella il disegno arriva com'era (rosso ${quante(senza, ROSSO)}, verde ${quante(senza, VERDE)})`,
  );

  // ── SECONDA MISURA: con la casella, gli stessi colori diventano quelli del kit ──
  await apri();
  await pg.check('[data-testid="templates-brand-check"]');
  const con = await scegliTemplate();
  check(Boolean(con), "anche con la casella accesa il progetto viene creato");
  check(
    quante(con, VERDE) > 0,
    `con la casella il colore del kit entra nel disegno (verde ${quante(con, VERDE)})`,
  );
  check(
    quante(con, ROSSO) < quante(senza, ROSSO),
    `e quello del template se ne va (rosso ${quante(senza, ROSSO)} → ${quante(con, ROSSO)})`,
  );
  check(
    (con ?? "").includes("Poppins"),
    "il carattere dei titoli e' quello del kit",
  );
  // La prova che il disegno non e' stato distrutto per fare colpo: il testo
  // resta, e resta al suo posto. Una ricolorazione che perde gli oggetti
  // passerebbe i controlli sui colori e sarebbe comunque un difetto.
  check(
    (con ?? "").includes("Titolo") && JSON.parse(con ?? "{}").objects?.length === 3,
    `gli oggetti sono ancora tre e il testo c'e' (${JSON.parse(con ?? "{}").objects?.length})`,
  );

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nBrand sui template: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nBrand sui template: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
