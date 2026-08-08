// ─────────────────────────────────────────────────────────────────────────────
// LA QUOTA AI SI VEDE PRIMA DI INCONTRARLA (voce 88, 8/8)
//
// ── PERCHÉ ESISTE ──
// La voce chiede tre cose: «il contatore, il blocco e **la barra che lo
// mostra**». Le prime due si provano con le unitarie (`tests/quota-ai.test.ts`)
// e con i cancelli. La terza no: un conto giusto dietro una barra che non
// compare è un limite che si scopre il giorno in cui lo si incontra — ed è
// esattamente la cosa che il riquadro esiste per evitare.
//
// ⚠️ **E il numero non si ricontrolla qui: si confronta.** La barra e il blocco
// leggono la stessa funzione (`statoQuota`), quindi quello che questa prova
// deve dimostrare è che il riquadro **dica quello che il server gli ha detto**,
// non che sappia fare la divisione. Se rifacesse il conto per conto suo,
// passerebbe anche il giorno in cui i due divergono — che è il difetto peggiore
// di questa voce: la barra dice «te ne restano tre» e il pulsante «hai finito».
//
// La sessione finta sta dentro `/dev/account-preview` e non qui: intercettare
// `/api/auth/session` non funziona, il layout radice la passa già risolta.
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

const errori = [];

/** Apre l'account con una quota finta e restituisce cosa si vede. */
const conQuota = async (dati) => {
  const pg = await browser.newPage({ viewport: { width: 1300, height: 1100 } });
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.route("**/api/quota-ai", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: dati }),
    }),
  );
  await pg.goto(`${BASE_URL}/dev/account-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="quota-ai-card"]', { timeout: 30_000 });
  const testo = (await pg.textContent('[data-testid="quota-ai-testo"]')).replace(/\s+/g, " ");
  const barra = pg.locator('[data-testid="quota-ai-barra"]');
  const perc = await barra.getAttribute("data-perc");
  const classi = (await barra.getAttribute("class")) || "";
  const avviso = await pg
    .locator('[data-testid="quota-ai-avviso"]')
    .textContent()
    .catch(() => null);
  await pg.close();
  return { testo, perc, classi, avviso };
};

console.log("\n── 1. a metà mese si vede quanto resta ──");
const mezza = await conQuota({
  usate: 18,
  quota: 40,
  restanti: 22,
  percentuale: 45,
  esaurita: false,
  piano: "gratis",
});
check(/18/.test(mezza.testo) && /40/.test(mezza.testo), `dice i due numeri (${mezza.testo})`);
check(mezza.perc === "45", `la barra porta la percentuale del server (${mezza.perc})`);
check(/bg-emerald/.test(mezza.classi), "sotto l'80% la barra è verde");
check(mezza.avviso === null, "e non c'è nessun avviso: non è ancora il momento");

console.log("\n── 2. quando sta finendo lo dice prima, non dopo ──");
const quasi = await conQuota({
  usate: 34,
  quota: 40,
  restanti: 6,
  percentuale: 85,
  esaurita: false,
  piano: "gratis",
});
check(/bg-amber/.test(quasi.classi), "sopra l'80% la barra diventa ambra");
check(
  !!quasi.avviso && /stanno finendo/i.test(quasi.avviso),
  `e l'avviso compare (${quasi.avviso})`,
);

console.log("\n── 3. finita: il rosso, e cosa fare adesso ──");
const finita = await conQuota({
  usate: 40,
  quota: 40,
  restanti: 0,
  percentuale: 100,
  esaurita: true,
  piano: "gratis",
});
check(/bg-red/.test(finita.classi), "la barra è rossa");
// ⚠️ «Hai finito» senza dire quando si ricomincia fa riprovare all'infinito.
check(
  !!finita.avviso && /primo del mese/i.test(finita.avviso),
  `dice quando riprendono (${finita.avviso})`,
);
check(
  !!finita.avviso && /passa a Pro/i.test(finita.avviso),
  "e a chi è sul gratis propone la via d'uscita",
);

console.log("\n── 4. a chi PAGA non si propone di pagare ──");
const proFinita = await conQuota({
  usate: 400,
  quota: 400,
  restanti: 0,
  percentuale: 100,
  esaurita: true,
  piano: "pro",
});
// Proporre il Pro a chi ha già il Pro è il genere di dettaglio che fa perdere
// fiducia in tutto il resto della pagina.
check(
  !!proFinita.avviso && !/passa a Pro/i.test(proFinita.avviso),
  `a un abbonato non si dice «passa a Pro» (${proFinita.avviso})`,
);
check(/400/.test(proFinita.testo), `e il suo numero è quello del Pro (${proFinita.testo})`);

console.log("\n── 5. nessun errore di pagina ──");
const veri = errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
check(veri.length === 0, `zero errori (${veri.slice(0, 2).join(" | ") || "nessuno"})`);

await browser.close();
console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
