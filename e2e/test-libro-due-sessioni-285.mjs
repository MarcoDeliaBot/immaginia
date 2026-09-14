import { chromium } from "playwright";

import { BASE_URL, launchOptions, scattoDiagnostico } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 285 (voce 151/316) — IL LIBRO COLLABORATIVO AGGANCIATO, A DUE SESSIONI.
//
// Due contesti sulla STESSA rotta (/demo), entrambi aprono Condividi →
// «Il libro collaborativo» e parlano col CONTRATTO della rotta vera
// (/api/libro-collaborativo), impersonato qui come il servitore finto del
// collab 134: registro delle operazioni senza doppioni (per id), il campo
// della pagina vince per clock maggiore (pareggio → autore con
// localeCompare), la forma della risposta è quella di leggiLibro.
//
//   · la nota EFFIMERA della tappa A è visibile su ENTRAMBI i pannelli;
//   · A scrive il titolo, B lo legge entro il passo del sondaggio;
//   · B scrive il testo, A lo legge: convergono allo stesso stato;
//   · chi arriva in ritardo (B) riceve il libro GIÀ seminato, non a metà;
//   · l'Annulla di A riporta il valore di prima su ENTRAMBI (un passo).
//
// Veri: i CLIENT (navbar, pannello, sondaggio, identità di sessione letta
// da useSession — impersone qui con due utenti). Finto: la sessione e la
// rotta, come dal rito delle prove a due sessioni.
// Il passo del sondaggio è 400 ms col gancio __SONDAGGIO_MS__ (in
// produzione resta 2500 ms, dichiarato nel pannello).
// ─────────────────────────────────────────────────────────────────────────────

const PASSO_MS = 400;

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ── il servitore finto: il contratto della rotta vera, in un registro ────────
const registro = []; // operazioni del libro, senza doppioni (per id)
const semina = (autore, campo, valore, clock = 1) => {
  registro.push({ id: `seme-${autore}-${campo}`, autore, clock, pagina: "pagina-1", campo, valore });
};
semina("carla", "titolo", "Vecchio titolo", 1);

const vince = (a, b) => {
  if (!a) return b;
  if (!b) return a;
  if (a.clock !== b.clock) return a.clock > b.clock ? a : b;
  return a.autore.localeCompare(b.autore) <= 0 ? a : b;
};
const statoFuso = (libro) => {
  const pagine = {};
  for (const op of registro) {
    const pag = (pagine[op.pagina] ??= {});
    const attuale = pag[op.campo];
    pag[op.campo] = vince(attuale, op) === op ? { valore: op.valore, autore: op.autore, clock: op.clock } : attuale;
  }
  return { libro, operazioni: registro.map(({ id, autore, clock, pagina, campo, valore }) => ({ id, autore, clock, pagina, campo, valore })), pagine };
};

const gestoreLibro = async (route) => {
  const req = route.request();
  const libro = decodeURIComponent(req.url().split("/api/libro-collaborativo/")[1]?.split("/")[0] ?? "demo");
  if (req.method() === "POST") {
    let corpo = {};
    try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
    for (const op of corpo.operazioni ?? []) {
      if (registro.some((r) => r.id === op.id)) continue; // ON CONFLICT DO NOTHING
      registro.push(op);
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(statoFuso(libro)) });
  }
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(statoFuso(libro)) });
};

const browser = await chromium.launch(launchOptions);

const sessione = async (utente) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // l'identità passa dal gancio dichiarato __LIBRO_AUTORE__ (stesso cancello
  // di __SONDAGGIO_MS__ e __ed): la sessione vera arriva dal SERVER come prop
  // del provider, non da un fetch — un mock su /api/auth/session non viene
  // mai chiamato, e impersonarla lì è una prova che non prova niente.
  await context.route("**/api/libro-collaborativo/**", gestoreLibro);
  const pg = await context.newPage();
  await pg.addInitScript((passo) => { window.__SONDAGGIO_MS__ = passo; }, PASSO_MS);
  await pg.addInitScript((firma) => { window.__LIBRO_AUTORE__ = firma; }, utente);
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
  // apre Condividi → Il libro collaborativo
  await pg.locator('[data-testid="navbar-share"]').click();
  await pg.waitForTimeout(300);
  await pg.locator('[data-testid="navbar-libro-collaborativo"]').click();
  await pg.waitForSelector('[data-testid="pannello-libro-collaborativo"]', { timeout: 20_000 });
  await pg.waitForFunction(() => {
    const titolo = document.querySelector('[data-testid="libro-titolo"]');
    return Boolean(titolo && titolo.value !== "");
  }, undefined, { timeout: 15_000 });
  return { context, pg };
};

