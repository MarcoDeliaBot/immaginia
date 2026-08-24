// ─────────────────────────────────────────────────────────────────────────────
// I COMPONENTI DELLA CONSOLE ADMIN (fase 3, 8/8)
//
// Gira su `/dev/admin-ui`, che rende ogni mattone in TUTTI i suoi stati.
//
// ── COSA VERIFICA, E PERCHE' COSI' ──
// Non l'esistenza: l'EFFETTO. «Il componente c'e'» e' la verifica che in questo
// progetto e' costata tre consegne. Quindi: l'interruttore premuto CAMBIA
// `aria-checked`; il cassetto aperto SPOSTA la messa a fuoco dentro e chiudendo
// la RIPORTA al pulsante; il dialogo annullato NON esegue; la tabella sotto i
// 720px SMETTE di avere un'intestazione e i nomi delle colonne ricompaiono
// accanto ai valori.
//
// ── E DUE CONTROLLI IN DIREZIONE NEGATIVA ──
// Una card senza dato deve mostrare «—» e NON uno zero: uno zero e'
// un'affermazione, e se il dato semplicemente non arriva quell'affermazione e'
// falsa. Una tabella vuota deve dirlo, non restare un rettangolo bianco.
//
// ⚠️ LE TRANSIZIONI SI SPENGONO PRIMA DI MISURARE I COLORI. Una transizione da
// 0,14s congelata a meta' restituisce un colore che non e' ne' quello di
// partenza ne' quello di arrivo: l'8/8 mi ha fatto leggere la voce attiva con
// lo stile di quella a riposo, e per poco correggevo un CSS che era giusto.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { attendiGestore } from "./idratazione.mjs";
import { TEMI, cambiaTema, controllaTema } from "./tema-sonda.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ─────────────────────────────────────────────────────────────────────────────
// IL DEBITO DELLE SUPERFICI DI NOTTE, MISURATO IL 23/8.
//
// ⚠️ CRICCHETTO, NON PERDONO. Fino al 23/8 il blocco 9 accendeva la notte
// scrivendo `data-tema` a mano: girano i token `--adm-*` e resta indietro tutto
// il resto (`--background` sul valore del giorno, nessuna classe `dark`). Quello
// che e' uscito alla prima accensione vera era li' da prima; qui si registra e
// si sorveglia, non si corregge — la grafica la decide Marco.
//   · firma NUOVA -> rossa;
//   · firma nota che PEGGIORA -> rossa;
//   · firma che sparisce -> «toglila», e basta.
// ─────────────────────────────────────────────────────────────────────────────
const DEBITO_SUPERFICI = [];

/** Quanto puo' scendere un rapporto noto prima di essere «peggiorato». */
const TOLLERANZA_SUPERFICI = 0.05;

// ⚠️ IL TEMA ENTRA NELLA FIRMA, MA SOLO DI NOTTE: cosi' una voce del giorno
// conserva la chiave che aveva prima del 23/8. Il perche' sta in
// `e2e/tema-sonda.mjs`.
const firmaSuperficie = (tema, nome) => `${tema === "notte" ? "[notte] " : ""}${nome}`;
const DEBITO_PER_FIRMA = new Map(
  DEBITO_SUPERFICI.map((d) => [firmaSuperficie(d.tema, d.nome), d]),
);
const debitoVisto = new Set();

/**
 * Il token `--background` letto di giorno: e' il metro con cui la notte
 * dimostra di essere un'altra tavolozza. Per questo il giorno gira PRIMA.
 */
const fondiDiGiorno = new Map();
/** Quante superfici ha misurato ogni tema. Prima del 23/8 la notte ne vedeva meta'. */
const misuratiPerTema = new Map();

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const SPEGNI_MOTO = () => {
  const s = document.createElement("style");
  s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
  document.head.appendChild(s);
  void document.body.offsetHeight;
};

