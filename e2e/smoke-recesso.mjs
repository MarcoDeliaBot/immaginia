// ─────────────────────────────────────────────────────────────────────────────
// IL MODULO DI RECESSO — E LA CONFERMA CHE NON DEVE MENTIRE (10/8).
//
// ── PERCHÉ ESISTE ──
// I Termini (sez. 11) promettono il rimborso entro 14 giorni. Fino al 10/8 sotto
// quella promessa non c'era niente, e poi c'e' stato un registro **senza porte**:
// la rotta che deposita le richieste esisteva e non la chiamava nessuna
// schermata, la funzione che le chiude era codice morto. Un registro in cui non
// entra niente resta vuoto per sempre, e un pannello che mostra un registro
// vuoto dice «nessuna richiesta» quando la verita' e' «nessuno puo' farne».
//
// ── COSA GUARDA, E PERCHE' QUESTO ──
// La cosa che conta non e' che il modulo si apra: e' che dica «registrata»
// **soltanto** quando lo e' davvero. Un falso «registrata» fa smettere di
// insistere una persona il cui diritto sta scadendo, e il termine di legge corre
// lo stesso. Quindi le due prove centrali sono simmetriche:
//   · scrittura riuscita  -> conferma;
//   · scrittura fallita   -> **niente conferma**, e l'indirizzo email a cui
//     rivolgersi subito.
// La seconda e' il controllo positivo della prima: senza, «conferma» sarebbe una
// risposta che vale per tutto.
//
// ⚠️ Il modulo vive dietro l'accesso, quindi si monta dalla rotta-arnese
// `/dev/recesso-preview` — il pattern che questo progetto usa gia' per le
// superfici che dipendono da uno stato che in prova non c'e'.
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
const pg = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

// ── 1. SENZA ACCESSO NON SI REGISTRA NIENTE ─────────────────────────────────
// Registrare una richiesta vuole un contratto, e un contratto vuole un nome.
// ⚠️ `waitForURL`, non `waitForSelector`: un selettore gia' presente sulla
// pagina di partenza torna subito e si finirebbe ad asserire su quella vecchia.
console.log("— /recesso senza accesso —");
await pg.goto(`${BASE_URL}/recesso`, { waitUntil: "domcontentloaded" });
await pg.waitForURL(/sign-in/, { timeout: 10000 }).catch(() => {});
const dopo = pg.url();
check(/\/sign-in/.test(dopo), `porta all'accesso (${dopo.replace(BASE_URL, "")})`);
check(
  decodeURIComponent(dopo).includes("/recesso"),
  "e si torna qui dopo: l'indirizzo di rientro e' nel collegamento",
);

// ── 2. LA SCRITTURA RIESCE -> CONFERMA ──────────────────────────────────────
console.log("— il modulo, con la richiesta registrata —");
let corpo = null;
await pg.route("**/api/recesso", (route) => {
  corpo = route.request().postDataJSON();
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, giorni: 14 }),
  });
});
await pg.goto(`${BASE_URL}/dev/recesso-preview`, { waitUntil: "domcontentloaded" });
await pg.waitForSelector('[data-testid="recesso-invia"]', { timeout: 10000 });

check(
  await pg.locator('[data-testid="recesso-tipo-recesso"]').isChecked(),
  "il recesso e' la scelta di partenza: e' il diritto, il rimborso e' l'altra cosa",
);
await pg.fill('[data-testid="recesso-motivo"]', "Non mi serve piu'");
await pg.click('[data-testid="recesso-invia"]');
await pg.waitForSelector('[data-testid="recesso-fatto"]', { timeout: 8000 });
check(true, "la richiesta registrata produce la conferma");
check(
  corpo?.tipo === "recesso" && corpo?.motivo === "Non mi serve piu'",
  `e il corpo porta tipo e motivo (${JSON.stringify(corpo)})`,
);
const testoOk = await pg.textContent('[data-testid="recesso-fatto"]');
check(/14 giorni|14 days/.test(testoOk), "e dice entro quando arriva il rimborso");

// ── 3. ⚠️ LA SCRITTURA FALLISCE -> NESSUNA CONFERMA ─────────────────────────
// Il controllo positivo di tutto il file. Se qui comparisse la conferma, la
// prova qui sopra sarebbe verde per il motivo sbagliato — cioe' direbbe
// «funziona» di un modulo che dice «registrata» qualunque cosa succeda.
console.log("— e quando la registrazione NON riesce —");
await pg.unroute("**/api/recesso");
await pg.route("**/api/recesso", (route) =>
  route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({ error: "non-registrata" }),
  }),
);
await pg.goto(`${BASE_URL}/dev/recesso-preview`, { waitUntil: "domcontentloaded" });
await pg.waitForSelector('[data-testid="recesso-invia"]', { timeout: 10000 });
await pg.click('[data-testid="recesso-invia"]');
await pg.waitForSelector('[data-testid="recesso-errore"]', { timeout: 8000 });
check(
  (await pg.locator('[data-testid="recesso-fatto"]').count()) === 0,
  "⚠️ NON dice «registrata»: la persona deve sapere che il suo termine corre",
);
const testoKo = await pg.textContent('[data-testid="recesso-errore"]');
check(
  testoKo.includes("info@immaginia.com"),
  "e le da' subito l'indirizzo a cui la richiesta vale lo stesso",
);

check(errori.length === 0, `nessun errore di pagina (${errori.join(" | ") || "nessuno"})`);

console.log(`\n═══ Recesso: ${fallite.length ? `${fallite.length} FALLITE` : "tutte le verifiche superate"} ═══`);
if (fallite.length) {
  console.log("FALLITE:", fallite.join(" | "));
  process.exitCode = 1;
}
await browser.close();
