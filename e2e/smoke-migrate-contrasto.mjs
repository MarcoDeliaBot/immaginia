import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// IL RIQUADRO DELLA MIGRAZIONE SI LEGGE, IN TUTTI E DUE I TEMI (9/8)
//
// ── PERCHE' ESISTE ──
// Il 9/8 il riquadro ha guadagnato una riga di spiegazione — quella che dice
// che il numero e' delle voci del codice PUBBLICATO, e che se non cambia dopo
// un rilascio stai guardando la versione di prima. E' la riga che risponde alla
// domanda «la migrazione ha funzionato?», quindi va letta davvero.
//
// ⚠️ E il fondo del riquadro NON e' bianco: e' `--adm-ok-soft`, cioe' verde
// tenue. Il grigio secondario (`--adm-muted`) ci finisce sotto il 4,5:1 in tutti
// e due i temi — calcolato a mano prima di scrivere la riga, e misurato qui.
//
// ⚠️ IL CONTRASTO SI MISURA DIPINGENDO, NON LEGGENDO LA STRINGA. I token sono
// in `oklch(...)`, e `getComputedStyle` li restituisce cosi': una sonda che li
// interpreta come RGB da' numeri inventati (successo l'8/8: diceva 1,00 fra
// testo e fondo). Qui i colori si dipingono su una tela e si leggono i pixel.
//
// ⚠️ E LA SONDA PORTA IL SUO CONTROLLO POSITIVO: bianco su nero deve dare
// 21,00 e `#767676` su bianco 4,54. Senza, «tutto a posto» puo' voler dire
// «la misura e' rotta» — ed e' successo.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
const check = (ok, msg) => {
  console.log(ok ? `  OK ${msg}` : `  FAIL ${msg}`);
  if (!ok) fallite.push(msg);
};

const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });

try {
  // ⚠️ SI INTERCETTA LA CHIAMATA E SI PREME IL PULSANTE PER DAVVERO. La prima
  // stesura leggeva i token del tema (`--adm-muted`, `--adm-ok-soft`) da una
  // pagina che il pannello **non conteneva**: sarebbe rimasta verde anche se il
  // componente avesse scritto una classe qualunque. Misurava un'altra cosa.
  // Adesso il riquadro di esito viene reso davvero, e i colori si leggono da
  // `getComputedStyle` dell'elemento vero.
  await pg.route("**/api/admin/migrate", (rotta) =>
    rotta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, tables: ["consenso_ordine", "consenso_ordine.lingua"] }),
    }),
  );

  await pg.goto(`${BASE_URL}/dev/admin-ui`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="demo-migrazione"]', { timeout: 30_000 });
  await pg.locator('[data-testid="demo-migrazione"] button').first().click();
  await pg.waitForSelector('[data-testid="migrate-table-consenso_ordine.lingua"]', {
    timeout: 20_000,
  });

  // La riga di spiegazione esiste e dice la cosa giusta: è quella che risponde
  // a «la migrazione ha funzionato?» quando il numero non cambia.
  const spiegazione = pg.locator('[data-testid="migrate-nota"]');
  check((await spiegazione.count()) === 1, "il riquadro porta la riga che spiega il numero");
  check(
    /codice/i.test(await spiegazione.innerText()),
    "e dice che il numero viene dal codice pubblicato",
  );
  const verdetto = await pg
    .locator('[data-testid="demo-migrazione"]')
    .innerText();
  check(
    /voci applicate/i.test(verdetto) && !/verificate/i.test(verdetto),
    "il verdetto dice «applicate», non «verificate»",
  );

  // La sonda: due colori dipinti su una tela, letti come pixel, e la formula
  // del contrasto WCAG sulla luminanza relativa.
  //
  // ⚠️ SI MISURANO TUTTI E DUE I TEMI. Il tema chiaro ridefinisce `--adm-fg` e
  // `--adm-muted`, quindi un numero buono su uno non dice niente sull'altro —
  // e nessuno guarda la console con tutti e due i temi nello stesso pomeriggio.
  const misuraTema = () => pg.evaluate(() => {
    const nota = document.querySelector('[data-testid="migrate-nota"]');
    if (!nota) throw new Error("la riga di spiegazione non c'e': non c'e' niente da misurare");
    const stile = getComputedStyle(nota);
    // Il fondo colorato sta sul riquadro, non sul paragrafo: si risale finché
    // non si trova qualcosa di dipinto, come fa l'occhio.
    let dietro = nota.parentElement;
    while (dietro && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(dietro).backgroundColor)) {
      dietro = dietro.parentElement;
    }
    const sfondo = dietro ? getComputedStyle(dietro).backgroundColor : "#ffffff";
    const tela = document.createElement("canvas");
    tela.width = tela.height = 1;
    const c = tela.getContext("2d", { willReadFrequently: true });
    const pixel = (colore) => {
      c.clearRect(0, 0, 1, 1);
      c.fillStyle = colore;
      c.fillRect(0, 0, 1, 1);
      return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const lum = ([r, g, b]) => {
      const f = (v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const rapporto = (a, b) => {
      const [x, y] = [lum(pixel(a)), lum(pixel(b))].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    const verdetto = document.querySelector('[data-testid="migrate-verdetto"]');

    return {
      // ⚠️ I DUE CONTROLLI POSITIVI. Se questi due numeri non tornano, tutto il
      // resto di questa prova non vuol dire niente.
      biancoSuNero: rapporto("#ffffff", "#000000"),
      grigioSuBianco: rapporto("#767676", "#ffffff"),
      // E le coppie VERE, lette dagli elementi resi.
      notaSuRiquadro: rapporto(stile.color, sfondo),
      verdettoSuRiquadro: verdetto
        ? rapporto(getComputedStyle(verdetto).color, sfondo)
        : 0,
      sfondo,
      coloreNota: stile.color,
      // ⚠️ IL FONDO DI UN ESITO RIUSCITO DEVE ESSERE VERDE, e fino al 9/8 era
      // ROSA. `color-mix(in oklch, verde 14%, bianco)` interpola la TINTA, e il
      // bianco non ne ha una: il risultato usciva a tinta 22. Si legge nei
      // pixel, non nella stringa — la stringa sembrava giusta a tutti.
      sfondoRgb: pixel(sfondo),
    };
  });

  const r2 = (n) => Math.round(n * 100) / 100;

  for (const tema of ["scuro", "chiaro"]) {
    await pg.evaluate((t) => {
      if (t === "chiaro") document.documentElement.setAttribute("data-adm-tema", "chiaro");
      else document.documentElement.removeAttribute("data-adm-tema");
    }, tema);

    const m = await misuraTema();

    // ⚠️ I DUE CONTROLLI POSITIVI, RIFATTI A OGNI TEMA. Non dipendono dai token
    // — proprio per questo dicono se la sonda sta ancora funzionando.
    check(r2(m.biancoSuNero) === 21, `[${tema}] controllo positivo: bianco su nero = ${r2(m.biancoSuNero)} (atteso 21)`);
    check(
      Math.abs(m.grigioSuBianco - 4.54) < 0.02,
      `[${tema}] controllo positivo: #767676 su bianco = ${r2(m.grigioSuBianco)} (atteso 4,54)`,
    );

    // ⚠️ E' la riga per cui esiste questa prova. La prima stesura del pannello
    // usava `--adm-fg` perche' avevo CALCOLATO a mano che il grigio secondario
    // finisse sotto soglia sul fondo verde, e l'avevo pure scritto in un
    // commento. Misurato: 5,35 sul tema scuro, 4,73 sul chiaro — il calcolo era
    // sbagliato e il commento era falso. Il numero adesso lo dice la macchina.
    check(
      m.notaSuRiquadro >= 4.5,
      `[${tema}] la riga di spiegazione si legge (${r2(m.notaSuRiquadro)} ≥ 4,5) — ${m.coloreNota} su ${m.sfondo}`,
    );
    check(
      m.verdettoSuRiquadro >= 4.5,
      `[${tema}] e il verdetto sopra di lei (${r2(m.verdettoSuRiquadro)} ≥ 4,5)`,
    );

    // ⚠️ E IL RIQUADRO DI UN ESITO RIUSCITO E' VERDE, non rosa. Il verde ha piu'
    // verde che rosso: e' l'asserzione piu' stupida possibile, ed e' esattamente
    // quella che mancava mentre il fondo usciva a tinta 22.
    const [r, g, b] = m.sfondoRgb;
    check(
      g > r,
      `[${tema}] il fondo dell'esito riuscito tira al verde, non al rosa (rgb ${r} ${g} ${b})`,
    );
  }
  await pg.evaluate(() => document.documentElement.removeAttribute("data-adm-tema"));
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nContrasto del riquadro migrazione: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nContrasto del riquadro migrazione: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
