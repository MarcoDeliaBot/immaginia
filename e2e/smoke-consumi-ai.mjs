// ─────────────────────────────────────────────────────────────────────────────
// I CONSUMI DELL'AI E L'INTERRUTTORE, NEL PANNELLO (blocco L9, 9/8)
//
// ── PERCHÉ ESISTE ──
// «Quanto stiamo spendendo» era una domanda **senza risposta**: il consumo si
// conta dall'8/8 (voce 88) e non lo guardava nessuno. Un numero che nessuno
// vede è un numero che si scopre dalla fattura.
//
// Le regole pure hanno le loro unitarie (`tests/interruttore-ai.test.ts`).
// Quello che solo un browser può dire è che **l'interruttore giri davvero** e
// che il pannello racconti lo stato giusto: una leva che sembra funzionare e
// non manda niente al server è peggio di una leva che non c'è.
//
// ⚠️ **E si guarda cosa VIENE MANDATO**, non solo cosa compare. La prima
// versione di una prova così si accontenta di vedere il bottone cambiare
// etichetta — che è lo stato di React, non il fatto che il server l'abbia
// saputo. Qui la richiesta si intercetta e si legge il corpo.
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
const pg = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

await pg.route("**/api/auth/session**", json({
  user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
  expires: "2027-01-01T00:00:00Z",
}));
await pg.route("**/api/subscriptions/**", json({ data: null }));

// Lo stato finto del server, che la POST cambia: così la prova segue lo stesso
// giro di una persona vera — leggo, giro la leva, rileggo.
let spenta = false;
/** I corpi delle POST arrivate: è questo che dimostra che la leva parla. */
const inviati = [];

await pg.route("**/api/admin/**", (r) => {
  const url = r.request().url();
  const post = r.request().method() === "POST";
  if (url.includes("/api/admin/whoami"))
    return json({ ok: true, loggedIn: true, email: "marco.delia@gmail.com", role: "superuser", hasValidKey: false })(r);
  if (url.includes("/api/admin/me"))
    return json({ ok: true, role: "superuser", email: "marco.delia@gmail.com" })(r);
  if (url.includes("/api/admin/consumi-ai")) {
    if (post) {
      const corpo = JSON.parse(r.request().postData() || "{}");
      inviati.push(corpo);
      if (corpo.spenta !== undefined) spenta = corpo.spenta;
      return json({ ok: true })(r);
    }
    return json({
      ok: true,
      stato: spenta ? { acceso: false, motivo: "spenta-a-mano" } : { acceso: true },
      config: { spenta, tetto: "1000", leggibile: true },
      globale: 850,
      perOperazione: [
        { operazione: "generate-image", totale: 700 },
        { operazione: "remove-bg", totale: 150 },
      ],
      persone: [{ userId: "utente-molto-attivo", totale: 640 }],
    })(r);
  }
  return json({})(r);
});

