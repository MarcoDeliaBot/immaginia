// ─────────────────────────────────────────────────────────────────────────────
// LE PROPOSTE DELL'ASSISTENTE — LA PORTA (1/8, voci 20 e 21).
//
// ── PERCHE' QUESTA PROVA ESISTE ──
// La parte pericolosa di «prepara, io confermo» non e' scrivere la proposta:
// e' la PORTA. Senza, una proposta si scrive e resta li' per sempre — la
// «funzione senza porta», il difetto che in questo progetto e' gia' costato
// tre volte. E il difetto non da' nessun errore: le righe entrano, l'assistente
// dice «fatto», e nessuno le vede mai.
//
// Le API sono mockate: qui si prova il comportamento del pannello, non il
// database. Ma si prova la cosa che conta davvero — che i pulsanti mandino la
// decisione giusta all'indirizzo giusto, e che il rifiuto del lucchetto
// («qualcun altro l'ha gia' decisa») venga raccontato come tale e non come un
// guasto: chi lo legge come un errore riprova, ed e' esattamente cio' che il
// lucchetto esiste per impedire.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const ADMIN_KEY = "imm-setup-2026";

const PROPOSTE = [
  {
    id: "p-mod",
    tipo: "moderazione",
    bersaglioId: "u-farm",
    azione: "sospendi",
    dati: { giorni: 7 },
    motivo: "like comprati",
    propostaDa: "mcp:tok-1",
    createdAt: "2026-08-01T09:00:00Z",
    nome: "Fattoria Like",
    handle: "fattoria",
  },
  {
    id: "p-avv",
    tipo: "avviso",
    bersaglioId: "u-prof",
    azione: "invia",
    dati: { oggetto: "Il tuo spazio è quasi pieno", testo: "Ciao, hai usato il 92%." },
    motivo: "spazio quasi esaurito",
    propostaDa: "mcp:tok-1",
    createdAt: "2026-08-01T09:05:00Z",
    nome: "Insegnante",
    handle: "prof",
  },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
const erroriJs = [];
page.on("pageerror", (e) => erroriJs.push(String(e).slice(0, 160)));
page.on("dialog", (d) => void d.accept());

let decise = [];
let restanti = [...PROPOSTE];
/** Il secondo tentativo sulla stessa proposta deve trovare il lucchetto. */
let simulaGiaDecisa = false;

await page.route("**/api/admin/**", async (route) => {
  const url = new URL(route.request().url());
  const chiave = route.request().headers()["x-admin-key"] ?? url.searchParams.get("key");
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (url.pathname.endsWith("/me")) return json({ role: null });
  if (chiave !== ADMIN_KEY) return json({ error: "Unauthorized" }, 401);

  const p = url.pathname;
  if (p.includes("/proposte/")) {
    const id = p.split("/").pop();
    const corpo = JSON.parse(route.request().postData() || "{}");
    if (simulaGiaDecisa) return json({ ok: false, error: "gia-decisa" }, 409);
    decise.push({ id, ...corpo });
    restanti = restanti.filter((x) => x.id !== id);
    return json({ ok: true });
  }
  if (p.endsWith("/proposte")) return json({ data: restanti });
  if (p.endsWith("/abuse")) {
    return json({
      available: true,
      entries: [],
      counts: { suspect: 0, watch: 0, reviewed: 0 },
      moderazione: {},
      rateLimit: { store: "memoria", distributed: false, note: "" },
    });
  }
  if (p.endsWith("/stats")) return json({ ok: true, users: 2, projects: 4, feedback: 0, activity: 0 });
  return json({ ok: true, data: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.fill('input[type="password"]', ADMIN_KEY);
  await page.keyboard.press("Enter");

  await apriBlocco(page, "admin-proposte", 20_000);
  check(true, "la scheda delle proposte compare nel pannello");

  const testo = await page.textContent('[data-testid="admin-proposte"]');
  check(
    testo.includes("non è stata applicata") || testo.includes("Nessuna di queste è stata applicata"),
    "dice a chiare lettere che niente è ancora successo",
  );
  check(
    testo.includes("In attesa") && testo.includes("non applicata"),
    "ogni riga porta «in attesa · non applicata»",
  );
  check(
    testo.includes("Sospendere l'account per 7 giorni"),
    "la proposta di moderazione dice cosa farebbe, e per quanto",
  );
  check(
    testo.includes("Fattoria Like") && testo.includes("@fattoria"),
    "dice A CHI, col nome: un elenco di id non si può decidere",
  );
  check(testo.includes("like comprati"), "e mostra il perché scritto dall'assistente");

  // ⚠️ Il testo dell'avviso si legge PRIMA di approvare: e' una mail a una
  // persona vera, e non si richiama.
  check(
    testo.includes("Ciao, hai usato il 92%."),
    "⚠️ il testo dell'avviso è leggibile prima di approvarlo",
  );
  check(
    testo.includes("mcp:tok-1"),
    "si vede da chi arriva la proposta, non solo cosa chiede",
  );

  // Nessun «approva tutte»: approvare in blocco è approvare senza guardare.
  check(
    !/approva tutte/i.test(testo),
    "⚠️ non esiste un «approva tutte»",
  );

  await page.click('[data-testid="proposta-scarta-p-avv"]');
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="proposta-p-avv"]'),
    { timeout: 10_000 },
  );
  check(
    decise.some((d) => d.id === "p-avv" && d.decisione === "scarta"),
    "«Scarta» manda la decisione giusta, e la riga sparisce",
  );

  await page.click('[data-testid="proposta-approva-p-mod"]');
  await page.waitForSelector('[data-testid="proposte-messaggio"]', { timeout: 10_000 });
  check(
    decise.some((d) => d.id === "p-mod" && d.decisione === "approva"),
    "«Approva ed esegui» manda la decisione giusta",
  );
  const messaggio = await page.textContent('[data-testid="proposte-messaggio"]');
  check(
    messaggio.includes("è partita"),
    "e dice che l'azione è partita, invece di un «ok» muto",
  );

  // ── IL LUCCHETTO RACCONTATO BENE ──
  simulaGiaDecisa = true;
  restanti = [PROPOSTE[0]];
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.fill('input[type="password"]', ADMIN_KEY).catch(() => {});
  await apriBlocco(page, "admin-proposte", 20_000);
  await page.click('[data-testid="proposta-approva-p-mod"]');
  await page.waitForSelector('[data-testid="proposte-messaggio"]', { timeout: 10_000 });
  const lucchetto = await page.textContent('[data-testid="proposte-messaggio"]');
  check(
    lucchetto.includes("già decisa") && lucchetto.includes("niente è stato rifatto"),
    `⚠️ «già decisa» è raccontata come tale, non come un guasto («${lucchetto.trim()}»)`,
  );

  check(erroriJs.length === 0, `nessun errore JavaScript (${erroriJs.join(" | ") || "nessuno"})`);
} finally {
  await browser.close();
}

console.log(
  `\nProposte dell'assistente: ${fallite.length === 0 ? "tutte le verifiche superate" : `${fallite.length} FALLITE`}`,
);
if (fallite.length) {
  for (const f of fallite) console.log(" ·", f);
  process.exit(1);
}
