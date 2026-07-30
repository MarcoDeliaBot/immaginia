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
let colonnaMossa = null;
let colonnaRinominata = null;
let cartaCreata = null;
let invitato = null;
// Lo dice il SERVER, come nella vita vera: la prova lo cambia e ricarica.
let collabora = false;

await pg.route("**/api/auth/session**", json({
  user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
  expires: "2027-01-01T00:00:00Z",
}));
// I progetti fra cui scegliere: e' l'elenco che il selettore mostra.
await pg.route("**/api/projects?**", json({
  data: [
    { id: "p1", name: "Locandina concerto", width: 900, height: 1200 },
    { id: "p7", name: "Menu del ristorante", width: 794, height: 1123 },
  ],
  nextPage: null,
}));
await pg.route("**/api/boards**", (r) => {
  const url = r.request().url();
  const metodo = r.request().method();
  if (metodo === "POST" && url.includes("/carte")) {
    cartaCreata = r.request().postDataJSON() ?? null;
    return json({ ok: true, id: "c-nuova" })(r);
  }
  if (metodo === "PATCH" && url.includes("/colonne/")) {
    const corpo = r.request().postDataJSON() ?? {};
    const quale = url.split("/colonne/")[1];
    if (corpo.nome !== undefined) colonnaRinominata = { quale, nome: corpo.nome };
    if (corpo.posizione !== undefined) colonnaMossa = { quale, posizione: corpo.posizione };
    return json({ ok: true })(r);
  }
  if (metodo === "PATCH" && url.includes("/carte/")) {
    const corpo = r.request().postDataJSON() ?? {};
    spostamento = { carta: url.split("/carte/")[1], ...corpo };
    return json({ ok: true })(r);
  }
  if (metodo === "POST" && url.includes("/membri")) {
    invitato = r.request().postDataJSON() ?? null;
    return json({ ok: true })(r);
  }
  if (url.includes("/api/boards/b1")) {
    return json({
      data: {
        id: "b1", nome: "Campagna di settembre", colonne: COLONNE, carte: CARTE,
        ruolo: "proprietario",
        membri: [
          { userId: "u1", nome: "Marco", email: "marco@x.it", handle: "marco", ruolo: "proprietario" },
          { userId: "u9", nome: "Anna", email: "anna@x.it", handle: "anna", ruolo: "lettore" },
        ],
      },
    })(r);
  }
  if (metodo === "POST") return json({ ok: true, id: "b-nuova" })(r);
  return json({
    data: [{ id: "b1", nome: "Campagna di settembre", carte: 2 }],
    collabora,
  })(r);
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

  // ── SI MOSTRA SOLO A CHI LAVORA CON QUALCUNO (31/7) ──
  // A chi lavora da solo il riquadro non serve: spostarlo in fondo non era
  // bastato, perche' il problema non era la posizione.
  check(
    (await pg.locator('[data-testid="board-revisione"]').count()) === 0,
    "chi lavora da solo non vede il flusso di revisione",
  );

  // ── MA RICOMPARE QUANDO SERVE, E STA SOTTO LE TUE ──
  // Nascondere non e' cancellare: il giorno in cui inviti qualcuno la funzione
  // deve tornare da sola, o si e' persa per sempre.
  collabora = true;
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="boards-list"]', { timeout: 30_000 });
  await pg.waitForTimeout(500);
  const posizioni = await pg.evaluate(() => {
    const rev = document.querySelector('[data-testid="board-revisione"]');
    const mie = [...document.querySelectorAll('a[href^="/board/"]')].filter(
      (a) => a.getAttribute("href") !== "/board/revisione",
    );
    return {
      rev: rev ? rev.getBoundingClientRect().top : -1,
      prima: mie.length ? mie[0].getBoundingClientRect().top : -1,
    };
  });
  check(posizioni.rev > 0, "chi lavora con qualcuno lo rivede");
  check(
    posizioni.prima > 0 && posizioni.rev > posizioni.prima,
    `e le TUE bacheche restano sopra (${Math.round(posizioni.prima)}px contro ${Math.round(posizioni.rev)}px)`,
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

  // ══ PUNTO 1 — SI AGGIUNGE UN PROGETTO, NON SOLO UN APPUNTO ════════════════
  await pg.click('[data-testid="carta-da-progetto-col-a"]');
  await pg.waitForSelector('[data-testid="picker-progetti"]', { timeout: 10_000 });
  check(true, "dalla colonna si apre l'elenco dei progetti");

  // Quello gia' nella bacheca non si puo' riaggiungere: un duplicato non da'
  // errore, da' due schede identiche — cioe' qualcosa che sembra un difetto.
  const gia = await pg.getAttribute('[data-testid="picker-progetto-p1"]', "disabled");
  check(gia !== null, "il progetto gia' presente e' spento, non si aggiunge due volte");

  // E la ricerca serve: con cinquanta progetti scorrere non e' un'opzione.
  await pg.fill('[data-testid="picker-cerca"]', "menu");
  await pg.waitForTimeout(250);
  const rimasti = await pg.evaluate(
    () => document.querySelectorAll('[data-testid^="picker-progetto-"]').length,
  );
  check(rimasti === 1, `cercando si restringe l'elenco (${rimasti} su 2)`);

  await pg.click('[data-testid="picker-progetto-p7"]');
  await pg.waitForTimeout(700);
  check(
    cartaCreata?.projectId === "p7" && cartaCreata?.columnId === "col-a",
    `e sceglierlo crea la scheda con dentro il PROGETTO (${cartaCreata?.projectId})`,
  );
  check(
    Number.isFinite(cartaCreata?.posizione),
    `con una posizione calcolata (${cartaCreata?.posizione})`,
  );

  // ══ PUNTO 2 — LA COLONNA SI RINOMINA DAL TITOLO ═══════════════════════════
  await pg.click('[data-testid="colonna-rinomina-col-a"]');
  await pg.waitForSelector('[data-testid="colonna-nome-col-a"]', { timeout: 10_000 });
  await pg.fill('[data-testid="colonna-nome-col-a"]', "Da rivedere");
  await pg.press('[data-testid="colonna-nome-col-a"]', "Enter");
  await pg.waitForTimeout(600);
  check(
    colonnaRinominata?.quale === "col-a" && colonnaRinominata?.nome === "Da rivedere",
    `la colonna si rinomina dal titolo (${colonnaRinominata?.nome})`,
  );
  // E il nome nuovo si vede SUBITO, senza ricaricare: e' la differenza fra
  // «salvato» e «salvato e me ne accorgo».
  const titoloOra = await pg.textContent('[data-testid="colonna-rinomina-col-a"]');
  check(
    (titoloOra ?? "").includes("Da rivedere"),
    `e il nome nuovo si vede subito (${(titoloOra ?? "").trim()})`,
  );

  // ══ PUNTO 2 — LA COLONNA SI PRENDE PER LA MANIGLIA ════════════════════════
  const maniglia = await pg.evaluate(
    () => document.querySelector('[data-testid="colonna-maniglia-col-a"]')?.getAttribute("draggable"),
  );
  check(maniglia === "true", `la colonna e' agganciata al trascinamento (${maniglia})`);
  // La maniglia e' separata dal titolo apposta: se fosse trascinabile tutta
  // l'intestazione, ogni clic per rinominare rischierebbe di diventare un
  // trascinamento.
  const titoloTrascinabile = await pg.evaluate(
    () => document.querySelector('[data-testid="colonna-rinomina-col-a"]')?.getAttribute("draggable"),
  );
  check(
    titoloTrascinabile !== "true",
    "e il titolo NO: due gesti diversi non stanno sullo stesso pixel",
  );

  // ══ LA CONDIVISIONE (30/7) ════════════════════════════════════════════════
  await pg.click('[data-testid="board-condividi"]');
  await pg.waitForSelector('[data-testid="board-condivisione"]', { timeout: 10_000 });
  check(
    Boolean(await pg.$('[data-testid="membro-u9"]')),
    "il pannello mostra chi ha accesso alla bacheca",
  );
  // Il ruolo si scrive a parole: «lettore» non dice niente a chi lo legge.
  const ruoloAnna = await pg.textContent('[data-testid="membro-u9"]');
  check(
    /guardare/i.test(ruoloAnna ?? ""),
    `e dice cosa puo' fare, non il nome interno del ruolo (${(ruoloAnna ?? "").replace(/\s+/g, " ").trim()})`,
  );

  await pg.fill('[data-testid="condividi-email"]', "nuovo@esempio.it");
  await pg.selectOption('[data-testid="condividi-ruolo"]', "lettore");
  await pg.click('[data-testid="condividi-aggiungi"]');
  await pg.waitForTimeout(700);
  check(
    invitato?.email === "nuovo@esempio.it" && invitato?.ruolo === "lettore",
    `si aggiunge una persona col ruolo scelto (${invitato?.email} / ${invitato?.ruolo})`,
  );

  // E si dice che NON si lavora contemporaneamente: una condivisione che
  // sembra Google Docs e non lo e' fa perdere lavoro alla seconda persona.
  const avviso = await pg.textContent('[data-testid="board-condivisione"]');
  check(
    /contemporaneamente/i.test(avviso ?? ""),
    "e il pannello avverte che non si lavora contemporaneamente",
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
