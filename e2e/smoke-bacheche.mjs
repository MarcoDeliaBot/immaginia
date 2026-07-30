// ─────────────────────────────────────────────────────────────────────────────
// LE BACHECHE CHE CREI TU (30/7).
//
// ── COSA GUARDA QUESTA PROVA, E PERCHE' ──
// La Bacheca vecchia aveva in testa un commento che diceva «il drag c'e'», e il
// drag NON C'ERA: zero gestori, zero libreria, solo pulsanti. Nessuna prova se
// n'era accorta perche' nessuna guardava.
//
// Quindi qui non si controlla che i pulsanti esistano: si controlla l'EFFETTO.
// Una scheda spostata deve cambiare colonna nello schermo E far partire la
// richiesta col nuovo posto; i contatori delle due colonne devono muoversi in
// direzioni opposte. Se lo spostamento non facesse niente, i due contatori
// resterebbero uguali e questa prova sarebbe rossa.
//
// ── E IL FLUSSO DI REVISIONE NON DEVE ESSERE SPARITO ──
// `/board` non e' piu' le quattro colonne fisse. Quella vista e' l'unico posto
// dove si cambia lo stato di un progetto: se sparisse, avremmo scambiato una
// funzione con un'altra invece di aggiungerne una.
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
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

// ── La bacheca finta, tenuta qui: e' lo «stato del server» per questa prova ──
const COLONNE = [
  { id: "col-a", nome: "Da fare", posizione: 1024 },
  { id: "col-b", nome: "In corso", posizione: 2048 },
];
const CARTE = [
  { id: "c1", columnId: "col-a", projectId: "p1", titolo: "Locandina concerto",
    posizione: 1024, copertina: null },
  { id: "c2", columnId: "col-a", projectId: null, titolo: "Chiedere il logo al cliente",
    posizione: 2048, copertina: null },
];

let spostamento = null;

await pg.route("**/api/auth/session**", json({
  user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
  expires: "2027-01-01T00:00:00Z",
}));
await pg.route("**/api/boards**", (r) => {
  const url = r.request().url();
  const metodo = r.request().method();
  if (metodo === "PATCH" && url.includes("/carte/")) {
    const corpo = r.request().postDataJSON() ?? {};
    spostamento = { carta: url.split("/carte/")[1], ...corpo };
    return json({ ok: true })(r);
  }
  if (url.includes("/api/boards/b1")) {
    return json({ data: { id: "b1", nome: "Campagna di settembre", colonne: COLONNE, carte: CARTE } })(r);
  }
  if (metodo === "POST") return json({ ok: true, id: "b-nuova" })(r);
  return json({ data: [{ id: "b1", nome: "Campagna di settembre", carte: 2 }] })(r);
});

/** Quante schede si vedono in una colonna, contate nel DOM. */
const conta = (colonna) =>
  pg.evaluate(
    (c) => document.querySelectorAll(`[data-testid^="carta-"][data-colonna="${c}"]`).length,
    colonna,
  );

try {
  // ══ L'ELENCO ══════════════════════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/dev/bacheca-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="boards-list"]', { timeout: 30_000 });
  check(true, "/board mostra l'elenco delle bacheche, non piu' quattro colonne fisse");

  const revisione = await pg.getAttribute('[data-testid="board-revisione"]', "href");
  check(
    revisione === "/board/revisione",
    `il flusso di revisione non e' sparito: e' la prima voce (${revisione})`,
  );
  check(
    Boolean(await pg.$('[data-testid="board-riga-b1"]')),
    "e sotto ci sono le bacheche mie",
  );

  // ══ SI PUO' CREARE ════════════════════════════════════════════════════════
  let creata = null;
  pg.on("request", (r) => {
    if (r.url().endsWith("/api/boards") && r.method() === "POST") {
      creata = r.postDataJSON()?.nome ?? null;
    }
  });
  await pg.fill('[data-testid="board-nuovo-nome"]', "Volantini del negozio");
  await pg.click('[data-testid="board-crea"]');
  await pg.waitForTimeout(700);
  check(creata === "Volantini del negozio", `si crea una bacheca col suo nome (${creata})`);

  // ══ LA BACHECA VERA ═══════════════════════════════════════════════════════
  await pg.goto(`${BASE_URL}/dev/bacheca-preview?board=b1`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="board-view"]', { timeout: 30_000 });

  const primaA = await conta("col-a");
  const primaB = await conta("col-b");
  check(primaA === 2 && primaB === 0, `si parte con 2 schede in «Da fare» e 0 in «In corso» (${primaA}/${primaB})`);
  check(
    (await pg.textContent('[data-testid="colonna-col-a-conta"]')) === "2",
    "e il contatore della colonna dice la stessa cosa",
  );

  // ══ IL CONTROLLO CHE LA BACHECA VECCHIA AVEVA MANCATO ═════════════════════
  // Non «il pulsante c'e'»: «la scheda si sposta DAVVERO».
  await pg.click('[data-testid="carta-c1-verso-col-b"]');
  await pg.waitForTimeout(600);

  const dopoA = await conta("col-a");
  const dopoB = await conta("col-b");
  check(dopoA === 1 && dopoB === 1, `spostando, i contatori si muovono davvero (${primaA}→${dopoA} e ${primaB}→${dopoB})`);
  check(
    (await pg.textContent('[data-testid="colonna-col-b-conta"]')) === "1",
    "e il numero in cima alla colonna lo segue",
  );
  check(
    spostamento?.carta === "c1" && spostamento?.columnId === "col-b",
    `e parte la richiesta con la scheda e la colonna giuste (${spostamento?.carta} → ${spostamento?.columnId})`,
  );
  check(
    Number.isFinite(spostamento?.posizione),
    `con una posizione calcolata, non inventata (${spostamento?.posizione})`,
  );

  // ══ IL TRASCINAMENTO ESISTE DAVVERO, STAVOLTA ═════════════════════════════
  // Non si simula il gesto — coi finti e' fragile — ma si verifica che la
  // libreria abbia agganciato gli elementi: `draggable` mette `draggable="true"`
  // sul nodo, e senza di lei non ci sarebbe.
  const agganciate = await pg.evaluate(
    () => document.querySelectorAll('[data-testid^="carta-"][draggable="true"]').length,
  );
  check(agganciate >= 2, `le schede sono agganciate al trascinamento (${agganciate})`);

  // ══ SI AGGIUNGE UNA COLONNA E UNA SCHEDA ══════════════════════════════════
  check(
    Boolean(await pg.$('[data-testid="colonna-aggiungi"]')),
    "si possono aggiungere colonne",
  );
  check(
    Boolean(await pg.$('[data-testid="carta-nuova-col-a"]')),
    "e schede, con un nome scritto da te",
  );

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nBacheche: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nBacheche: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
