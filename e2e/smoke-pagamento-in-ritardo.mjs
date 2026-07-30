// ─────────────────────────────────────────────────────────────────────────────
// IL PAGAMENTO NON RIUSCITO SI VEDE, E SOLO QUANDO SERVE (30/7).
//
// ── PERCHE' QUESTA PROVA ──
// Marco ha scelto «tre giorni di tolleranza e blocco morbido». La tolleranza
// pero' vale solo se la persona SA di averla: una mail si perde, e chi sta
// lavorando nell'app non la legge. Quindi c'e' un avviso in cima alla
// Dashboard, e qui si verifica che compaia — e, altrettanto importante, che
// NON compaia a chi ha pagato.
//
// Un avviso che compare sempre e' peggio di un avviso che manca: si impara a
// saltarlo con gli occhi, e il giorno che conta non lo legge nessuno.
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

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

/** Apre la Dashboard con un certo stato di abbonamento e dice cosa si vede. */
const conAbbonamento = async (abbonamento) => {
  const pg = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 120)));

  await pg.route("**/api/auth/session**", json({
    user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
    expires: "2027-01-01T00:00:00Z",
  }));
  // ── SI FINGE SOLO QUELLO CHE SERVE ──
  // La prima versione rispondeva `{data: []}` a TUTTE le chiamate, e il pannello
  // Quest — che si aspetta un oggetto, non un elenco — mandava la Dashboard nel
  // riquadro d'errore. La prova diceva comunque «chi ha pagato non vede
  // l'avviso»: vero, perche' non si vedeva niente. Un finto troppo largo rompe
  // quello che non stai provando, e ti fa passare l'esame per sbaglio.
  await pg.route("**/api/subscriptions/current**", (r) => json({ data: abbonamento })(r));

  await pg.goto(`${BASE_URL}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="projects-view"]', { timeout: 30_000 });
  await pg.waitForTimeout(900);

  // ── LA PAGINA DEV ESSERE VIVA, NON SOLO ESISTERE ──
  // La prima versione di questa prova ha dato DUE VERDI su una pagina finita
  // nel riquadro d'errore: «non si vede l'avviso» e' vero anche quando non si
  // vede niente. Un componente client che importava lo schema del database
  // faceva esplodere tutto, e la prova diceva OK. Adesso si conta: una
  // Dashboard viva ha decine di appigli, una rotta ne ha quattro.
  const appigli = await pg.evaluate(() => document.querySelectorAll("[data-testid]").length);
  const rotta = await pg.$('[data-testid="app-error-boundary"]');

  const avviso = await pg.$('[data-testid="late-payment-banner"]');
  const testo = avviso ? (await avviso.textContent()) ?? "" : "";
  const dove = avviso
    ? await pg.getAttribute('[data-testid="late-payment-action"]', "href")
    : null;
  await pg.close();
  return { visibile: Boolean(avviso), testo, dove, errori, appigli, rotta: Boolean(rotta) };
};

try {
  // ── CHI HA PAGATO NON DEVE VEDERE NIENTE ──
  const attivo = await conAbbonamento({
    active: true, stato: "attivo", puoAprire: true, puoCreare: true,
  });
  check(
    !attivo.rotta && attivo.appigli > 20,
    `la Dashboard e' viva, non nel riquadro d'errore (${attivo.appigli} appigli)`,
  );
  check(!attivo.visibile, "chi ha pagato non vede nessun avviso");
  check(attivo.errori.length === 0, `e nessun errore JS (${attivo.errori.length})`);

  // ── CHI E' SCADUTO DA TEMPO NEMMENO ──
  // Non e' una svista: a chi e' fuori da settimane questo avviso direbbe una
  // cosa falsa («ti restano tre giorni»). Per lui c'e' il paywall, che e' un
  // altro discorso.
  const scaduto = await conAbbonamento({
    active: false, stato: "scaduto", puoAprire: false, puoCreare: false,
  });
  check(!scaduto.visibile, "chi e' scaduto da tempo non vede l'avviso della tolleranza");

  // ── CHI E' IN RITARDO SI', E DEVE CAPIRE COSA GLI RESTA ──
  const ritardo = await conAbbonamento({
    active: false, stato: "in-ritardo", puoAprire: true, puoCreare: false,
  });
  check(
    !ritardo.rotta && ritardo.appigli > 20,
    `anche qui la Dashboard e' viva (${ritardo.appigli} appigli)`,
  );
  check(ritardo.visibile, "chi ha il pagamento in ritardo vede l'avviso");
  check(
    /3/.test(ritardo.testo),
    `e l'avviso dice quanti giorni restano (${ritardo.testo.slice(0, 60).trim()}…)`,
  );
  check(
    /aperti|scaric|open|download/i.test(ritardo.testo),
    "e dice cosa CONTINUA a funzionare, non solo cosa si spegne",
  );
  check(
    ritardo.dove === "/account",
    `e il pulsante porta dove si cambia la carta, non ai prezzi (${ritardo.dove})`,
  );
  check(ritardo.errori.length === 0, `nessun errore JS (${ritardo.errori.length})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nPagamento in ritardo: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nPagamento in ritardo: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
