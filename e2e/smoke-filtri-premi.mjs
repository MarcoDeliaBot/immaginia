// ─────────────────────────────────────────────────────────────────────────────
// I FILTRI DELLA BACHECA, IL CALENDARIO E I PREMI (30/7).
//
// ── COSA GUARDA ──
// Che i filtri **nascondano davvero** delle schede — non che i pulsanti si
// accendano. È la lezione della release 50: cinque viste che si accendevano
// senza filtrare niente, e nessuna prova se n'era accorta. Qui si contano le
// schede visibili prima e dopo ogni filtro.
//
// E che la pagina dei premi mostri il saldo — col numero grande che è quello
// **che resta da usare**, non quello guadagnato in tutto.
//
// ⚠️ La seconda metà del titolo di questa suite era una promessa non
// mantenuta: fino al 9/8 la pagina dei premi qui dentro non veniva aperta mai.
// Il difetto che le righe nuove sorvegliano valeva un abbonamento gratis —
// il saldo mostrato non calava dopo che i mesi erano stati incassati.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const CARTA = (id, extra) => ({
  id,
  columnId: "col-a",
  projectId: null,
  titolo: `Scheda ${id}`,
  posizione: 1024,
  copertina: null,
  descrizione: "",
  completata: false,
  scadenza: null,
  etichette: "",
  colore: null,
  assegnati: "",
  avvisatoIl: null,
  check: 0,
  fatte: 0,
  commenti: 0,
  ...extra,
});

// Domani, cosi' la prova non dipende dal giorno in cui gira.
const domani = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

const CARTE = [
  CARTA("c1", { titolo: "Locandina concerto" }),
  CARTA("c2", { titolo: "Volantino", etichette: "rosso" }),
  CARTA("c3", { titolo: "Menu", assegnati: "u2" }),
  CARTA("c4", { titolo: "Biglietti", scadenza: domani }),
  CARTA("c5", { titolo: "Manifesto", completata: true }),
];

await pg.route("**/api/auth/session**", json({
  user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
  expires: "2027-01-01T00:00:00Z",
}));
await pg.route("**/api/boards**", json({
  data: {
    id: "b1",
    nome: "Campagna estate",
    sfondo: null,
    ruolo: "proprietario",
    membri: [
      { userId: "u1", nome: "Marco", email: "marco.delia@gmail.com", ruolo: "proprietario" },
      { userId: "u2", nome: "Anna Rossi", email: "anna@esempio.it", ruolo: "editor" },
    ],
    colonne: [{ id: "col-a", nome: "Da fare", posizione: 1024 }],
    carte: CARTE,
  },
}));

const quante = () => pg.locator('[data-testid^="carta-c"]:not([data-testid*="-"])').count();
const visibili = () =>
  pg.evaluate(
    () =>
      [...document.querySelectorAll("[data-testid]")].filter((e) =>
        /^carta-c\d+$/.test(e.getAttribute("data-testid") ?? ""),
      ).length,
  );

