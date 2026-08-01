// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA DEI TRAGUARDI (1/8, voce 3) — PROVA IN BROWSER.
//
// Le prove pure verificano la traduzione da chiave a parole. Quello che non
// possono verificare e' la cosa che conta: che la pagina si apra, che la
// cronologia sia in ORDINE sullo schermo, e che la parola sia «registrato».
//
// ⚠️ La riga piu' importante di questo file e' l'ultima verifica: la pagina non
// deve MAI scrivere «raggiunto il <data>». La data in `quest_notice` dice
// quando il sistema ha VISTO il traguardo, non quando e' stato raggiunto — chi
// aveva il livello il 25/7 ha una riga datata 30/7. Una data approssimata
// spacciata per esatta e' peggio di una data assente, perche' quella assente si
// vede.
//
// L'API e' mockata: qui si prova la pagina, non il database.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const RISPOSTA = {
  ok: true,
  quest: { level: { name: "quest.level.artisan", min: 300 }, xp: 420, paths: [] },
  certificates: [
    { token: "tok-livello", kind: "level", subject: "Artigiano", xp: 420 },
    { token: "tok-percorso", kind: "path", subject: "Crea", xp: 120 },
  ],
  traguardi: [
    { chiave: "level:quest.level.artisan", registratoIl: "2026-08-01T09:00:00Z" },
    { chiave: "path:create", registratoIl: "2026-07-31T09:00:00Z" },
    { chiave: "challenge:2026-W31:weekly.exports.3", registratoIl: "2026-07-30T09:00:00Z" },
    { chiave: "path:explore", registratoIl: null },
  ],
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1100 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const erroriJs = [];

try {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => erroriJs.push(String(e).slice(0, 160)));

  await pg.route("**/api/quest", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(RISPOSTA),
    }),
  );

  // ⚠️ PRIMA la protezione, sulla rotta VERA. Poi il contenuto, sull'anteprima.
  // La prima versione di questa prova puntava solo a `/traguardi`: senza
  // sessione rimandava a `/sign-in`, e la prova era verde **senza aver
  // guardato niente**. E' la trappola scritta in CLAUDE.md, e l'avevo presa.
  await pg.goto(`${BASE_URL}/traguardi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  check(
    !pg.url().includes("/traguardi"),
    `senza sessione /traguardi non si apre (finito su ${pg.url().replace(BASE_URL, "")})`,
  );

  {
    await pg.goto(`${BASE_URL}/dev/traguardi-preview`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await pg.waitForSelector('[data-testid="pagina-traguardi"]', { timeout: 20_000 });
    check(true, "la pagina dei traguardi si disegna");

    await pg.waitForSelector('[data-testid="traguardi-cronologia"]', { timeout: 20_000 });
    const testo = await pg.textContent('[data-testid="pagina-traguardi"]');

    check(testo.includes("Livello Artigiano"), "il livello e' scritto in parole");
    check(testo.includes("Percorso Crea completato"), "il percorso dice che e' completato");
    check(testo.includes("settimana 2026-W31"), "la sfida porta la sua settimana");

    // ⚠️ L'ORDINE sullo schermo, non nell'array.
    const generi = await pg.$$eval('[data-testid^="traguardo-"]', (n) =>
      n.map((x) => x.getAttribute("data-testid")),
    );
    check(generi.length === 4, `quattro traguardi in pagina (${generi.length})`);
    check(
      generi[0] === "traguardo-livello" && generi.at(-1) === "traguardo-percorso",
      `il piu' recente in cima, quello senza data in fondo (${generi.join(", ")})`,
    );
    const senzaData = await pg.textContent('[data-testid^="traguardo-"]:last-of-type');
    check(
      testo.includes("data non registrata"),
      "la riga senza data lo dice, invece di inventarne una",
    );
    check(Boolean(senzaData), "l'ultima riga si legge");

    // ⚠️ LA PAROLA.
    check(
      testo.includes("registrato"),
      "la pagina dice «registrato», non «raggiunto»",
    );
    check(
      !/raggiunto il \d/.test(testo),
      "⚠️ NON scrive «raggiunto il <data>»: quella data non ce l'ha nessuno",
    );
    check(
      testo.includes("30 luglio 2026"),
      "dice da quando la registrazione e' attiva",
    );

    check(
      (await pg.locator('[data-testid="traguardi-attestato-level"]').count()) === 1,
      "l'attestato del livello e' collegato alla sua pagina di verifica",
    );
    const href = await pg.getAttribute('[data-testid="traguardi-attestato-level"]', "href");
    check(href === "/attestato/tok-livello", `il collegamento porta al token giusto (${href})`);
  }

  check(erroriJs.length === 0, `nessun errore JavaScript (${erroriJs.join(" | ") || "nessuno"})`);
} finally {
  await browser.close();
}

console.log(
  `\nTraguardi: ${fallite.length === 0 ? "tutte le verifiche superate" : `${fallite.length} FALLITE`}`,
);
if (fallite.length) {
  for (const f of fallite) console.log(" ·", f);
  process.exit(1);
}
