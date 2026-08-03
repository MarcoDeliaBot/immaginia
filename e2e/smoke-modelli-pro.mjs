// ─────────────────────────────────────────────────────────────────────────────
// I MODELLI RISERVATI AGLI ABBONATI (2/8) — Marco: «vorrei assegnare i modelli
// solo agli utenti pro».
//
// ── PERCHÉ QUESTA PROVA ESISTE, E PERCHÉ È FATTA COSÌ ──
// Marco ricordava di averlo già chiesto, e aveva ragione: il badge PRO sulla
// scheda e il blocco nel pannello esistevano dal 21/7. Quello che non esisteva
// era il controllo dove conta. Misurato con una chiamata vera prima di toccare
// niente: `GET /api/projects/templates` rispondeva **401** senza sessione —
// giusto — e `GET /api/projects/templates/:id` rispondeva **200 con 23 KB di
// disegno**. Bastava l'id per prendersi il modello, abbonato o no.
//
// Quindi questa prova NON guarda il pannello: guarda la PORTA. Un badge si
// verifica con un mock e resta verde anche a porta spalancata — è esattamente
// com'era il 21/7. Qui si chiama l'API vera, senza cookie, e si pretende un
// rifiuto.
//
// ⚠️ E si guarda il CORPO, non solo il numero. È la regola pagata il 27/7 col
// proxy immagini: quando un endpoint ha più motivi per lo stesso stato, il
// numero da solo può essere quello giusto per il motivo sbagliato. Un 404
// «non esiste» e un 402 «non puoi» sono risposte diverse e vanno distinte.
//
// ── COSA QUESTA PROVA NON DIMOSTRA, DETTO CHIARO ──
// Non dimostra che un modello marcato Pro venga rifiutato a un utente NON
// abbonato: servirebbero un database con un modello Pro dentro e due sessioni
// diverse, e questa suite chiama il server vero senza sessione. Dimostra la
// cosa che si può dimostrare qui ed era rotta: che **le due porte** non sono
// più aperte a chi non ha una sessione. La regola pura — chi può usare il Pro —
// vive in `src/lib/server/abbonamento.ts`, ed è coperta dai test unitari in
// `tests/abbonamento.test.ts` — le due scorciatoie (beta aperta e allowlist)
// sono proprio quelle che, se il server non le conoscesse, farebbero mostrare
// al pannello un modello sbloccato che poi il server rifiuta.
//
// ⚠️ Qui NON c'è una verifica «il predefinito resta gratis»: con la sessione
// richiesta risponderebbe 401 esattamente come gli altri, cioè la stessa
// asserzione scritta due volte con due nomi diversi. Una verifica che ripete
// un'altra e ne prende il merito è peggio che non averla.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (c, m) => (c ? pass(m) : fail(m));

/** Chiamata cruda, senza cookie: è il punto di vista di chi non è nessuno. */
const chiama = async (path) => {
  const r = await fetch(`${BASE_URL}${path}`, { redirect: "manual" });
  const testo = await r.text().catch(() => "");
  return { stato: r.status, testo };
};

