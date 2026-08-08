// ─────────────────────────────────────────────────────────────────────────────
// LA DASHBOARD DIMAGRITA DEVE ANCORA FUNZIONARE (8/8, voce 82)
//
// Il lavoro di questa voce ha tolto 40.076 byte dal pacchetto iniziale della
// pagina che tutti aprono per prima. Tre mosse, e ognuna può rompere qualcosa
// che nessun controllo statico vede:
//
//   1. **`date-fns` fuori, `Intl` dentro.** Un metro che conta i byte è verde
//      anche se sulle schede non compare più nessuna data. Qui si legge quello
//      che c'è scritto.
//   2. **La riga finale (Quest + Controllo qualità) caricata dopo.** `ssr:false`
//      vuol dire che quei due pannelli NON stanno nell'HTML del server: se il
//      pezzo differito non arrivasse, la pagina resterebbe con due scheletri
//      grigi per sempre — e la build sarebbe verde.
//   3. **Il menu dei formati social caricato al clic.** Stessa famiglia: si
//      apre o non si apre.
//
// ── E LA COSA CHE QUESTA PROVA GUARDA E NESSUN'ALTRA GUARDAVA ──
// Prima le date erano in **inglese per trentuno lingue su trentadue**: il
// codice caricava solo il vocabolario italiano, e chi aveva l'interfaccia in
// tedesco leggeva «about 2 hours ago» in mezzo a una pagina tradotta. Non è mai
// stato segnalato da nessuno perché **chi lo vede non sa che dovrebbe essere
// diverso**. Qui la stessa scheda si legge in tre lingue e le tre risposte
// devono essere diverse fra loro.
//
// ⚠️ Controllo positivo obbligatorio: se il browser di prova non avesse le
// lingue installate, «tutte diverse» fallirebbe per il motivo sbagliato. Prima
// di tutto si verifica che l'italiano sappia dire «fa».
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const URL = `${BASE_URL}/dev/dashboard-preview`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

/** Apre l'anteprima in una lingua e restituisce le date delle schede. */
const dateIn = async (lingua, coda = "") => {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    locale: "en-US",
  });
  await ctx.addInitScript((l) => {
    try {
      localStorage.setItem("immaginia.lang", l);
    } catch {}
  }, lingua);
  const pg = await ctx.newPage();
  // Senza database `/api/quest` risponde male e il pannello si nasconde da
  // solo (`if (failed) return null`): una prova che aspettasse il pannello
  // senza questa finta misurerebbe il database, non il caricamento differito.
  await pg.route("**/api/quest", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      // Stessa forma usata da `test-cockpit`: a questa prova non interessa il
      // contenuto di Quest, interessa che il pezzo differito ARRIVI.
      body: JSON.stringify({
        ok: true,
        version: "quest-v2.0",
        quest: {
          xp: 291,
          level: { name: "quest.level.artisan", xp: 200 },
          nextLevel: { name: "quest.level.author", xp: 500 },
          paths: [
            { path: "create", achieved: 5, total: 9, xp: 180 },
            { path: "explore", achieved: 2, total: 10, xp: 60 },
            { path: "contribute", achieved: 1, total: 10, xp: 30 },
            { path: "work", achieved: 0, total: 8, xp: 0 },
          ],
          next: { id: "quest.opens.100", progress: 44, target: 100, ratio: 0.44 },
          achievements: [
            { id: "quest.projects.1", path: "create", achieved: true, progress: 12, target: 1 },
          ],
        },
      }),
    }),
  );
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).split("\n")[0]));
  pg.on("console", (m) => {
    if (m.type() === "error") errori.push(m.text().split("\n")[0]);
  });
  await pg.goto(URL + coda, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // La data compare solo DOPO il montaggio (vedi `orologio` in projects-view:
  // server e browser hanno due orologi e l'HTML deve combaciare), quindi si
  // aspetta che il primo riquadro abbia scritto qualcosa.
  await pg.waitForFunction(
    () => {
      const n = document.querySelector('[data-testid="card-quando"]');
      return !!n && (n.textContent || "").trim().length > 0;
    },
    { timeout: 30_000 },
  );
  const date = await pg.$$eval('[data-testid="card-quando"]', (nodi) =>
    nodi.map((n) => (n.textContent || "").trim()),
  );
  return { ctx, pg, date, errori };
};

