import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// I RIQUADRI COLORATI DELLA CONSOLE SI LEGGONO, E HANNO IL COLORE GIUSTO (9/8)
//
// ── PERCHE' ESISTE ──
// Il riquadro «Migrazione eseguita» aveva il fondo **ROSA** invece che verde, ed
// era cosi' da giorni. `--adm-ok-soft` mescolava `in oklch`, che interpola la
// TINTA: la superficie chiara e' bianca, e il bianco una tinta non ce l'ha —
// vale 0. Verde (tinta 158) mescolato con 0 dava tinta 22. Misurato leggendo il
// colore reso: `oklch(0.9272 0.0196 22.12)`. Corretto con `in oklab`, che
// mescola in coordinate rettangolari e non ha nessuna tinta da interpolare.
//
// ⚠️ NESSUNO L'AVEVA VISTO perche' il colore si legge come stringa, e
// `color-mix(in oklch, verde, bianco)` sembra giusto a chiunque lo rilegga.
//
// ── PERCHE' TUTTI E TRE, E NON SOLO IL VERDE ──
// La correzione ha toccato tre token — esito, avviso, guasto — ma la prima
// stesura di questa sonda ne guardava **uno**. Gli altri due erano corretti e
// non sorvegliati: sarebbero tornati rosa in silenzio. Lo stesso pannello li
// rende tutti e tre a seconda di come risponde il server, quindi non serve
// inventare nessuno stato che nel prodotto non esiste: si cambia la risposta.
//
// ⚠️ IL CONTRASTO SI MISURA DIPINGENDO, NON LEGGENDO LA STRINGA. I token sono
// in `oklch(...)` e una sonda che li interpreta come RGB da' numeri inventati
// (successo l'8/8: diceva 1,00 fra testo e fondo). E la sonda porta il suo
// CONTROLLO POSITIVO: bianco su nero = 21,00, `#767676` su bianco = 4,54.
//
// ⚠️ E SI MISURA L'ELEMENTO RESO, non le variabili del tema. La prima stesura
// leggeva i token da una pagina che il pannello **non conteneva**: sarebbe
// rimasta verde con qualunque classe scritta nel componente.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
const check = (ok, msg) => {
  console.log(ok ? `  OK ${msg}` : `  FAIL ${msg}`);
  if (!ok) fallite.push(msg);
};

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1200, height: 900 } });

// I tre stati del pannello, e il colore che ognuno deve avere. La `tinta` dice
// che cosa deve prevalere nei pixel del fondo: e' l'asserzione piu' stupida
// possibile, ed e' esattamente quella che mancava mentre il verde usciva rosa.
const STATI = [
  {
    nome: "riuscito",
    risposta: { status: 200, body: { ok: true, tables: ["consenso_ordine", "preferenza_utente"] } },
    accento: "--adm-ok",
    descrizione: "verde",
  },
  {
    nome: "serve la chiave",
    risposta: { status: 401, body: { error: "Unauthorized" } },
    accento: "--adm-amber",
    descrizione: "ambra",
  },
  {
    nome: "non riuscita",
    risposta: { status: 500, body: { ok: false, error: "database non raggiungibile" } },
    accento: "--adm-danger",
    descrizione: "rosso",
  },
];

let stato = STATI[0];
await pg.route("**/api/admin/migrate", (rotta) =>
  rotta.fulfill({
    status: stato.risposta.status,
    contentType: "application/json",
    body: JSON.stringify(stato.risposta.body),
  }),
);