const anna = await sessione({ id: "anna", nome: "Anna", email: "anna@prova.it" });
const bruno = await sessione({ id: "bruno", nome: "Bruno", email: "bruno@prova.it" });

// ── la nota è visibile su entrambi: 391 ha girato il segno — non più
// «provvisorio», ma «salvato»: le modifiche sopravvivono alla sessione ──
const nota = async (pg) =>
  pg.locator('[data-testid="libro-nota"]').isVisible() &&
  (await pg.locator('[data-testid="libro-nota"]').innerText()).length > 20;
check(await nota(anna.pg), "la nota di persistenza è visibile sul pannello di Anna");
check(await nota(bruno.pg), "la nota di persistenza è visibile sul pannello di Bruno");

// chi arriva in ritardo vede il libro seminato, non a metà
const titoloRitardo = await bruno.pg.locator('[data-testid="libro-titolo"]').inputValue();
check(titoloRitardo === "Vecchio titolo", `Bruno arriva e riceve lo stato corrente («${titoloRitardo}»)`);

// lo stesso libro per entrambe le sessioni (il progetto È il libro)
const intestazione = (pg) => pg.locator('[data-testid="pannello-libro-collaborativo"] p').first().innerText();
const hA = await intestazione(anna.pg);
const hB = await intestazione(bruno.pg);
check(hA === hB, `stesso libroId e ruolo per entrambe («${hA}»)`);

// ── A scrive il titolo: B lo legge entro il passo del sondaggio ──
await anna.pg.locator('[data-testid="libro-titolo"]').fill("Capitolo primo");
await anna.pg.locator('[data-testid="libro-titolo"]').press("Tab");
await bruno.pg.waitForFunction(() => {
  const t = document.querySelector('[data-testid="libro-titolo"]');
  return t && t.value === "Capitolo primo";
}, undefined, { timeout: 10_000 });
check(true, "il titolo di Anna arriva a Bruno entro il passo del sondaggio");

// ── B scrive il testo: A lo legge ──
await bruno.pg.locator('[data-testid="libro-testo"]').fill("C'era una volta");
await bruno.pg.locator('[data-testid="libro-testo"]').press("Tab");
await anna.pg.waitForFunction(() => {
  const t = document.querySelector('[data-testid="libro-testo"]');
  return t && t.value === "C'era una volta";
}, undefined, { timeout: 10_000 });
check(true, "il testo di Bruno arriva ad Anna: le due sessioni convergono");

// lo stesso stato fuso su entrambi: il testo dei due pannelli coincide
// (intestazione, conteggio operazioni, nota) e il registro ha le 3 voci
// (il seme di Carla + il titolo di Anna + il testo di Bruno)
const testoPannello = async (pg) =>
  (await pg.locator('[data-testid="pannello-libro-collaborativo"]').innerText()).replace(/\s+/g, " ").trim();
const testoA = await testoPannello(anna.pg);
const testoB = await testoPannello(bruno.pg);
check(testoA === testoB, "i due pannelli mostrano lo stesso libro fuso (testo identico)");
check(registro.length === 3, `il registro della rotta ha le 3 operazioni (${registro.length})`);

await scattoDiagnostico(anna.pg, { path: "/home/immaginia/prove/285/libro-anna-1440.png" });
await scattoDiagnostico(bruno.pg, { path: "/home/immaginia/prove/285/libro-bruno-1440.png" });

// ── l'Annulla di A: UN passo, il valore di prima torna su ENTRAMBI ──
await anna.pg.locator('[data-testid="libro-annulla"]').click();
const tornatoA = await anna.pg.waitForFunction(() => {
  const t = document.querySelector('[data-testid="libro-titolo"]');
  return t && t.value === "Vecchio titolo";
}, undefined, { timeout: 10_000 }).then(() => true).catch(() => false);
check(tornatoA, "l'Annulla riporta il titolo di prima sul pannello di Anna");
const tornatoB = await bruno.pg.waitForFunction(() => {
  const t = document.querySelector('[data-testid="libro-titolo"]');
  return t && t.value === "Vecchio titolo";
}, undefined, { timeout: 10_000 }).then(() => true).catch(() => false);
check(tornatoB, "e Bruno legge il titolo di prima: l'annullamento converge");

// UN passo solo: dopo l'uso il bottone sparisce
await anna.pg.waitForTimeout(600);
const annullaPresente = await anna.pg.locator('[data-testid="libro-annulla"]').count();
check(annullaPresente === 0, "dopo l'uso il passo di Annulla è speso (non è uno stack)");

await browser.close();
console.log(`E2E 285: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