try {
  await pg.goto(`${BASE_URL}/dev/admin-ui`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="demo-segnali"]', { timeout: 30_000 });
  await pg.evaluate(() => document.fonts?.ready);
  await pg.evaluate(SPEGNI_MOTO);

  // ── 1) i token sono arrivati: niente colori di sistema ──
  const tema = await pg.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return {
      fondo: getComputedStyle(document.querySelector(".adm")).backgroundColor,
      accento: cs.getPropertyValue("--adm-accent").trim(),
      mono: cs.getPropertyValue("--adm-font-mono").includes("JetBrains"),
    };
  });
  check(tema.accento.startsWith("oklch"), `i token sono attivi (accento ${tema.accento})`);
  check(tema.mono, "il monospazio della console e' quello giusto");

  // ── 2) la card senza dato DICE che non c'e', e non mostra uno zero ──
  const cardVuota = await pg.evaluate(() => {
    const c = [...document.querySelectorAll(".adm-card")].find(
      (e) => e.getAttribute("data-vuota") === "1",
    );
    if (!c) return null;
    return { testo: c.textContent, valore: c.querySelector(".adm-card-valore").textContent.trim() };
  });
  check(cardVuota !== null, "c'e' una card dichiarata senza dato");
  check(
    cardVuota && !/\b0\b/.test(cardVuota.valore),
    `la card senza dato NON mostra uno zero (mostra «${cardVuota?.valore}»)`,
  );
  check(
    cardVuota && cardVuota.testo.includes("Nessun dato disponibile"),
    "e dice esplicitamente che il dato non c'e'",
  );

  // ── 3) la tabella vuota e quella che carica lo dicono ──
  check(
    await pg.locator('[data-testid="tabella-vuota"]').first().isVisible(),
    "la tabella vuota mostra un messaggio, non un rettangolo bianco",
  );
  check(
    await pg.locator('[data-testid="tabella-caricamento"]').first().isVisible(),
    "e quella in caricamento lo dichiara",
  );

  // ── 4) l'interruttore CAMBIA davvero, e quello in salvataggio no ──
  //
  // ⚠️ QUESTO E' IL PRIMO CLIC DELLA SUITE, e prima di premere si aspetta che
  // React abbia agganciato il gestore. I blocchi 1-3 qui sopra si limitano a
  // LEGGERE il DOM, quindi passano anche su una pagina non ancora idratata e
  // lasciano credere che sia viva: il primo a scoprire che non lo e' e' questo.
  // Misurato il 23/8 con dodici sonde insieme sullo stesso server — questo
  // blocco e il 5 caduti nella stessa corsa, «l'interruttore cambia stato
  // (true -> true)», perche' il clic era partito nel vuoto. Il perche' e il
  // come stanno in `e2e/idratazione.mjs`, e non si ricopiano qui.
  await attendiGestore(pg, '[data-testid="demo-interruttori"] .adm-switch');
  const interruttori = pg.locator('[data-testid="demo-interruttori"] .adm-switch');
  const primaDelClic = await interruttori.first().getAttribute("aria-checked");
  await interruttori.first().click();
  await pg.waitForTimeout(120);
  const dopoIlClic = await interruttori.first().getAttribute("aria-checked");
  check(primaDelClic !== dopoIlClic, `l'interruttore cambia stato (${primaDelClic} -> ${dopoIlClic})`);
  const inSalvataggio = await pg.evaluate(() => {
    const s = [...document.querySelectorAll('[data-testid="demo-interruttori"] .adm-switch')].find(
      (e) => e.getAttribute("aria-busy") === "true",
    );
    return s ? s.disabled : null;
  });
  check(inSalvataggio === true, "quello in salvataggio non si puo' premere due volte");

  // ── 5) il filtro dice di essere premuto, non solo di essere viola ──
  const filtri = pg.locator('[data-testid="demo-filtri"] .adm-chip');
  await filtri.nth(1).click();
  await pg.waitForTimeout(120);
  check(
    (await filtri.nth(1).getAttribute("aria-pressed")) === "true" &&
      (await filtri.nth(0).getAttribute("aria-pressed")) === "false",
    "il filtro scelto e' `aria-pressed`, e l'altro no",
  );

  // ── 6) il cassetto: la messa a fuoco entra e TORNA ──
  await pg.click('[data-testid="apri-cassetto"]');
  await pg.waitForSelector('[data-testid="adm-cassetto"]', { timeout: 10_000 });
  const fuocoDentro = await pg.evaluate(
    () => !!document.activeElement?.closest('[data-testid="adm-cassetto"]'),
  );
  check(fuocoDentro, "aprendo il cassetto la messa a fuoco ci entra dentro");
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(200);
  const chiuso = (await pg.locator('[data-testid="adm-cassetto"]').count()) === 0;
  check(chiuso, "Esc lo chiude");
  const fuocoTornato = await pg.evaluate(
    () => document.activeElement?.getAttribute("data-testid") === "apri-cassetto",
  );
  check(fuocoTornato, "e la messa a fuoco torna al pulsante che l'aveva aperto");

  // ── 7) il dialogo: annullare NON esegue ──
  await pg.click('[data-testid="apri-dialogo"]');
  await pg.waitForSelector('[data-testid="adm-dialogo"]', { timeout: 10_000 });
  const distruttivoNonPieno = await pg.evaluate(() => {
    const b = document.querySelector('[data-testid="adm-dialogo-conferma"]');
    return b.classList.contains("adm-btn-guasto") && !b.classList.contains("adm-btn-primario");
  });
  check(distruttivoNonPieno, "l'azione distruttiva non e' il pulsante pieno");
  await pg.click('[data-testid="adm-dialogo-annulla"]');
  await pg.waitForTimeout(200);
  check(
    (await pg.locator('[data-testid="adm-avviso"]').count()) === 0,
    "annullando il dialogo NON succede niente (nessun avviso)",
  );

  // ── 8) confermando, invece, succede ──
  await pg.click('[data-testid="apri-dialogo"]');
  await pg.waitForSelector('[data-testid="adm-dialogo"]', { timeout: 10_000 });
  await pg.click('[data-testid="adm-dialogo-conferma"]');
  await pg.waitForTimeout(250);
  check(
    (await pg.locator('[data-testid="adm-avviso"]').count()) >= 1,
    "confermando compare l'avviso",
  );

  // ── 9) il contrasto delle superfici nuove, NEI DUE TEMI VERI, con controllo positivo ──
  //
  // ⚠️ FINO AL 23/8 LA NOTTE ERA UNA NOTTE A META', E SI DICHIARAVA INTERA.
  // Il blocco scriveva `document.documentElement.dataset.tema` a mano e
  // misurava subito. Quell'attributo e' quello giusto — la voce 132 lo ha reso
  // globale — ma da solo fa girare **solo** i token `--adm-*` di
  // `admin-tema.css`. Misurato il 23/8 su questa stessa pagina: con
  // `data-tema="notte"` scritto a mano, `--adm-bg` passa a `oklch(0.168 …)`
  // ma `--background` resta `36 33% 97%`, cioe' il valore del GIORNO, e la
  // classe `dark` non c'e' — quindi ogni `dark:` di Tailwind resta muto.
  // Meta' della tavolozza notturna non era mai stata guardata.
  //
  // ⚠️ E C'ERA UN SECONDO GUASTO, PEGGIORE PERCHE' INTERMITTENTE. Scrivere
  // l'attributo a mano e' una CORSA contro l'idratazione, e la si perde quando la
  // macchina e' carica. Misurato il 23/8: scritto `data-tema="notte"` subito dopo
  // `domcontentloaded`, tre secondi dopo il documento e' tornato a
  // `data-tema="giorno"` da solo — `TemaProvider` idrata e riapplica la scelta
  // ricordata («sistema» -> giorno), cancellando la scrittura senza un errore da
  // nessuna parte. Su macchina scarica l'idratazione finisce prima e la scrittura
  // regge; sotto carico no. La prova: nella corsa di riferimento del 23/8, con
  // sette sonde insieme sullo stesso server, il giro «scuro» ha misurato
  // rgb 221 235 226 — il VERDE CHIARO DEL GIORNO — e ha stampato OK; da sola, la
  // stessa identica revisione misurava rgb 36 46 55. Una sonda che dice il vero
  // solo quando nessuno la disturba non e' una sonda: e' un dado.
  // Il cookie piu' la ricarica non hanno questa corsa, perche' il tema c'e' gia'
  // nell'HTML che arriva dal server.
  //
  // Adesso il tema si scrive dove lo scrive il prodotto (`localStorage` piu' il
  // cookie `immaginia.tema`) e si RICARICA, perche' lo script d'avvio gira una
  // volta sola in cima al `<body>`. E prima di leggere un numero si controlla
  // che il tema sia arrivato, sul documento E sul CSS: le due braccia sono
  // spiegate in `e2e/tema-sonda.mjs`, e non si ricopiano qui perche' una copia
  // invecchia.
  //
  // ⚠️ LA RICARICA AZZERA GLI STATI dei blocchi 1-8 (cassetto, dialogo,
  // interruttore), ed e' voluto: le nove superfici misurate qui sono quelle che
  // `/dev/admin-ui` rende **a riposo**. Se un giorno una di loro smettesse di
  // esistere a pagina appena aperta, il controllo qui sotto lo dice invece di
  // saltarla in silenzio — un `null` scartato da un filtro e' esattamente il
  // modo in cui una copertura si assottiglia senza che nessuno lo veda.
  const SONDA_SUPERFICI = () => {
    const s = document.createElement("style");
    s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
    document.head.appendChild(s);
    void document.body.offsetHeight;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 8;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    const px = (c, s2) => {
      ctx.clearRect(0, 0, 8, 8);
      if (s2) {
        ctx.fillStyle = s2;
        ctx.fillRect(0, 0, 8, 8);
      }
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 8, 8);
      const d = ctx.getImageData(4, 4, 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    const hex = (p) => "#" + p.map((x) => x.toString(16).padStart(2, "0")).join("");
    const lum = ([r, g, b]) => {
      const f = (x) => {
        x /= 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const rat = (a, b) => {
      const l1 = lum(a),
        l2 = lum(b);
      const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
      return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
    };
    const su = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const cs = getComputedStyle(e);
      let p = e.parentElement,
        opaco = null;
      while (p) {
        const b = getComputedStyle(p).backgroundColor;
        if (b && b !== "rgba(0, 0, 0, 0)" && !/\/ 0\)$/.test(b)) {
          opaco = b;
          break;
        }
        p = p.parentElement;
      }
      const base = hex(px(opaco || "#fff"));
      const fondo = px(cs.backgroundColor, base);
      return rat(px(cs.color, hex(fondo)), fondo);
    };
    return {
      controllo: { bianco: rat(px("#fff"), px("#000")), grigio: rat(px("#767676"), px("#fff")) },
      misure: {
        etichetta_card: su(".adm-card-etichetta"),
        valore_card: su(".adm-card-valore"),
        intestazione_tabella: su(".adm-tabella th"),
        cella: su(".adm-tabella td"),
        chip: su(".adm-chip:not(.adm-chip-acceso)"),
        chip_acceso: su(".adm-chip-acceso"),
        bottone_primario: su(".adm-btn-primario"),
        bottone_guasto: su(".adm-btn-guasto"),
        nota_flag: su(".adm-flag-testo p"),
      },
    };
  };

  const misurePerTema = new Map();
  for (const tema of TEMI) {
    // ⚠️ Il tema si scrive e POI si ricarica: a pagina aperta lo script d'avvio
    // ha gia' girato, e scrivere il cookie dopo non fa niente.
    await cambiaTema(pg, tema.nome, BASE_URL);
    await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForSelector('[data-testid="demo-segnali"]', { timeout: 30_000 });
    await pg.evaluate(() => document.fonts?.ready);

    const { sbagliati } = await controllaTema(pg, tema.nome, fondiDiGiorno, "/dev/admin-ui");
    if (sbagliati.length) {
      // Nessun numero e' affidabile: si dice, e non si misura.
      check(false, `tema ${tema.nome}: NON APPLICATO — ${sbagliati.join(" · ")}`);
      continue;
    }

    const m = await pg.evaluate(SONDA_SUPERFICI);
    // La sonda si valida da sola: se questi due numeri non sono quelli, ogni
    // altro numero di questo blocco e' inventato.
    check(
      m.controllo.bianco === 21 && m.controllo.grigio === 4.54,
      `[${tema.nome}] la sonda del contrasto e' tarata (bianco/nero ${m.controllo.bianco}, grigio ${m.controllo.grigio})`,
    );
    const mancanti = Object.entries(m.misure).filter(([, v]) => v === null).map(([k]) => k);
    check(
      mancanti.length === 0,
      `[${tema.nome}] tutte e ${Object.keys(m.misure).length} le superfici sono in pagina${mancanti.length ? " -> mancano " + mancanti.join(", ") : ""}`,
    );
    misuratiPerTema.set(tema.nome, Object.values(m.misure).filter((v) => v !== null).length);
    misurePerTema.set(tema.nome, m.misure);
  }

  // ── IL CRICCHETTO ────────────────────────────────────────────────────────
  // Le voci in `DEBITO_SUPERFICI` sono difetti PREESISTENTI, misurati il 23/8
  // alla prima accensione vera del tema notte: non si correggono qui, perche'
  // la grafica la decide Marco. Ma una firma nuova e' rossa, e una firma nota
  // che peggiora e' rossa uguale.
  for (const tema of TEMI) {
    const misure = misurePerTema.get(tema.nome) ?? {};
    const daSegnalare = [];
    for (const [nome, valore] of Object.entries(misure)) {
      if (valore === null || valore >= 4.5) continue;
      const firma = firmaSuperficie(tema.nome, nome);
      const noto = DEBITO_PER_FIRMA.get(firma);
      if (noto) {
        debitoVisto.add(firma);
        if (valore >= noto.rapporto - TOLLERANZA_SUPERFICI) continue;
        daSegnalare.push(`${firma} PEGGIORATO: era ${noto.rapporto} il 23/8, adesso ${valore}`);
        continue;
      }
      daSegnalare.push(`${firma} NUOVO (${valore} < 4,5)`);
    }
    const aDebito = Object.entries(misure).filter(([n, v]) => v !== null && v < 4.5 && DEBITO_PER_FIRMA.has(firmaSuperficie(tema.nome, n))).length;
    check(
      daSegnalare.length === 0,
      `tema ${tema.nome}: ogni testo sta sopra 4,5:1${daSegnalare.length ? " -> " + daSegnalare.join(", ") : ""}` +
        `${aDebito ? ` (${aDebito} a debito noto)` : ""}`,
    );
  }

  // ⚠️ E si torna al giorno prima di proseguire: i blocchi 10 e 11 sono nati di
  // giorno e devono continuare a girare esattamente com'erano.
  await cambiaTema(pg, "giorno", BASE_URL);
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="demo-segnali"]', { timeout: 30_000 });
  await pg.evaluate(() => document.fonts?.ready);
  await pg.evaluate(SPEGNI_MOTO);

  // ── 10) sotto i 720px la tabella smette di essere una tabella ──
  await pg.setViewportSize({ width: 375, height: 812 });
  await pg.waitForTimeout(300);
  const schede = await pg.evaluate(() => {
    const t = document.querySelector('[data-testid="adm-tabella"]');
    const thead = t.querySelector("thead");
    const cella = t.querySelector("tbody td:not(.adm-cella-prima)");
    return {
      intestazione_nascosta: getComputedStyle(thead).display === "none",
      // il nome della colonna torna accanto al valore, dal `::before`
      etichetta: getComputedStyle(cella, "::before").content,
      riga_a_blocco: getComputedStyle(t.querySelector("tbody tr")).display === "block",
    };
  });
  check(schede.intestazione_nascosta, "a 375px l'intestazione della tabella sparisce");
  check(schede.riga_a_blocco, "e ogni riga diventa una scheda");
  check(
    schede.etichetta && schede.etichetta !== "none" && schede.etichetta.length > 2,
    `e il nome della colonna torna accanto al valore (${schede.etichetta})`,
  );

  // ── 11) niente sbordo e niente comandi troppo piccoli, alle larghezze strette ──
  for (const larghezza of [320, 375, 768]) {
    await pg.setViewportSize({ width: larghezza, height: 812 });
    await pg.waitForTimeout(250);
    const m = await pg.evaluate(() => ({
      documento: document.documentElement.scrollWidth,
      schermo: document.documentElement.clientWidth,
      piccoli: [...document.querySelectorAll("button,a,summary,select")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.height < 44;
        })
        .slice(0, 4)
        .map((e) => `${(e.textContent || "?").trim().slice(0, 16)} ${Math.round(e.getBoundingClientRect().height)}px`),
    }));
    check(m.documento <= m.schermo, `a ${larghezza}px non si scorre di lato (${m.documento}/${m.schermo})`);
    check(
      m.piccoli.length === 0,
      `a ${larghezza}px nessun comando sotto i 44px${m.piccoli.length ? " -> " + m.piccoli.join(", ") : ""}`,
    );
  }

  check(errori.length === 0, `nessun errore JS (${errori.length})${errori.length ? ": " + errori[0] : ""}`);
} catch (e) {
  check(false, `eccezione: ${e.message}`);
} finally {
  await browser.close();
}

