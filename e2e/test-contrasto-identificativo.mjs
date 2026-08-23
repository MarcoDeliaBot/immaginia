// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRASTO DELLE PAGINE CHE PRETENDONO UN IDENTIFICATIVO VERO (23/8).
//
// ── PERCHE' ESISTE, VISTO CHE CI SONO GIA' TRE SONDE ──
// `test-contrasto-interno.mjs` dichiara in fondo le rotte che non apre, e fra
// quelle ci sono esattamente le tre di stasera: `/u/[handle]`, `/board/[id]` e
// `/attestato/[token]`, tutte con la stessa nota — «pretende un ... vero».
// Quell'elenco e' onesto e ha fatto il suo mestiere: ha detto dove NON stava
// guardando. Il 23 agosto Marco ha aperto due di quelle pagine col browser e ci
// ha trovato tre difetti in un colpo. Questa sonda chiude il buco che l'altra
// aveva dichiarato.
//
// ── E LA PARTE CHE FA PIU' MALE ──
// Due delle tre pagine la sonda vecchia le apre eccome: `/dev/bacheca-preview`
// e `/dev/traguardi-preview` sono nel suo elenco. Ma le apre **nello stato
// sbagliato**: la prima senza `?board=`, quindi disegna l'ELENCO delle bacheche
// e non la bacheca; la seconda senza sostituire l'API, quindi la sezione degli
// attestati — che si disegna solo se ce n'e' almeno uno — non compare mai.
// Era gia' scritto fra i suoi punti ciechi: «uno stato che nessuno apre».
// Aprire la rotta giusta nello stato sbagliato produce un verde che sembra
// copertura e non lo e'. Qui gli stati si costruiscono apposta.
//
// ── LA MISURA, CHE E' QUELLA DELLE ALTRE SONDE ──
// Niente modelli: si fotografa il rettangolo del testo due volte — una com'e' e
// una col testo reso trasparente — e si confrontano i pixel. Il punto che
// cambia di piu' e' il cuore della lettera: nella prima foto e' l'inchiostro
// composto, nella seconda il fondo composto, sfumature e velature comprese.
// E' l'unico modo che regge sopra un gradiente: `getComputedStyle` restituisce
// `oklch(...)` e `color-mix(...)` come stringhe, e chi le legge come RGB
// inventa i numeri (l'8/8 ne dichiaro' 1,00 fra un testo e il suo fondo).
//
// ⚠️ LE TRANSIZIONI SI SPENGONO PRIMA DI MISURARE, e non e' un dettaglio di
// comodo. Rendendo il testo trasparente il colore SFUMA, e la seconda
// fotografia coglie una tinta a meta' strada: alla prima corsa il titolo della
// bacheca ha dato **1,13 in tema chiaro**, dove a occhio si legge benissimo.
// Un difetto inventato di sana pianta, con la stessa faccia di uno vero.
//
// ── I DUE CONTROLLI POSITIVI, PRIMA DI TUTTO ──
// Bianco su nero deve dare 21,00 e `#767676` su bianco 4,54. Se non escono, lo
// strumento e' rotto e nessuna delle misure che seguono vale niente: la sonda
// si ferma invece di stampare numeri.
// ─────────────────────────────────────────────────────────────────────────────
import { decode as decodePng } from "fast-png";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

