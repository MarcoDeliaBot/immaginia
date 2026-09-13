// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
import { chromium } from "playwright";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LE AGGIUNTE DEL 27/7 FANNO DAVVERO QUALCOSA (prova in browser).
//
// Nata da un controllo, non da una richiesta. Rileggendo la giornata è venuto
// fuori che di cinque funzioni consegnate **quattro non avevano nessuna prova
// che fossero raggiungibili e funzionanti**: solo le maschere pronte ce
// l'avevano.
//
// È esattamente la classe di difetto che sul timbro clone è costata TRE
// consegne. Ogni volta `tsc` era pulito, gli unitari verdi, il contratto dei
// plugin al completo — e lo strumento non si poteva usare. Nessuno di quei
// controlli guarda la sola cosa che conta: **che premendo un pulsante succeda
// qualcosa di visibile**.
//
// Qui si verificano tre cose per ciascuna aggiunta: che il pannello si apra,
// che il comando ci sia, e che **il foglio cambi**. Non che la funzione
// esista: che faccia.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
const pg = await ctx.newPage();

// 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
// default è la lista semplice (decisione di Marco 13/9) e la Canva si
// sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
// provare esattamente ciò che provava.
pg.addInitScript(() => {
  try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
});

await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "T", email: "e@t.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);

const quantiOggetti = () =>
  pg.evaluate(() => window.__ed.canvas.getObjects().length);