// ⚠️ QUANTE SUPERFICI PER TEMA, SCRITTO A OGNI CORSA. Se un tema torna a zero,
// «tutto verde» vuol dire «non ho guardato», e si legge qui.
console.log("\nSuperfici misurate per tema:");
for (const t of TEMI) {
  const quante = misuratiPerTema.get(t.nome);
  console.log(`  ${String(quante ?? 0).padStart(3)} · tema ${t.nome}`);
  if (!quante) fallite.push(`tema ${t.nome}: ZERO superfici misurate — la sonda non ha guardato questo tema`);
}

// ⚠️ IL DEBITO SI STAMPA PER INTERO A OGNI CORSA, anche a tutto verde: un elenco
// di eccezioni che nessuno rilegge diventa il posto dove i difetti vanno a vivere.
const spariti = DEBITO_SUPERFICI.filter((d) => !debitoVisto.has(firmaSuperficie(d.tema, d.nome)));
console.log(
  DEBITO_SUPERFICI.length === 0
    ? "\nDebito noto delle superfici: nessuno — il cricchetto e' a zero, di notte come di giorno."
    : `\nDebito noto delle superfici: ${DEBITO_SUPERFICI.length} voci, ${DEBITO_SUPERFICI.length - spariti.length} ancora in pagina.`,
);
if (spariti.length) {
  console.log(`\n${spariti.length} voci non si vedono piu' — CORRETTE: vanno tolte da DEBITO_SUPERFICI in questo file:`);
  for (const d of spariti) console.log(`  · [${d.tema}] ${d.nome} (${d.cosa})`);
}

console.log(
  fallite.length
    ? `\nComponenti admin: ${fallite.length} FALLITE\n` + fallite.map((f) => " - " + f).join("\n")
    : "\nComponenti admin: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