/** Il minimo di legge sul testo (WCAG AA, testo normale). */
const MINIMO = 4.5;

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const lum = (r, g, b) => {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const rapporto = (a, b) => {
  const [l1, l2] = [lum(...a), lum(...b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const spegniAnimazioni = (pagina) =>
  pagina
    .addStyleTag({
      content: "*,*::before,*::after{transition:none!important;animation:none!important}",
    })
    .catch(() => {});

/** Il contrasto vero di un elemento, letto sui pixel che il browser ha disegnato. */
const misura = async (pagina, selettore) => {
  const el = await pagina.$(selettore);
  if (!el) return { assente: "l'elemento non c'e'" };
  const box = await el.boundingBox();
  if (!box || box.width < 2 || box.height < 2) return { assente: "l'elemento non ha superficie" };
  const clip = {
    x: Math.round(box.x),
    y: Math.round(box.y),
    width: Math.min(Math.round(box.width), 900),
    height: Math.min(Math.round(box.height), 200),
  };
  if (clip.width < 2 || clip.height < 2) return { assente: "ritaglio troppo piccolo" };

  const prima = decodePng(await pagina.screenshot({ clip }));
  await el.evaluate((n) => n.style.setProperty("color", "transparent", "important"));
  const dopo = decodePng(await pagina.screenshot({ clip }));
  await el.evaluate((n) => n.style.removeProperty("color"));

  let peggio = null;
  let delta = -1;
  const canali = prima.channels;
  for (let i = 0; i < prima.data.length; i += canali) {
    const a = [prima.data[i], prima.data[i + 1], prima.data[i + 2]];
    const b = [dopo.data[i], dopo.data[i + 1], dopo.data[i + 2]];
    const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    if (d > delta) {
      delta = d;
      peggio = { inchiostro: a, fondo: b };
    }
  }
  // ⚠️ Una soglia BASSA, apposta. Un testo invisibile cambia pochissimi pixel:
  // se qui si pretendesse un salto grosso, il caso peggiore — quello che
  // interessa — verrebbe scambiato per «nessun testo» e la prova resterebbe
  // verde proprio quando dovrebbe gridare.
  if (!peggio || delta < 2) return { assente: "nessun testo dipinto qui" };
  return {
    rapporto: Number(rapporto(peggio.inchiostro, peggio.fondo).toFixed(2)),
    inchiostro: `rgb(${peggio.inchiostro.join(",")})`,
    fondo: `rgb(${peggio.fondo.join(",")})`,
  };
};

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const browser = await chromium.launch(launchOptions);

// ─────────────────────────────────────────────────────────────────────────────
// I DUE CONTROLLI POSITIVI
// ─────────────────────────────────────────────────────────────────────────────
console.log("\nControlli positivi dello strumento:");
{
  const pg = await browser.newPage({ viewport: { width: 800, height: 400 } });
  await pg.setContent(
    `<body style="margin:0">
       <div id="c1" style="background:#000;color:#fff;font:700 40px/60px system-ui;padding:20px">CONTROLLO</div>
       <div id="c2" style="background:#fff;color:#767676;font:700 40px/60px system-ui;padding:20px">CONTROLLO</div>
     </body>`,
  );
  const a = await misura(pg, "#c1");
  const b = await misura(pg, "#c2");
  await pg.close();
  check(a.rapporto === 21, `bianco su nero = ${a.rapporto} (atteso 21)`);
  check(Math.abs(b.rapporto - 4.54) <= 0.02, `#767676 su bianco = ${b.rapporto} (atteso 4,54)`);
  if (a.rapporto !== 21 || Math.abs(b.rapporto - 4.54) > 0.02) {
    console.log("\n⛔ Lo strumento e' rotto: non si misura niente.");
    await browser.close();
    process.exit(1);
  }
}

const PROFILO = (attestati) => ({
  profile: {
    name: "Ada", handle: "ada", image: null, bio: "", country: null, website: null,
    publicEmail: null, links: [], followerCount: 3, followingCount: 1, following: false,
  },
  designs: [],
  attestati,
});

const BACHECA = {
  data: {
    id: "b1", nome: "Campagna di settembre",
    // ⚠️ «grigio» e' la sfumatura CHIARA, ed e' anche la predefinita
    // (`sfondoPerId` ripiega su `SFONDI[0]`). E' la sola delle sei che non
    // segue il tema E non e' scura: cioe' l'unica combinazione in cui il
    // difetto del 23/8 esiste. Sceglierne un'altra darebbe verde sempre.
    sfondo: "grigio", ruolo: "proprietario",
    membri: [{ userId: "u1", nome: "Ada", email: "ada@x.it", handle: "ada", ruolo: "proprietario" }],
    colonne: [{ id: "c1", nome: "Da fare", ordine: 0 }],
    carte: [],
  },
};

// ⚠️ IL TOKEN LO FIRMA IL SERVER, NON QUESTO FILE (corretto il 23/8, in
// staging). Qui c'era la firma SCRITTA A MANO, calcolata una volta sola sul
// cantiere di chi ha scritto la prova. Verde li', rossa ovunque altro: un
// attestato e' firmato con `AUTH_SECRET`, e su un'altra macchina quella chiave
// e' un'altra, quindi la firma non combacia e la pagina risponde «non valido».
// Il rosso arrivava come `TimeoutError` su `[data-valid="true"]` dopo trenta
// secondi, cioe' nella forma che sembra un difetto del prodotto e non lo e'.
// `/dev/attestato-token` lo fa firmare al server con la funzione vera: il
// motivo per esteso e' scritto li' dentro, ed e' lo stesso di `/dev/invito-token`.
const tokenAttestato = async () => {
  const pg = await browser.newPage();
  try {
    await pg.goto(`${BASE_URL}/dev/attestato-token?subject=quest.level.artisan&handle=ada&xp=593`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    const t = (await pg.textContent('[data-testid="token"]', { timeout: 30_000 }))?.trim();
    if (!t) throw new Error("/dev/attestato-token non ha prodotto nessun token");
    return t;
  } finally {
    await pg.close();
  }
};

let tokenInCorso = null;

const SUPERFICI = [
  {
    che: "/u/ada — il profilo pubblico (lo vede chiunque, senza account)",
    apri: async (pg) => {
      await pg.route("**/api/social/profile/**", json(PROFILO([
        { kind: "level", subject: "quest.level.artisan", token: "tok-l", xp: 593 },
        { kind: "path", subject: "create", token: "tok-p", xp: 40 },
      ])));
      await pg.route("**/api/social/safety/**", json({ ok: true }));
      await pg.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await pg.waitForSelector('[data-testid="profile-attestati"]', { timeout: 30_000 });
    },
    elementi: [
      ['[data-testid="profile-attestato-level"] span span:first-child', "il nome del traguardo"],
      ['[data-testid="profile-attestato-level"] span span:last-child', "la riga degli XP"],
    ],
  },
  {
    che: "/dev/bacheca-preview?board=b1 — la bacheca sulla sfumatura chiara",
    apri: async (pg) => {
      await pg.route("**/api/boards**", json(BACHECA));
      await pg.goto(`${BASE_URL}/dev/bacheca-preview?board=b1`, {
        waitUntil: "domcontentloaded", timeout: 60_000,
      });
      await pg.waitForSelector('[data-testid="board-nome"]', { timeout: 30_000 });
    },
    elementi: [
      ['[data-testid="board-nome"]', "il titolo della bacheca"],
      ['[data-testid="board-condividi"]', "il pulsante «Condividi»"],
      ['[data-testid="board-tutte"]', "il link «Tutte le bacheche»"],
    ],
  },
  {
    che: "/attestato/<token firmato vero> — l'attestato",
    apri: async (pg) => {
      // Una volta sola: la superficie si apre due volte (giorno e notte) e
      // deve misurare lo STESSO attestato, altrimenti il confronto fra i due
      // temi — che e' il punto della prova — confronterebbe due cose diverse.
      tokenInCorso ??= await tokenAttestato();
      await pg.goto(`${BASE_URL}/attestato/${tokenInCorso}`, {
        waitUntil: "domcontentloaded", timeout: 60_000,
      });
      await pg.waitForSelector('[data-testid="quest-certificate"][data-valid="true"]', {
        timeout: 30_000,
      });
    },
    elementi: [
      ['[data-testid="quest-certificate"] h1', "il titolo"],
      ['[data-testid="quest-certificate"] section > p:first-child', "«Attestato verificato»"],
      ['[data-testid="certificate-xp"]', "gli XP"],
    ],
  },
];

const TEMI = [
  { nome: "giorno", schema: "light" },
  { nome: "notte", schema: "dark" },
];

/** I numeri di ogni superficie, tema per tema — serve anche alla prova dell'attestato. */
const raccolti = new Map();

try {
  for (const sup of SUPERFICI) {
    console.log(`\n${sup.che}`);
    for (const tema of TEMI) {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        colorScheme: tema.schema,
      });
      await ctx.addInitScript(
        ([t]) => {
          try {
            localStorage.setItem("immaginia.tema", t);
            localStorage.setItem("immaginia.lang", "it");
            localStorage.setItem("immaginia.onboarding.v1", "1");
          } catch {}
        },
        [tema.nome],
      );
      await ctx.addCookies([{ name: "immaginia.tema", value: tema.nome, url: BASE_URL }]);
      await ctx.route("**/api/analytics/events", (r) => r.fulfill({ status: 202, body: "{}" }));
      const pg = await ctx.newPage();
      await sup.apri(pg);
      await spegniAnimazioni(pg);
      await pg.waitForTimeout(500);

      // ⚠️ LA CONTROPROVA CHE IL TEMA E' DAVVERO ACCESO. Senza, una sonda che
      // crede di misurare la notte e misura il giorno e' verde per il motivo
      // sbagliato — ed e' proprio il caso in cui i difetti di stasera vivono.
      const segnale = await pg.evaluate(() =>
        document.documentElement.getAttribute("data-tema"),
      );
      check(segnale === tema.nome, `  [${tema.nome}] il tema e' davvero acceso (data-tema=${segnale})`);

      for (const [sel, che] of sup.elementi) {
        const m = await misura(pg, sel);
        const chiave = `${sup.che}|${che}`;
        if (m.assente) {
          check(false, `  [${tema.nome}] ${che}: non si e' potuto misurare (${m.assente})`);
          continue;
        }
        raccolti.set(`${chiave}|${tema.nome}`, m.rapporto);
        check(
          m.rapporto >= MINIMO,
          `  [${tema.nome}] ${che}: ${m.rapporto} (minimo ${MINIMO}) — ${m.inchiostro} su ${m.fondo}`,
        );
      }
      await ctx.close();
    }
  }

  // ── L'ATTESTATO E' SCURO NEI DUE TEMI, ED E' UNA SCELTA ──
  // Il guscio di `/attestato/[token]` e' `bg-[#0f1115]` fisso, e il commento in
  // cima al file lo dice: «questo guscio resta scuro di giorno e di notte, per
  // scelta ... se prendessero il tema, di giorno diventerebbero scuri su
  // scuro». Marco l'ha segnalato come possibile difetto il 23/8; e' invece
  // deliberato, e questa riga lo INCHIODA: se un domani qualcuno agganciasse
  // l'attestato al tema, i due numeri divergerebbero e la prova lo direbbe.
  // Non e' una misura in piu': e' la prova che la scelta e' ancora quella.
  console.log("\nL'attestato non cambia col tema (e' voluto: guscio scuro fisso):");
  for (const che of ["il titolo", "«Attestato verificato»", "gli XP"]) {
    const chiave = `/attestato/<token firmato vero> — l'attestato|${che}`;
    const g = raccolti.get(`${chiave}|giorno`);
    const n = raccolti.get(`${chiave}|notte`);
    check(
      g !== undefined && g === n,
      `  ${che}: identico nei due temi (giorno ${g}, notte ${n})`,
    );
  }
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nContrasto delle pagine con identificativo: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nContrasto delle pagine con identificativo: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