await pg.goto(`${BASE_URL}/admin?area=sistema`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
// ⚠️ IL BLOCCO NASCE CHIUSO, E VA APERTO — non e' un dettaglio della prova,
// e' come lo vede Marco. `AdminBlocco` e' un `<details>` e la scelta «aperto o
// chiuso» la decide la FREQUENZA con cui si guarda una cosa: i consumi si
// guardano quando si sospetta qualcosa, non ogni volta. La prova fa lo stesso
// gesto che farebbe una persona.
const blocco = pg.locator('details:has([data-testid="admin-ai"])');
await blocco.waitFor({ state: "attached", timeout: 30_000 });
await blocco.locator("summary").first().click();
await pg.waitForSelector('[data-testid="admin-ai"]', { state: "visible", timeout: 30_000 });

console.log("\n── 1. il numero che risponde alla domanda vera ──");
const totale = (await pg.textContent('[data-testid="admin-ai-totale"]')).replace(/\s+/g, " ");
check(/850/.test(totale) && /1000/.test(totale), `dice consumo e tetto (${totale})`);
const perc = await pg.getAttribute('[data-testid="admin-ai-barra"]', "data-perc");
check(perc === "85", `la barra è all'85% (${perc})`);
// 850 su 1000 e' oltre l'80%: il tono deve gia' essere quello d'allerta, non
// quello tranquillo. Un pannello che dice «va tutto bene» all'85% del tetto
// non serve a niente.
const contenitore = await pg.evaluate(() =>
  document.querySelector('[data-testid="admin-ai-barra"]')?.parentElement?.className || "",
);
check(/adm-tono-allerta/.test(contenitore), `sopra l'80% il tono è d'allerta (${contenitore.trim()})`);

console.log("\n── 2. da dove viene la spesa ──");
const tipi = (await pg.textContent('[data-testid="admin-ai-tipi"]')).replace(/\s+/g, " ");
check(/Generare immagini/.test(tipi) && /700/.test(tipi), `per tipo, con i nomi veri (${tipi})`);
const persone = (await pg.textContent('[data-testid="admin-ai-persone"]')).replace(/\s+/g, " ");
check(/640/.test(persone), `e chi consuma di più (${persone})`);

console.log("\n── 3. l'interruttore gira DAVVERO ──");
// La conferma del browser va accettata: senza, il clic non produce niente e la
// prova morirebbe in timeout senza dire perché.
pg.on("dialog", (d) => void d.accept().catch(() => {}));
check(
  /Spegni/.test(await pg.textContent('[data-testid="admin-ai-interruttore"]')),
  "prima dice «Spegni»",
);
await pg.click('[data-testid="admin-ai-interruttore"]');
await pg.waitForFunction(
  () =>
    /Riaccendi/.test(
      document.querySelector('[data-testid="admin-ai-interruttore"]')?.textContent || "",
    ),
  { timeout: 15_000 },
);
// ⚠️ QUESTA è l'asserzione che conta: non che il bottone abbia cambiato
// etichetta, ma che il server abbia ricevuto la decisione.
check(
  inviati.some((x) => x.spenta === true),
  `il server ha ricevuto «spegni» (${JSON.stringify(inviati)})`,
);
const stato = await pg.textContent('[data-testid="admin-ai-stato"]');
check(/spenta a mano/i.test(stato), `e il pannello lo racconta (${stato.trim()})`);

console.log("\n── 4. il tetto si salva senza chiedere conferma ──");
await pg.fill('[data-testid="admin-ai-tetto"]', "2500");
await pg.click('[data-testid="admin-ai-salva-tetto"]');
await pg.waitForTimeout(600);
check(
  inviati.some((x) => x.tetto === "2500"),
  `il tetto nuovo arriva al server (${JSON.stringify(inviati)})`,
);

console.log("\n── 5. ⚠️ una risposta di forma inattesa NON cancella la console ──");
// IL DIFETTO VERO DI QUESTO PANNELLO, trovato in CI e non qui. La prima
// stesura si fidava di `ok: true` e faceva `dati.config.tetto` nel disegno. Un
// endpoint che risponde `{ok:true}` senza `config` — il finto di un'altra
// prova, un proxy, un domani in cui l'API cambia — faceva alzare un TypeError
// **durante il render**, e React porta giù l'albero: spariva **tutta la console
// admin**. Quattro suite rosse insieme, e la causa era un riquadro in fondo
// alla pagina che nessuna di quelle suite guardava.
//
// Un pannello può non avere dati. Non può cancellare la pagina.
await pg.unroute("**/api/admin/**");
await pg.route("**/api/admin/**", (r) => {
  const url = r.request().url();
  if (url.includes("/api/admin/whoami"))
    return json({ ok: true, loggedIn: true, email: "marco.delia@gmail.com", role: "superuser", hasValidKey: false })(r);
  if (url.includes("/api/admin/me"))
    return json({ ok: true, role: "superuser", email: "marco.delia@gmail.com" })(r);
  // La forma esatta che rompeva: dice «ok» e non porta niente.
  return json({ ok: true, data: [], list: [], perDay: [] })(r);
});
await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
const blocco2 = pg.locator('details:has([data-testid="admin-ai"])');
await blocco2.waitFor({ state: "attached", timeout: 30_000 });
await blocco2.locator("summary").first().click();
await pg.waitForSelector('[data-testid="admin-ai"]', { state: "visible", timeout: 30_000 });
check(
  (await pg.locator('[data-testid="admin-ai-errore"]').count()) === 1,
  "il riquadro dice che non riesce a leggere, invece di sparire",
);
check(
  (await pg.locator('[data-testid="admin-ai-barra"]').count()) === 0,
  "e non disegna una barra con numeri inventati",
);
// L'asserzione che conta: il resto della console è ancora in piedi. Si guarda
// la barra delle aree, che è la stessa cosa che `smoke-admin-aree` usa per dire
// «il pannello c'è» — se React avesse portato giù l'albero, non ci sarebbe.
check(
  (await pg.locator('[data-testid="admin-sidebar"]').count()) >= 1,
  "e il resto della console è ancora al suo posto",
);

console.log("\n── 6. nessun errore di pagina ──");
const veri = errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
check(veri.length === 0, `zero errori (${veri.slice(0, 2).join(" | ") || "nessuno"})`);

await browser.close();
console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