try {
  const registroEditor = await apriEditorReale(pg);
  // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
  // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
  // inattesa arriva durante la suite, non al suo avvio.
  await pretendiNessunaInattesa(registroEditor);
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // ── ELEMENTI: statistiche · TESTI: blocchi (voce 176) ────────────────────
  await pg.locator('[data-testid="sidebar-shapes"]').click();
  // Voce 176 (19/8): le statistiche hanno una categoria loro — si entra dalla
  // card, non scorrendo il pannello fino in fondo.
  await pg.locator('[data-testid="cat-card-numbers"]').click();
  const pannello = pg.locator('[data-testid="stats-section"]');
  await pannello.waitFor({ state: "visible", timeout: 10_000 });
  check(await pannello.isVisible(), "la vista Numeri contiene le statistiche");

  const primaStat = await quantiOggetti();
  await pg.locator('[data-testid="stat-ring"]').click();
  await pg.waitForTimeout(300);
  check(
    (await quantiOggetti()) === primaStat + 1,
    "«Anello» mette davvero una statistica sul foglio",
  );

  // Il valore scelto PRIMA deve finire nella forma: se il cursore non arrivasse
  // al disegno, la statistica nascerebbe sempre uguale e nessuno capirebbe
  // perche' il cursore non serve a niente.
  const testoAnello = await pg.evaluate(() => {
    const g = window.__ed.canvas.getObjects().at(-1);
    const testi = (g?.getObjects?.() ?? []).filter((o) => o.type === "textbox");
    return testi.map((o) => o.text).join(" ");
  });
  check(/\d+%/.test(testoAnello), `l'anello porta la percentuale scelta (${testoAnello})`);

  const primaBlocco = await quantiOggetti();
  // Voce 176 (26/8): i blocchi di contenuto NON stanno piu' in Elementi — la
  // card della 144-A e' sparita e la sezione vive sotto i Testi. Si cambia
  // pannello, e si controlla prima che di la' non sia rimasta un'ombra:
  // spostare una funzione senza guardare la stanza che si svuota e' il modo
  // classico di lasciarne due mezze.
  check(
    (await pg.locator('[data-testid="cat-card-blocks"]').count()) === 0,
    "176: in Elementi non c'e' piu' la card «Blocchi»",
  );
  await pg.locator('[data-testid="sidebar-text"]').click();
  await pg.locator('[data-testid="blocks-section"]').waitFor({ state: "visible", timeout: 10_000 });
  await pg.locator('[data-testid="blocks-section"]').scrollIntoViewIfNeeded();
  await pg.locator('[data-testid="block-header"]').click();
  await pg.waitForTimeout(400);
  check(
    (await quantiOggetti()) === primaBlocco + 1,
    "«Intestazione» lascia cadere davvero un blocco nel foglio",
  );

  // «I miei blocchi»: si salva la selezione e si ritrova nell'elenco.
  await pg.evaluate(() => {
    const ultimo = window.__ed.canvas.getObjects().at(-1);
    window.__ed.canvas.setActiveObject(ultimo);
    window.__ed.canvas.requestRenderAll();
  });
  await pg.locator('[data-testid="block-save-name"]').fill("La mia intestazione");
  await pg.locator('[data-testid="block-save"]').click();
  await pg.waitForTimeout(250);
  check(
    (await pg.locator('[data-testid="my-blocks"] li').count()) === 1,
    "il blocco salvato compare fra «i miei blocchi»",
  );
  const primaRiuso = await quantiOggetti();
  await pg.locator('[data-testid="my-blocks"] li button').first().click();
  await pg.waitForTimeout(400);
  check(
    (await quantiOggetti()) === primaRiuso + 1,
    "e rimetterlo sul foglio funziona: e' il motivo per cui lo si salva",
  );

  // ── STILI: ricolorare tutto il disegno ───────────────────────────────────
  await pg.locator('[data-testid="palette-section"]').waitFor({ state: "attached" }).catch(() => {});
  const stili = pg.locator('[data-testid="sidebar-styles"]');
  if (await stili.count()) await stili.click();
  else await pg.evaluate(() => window.__setActiveTool?.("styles"));
  const sezione = pg.locator('[data-testid="palette-section"]');
  await sezione.scrollIntoViewIfNeeded();
  check(await sezione.isVisible(), "il pannello Stili contiene la ricolorazione");

  const primaColori = await pg.evaluate(() =>
    window.__ed.canvas.getObjects().map((o) => String(o.fill ?? "")).join("|"),
  );
  await pg.locator('[data-testid="palette-theme-notte"]').click();
  await pg.waitForTimeout(600);
  const dopoColori = await pg.evaluate(() =>
    window.__ed.canvas.getObjects().map((o) => String(o.fill ?? "")).join("|"),
  );
  check(
    dopoColori !== primaColori,
    "scegliere una tavolozza ricolora davvero il disegno",
  );
  check(
    (await pg.locator('[data-testid="palette-notice"]').count()) === 1,
    "e dice quanti cambi ha fatto, invece di lasciare il dubbio",
  );

  // ── L'ANTEPRIMA DEGLI STRUMENTI NON RITAGLIA, E SI INGRANDISCE (9/8) ──────
  // Segnalato da Marco: «Rimozione sfondo» disegnava l'anteprima in un riquadro
  // `aspect-square` con `object-cover`, cioe' la RITAGLIAVA — «la vedo
  // quadrata, ma l'immagine e' rettangolare… non va bene per chi ci lavora».
  //
  // La foto di prova e' 900x300 apposta: e' il **controllo negativo** di questa
  // sezione. Col difetto dentro, il rapporto misurato sarebbe 1,00 (il
  // quadrato) invece di 3,00, e la prima asserzione sarebbe rossa. Si misurano
  // i PIXEL renderizzati, non le classi CSS: una classe giusta con un genitore
  // sbagliato disegna comunque storto.
  const LARGA = 900;
  const ALTA = 300;
  await pg.evaluate(
    ([l, a]) => {
      const c = document.createElement("canvas");
      c.width = l;
      c.height = a;
      const x = c.getContext("2d");
      x.fillStyle = "#EF4444";
      x.fillRect(0, 0, l, a);
      // Gli angoli scuri: sono la parte che un ritaglio quadrato butta via.
      x.fillStyle = "#111827";
      x.fillRect(0, 0, 40, 40);
      x.fillRect(l - 40, a - 40, 40, 40);
      window.__ed.canvas.discardActiveObject();
      window.__ed.addImage(c.toDataURL("image/png"));
    },
    [LARGA, ALTA],
  );
  await pg.waitForSelector('[data-testid="toolbar-remove-bg"]', { timeout: 15_000 });
  await pg.locator('[data-testid="toolbar-remove-bg"]').click();
  await pg.waitForSelector('[data-testid="anteprima-foto"]', { timeout: 15_000 });

  const anteprima = await pg.evaluate(() => {
    const f = document.querySelector('[data-testid="anteprima-foto"]');
    const r = f.getBoundingClientRect();
    return {
      larga: r.width,
      alta: r.height,
      naturale: f.naturalWidth / f.naturalHeight,
      misure: document
        .querySelector('[data-testid="anteprima-misure"]')
        ?.textContent?.replace(/\s+/g, " ")
        .trim(),
    };
  });
  const rapporto = anteprima.larga / anteprima.alta;
  check(
    Math.abs(rapporto - LARGA / ALTA) < 0.05,
    `l'anteprima ha le proporzioni VERE della foto (${rapporto.toFixed(2)} contro ${(LARGA / ALTA).toFixed(2)}; col riquadro quadrato di prima sarebbe 1,00)`,
  );
  check(
    Math.abs(rapporto - anteprima.naturale) < 0.05,
    "e le prende dall'immagine, non da una misura scritta a mano",
  );
  check(
    anteprima.misure === `${LARGA} × ${ALTA} px`,
    `l'anteprima dichiara le misure vere in pixel (${anteprima.misure})`,
  );

  // ── E ORA LA LENTE: «devo capire se sto facendo un buon lavoro» ───────────
  const largaGrande = () =>
    pg.evaluate(
      () =>
        document
          .querySelector('[data-testid="anteprima-grande-foto"]')
          ?.getBoundingClientRect().width ?? 0,
    );

  await pg.locator('[data-testid="anteprima-ingrandisci"]').click();
  await pg.waitForSelector('[data-testid="anteprima-grande-foto"]', { timeout: 10_000 });
  const adattata = await largaGrande();
  check(
    adattata > anteprima.larga * 1.5,
    `aprendo la lente la foto e' molto piu' grande del pannello (${Math.round(adattata)} px contro ${Math.round(anteprima.larga)})`,
  );

  // La scacchiera non e' decorazione: un alone bianco lasciato da uno scontorno
  // su fondo bianco e' INVISIBILE, e questo visore serve proprio a vederlo. La
  // classe nasce da una costante condivisa, quindi si controlla che sia arrivata
  // fino ai pixel — non che sia scritta nel sorgente.
  const fondo = await pg.evaluate(
    () =>
      getComputedStyle(
        document.querySelector('[data-testid="anteprima-grande-foto"]'),
      ).backgroundImage,
  );
  check(
    /conic-gradient/.test(fondo),
    `dietro la foto c'e' la scacchiera che rende visibile la trasparenza (${fondo.slice(0, 34)}…)`,
  );

  await pg.locator('[data-testid="anteprima-zoom-piu"]').click();
  const ingrandita = await largaGrande();
  check(ingrandita > adattata + 10, `«+» ingrandisce davvero (${Math.round(ingrandita)} px)`);

  // Il pixel vero e' la cosa che serve per giudicare un bordo: al 100% un
  // pixel dell'immagine deve occupare un pixel dello schermo, non «circa».
  await pg.locator('[data-testid="anteprima-reale"]').click();
  const reale = await largaGrande();
  check(
    Math.abs(reale - LARGA) <= 1,
    `«Dimensione reale» porta al pixel vero (${Math.round(reale)} px su ${LARGA})`,
  );
  check(
    (await pg.locator('[data-testid="anteprima-percentuale"]').innerText()) === "100%",
    "e lo dichiara: 100%",
  );

  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(250);
  check(
    (await pg.locator('[data-testid="anteprima-grande"]').count()) === 0,
    "Esc chiude la lente e riporta al pannello",
  );
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} aggiunte dell'editor: ${total - failures.length}/${total}`,
);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