console.log("\n── 1. le date ci sono ancora, e sono in italiano ──");
const it = await dateIn("it");
check(it.date.length >= 6, `le schede scrivono la data (${it.date.length} riquadri)`);
check(
  it.date.every((d) => d.length > 0),
  `nessuna data vuota (${it.date.slice(0, 4).join(" · ")})`,
);
// CONTROLLO POSITIVO: se questo cade, le prove sulle lingue qui sotto non
// stanno misurando il codice, stanno misurando un browser senza vocabolari.
check(
  it.date.some((d) => /\bfa\b|ieri|adesso|ora/i.test(d)),
  `controllo positivo: l'italiano dice «fa» o «ieri» (${it.date[0]})`,
);
// I dati dell'anteprima sono fissi (1, 3, 8, 26, 30, 50 e 400 ore fa), ma
// l'ordine dei riquadri NON è quello: la vista li raggruppa per sezioni. Quindi
// si guarda l'INSIEME, non la prima casella — un indice qui sarebbe una prova
// che passa oggi e cade al primo progetto aggiunto all'anteprima.
check(it.date.includes("1 ora fa"), `il progetto di un'ora fa dice «1 ora fa» (${it.date.join(" · ")})`);
check(it.date.includes("3 ore fa"), "quello di tre ore dice «3 ore fa»");
// 26 e 30 ore fa: entrambi «ieri». È la scala che decide, e se sbagliasse
// gradino direbbero «26 ore fa» o «2 giorni fa».
check(
  it.date.filter((d) => d === "ieri").length === 2,
  `i due progetti di ieri dicono «ieri» (${it.date.filter((d) => d === "ieri").length})`,
);
check(it.date.includes("2 settimane fa"), "quello di 400 ore dice «2 settimane fa»");

console.log("\n── 2. le altre trentuno lingue non leggono più l'inglese ──");
const de = await dateIn("de");
const en = await dateIn("en");
check(en.date.includes("1 hour ago"), `l'inglese dice «1 hour ago» (${en.date.join(" · ")})`);
check(de.date.includes("vor 1 Stunde"), `il tedesco dice «vor 1 Stunde» (${de.date.join(" · ")})`);
// La riga che descrive il difetto chiuso: le tre lingue devono dare tre
// risposte DIVERSE sugli stessi identici dati. Prima ne davano due.
const tre = new Set([it.date.join("|"), de.date.join("|"), en.date.join("|")]);
check(tre.size === 3, `italiano, tedesco e inglese danno tre risposte diverse (${tre.size}/3)`);
check(
  /gestern/i.test(de.date.join(" ")),
  `il tedesco dice «gestern», non «yesterday» (${de.date.slice(0, 4).join(" · ")})`,
);

console.log("\n── 3. la riga finale VERA: i pezzi caricati dopo arrivano ──");
// ⚠️ Si apre con `?riga=1`, che monta `DashboardFooterRow` — il componente che
// la Dashboard usa davvero. Senza quel parametro l'anteprima ricostruisce la
// riga a mano con i due pannelli importati in modo normale: guardando LEI si
// misurerebbe una copia, non il caricamento differito. È il difetto che questa
// prova è nata trovando.
const riga = await dateIn("it", "?riga=1");
// Prima di tutto: l'HTML del SERVER non deve contenerli. Se ce li avesse, il
// differimento non starebbe avvenendo e questa prova sarebbe verde a vuoto.
const htmlServer = await fetch(`${URL}?riga=1`).then((r) => r.text());
check(
  !htmlServer.includes('data-testid="quest-panel"'),
  "i due pannelli NON sono nell'HTML del server (è questo che toglie i byte)",
);
for (const [testid, nome] of [
  ["quest-panel", "Quest"],
  ["quality-panel", "Controllo qualità"],
]) {
  const arrivato = await riga.pg
    .waitForSelector(`[data-testid="${testid}"]`, { timeout: 30_000 })
    .then(() => true)
    .catch(() => false);
  check(arrivato, `${nome} arriva comunque, caricato dopo`);
}
const erroriRiga = riga.errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
check(erroriRiga.length === 0, `la riga vera non produce errori (${erroriRiga.slice(0, 2).join(" | ") || "nessuno"})`);
await riga.ctx.close();

console.log("\n── 4. il menu dei formati social si apre ancora ──");
// Stesso pulsante che usa `smoke-social-picker`: la chiave della traduzione È
// il nome del formato, quindi il `data-testid` la contiene.
const bottone = await it.pg.$('[data-testid="dash-preset-dash.preset.post"]');
if (bottone) {
  check(
    (await it.pg.locator('[data-testid="social-picker"]').count()) === 0,
    "prima del clic il menu non è nella pagina (è questo che pesa meno)",
  );
  await bottone.click();
  const aperto = await it.pg
    .waitForSelector('[data-testid="social-picker"]', { timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  check(aperto, "il menu dei formati social si apre al clic (caricato al momento)");
} else {
  check(false, "il pulsante dei formati social non è nell'anteprima");
}

console.log("\n── 5. nessun errore di pagina, idratazione compresa ──");
for (const [nome, giro] of [["it", it], ["de", de], ["en", en]]) {
  const veri = giro.errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
  check(veri.length === 0, `${nome}: zero errori (${veri.slice(0, 2).join(" | ") || "nessuno"})`);
}

for (const giro of [it, de, en]) await giro.ctx.close();
await browser.close();

console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
