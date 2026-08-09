// ─────────────────────────────────────────────────────────────────────────────
// LE CANZONI GENERATE ENTRANO NELLO STUDIO VIDEO (voce 65 / L10, 9/8)
//
// ── PERCHÉ ESISTE ──
// Il piano Ultra vendeva «30 canzoni con voce al mese, più 10 di bonus» con il
// motore **nemmeno scelto**. Le regole pure — quanto spetta, quando scatta il
// bonus, quanto costa — hanno le loro unitarie. Quello che solo un browser può
// dire è che una canzone generata **diventi davvero la traccia audio del
// video**: se restasse un file scaricato, avremmo costruito un giocattolo
// accanto allo Studio invece che dentro.
//
// ── ⚠️ L'ASSERZIONE CHE CONTA È L'ULTIMA ──
// Non «il pulsante c'è» e nemmeno «la richiesta parte»: che dopo il clic
// compaia `music-name`, cioè lo stesso identificativo che compare quando si
// **carica** un file. È quello a dimostrare che tutto ciò che sta a valle —
// traccia, volume, mescolata in esportazione — funziona senza sapere da dove
// arriva la canzone.
//
// Il fornitore si simula: una generazione vera costa due centesimi e ventidue
// secondi, e questa prova gira a ogni consegna.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ⚠️ IL FINTO SI COSTRUISCE, NON SI SCRIVE A MANO (9/8).
// La prima stesura aveva una stringa base64 copiata a occhio: 226 caratteri,
// non multiplo di quattro, e `atob` la rifiutava. La prova diventava rossa per
// colpa del suo stesso finto — e il decodificatore, che era giusto, sembrava
// sbagliato. Qui i byte partono da un buffer vero e la codifica la fa Node.
const BYTE_AUDIO = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x21]);
const AUDIO_FINTO = `data:audio/mpeg;base64,${BYTE_AUDIO.toString("base64")}`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

/** Apre lo Studio con una quota finta e, volendo, una risposta di generazione. */
const conQuota = async (quota, rispostaPost) => {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1050 } });
  const pg = await ctx.newPage();
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  const chiamate = [];
  await pg.route("**/api/musica", async (r) => {
    if (r.request().method() === "POST") {
      chiamate.push(JSON.parse(r.request().postData() || "{}"));
      return r.fulfill({
        status: rispostaPost.stato,
        contentType: "application/json",
        body: JSON.stringify(rispostaPost.corpo),
      });
    }
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: quota }),
    });
  });
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="music-panel"]', { timeout: 30_000 });
  return { ctx, pg, errori, chiamate };
};

const QUOTA_PIENA = {
  usate: 3,
  disponibili: 30,
  restanti: 27,
  bonusSbloccato: false,
  esaurite: false,
  fuoriPiano: false,
};

console.log("\n── 1. chi non ha l'Ultra vede PERCHÉ, non un modulo inerte ──");
{
  const { ctx, pg } = await conQuota(
    { usate: 0, disponibili: 0, restanti: 0, bonusSbloccato: false, esaurite: true, fuoriPiano: true },
    { stato: 200, corpo: {} },
  );
  await pg.waitForSelector('[data-testid="musica-fuori-piano"]', { timeout: 15_000 });
  const testo = await pg.textContent('[data-testid="musica-fuori-piano"]');
  check(/Ultra/i.test(testo), `dice di quale piano è (${testo.trim()})`);
  check(
    (await pg.locator('[data-testid="musica-genera-bottone"]').count()) === 0,
    "e non mostra un pulsante che non può funzionare",
  );
  await ctx.close();
}

console.log("\n── 2. il limite si vede PRIMA di incontrarlo ──");
{
  const { ctx, pg } = await conQuota(QUOTA_PIENA, { stato: 200, corpo: {} });
  const q = (await pg.textContent('[data-testid="musica-quota"]')).replace(/\s+/g, " ");
  check(/27/.test(q) && /30/.test(q), `dice quante ne restano (${q})`);
  // ⚠️ Il bonus è un traguardo, non dieci in più: finché non ha finito le
  // prime, la frase deve dirlo — è la differenza fra una ricompensa e un
  // numero più grande.
  check(/altre 10/.test(q), "e annuncia il bonus come traguardo, non come totale");
  await ctx.close();
}

console.log("\n── 3. ⚠️ la canzone generata DIVENTA la traccia audio ──");
{
  const { ctx, pg, chiamate, errori } = await conQuota(QUOTA_PIENA, {
    stato: 200,
    corpo: {
      data: {
        audio: AUDIO_FINTO,
        secondi: 30,
        quota: { ...QUOTA_PIENA, usate: 4, restanti: 26 },
      },
    },
  });
  await pg.fill('[data-testid="musica-descrizione"]', "chitarra acustica, calma");
  await pg.click('[data-testid="musica-genera-bottone"]');
  // Questa è l'asserzione che conta: `music-name` è lo stesso identificativo
  // che compare quando si CARICA un file.
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 20_000 });
  check(true, "dopo la generazione compare nella traccia, come un file caricato");
  check(
    (await pg.locator('[data-testid="music-volume"]').count()) === 1,
    "e prende il cursore del volume, quindi entra nell'esportazione",
  );
  check(
    chiamate.length === 1 && chiamate[0].descrizione === "chitarra acustica, calma",
    `al server è arrivata la descrizione scritta (${JSON.stringify(chiamate)})`,
  );
  check(typeof chiamate[0]?.durata === "number", "e la durata scelta");
  const veri = errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
  check(veri.length === 0, `zero errori (${veri.slice(0, 2).join(" | ") || "nessuno"})`);
  await ctx.close();
}

console.log("\n── 4. ogni rifiuto dice il SUO motivo ──");
for (const [errore, atteso] of [
  ["quota-canzoni", /finito le canzoni/i],
  ["non-configurato", /non è ancora acceso/i],
  ["ai-spenta", /spenta in questo momento/i],
  // ⚠️ Aggiunto il 9/8 sera, dopo averlo incontrato dal vivo: la GPU gratuita
  // ha una quota giornaliera e finisce. Deve dire «riprende domani» e **che la
  // canzone non è stata contata**, altrimenti chi legge ripreme contro un muro
  // convinto di averne persa una.
  ["senza-capacita", /al completo per oggi/i],
]) {
  const { ctx, pg } = await conQuota(QUOTA_PIENA, { stato: 429, corpo: { error: errore } });
  await pg.fill('[data-testid="musica-descrizione"]', "rock lento");
  await pg.click('[data-testid="musica-genera-bottone"]');
  await pg.waitForSelector('[data-testid="musica-errore"]', { timeout: 15_000 });
  const testo = await pg.textContent('[data-testid="musica-errore"]');
  check(atteso.test(testo), `«${errore}» → «${testo.trim()}»`);
  // E non deve MAI comparire una traccia audio da un rifiuto.
  check(
    (await pg.locator('[data-testid="music-name"]').count()) === 0,
    `e «${errore}» non lascia una canzone che non c'è`,
  );
  await ctx.close();
}

console.log("\n── 5. una descrizione di due lettere non parte nemmeno ──");
{
  const { ctx, pg, chiamate } = await conQuota(QUOTA_PIENA, { stato: 200, corpo: {} });
  await pg.fill('[data-testid="musica-descrizione"]', "ro");
  const spento = await pg.locator('[data-testid="musica-genera-bottone"]').isDisabled();
  check(spento, "il pulsante resta spento: una richiesta a vuoto costa due centesimi");
  check(chiamate.length === 0, "e infatti non parte niente");
  await ctx.close();
}

await browser.close();
console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
