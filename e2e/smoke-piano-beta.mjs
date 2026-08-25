// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA DEL PIANO DICE LA VERITÀ (24/8).
//
// ── IL DIFETTO CHE QUESTA PROVA ESISTE PER TENERE CHIUSO ──
// Su /account la scheda del piano scriveva «Piano Pro · Sei un membro Pro.
// Grazie!» e il riquadro subito sotto «33 di 40» operazioni AI. Il Pro ne dà
// 400: le due frasi si contraddicevano NELLA STESSA SCHERMATA. Non era un
// difetto di conto — l'etichetta viene da /api/subscriptions/current, che con
// la beta aperta risponde «attivo» a chiunque; la quota da /api/quota-ai, dove
// la beta non entra (scelta del 10/8 in piani.ts). Era la SCRITTA a mentire.
//
// ── PERCHÉ LA CONTROPROVA È METÀ DELLA PROVA ──
// Chi PAGA deve vedere esattamente quello che vedeva prima: se il testo della
// beta comparisse anche a lui, avremmo sostituito una bugia con un'altra.
// Quindi la prova va nelle due direzioni, come smoke-account-limitato.
//
// Le frasi si citano per intero e in italiano, di proposito: qui il TESTO è la
// consegna (la regola «non agganciarsi a una parola tradotta» protegge le
// prove strutturali; questa è una prova sul contenuto, come le tre frasi di
// smoke-account-limitato). La sessione finta sta dentro /dev/account-preview.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const VECCHIA_PRO = "Sei un membro Pro. Grazie!";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const errori = [];

/** Apre l'account con un abbonamento e una quota finti e dice cosa si vede. */
const conStato = async (abbonamento, quota) => {
  const pg = await browser.newPage({ viewport: { width: 1300, height: 1100 } });
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
    } catch {}
  });
  await pg.route("**/api/subscriptions/current**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: abbonamento }),
    }),
  );
  await pg.route("**/api/quota-ai**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: quota }),
    }),
  );
  await pg.goto(`${BASE_URL}/dev/account-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  // Il riquadro della quota è l'ultimo ad arrivare (fetch suo): quando c'è
  // lui, ci sono anche l'abbonamento e il dizionario italiano.
  await pg.waitForSelector('[data-testid="quota-ai-card"]', { timeout: 30_000 });
  await pg.waitForFunction(
    () => /Piano/.test(document.querySelector('[data-testid="account-root"]')?.textContent || ""),
    undefined,
    { timeout: 15_000 },
  );
  await pg.waitForTimeout(600);
  const testo = (await pg.textContent('[data-testid="account-root"]')).replace(/\s+/g, " ");
  const quotaTesto = (await pg.textContent('[data-testid="quota-ai-testo"]')).replace(/\s+/g, " ");
  const fatture = await pg.$('[data-testid="account-billing"]');
  const passaAPro = await pg.$('[data-testid="account-upgrade"]');
  await pg.close();
  return { testo, quotaTesto, fatture: Boolean(fatture), passaAPro: Boolean(passaAPro) };
};

try {
  console.log("\n── 1. chi ha il Pro DALLA BETA legge la verità, non un grazie ──");
  const beta = await conStato(
    { active: true, stato: "attivo", puoAprire: true, puoCreare: true, beta: true },
    { usate: 33, quota: 40, restanti: 7, percentuale: 83, esaurita: false, piano: "gratis" },
  );
  check(/33/.test(beta.quotaTesto) && /40/.test(beta.quotaTesto), `il contatore dice 33 di 40 (${beta.quotaTesto})`);
  check(
    !beta.testo.includes(VECCHIA_PRO),
    "e la scheda del piano NON ringrazia per un abbonamento che non c'è",
  );
  check(/beta aperta/i.test(beta.testo), "la scheda dice che il Pro viene dalla beta aperta");
  check(
    /Piano Gratuito/.test(beta.testo) && /quote/i.test(beta.testo),
    "e spiega che le quote restano quelle del Piano Gratuito — il 33 di 40 qui sotto",
  );
  check(/beta chiuder/i.test(beta.testo), "e avverte che quando la beta chiude cambia");
  check(!beta.fatture, "niente «Gestisci fatturazione»: non c'è nessuna fattura da gestire");
  check(beta.passaAPro, "al suo posto c'è la via per pagare davvero");

  console.log("\n── 2. chi PAGA vede esattamente quello che vedeva prima ──");
  const pagante = await conStato(
    { active: true, stato: "attivo", puoAprire: true, puoCreare: true },
    { usate: 33, quota: 400, restanti: 367, percentuale: 8, esaurita: false, piano: "pro" },
  );
  check(pagante.testo.includes(VECCHIA_PRO), "il ringraziamento di sempre c'è ancora");
  check(!/beta aperta/i.test(pagante.testo), "e della beta non si parla: lui paga");
  check(pagante.fatture, "con il pulsante «Gestisci fatturazione» di sempre");
  check(!pagante.passaAPro, "e nessun invito a comprare quello che ha già");

  // ── 3. anche chi paga DURANTE la beta è un pagante, non un ospite ──
  // /current risponde beta:true a chiunque finché la beta è aperta, pagante
  // compreso: a distinguere è il piano delle quote, la stessa fonte del
  // contatore. Se questa direzione manca, il giorno della beta il testo
  // «ospite» finisce anche sotto gli occhi di chi ha pagato 79 euro.
  console.log("\n── 3. chi paga MENTRE la beta è aperta resta un pagante ──");
  const paganteInBeta = await conStato(
    { active: true, stato: "attivo", puoAprire: true, puoCreare: true, beta: true },
    { usate: 33, quota: 400, restanti: 367, percentuale: 8, esaurita: false, piano: "pro" },
  );
  check(paganteInBeta.testo.includes(VECCHIA_PRO), "il ringraziamento c'è");
  check(!/beta aperta/i.test(paganteInBeta.testo), "e il testo della beta no");
  check(paganteInBeta.fatture && !paganteInBeta.passaAPro, "fatture sì, invito a pagare no");

  check(errori.length === 0, `nessun errore JS in pagina (${errori.join(" · ") || "nessuno"})`);
} finally {
  await browser.close();
}

if (fallite.length > 0) {
  console.error(`\n${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nTutti i controlli passati.");
