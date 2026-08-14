// ⚠️ DOPO UN CONFLITTO SI DEVE CONTINUARE A SALVARE (2/8).
//
// La guardia sul salvataggio (`attesoUpdatedAt` + 409) impedisce a chi arriva
// con un documento vecchio di cancellare chi ha scritto nel frattempo: prima
// `PATCH /api/projects/:id` non confrontava niente, e l'ultima scrittura
// vinceva sempre.
//
// Ma il repository ha una cicatrice precisa: la prima protezione delle
// immagini rifiutava il salvataggio e «Marco si e' ritrovato il progetto di
// sola lettura». Le prove unitarie mostrano che la REGOLA e' giusta; questa
// mostra che il CABLAGGIO funziona — che dopo un 409 parte davvero un secondo
// tentativo, e che porta il riferimento NUOVO.
//
// ⚠️ E I DUE RIFERIMENTI SONO DIVERSI APPOSTA.
// La prima stesura di questa prova faceva rispondere al conflitto lo STESSO
// riferimento delle risposte riuscite: sarebbe passata anche se il client non
// avesse aggiornato niente, perche' il valore da mandare era gia' quello.
// Una verifica che passa per il motivo sbagliato e' peggio di una che manca.
// Qui il 409 porta un valore che il client non puo' avere: se lo rimanda, l'ha
// letto dalla risposta del conflitto e non da altrove.
//
// ── ⚠️ SPOSTATA DA /demo A UN PROGETTO FINTO (voce 108, 13/8) ───────────────
// Girava sulla demo, che era l'unica superficie dell'editor apribile senza
// account. Ma la demo NON ha un progetto: ogni suo salvataggio finiva su
// `/api/projects/demo`, che senza account risponde 401 — una richiesta che non
// poteva riuscire, spedita ogni mezzo secondo di disegno, e un «salvataggio
// fallito» in faccia a chi stava provando il prodotto. Dalla voce 108 la demo
// non chiede piu' di salvare, quindi questa prova non aveva piu' un
// salvataggio da guardare.
// Adesso apre un progetto VERO con `GET` finto — la stessa strada di
// `test-mcp-bridge.mjs` — e misura la rotta che usano i clienti invece di una
// scorciatoia. La prova non e' cambiata: sono cambiate le pareti attorno.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const PROGETTO = {
  id: "conflitto-e2e",
  name: "Conflitto",
  json: "",
  width: 1080,
  height: 1080,
  userId: "e2e",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-13T00:00:00.000Z",
  updatedAt: "2026-08-13T00:00:00.000Z",
};

const b = await chromium.launch(launchOptions);
const p = await b.newPage();
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const RIF_NORMALE = "2030-01-01T00:00:00.500Z"; // quello dei salvataggi riusciti
const RIF_DEL_CONFLITTO = "2031-06-15T12:34:56.789Z"; // solo il 409 lo conosce

const patch = [];
let daQui = -1; // indice del primo salvataggio che porta lavoro vero
let conflittiServiti = 0;

try {
  await p.route("**/api/projects/**", async (route) => {
    const req = route.request();
    if (req.method() !== "PATCH") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: PROGETTO }),
      });
    }
    let corpo = {};
    try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
    const indice = patch.length;
    patch.push({ atteso: corpo.attesoUpdatedAt ?? null });

    // Il conflitto colpisce il PRIMO salvataggio dopo la modifica, qualunque
    // sia il suo numero: quanti ne produca il caricamento non e' affar nostro,
    // e legarsi a un conteggio renderebbe la prova fragile senza renderla piu'
    // vera.
    if (daQui >= 0 && indice >= daQui && conflittiServiti === 0) {
      conflittiServiti += 1;
      return route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ error: "conflitto", updatedAt: RIF_DEL_CONFLITTO }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: RIF_NORMALE } }),
    });
  });

  await p.goto(`${BASE_URL}/editor/${PROGETTO.id}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });
  await p.waitForTimeout(2500); // il debounce e' 500 ms: si lascia respirare

  // ⚠️ MISURATO, NON PRETESO (3/8).
  // La prima stesura pretendeva qui almeno un salvataggio: avevo dedotto dal
  // codice che aprire un progetto lo riscrive (`object:added` -> `save()`).
  // Il browser ha detto ZERO: dentro `save()` c'e' una guardia che si ferma
  // prima di chiamare il salvataggio quando il foglio non e' ancora a posto.
  // La deduzione era sbagliata, e la prova la registra invece di imporla —
  // un'asserzione costruita su una deduzione non verificata e' un rosso che
  // non indica nessun difetto.
  console.log(`INFO · salvataggi prodotti dall'apertura: ${patch.length}`);

  // Da qui in poi c'e' del lavoro da difendere.
  daQui = patch.length;
  await p.evaluate(() => window.__ed.addText("conflitto"));
  await p.waitForTimeout(4000);

  check(conflittiServiti === 1, `il server finto ha risposto un conflitto (${conflittiServiti})`);
  check(
    patch.length > daQui + 1,
    `dopo il conflitto e' partito un altro salvataggio (PATCH totali: ${patch.length})`,
  );

  // ⚠️ IL PUNTO. Il tentativo dopo il conflitto deve portare il riferimento che
  // SOLO la risposta 409 conosceva. Se portasse ancora quello normale, il
  // conflitto si ripeterebbe all'infinito e il progetto diventerebbe di sola
  // lettura: la cicatrice da non ripetere.
  const dopoIlConflitto = patch.slice(daQui + 1);
  check(
    dopoIlConflitto.length > 0 &&
      dopoIlConflitto[0].atteso === Date.parse(RIF_DEL_CONFLITTO),
    `il tentativo dopo il conflitto porta il riferimento del 409 (${dopoIlConflitto[0]?.atteso} atteso ${Date.parse(RIF_DEL_CONFLITTO)})`,
  );

  // E non si e' avvitato: un giro in piu', non una raffica.
  check(
    patch.length <= daQui + 3,
    `non riprova all'infinito (PATCH dopo la modifica: ${patch.length - daQui})`,
  );
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ salvataggio concorrente: tutte le verifiche superate"
  : "\n✗ salvataggio concorrente: fallito");
process.exit(ok ? 0 : 1);