try {
  console.log("\n— la porta dei modelli, senza sessione —");

  // 1) L'elenco era già chiuso. Si verifica lo stesso: è il termine di
  //    paragone che rende leggibile il punto 2, e se un giorno si aprisse
  //    sarebbe una regressione grossa quanto quella che stiamo chiudendo.
  const elenco = await chiama("/api/projects/templates");
  check(
    elenco.stato === 401,
    `l'elenco dei modelli chiede la sessione (HTTP ${elenco.stato})`,
  );

  // 2) ⚠️ IL DIFETTO VERO. Questo rispondeva 200 con il disegno completo.
  const singolo = await chiama("/api/projects/templates/builtin-mega-sale");
  check(
    singolo.stato === 401,
    `anche il DISEGNO del singolo modello la chiede (HTTP ${singolo.stato})`,
  );
  // La controprova che il rifiuto sia un rifiuto e non una pagina qualsiasi:
  // un 401 che restituisse il disegno sarebbe un 401 per finta.
  check(
    !singolo.testo.includes('"json"'),
    "e non si porta dietro il disegno nel corpo del rifiuto",
  );

  // 3) La seconda porta sulla stessa stanza: `from-template` non restituisce
  //    il disegno, lo COPIA in un progetto nuovo. Chiuderne una sola sarebbe
  //    servito a niente.
  const copia = await fetch(`${BASE_URL}/api/projects/from-template`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ templateId: "builtin-mega-sale" }),
    redirect: "manual",
  });
  check(
    copia.status === 401,
    `e nemmeno si può COPIARE un modello senza sessione (HTTP ${copia.status})`,
  );

} catch (e) {
  fail(`eccezione: ${e.message}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// PARTE 2 — LA PARTE CHE SI VEDE (`/dev/modelli-pro-preview`)
//
// Marco ha chiesto di vedere la corona e la finestra: la pagina di anteprima
// esiste per quello, e questa è la sua prova.
//
// ⚠️ La verifica che conta NON è «la finestra si apre»: è che **non si apra su
// un modello libero**. Senza quella, una pagina che apre il paywall a ogni clic
// passerebbe identica — e sarebbe rotta nel modo peggiore, perché chiederebbe
// soldi per una cosa gratis.
//
// E si CONTA quante finestre si aprono, non se ce n'è almeno una: la prima
// stesura della pagina montava il modale che il sito monta già per suo conto, e
// ne comparivano DUE sovrapposte. A schermo erano identiche, quindi invisibile;
// l'ha trovato Playwright, rifiutandosi di scegliere fra due elementi uguali.
// Adesso quel numero è un'asserzione.
// ─────────────────────────────────────────────────────────────────────────────
{
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  try {
    console.log("\n— la corona e la finestra, viste da chi non paga —");
    const page = await browser.newPage({ viewport: { width: 1200, height: 950 } });
    // L'`alert` del modello libero va chiuso da soli, altrimenti il clic non
    // torna mai e la prova muore in timeout senza dire perché.
    page.on("dialog", (d) => void d.dismiss().catch(() => {}));

    await page.goto(`${BASE_URL}/dev/modelli-pro-preview`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="pro-preview-griglia"]', { timeout: 30_000 });

    const schede = page.locator('[data-testid="template-card"]');
    const quante = await schede.count();
    check(quante === 3, `tre modelli in pagina (${quante})`);

    // La corona segue il DATO, non è decorazione: due su tre.
    const corone = await page
      .locator('[data-testid="pro-preview-griglia"] svg')
      .evaluateAll((n) => n.filter((x) => x.classList.toString().includes("crown")).length);
    check(corone === 2, `la corona sta sui DUE riservati, non su tutti (${corone})`);

    // ⚠️ LA CONTROPROVA, PER PRIMA: il modello libero non deve chiedere soldi.
    await schede.nth(1).click();
    await page.waitForTimeout(900);
    const dopoLibero = await page.locator('[role="dialog"]').count();
    check(
      dopoLibero === 0,
      `un modello LIBERO non apre la finestra dell'abbonamento (${dopoLibero})`,
    );

    // E adesso quello riservato.
    await schede.nth(0).click();
    await page.waitForSelector('[role="dialog"]', { timeout: 10_000 });
    const aperte = await page.locator('[role="dialog"]').count();
    check(aperte === 1, `un modello RISERVATO apre UNA finestra sola (${aperte})`);

    const testo = (await page.locator('[role="dialog"]').first().innerText()).replace(/\s+/g, " ");
    check(/Pro/i.test(testo), `e la finestra propone l'abbonamento (${testo.slice(0, 44)}…)`);

    // Il riquadro che dichiara i limiti dell'anteprima: se sparisse, la pagina
    // comincerebbe a sembrare una prova di sicurezza, e non lo è.
    check(
      (await page.locator('[data-testid="pro-preview-nota"]').count()) === 1,
      "la pagina dichiara che NON prova il rifiuto del server",
    );
    await page.close();
  } catch (e) {
    fail(`eccezione nell'anteprima: ${e.message}`);
  } finally {
    await browser.close();
  }
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:\n - " + ko.join("\n - "));
  process.exit(1);
}