try {
  // ═══ I FILTRI ═══════════════════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/dev/bacheca-preview?board=b1`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="board-view"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="board-filtri"]', { timeout: 10_000 });

  const tutte = await visibili();
  check(tutte === 5, `si vedono tutte le schede senza filtri (${tutte})`);
  check(
    (await pg.locator('[data-testid="filtro-nascoste"]').count()) === 0,
    "senza filtri non c'e' nessun avviso di schede nascoste",
  );

  // ── testo ──
  await pg.locator('[data-testid="filtro-testo"]').fill("volantino");
  await pg.waitForTimeout(400);
  check(
    (await visibili()) === 1,
    `IL TESTO FILTRA DAVVERO: da ${tutte} a ${await visibili()}`,
  );
  check(
    (await pg.locator('[data-testid="filtro-nascoste"]').textContent())?.includes("4"),
    "e dice quante ne sta nascondendo",
  );
  await pg.locator('[data-testid="filtro-azzera"]').click();
  await pg.waitForTimeout(300);
  check((await visibili()) === 5, "«Togli i filtri» le rimette tutte");

  // ── etichetta ──
  await pg.locator('[data-testid="filtro-etichetta-rosso"]').click();
  await pg.waitForTimeout(300);
  check((await visibili()) === 1, `l'etichetta filtra (${await visibili()})`);
  await pg.locator('[data-testid="filtro-etichetta-rosso"]').click();
  await pg.waitForTimeout(300);

  // ── persona ──
  await pg.locator('[data-testid="filtro-persona-u2"]').click();
  await pg.waitForTimeout(300);
  check((await visibili()) === 1, `«solo le sue» filtra (${await visibili()})`);
  await pg.locator('[data-testid="filtro-persona-u2"]').click();
  await pg.waitForTimeout(300);

  // ── in scadenza ──
  await pg.locator('[data-testid="filtro-scadenza"]').click();
  await pg.waitForTimeout(300);
  check((await visibili()) === 1, `«in scadenza» filtra (${await visibili()})`);
  await pg.locator('[data-testid="filtro-scadenza"]').click();
  await pg.waitForTimeout(300);

  // ── nascondi fatte ──
  await pg.locator('[data-testid="filtro-fatte"]').click();
  await pg.waitForTimeout(300);
  check((await visibili()) === 4, `«nascondi fatte» toglie la completata (${await visibili()})`);
  await pg.locator('[data-testid="filtro-azzera"]').click();
  await pg.waitForTimeout(300);
  check((await visibili()) === 5, "e si torna a vederle tutte");

  // ── il calendario ──
  check(
    (await pg.getAttribute('[data-testid="board-calendario"]', "href")) ===
      "/api/boards/b1/calendario.ics",
    "il pulsante «Calendario» punta al file .ics della bacheca",
  );

  check(errori.length === 0, `nessun errore JS sulla bacheca (${errori.length})`);

  // ═══ LA PAGINA DEI PREMI ═════════════════════════════════════════════════
  // ⚠️ Si passa da `/dev/premi-preview`: `/premi` ha `protectServer()`, e
  // fingere la sessione con `page.route` non serve a niente — il layout la
  // risolve sul server e il client non la chiede mai (misurato il 3/8).
  const PREMI = (extra) => ({
    codice: "ABCDEFG",
    invitati: 4,
    invitatiPaganti: 3,
    segnalazioniAccettate: 0,
    haUsatoUnCodice: false,
    mesiInviti: 3,
    mesiBeta: 0,
    mesiTotali: 3,
    mesiSpesi: 0,
    mesiDisponibili: 3,
    prossimo: { mancano: 2, mesi: 3 },
    ...extra,
  });

  // ── a saldo intero: il numero grande è quello, e non si parla di spesi ──
  await pg.route("**/api/premi", json({ data: PREMI() }));
  await pg.goto(`${BASE_URL}/dev/premi-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="premi-totale"]', { timeout: 30_000 });
  check(
    (await pg.locator('[data-testid="premi-totale"]').innerText()).trim() === "3",
    "a saldo intero il numero grande è 3",
  );
  check(
    (await pg.locator('[data-testid="premi-spesi"]').count()) === 0,
    "e non compare nessuna riga «già usati» quando non se n'è speso nessuno",
  );

  // ── ⚠️ IL CUORE: due mesi già incassati, e ne restano uno ──
  // Prima del 9/8 qui si leggeva ancora «3» — cioè la pagina prometteva mesi
  // che alla cassa non sarebbero arrivati, e chi non li vedeva applicati
  // pensava che glieli avessimo tolti.
  await pg.route("**/api/premi", json({
    data: PREMI({ mesiSpesi: 2, mesiDisponibili: 1 }),
  }));
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="premi-spesi"]', { timeout: 30_000 });
  const grande = (await pg.locator('[data-testid="premi-totale"]').innerText()).trim();
  check(grande === "1", `il numero grande è quello che RESTA, non il maturato (${grande})`);
  const spesi = await pg.locator('[data-testid="premi-spesi"]').innerText();
  check(
    /3 guadagnati in tutto/.test(spesi) && /2 gi./.test(spesi),
    `e sotto resta scritta la storia: «${spesi.replace(/\s+/g, " ").trim()}»`,
  );

  // ── le due promesse morte, misurate su quello che si LEGGE ──
  // «1 € il primo mese» era stato tolto dal listino l'8/8 e la pagina lo
  // prometteva ancora; «mesi l'anno» raddoppiava un tetto che è sul totale di
  // sempre. Si guarda il testo reso, non il sorgente: è l'unico posto dove la
  // differenza si vede.
  const testo = (await pg.locator('[data-testid="premi"]').innerText()).replace(/\s+/g, " ");
  check(!/1 . il primo mese/.test(testo), "nessuna promessa del primo mese a 1 €");
  check(!/mesi l.anno/.test(testo), "il tetto non è più dichiarato annuale");
  check(/12 mesi in tutto/.test(testo), "e si dice che sono 12 in tutto");

  // ── ⚠️ IL CRITERIO E' QUELLO DEL CONTRATTO (9/8) ──────────────────────────
  // La pagina diceva «ha prodotto una correzione o e' entrata nella roadmap»:
  // due cose che decidiamo noi, dopo. I Termini (sez. 23) dichiarano tre
  // condizioni verificabili — ed e' il documento che il cliente accetta.
  const condizioni = (await pg.locator('[data-testid="premi-condizioni"]').innerText())
    .replace(/\s+/g, " ");
  check(
    (condizioni.match(/—/g) ?? []).length === 3,
    `le tre condizioni sono elencate una per una (${(condizioni.match(/—/g) ?? []).length})`,
  );
  check(
    !/entrata nella roadmap/i.test(condizioni),
    "e il criterio vecchio, quello che decidevamo noi, non c'e' piu'",
  );

  // ── ⚠️ E OGNUNO VEDE L'ESITO DELLE SUE (9/8) ─────────────────────────────
  // E' la promessa dei Termini messa in pratica: «se non accogliamo una
  // segnalazione ti diciamo quale delle tre condizioni manca». Prima c'era solo
  // un numero, e chi ne aveva mandate cinque non sapeva quali due contassero.
  await pg.route("**/api/premi/segnalazioni", json({
    data: [
      { id: "f1", estratto: "Il pulsante Salva non fa niente", quando: "2026-08-01",
        esito: "accolta", condizioneMancante: null },
      { id: "f2", estratto: "Vorrei un tema scuro", quando: "2026-08-02",
        esito: "non-accolta", condizioneMancante: "pubblicata" },
      { id: "f3", estratto: "Su telefono il testo esce", quando: "2026-08-03",
        esito: "in-attesa", condizioneMancante: null },
    ],
  }));
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="premi-mie-segnalazioni"]', { timeout: 30_000 });
  const righe = pg.locator('[data-testid="premi-mia-segnalazione"]');
  check((await righe.count()) === 3, `si vedono tutte e tre le segnalazioni (${await righe.count()})`);
  const rifiutata = (await righe.nth(1).innerText()).replace(/\s+/g, " ");
  check(
    /Non accolta/.test(rifiutata) && /non abbiamo ancora pubblicato/.test(rifiutata),
    `il rifiuto dice QUALE condizione manca: «${rifiutata.slice(-70)}»`,
  );
  check(
    (await righe.nth(0).getAttribute("data-esito")) === "accolta" &&
      (await righe.nth(2).getAttribute("data-esito")) === "in-attesa",
    "e «in attesa» è distinto da «non accolta», che prima era lo stesso valore",
  );

  check(errori.length === 0, `nessun errore JS sui premi (${errori.length})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nFiltri e premi: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nFiltri e premi: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
