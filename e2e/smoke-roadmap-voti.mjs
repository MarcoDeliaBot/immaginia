// ─────────────────────────────────────────────────────────────────────────────
// IL VOTO SULLA ROADMAP (2/8, voce 8) — PROVA IN BROWSER.
//
// Le prove pure verificano le REGOLE. Quello che non possono verificare e' la
// cosa che qui fa il danno: **un voto che si vede sullo schermo e non c'e' nel
// database**. Il pulsante e' ottimistico — il numero si muove subito, perche'
// un contatore che aspetta la rete sembra rotto — e la parte delicata e' il
// ritorno indietro quando il server rifiuta. Quel difetto non da' nessun
// errore: la persona vede il suo voto, ricarica, e non c'e' piu'.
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

const RICHIESTE = [
  { id: "r-arrivo", titolo: "Esporta in SVG", stato: "in-arrivo", voti: 12, votata: false },
  { id: "r-prop", titolo: "Modelli per volantini", stato: "proposto", voti: 5, votata: false },
  { id: "r-fatto", titolo: "Codici QR", stato: "fatto", voti: 40, votata: false },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
const erroriJs = [];

/** Il server rifiuta? Serve a provare il ritorno indietro. */
let rifiuta = null;
let ultimoCorpo = null;

try {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => erroriJs.push(String(e).slice(0, 160)));

  await pg.route("**/api/roadmap**", async (route) => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/voto")) {
      ultimoCorpo = JSON.parse(route.request().postData() || "{}");
      if (rifiuta) return json({ error: rifiuta }, rifiuta === "serve-accesso" ? 401 : 403);
      // ⚠️ IL FINTO SERVER TIENE LO STATO, come quello vero. La prima versione
      // rispondeva sempre partendo dal numero iniziale: dopo un voto e un
      // ritiro tornava 4 invece di 5, e la prova ha segnalato un difetto che
      // era suo. Un mock che mente fa cercare il difetto nel posto sbagliato.
      const id = url.pathname.split("/").at(-2);
      const richiesta = RICHIESTE.find((r) => r.id === id);
      if (richiesta && ultimoCorpo.voto !== richiesta.votata) {
        richiesta.voti += ultimoCorpo.voto ? 1 : -1;
        richiesta.votata = ultimoCorpo.voto;
      }
      return json({
        data: { ok: true, voti: richiesta?.voti ?? 0, votata: ultimoCorpo.voto },
      });
    }
    return json({ data: RICHIESTE });
  });

  await pg.goto(`${BASE_URL}/roadmap`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="roadmap-richieste"]', { timeout: 20_000 });
  check(true, "l'elenco delle richieste si disegna");

  const righe = await pg.$$eval('[data-testid^="roadmap-richiesta-"]', (n) =>
    n.map((x) => x.getAttribute("data-testid")),
  );
  check(righe.length === 3, `tre richieste in pagina (${righe.length})`);
  // ⚠️ L'ORDINE sullo schermo: prima cio' che arriva, poi il proposto, in fondo
  // il fatto — anche se il fatto ha molti piu' voti.
  check(
    righe[0] === "roadmap-richiesta-r-arrivo" && righe.at(-1) === "roadmap-richiesta-r-fatto",
    `⚠️ l'ordine e' per stato, non per voti (${righe.join(", ")})`,
  );

  const fatto = pg.locator('[data-testid="roadmap-voto-r-fatto"]');
  check(await fatto.isDisabled(), "⚠️ una richiesta gia' fatta non si vota");

  // ── IL VOTO CHE FUNZIONA ──
  const bottone = pg.locator('[data-testid="roadmap-voto-r-prop"]');
  check((await bottone.textContent()).includes("5"), "il contatore parte dal numero vero");
  await bottone.click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="roadmap-voto-r-prop"]')?.textContent?.includes("6"),
    { timeout: 10_000 },
  );
  check(ultimoCorpo?.voto === true, "il clic manda `voto: true`");
  check(
    (await bottone.getAttribute("aria-pressed")) === "true",
    "il pulsante dice a chi non vede che il voto c'e'",
  );

  // ── E IL VOTO CHE SI RITIRA ──
  await bottone.click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="roadmap-voto-r-prop"]')?.textContent?.includes("5"),
    { timeout: 10_000 },
  );
  check(ultimoCorpo?.voto === false, "un secondo clic ritira il voto, non ne aggiunge un altro");

  // ── ⚠️ IL RITORNO INDIETRO, che e' la ragione di questo file ──
  rifiuta = "serve-accesso";
  await bottone.click();
  await pg.waitForSelector('[data-testid="roadmap-voto-messaggio"]', { timeout: 10_000 });
  const messaggio = await pg.textContent('[data-testid="roadmap-voto-messaggio"]');
  check(
    messaggio.includes("account"),
    `a chi non e' entrato si offre di entrare («${messaggio.trim()}»)`,
  );
  check(
    (await bottone.textContent()).includes("5"),
    "⚠️ il numero TORNA com'era: un voto rifiutato non resta sullo schermo",
  );
  check(
    (await bottone.getAttribute("aria-pressed")) === "false",
    "e il pulsante torna spento",
  );

  // ── La frase che impedisce il fraintendimento ──
  const testo = await pg.textContent('[data-testid="roadmap-user-requests"]');
  check(
    testo.includes("Non fanno partire il lavoro da soli"),
    "⚠️ la pagina dice che il voto ORDINA e non promuove",
  );

  check(erroriJs.length === 0, `nessun errore JavaScript (${erroriJs.join(" | ") || "nessuno"})`);
} finally {
  await browser.close();
}

console.log(
  `\nVoto sulla roadmap: ${fallite.length === 0 ? "tutte le verifiche superate" : `${fallite.length} FALLITE`}`,
);
if (fallite.length) {
  for (const f of fallite) console.log(" ·", f);
  process.exit(1);
}