/** Dipinge due colori su una tela e legge i pixel: niente stringhe. */
const misura = () =>
  pg.evaluate(() => {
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

    // ⚠️ QUALE DEI TRE ACCENTI E' IL PIU' VICINO. La prima stesura guardava i
    // canali a mano («il verde ha piu' verde che rosso»): funziona sul tema
    // chiaro, dove la superficie e' bianca, e **fallisce sullo scuro**, dove la
    // superficie e' viola e un 14% non basta a farla virare. La domanda giusta
    // non e' «di che colore e'», e' «a quale dei tre assomiglia di piu'» — ed e'
    // anche la domanda che avrebbe smascherato il fondo rosa, che assomigliava
    // al rosso mentre diceva di essere verde.
    // Si confronta la DIREZIONE della tinta rispetto alla superficie neutra:
    // il fondo tenue meno la superficie deve puntare verso il suo accento.
    const valore = (n) =>
      getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const superficie = pixel(valore("--adm-surface"));
    const direzione = (c) => {
      const p = pixel(c);
      const d = [p[0] - superficie[0], p[1] - superficie[1], p[2] - superficie[2]];
      const n = Math.hypot(...d) || 1;
      return d.map((x) => x / n);
    };

    const riquadro = document.querySelector('[data-testid="migrate-result"]');
    if (!riquadro) throw new Error("il riquadro dell'esito non c'e': niente da misurare");
    // Il fondo sta sul riquadro; se fosse trasparente si risale, come fa l'occhio.
    let dietro = riquadro;
    while (dietro && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(dietro).backgroundColor)) {
      dietro = dietro.parentElement;
    }
    const sfondo = dietro ? getComputedStyle(dietro).backgroundColor : "#ffffff";

    // Ogni testo dentro il riquadro, non solo il verdetto: la riga di
    // spiegazione e il messaggio d'errore hanno colori loro.
    const testi = [...riquadro.querySelectorAll("p, span, label, li")]
      .filter((n) => (n.textContent ?? "").trim().length > 8)
      .map((n) => ({
        testo: (n.textContent ?? "").trim().slice(0, 30),
        contrasto: rapporto(getComputedStyle(n).color, sfondo),
      }));

    return {
      biancoSuNero: rapporto("#ffffff", "#000000"),
      grigioSuBianco: rapporto("#767676", "#ffffff"),
      sfondoRgb: pixel(sfondo),
      sfondo,
      testi,
      // A quale dei tre accenti punta il fondo, dal piu' vicino al piu'
      // lontano. Il primo deve essere il suo.
      vicini: ["--adm-ok", "--adm-amber", "--adm-danger"]
        .map((n) => {
          const a = direzione(valore(n));
          const b = direzione(sfondo);
          return { nome: n, coseno: a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
        })
        .sort((x, y) => y.coseno - x.coseno),
    };
  });

const r2 = (n) => Math.round(n * 100) / 100;

try {
  await pg.goto(`${BASE_URL}/dev/admin-ui`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="demo-migrazione"]', { timeout: 30_000 });

  for (const tema of ["scuro", "chiaro"]) {
    await pg.evaluate((t) => {
      // Voce 132: l'attributo del tema e' globale (`data-tema`), non piu' della
      // sola console; e i suoi valori sono «giorno» e «notte».
      document.documentElement.setAttribute("data-tema", t === "chiaro" ? "giorno" : "notte");
    }, tema);

    for (const s of STATI) {
      stato = s;
      await pg.locator('[data-testid="demo-migrazione"] button').first().click();
      await pg.waitForSelector('[data-testid="migrate-result"]', { timeout: 20_000 });

      const m = await misura();

      // ⚠️ I due controlli positivi, rifatti a ogni giro: non dipendono dai
      // token, e proprio per questo dicono se la sonda funziona ancora.
      check(
        r2(m.biancoSuNero) === 21 && Math.abs(m.grigioSuBianco - 4.54) < 0.02,
        `[${tema}/${s.nome}] controlli positivi: 21,00 e ${r2(m.grigioSuBianco)}`,
      );

      const [r, g, b] = m.sfondoRgb;
      check(
        m.vicini[0].nome === s.accento,
        `[${tema}/${s.nome}] il fondo assomiglia al ${s.descrizione} e non ad altro ` +
          `(rgb ${r} ${g} ${b} → ${m.vicini.map((v) => v.nome.replace("--adm-", "") + " " + r2(v.coseno)).join(", ")})`,
      );

      check(m.testi.length > 0, `[${tema}/${s.nome}] c'e' del testo da misurare (${m.testi.length})`);
      const illeggibili = m.testi.filter((t) => t.contrasto < 4.5);
      check(
        illeggibili.length === 0,
        `[${tema}/${s.nome}] tutto il testo si legge (peggiore: ${r2(Math.min(...m.testi.map((t) => t.contrasto)))})${
          illeggibili.length ? " — " + illeggibili.map((t) => `«${t.testo}» ${r2(t.contrasto)}`).join(", ") : ""
        }`,
      );
    }
  }

  // La riga che spiega il numero: e' quella che risponde a «la migrazione ha
  // funzionato?» quando il conto non cambia, e si vede solo nello stato buono.
  stato = STATI[0];
  await pg.evaluate(() => document.documentElement.setAttribute("data-tema", "notte"));
  await pg.locator('[data-testid="demo-migrazione"] button').first().click();
  await pg.waitForSelector('[data-testid="migrate-nota"]', { timeout: 20_000 });
  const verdetto = await pg.locator('[data-testid="migrate-verdetto"]').innerText();
  check(
    /voci applicate/i.test(verdetto) && !/verificate/i.test(verdetto),
    "il verdetto dice «applicate», non «verificate»",
  );
  check(
    /codice/i.test(await pg.locator('[data-testid="migrate-nota"]').innerText()),
    "e la riga sotto dice che il numero viene dal codice pubblicato",
  );
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nRiquadri colorati della console: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nRiquadri colorati della console: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
