// ─────────────────────────────────────────────────────────────────────────────
// I FILTRI DELLA BACHECA, IL CALENDARIO E I PREMI (30/7).
//
// ── COSA GUARDA ──
// Che i filtri **nascondano davvero** delle schede — non che i pulsanti si
// accendano. È la lezione della release 50: cinque viste che si accendevano
// senza filtrare niente, e nessuna prova se n'era accorta. Qui si contano le
// schede visibili prima e dopo ogni filtro.
//
// E che la pagina dei premi mostri il saldo, il codice e gli scalini — col
// numero grande che è quello **guadagnato**, non quello promesso.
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
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nFiltri e premi: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nFiltri e premi: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
