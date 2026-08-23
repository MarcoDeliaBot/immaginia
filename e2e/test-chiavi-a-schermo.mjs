// ─────────────────────────────────────────────────────────────────────────────
// NESSUNA CHIAVE DI TRADUZIONE A SCHERMO (23/8).
//
// ── IL FATTO CHE HA GENERATO QUESTA PROVA ──
// Marco ha aperto un profilo pubblico sul sito vero e ci ha letto:
//
//     quest.level.artisan
//
// Non una traduzione mancante: il **nome interno** di una traduzione, mostrato
// a chiunque, senza account. Il profilo disegnava `{a.subject}` — il dato
// grezzo che ha firmato l'attestato — invece di passarlo per
// `descriviAttestato`, come facevano gia' la pagina di verifica e l'immagine
// dell'anteprima. Due superfici su tre giuste, la terza (la piu' esposta) no.
//
// ── PERCHE' NESSUN CANCELLO L'AVEVA VISTO ──
// Ce n'erano tre che avrebbero dovuto, e nessuno guardava nel posto giusto:
//  · `tsc` protegge le chiamate a `t()`: il tipo `TranslationKey` non lascia
//    passare una chiave inventata. Ma qui `t()` non veniva chiamato affatto —
//    la stringa arrivava dal SERVER come dato, e un dato non ha tipi a schermo.
//  · `test:i18n` verifica che ogni chiave esista in tutti i dizionari. Esisteva:
//    `quest.level.artisan` c'e' in tutte e 36 le lingue. Non mancava la
//    traduzione, mancava la CHIAMATA.
//  · `smoke-attestati-profilo.mjs` apriva quella identica sezione e passava
//    `subject: "quest.level.artisan"` nel suo finto. Poi controllava quanti
//    riquadri c'erano e dove portavano i link — mai che cosa ci fosse SCRITTO.
//    Verde, per il motivo sbagliato, dal 30 luglio.
//
// Il buco comune e' uno: **nessuno leggeva il testo mostrato**. Questa prova fa
// solo quello.
//
// ── LA REGOLA, E PERCHE' NON E' SOLO «PAROLA.PAROLA» ──
// Una chiave si riconosce dalla forma — minuscole, punti, niente spazi — ma
// quella forma ce l'hanno anche un nome di file (`foto.jpg`), un dominio
// (`immaginia.com`) e una versione (`1.2.3`). Un cancello che grida su quelli
// viene spento entro una settimana, e allora non protegge piu' niente.
//
// Quindi la forma e' solo il primo dei due filtri, e il secondo e' quello che
// conta: **il primo pezzo dev'essere un vero spazio di nomi del dizionario**,
// letto dai file di `src/lib/i18n/` durante la corsa. Non un elenco ricopiato:
// se domani nasce lo spazio `bacheca.`, il filtro lo conosce senza che nessuno
// lo aggiorni; se ne muore uno, smette di cercarlo. Un elenco scritto a mano
// qui dentro avrebbe cominciato a mentire al primo rinominamento.
//
// Cosi' `1.2.3` cade sulla forma (i pezzi devono cominciare per lettera, e
// questo vale anche per `v1.2.3`), mentre `foto.jpg` e `immaginia.com` cadono
// sul secondo filtro: `foto` e `immaginia` non sono spazi di nomi.
//
// ⚠️ NON E' UN CANCELLO SUL VOCABOLARIO. Non dice «questa chiave non esiste» —
// a questo pensa gia' `test:i18n`. Dice «questa cosa a schermo ha l'aspetto di
// una chiave», che e' il difetto che il cliente vede.
//
// ── IL CONTROLLO POSITIVO, CHE QUI E' OBBLIGATORIO ──
// Una sonda che legge il testo di una pagina puo' fallire in un modo che non da'
// nessun errore: se il selettore non trova niente, se la pagina non ha finito di
// montare, se il dizionario e' ancora in arrivo, il testo raccolto e' VUOTO e la
// prova diventa verde per assenza. Sarebbe la stessa famiglia del test del proxy
// immagini che leggeva il rifiuto sbagliato (27/7). Percio' prima di guardare
// qualunque pagina si mette una chiave finta ma vera nel DOM e si controlla che
// il lettore la trovi — e si controlla anche che i tre falsi positivi noti NON
// vengano segnalati. Se il controllo non torna, non si misura niente.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const RADICE = fileURLToPath(new URL("..", import.meta.url));

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ─────────────────────────────────────────────────────────────────────────────
// GLI SPAZI DI NOMI VERI, LETTI DAL DIZIONARIO (non ricopiati).
// `en.ts` piu' i pezzi `en-*.ts` che vivono fuori dal pacchetto iniziale.
// ─────────────────────────────────────────────────────────────────────────────
const CHIAVE = /^\s*"([a-z][a-z0-9]*(?:\.[a-z0-9][a-z0-9-]*)+)"\s*:/;
const leggiChiavi = () => {
  const cartella = join(RADICE, "src", "lib", "i18n");
  const chiavi = new Set();
  for (const nome of readdirSync(cartella)) {
    if (!/^en(-[a-z-]+)?\.ts$/.test(nome)) continue;
    for (const riga of readFileSync(join(cartella, nome), "utf8").split("\n")) {
      const m = riga.match(CHIAVE);
      if (m) chiavi.add(m[1]);
    }
  }
  return chiavi;
};

const CHIAVI_VERE = leggiChiavi();
const SPAZI_DI_NOMI = new Set([...CHIAVI_VERE].map((k) => k.split(".")[0]));

// ─────────────────────────────────────────────────────────────────────────────
// LE ECCEZIONI. Corte apposta, e ognuna con il suo motivo scritto: un elenco
// facile da allungare e' il modo in cui questo cancello smetterebbe di servire.
// Ogni voce e' una stringa che a schermo e' GIUSTA e che i due filtri, da soli,
// segnalerebbero lo stesso.
// ─────────────────────────────────────────────────────────────────────────────
const ECCEZIONI = new Map([
  // Nessuna, per ora. Le tre forme che sembravano richiederla — `foto.jpg`,
  // `immaginia.com`, `1.2.3` — cadono gia' da sole, e il controllo positivo qui
  // sotto lo verifica a ogni corsa invece di darlo per buono.
]);

/** I pezzi di testo che hanno l'aspetto di una chiave, dentro una stringa. */
const chiaviSospette = (testo) => {
  const fuori = [];
  // Si spezza sugli spazi e sulla punteggiatura che NON puo' stare in una
  // chiave. Il punto no, ovviamente: e' il separatore che stiamo cercando.
  for (const pezzo of String(testo).split(/[^\w.-]+/)) {
    const t = pezzo.replace(/[.]+$/, ""); // un punto finale e' fine frase
    if (!/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9-]*)+$/.test(t)) continue;
    if (ECCEZIONI.has(t)) continue;
    if (CHIAVI_VERE.has(t) || SPAZI_DI_NOMI.has(t.split(".")[0])) fuori.push(t);
  }
  return fuori;
};

// ─────────────────────────────────────────────────────────────────────────────
// IL CONTROLLO POSITIVO — prima di qualunque pagina.
// ─────────────────────────────────────────────────────────────────────────────
console.log("\nControllo positivo del lettore:");
check(SPAZI_DI_NOMI.size > 50, `il dizionario e' stato letto (${SPAZI_DI_NOMI.size} spazi di nomi, ${CHIAVI_VERE.size} chiavi)`);
check(
  CHIAVI_VERE.has("quest.level.artisan"),
  "la chiave del difetto del 23/8 e' fra quelle vere (se sparisse, il filtro non la cercherebbe piu')",
);
check(
  chiaviSospette("Livello quest.level.artisan").join() === "quest.level.artisan",
  "una chiave in mezzo a una frase viene vista",
);
check(chiaviSospette("social.profile.designs").length === 1, "una chiave da sola viene vista");
for (const [testo, perche] of [
  ["foto.jpg", "un nome di file"],
  ["la mia foto.jpg e' pronta", "un nome di file in una frase"],
  ["immaginia.com", "un dominio"],
  ["www.immaginia.com", "un dominio con www"],
  ["1.2.3", "una versione"],
  ["v1.2.3", "una versione con la v"],
  ["marco.delia@gmail.com", "un indirizzo di posta"],
  ["Costa 4.99 euro.", "un prezzo a fine frase"],
  ["Vedi src/lib/i18n/index.ts", "un percorso di file"],
]) {
  check(chiaviSospette(testo).length === 0, `${perche} NON viene segnalato (${testo})`);
}

// ─────────────────────────────────────────────────────────────────────────────
// LE SUPERFICI. Sono quelle dove un dato del SERVER finisce a schermo: e' li'
// che una chiave sfugge, perche' `tsc` non vede i dati. Le pagine che scrivono
// solo `t("...")` sono gia' protette dal tipo `TranslationKey`.
// ─────────────────────────────────────────────────────────────────────────────
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const profilo = (attestati) => ({
  profile: {
    name: "Ada", handle: "ada", image: null, bio: "", country: null, website: null,
    publicEmail: null, links: [], followerCount: 3, followingCount: 1, following: false,
  },
  designs: [],
  attestati,
});

// ⚠️ TUTTI i livelli, non solo quello che ha visto Marco. Se `artisan` finiva
// grezzo, non c'era ragione perche' i suoi sei fratelli si comportassero
// diversamente — e infatti facevano lo stesso. L'elenco e' quello vero di
// `src/lib/quest.ts`.
const LIVELLI = [
  "quest.level.spark", "quest.level.explorer", "quest.level.creator",
  "quest.level.artisan", "quest.level.author", "quest.level.master",
  "quest.level.icon",
];
const PERCORSI = ["create", "explore", "contribute", "work"];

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

const browser = await chromium.launch(launchOptions);

/** Apre una pagina, aspetta l'ancora, e torna il testo mostrato. */
const testoDi = async (percorso, ancora, rotte = []) => {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  for (const [glob, corpo] of rotte) await pg.route(glob, json(corpo));
  await pg.goto(`${BASE_URL}${percorso}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector(ancora, { timeout: 30_000 });
  // ⚠️ Il dizionario arriva DOPO il montaggio (i18n asincrono): senza questa
  // attesa si leggerebbe l'inglese di ripiego, o peggio il nulla.
  await pg.waitForTimeout(600);
  const testo = await pg.evaluate(() => {
    // Solo il testo VISIBILE, e senza il tecnico dichiarato tale: dentro
    // `<code>`/`<pre>`/`<kbd>` una stringa puntata e' contenuto, non un difetto.
    const salta = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "KBD"]);
    const pezzi = [];
    const cammina = (n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        if (n.textContent.trim()) pezzi.push(n.textContent);
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      if (salta.has(n.tagName)) return;
      const st = getComputedStyle(n);
      if (st.display === "none" || st.visibility === "hidden") return;
      for (const f of n.childNodes) cammina(f);
    };
    cammina(document.body);
    return pezzi.join(" • ");
  });
  await pg.close();
  return testo;
};

try {
  console.log("\nIl profilo pubblico, con TUTTI i livelli e TUTTI i percorsi:");
  const attestati = [
    ...LIVELLI.map((s, i) => ({ kind: "level", subject: s, token: `tok-l${i}`, xp: 100 + i })),
    ...PERCORSI.map((s, i) => ({ kind: "path", subject: s, token: `tok-p${i}`, xp: 40 + i })),
  ];
  const testoProfilo = await testoDi("/u/ada", '[data-testid="profile-attestati"]', [
    ["**/api/social/profile/**", profilo(attestati)],
    ["**/api/social/safety/**", { ok: true }],
  ]);
  const sospetteProfilo = chiaviSospette(testoProfilo);
  check(
    sospetteProfilo.length === 0,
    `/u/ada non mostra nessuna chiave${sospetteProfilo.length ? ` — TROVATE: ${[...new Set(sospetteProfilo)].join(", ")}` : ""}`,
  );
  // ⚠️ E la controprova che stiamo guardando la cosa giusta: se il testo
  // raccolto fosse vuoto la riga sopra sarebbe verde per assenza.
  check(
    /Traguardi verificabili/.test(testoProfilo),
    "e il testo raccolto e' davvero quello della sezione dei traguardi",
  );
  check(
    /Artigiano/.test(testoProfilo) && /Scintilla/.test(testoProfilo),
    "i livelli portano il loro nome per esteso (Artigiano, Scintilla, ...)",
  );

  // ⚠️ LA QUARTA SUPERFICIE, TROVATA CERCANDOLA (23/8). Il difetto segnalato
  // era sul profilo pubblico; cercando `{a.subject}` nel resto del prodotto e'
  // saltata fuori `/traguardi`, che faceva ESATTAMENTE la stessa cosa — stessa
  // riga, stessi colori senza controparte notturna. La vedeva solo chi ha un
  // account, e per questo nessuno l'aveva segnalata. Sta qui dentro perche' un
  // cancello che copre solo la superficie del ticket ricomincia da capo la
  // prossima volta.
  console.log("\nLa pagina dei traguardi (dietro l'account):");
  const testoTraguardi = await testoDi(
    "/dev/traguardi-preview",
    '[data-testid="traguardi-attestati"]',
    [[
      "**/api/quest",
      {
        ok: true,
        quest: { level: { name: "quest.level.artisan", min: 500 }, xp: 593, paths: [] },
        certificates: [
          ...LIVELLI.map((s, i) => ({ kind: "level", subject: s, token: `tk-l${i}`, xp: 100 + i })),
          ...PERCORSI.map((s, i) => ({ kind: "path", subject: s, token: `tk-p${i}`, xp: 40 + i })),
        ],
        traguardi: [],
      },
    ]],
  );
  const sospetteTraguardi = chiaviSospette(testoTraguardi);
  check(
    sospetteTraguardi.length === 0,
    `/traguardi non mostra nessuna chiave${sospetteTraguardi.length ? ` — TROVATE: ${[...new Set(sospetteTraguardi)].join(", ")}` : ""}`,
  );
  check(
    /Attestati verificabili/.test(testoTraguardi),
    "e il testo raccolto e' davvero quello della sezione degli attestati",
  );

  console.log("\nL'attestato pubblico:");
  const testoAttestato = await testoDi(
    `/attestato/${await tokenAttestato()}`,
    '[data-testid="quest-certificate"]',
  );
  const sospetteAttestato = chiaviSospette(testoAttestato);
  check(
    sospetteAttestato.length === 0,
    `/attestato non mostra nessuna chiave${sospetteAttestato.length ? ` — TROVATE: ${[...new Set(sospetteAttestato)].join(", ")}` : ""}`,
  );
  check(
    /Livello Artigiano/.test(testoAttestato),
    "e dice «Livello Artigiano», cioe' il testo che ci aspettiamo di leggere",
  );

  console.log("\nLa bacheca:");
  const bacheca = {
    data: {
      id: "b1", nome: "Campagna di settembre", sfondo: "grigio", ruolo: "proprietario",
      membri: [{ userId: "u1", nome: "Ada", email: "ada@x.it", handle: "ada", ruolo: "proprietario" }],
      colonne: [{ id: "c1", nome: "Da fare", ordine: 0 }],
      carte: [],
    },
  };
  const testoBacheca = await testoDi(
    "/dev/bacheca-preview?board=b1",
    '[data-testid="board-nome"]',
    [["**/api/boards**", bacheca]],
  );
  const sospetteBacheca = chiaviSospette(testoBacheca);
  check(
    sospetteBacheca.length === 0,
    `la bacheca non mostra nessuna chiave${sospetteBacheca.length ? ` — TROVATE: ${[...new Set(sospetteBacheca)].join(", ")}` : ""}`,
  );
  check(/Campagna di settembre/.test(testoBacheca), "e il testo raccolto e' quello della bacheca");

  // ── IL CONTROLLO POSITIVO IN PAGINA (23/8) ──
  // I controlli qui sopra provano il LETTORE su stringhe scritte a mano. Questo
  // prova la CATENA INTERA — browser, cammino del DOM, filtri — mettendo una
  // chiave vera dentro la pagina vera e pretendendo che venga trovata. Senza,
  // un difetto nel cammino del DOM renderebbe tutte le righe sopra verdi.
  console.log("\nControllo positivo in pagina:");
  const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await pg.route("**/api/social/profile/**", json(profilo([])));
  await pg.route("**/api/social/safety/**", json({ ok: true }));
  await pg.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="profile-empty"]', { timeout: 30_000 });
  await pg.evaluate(() => {
    const d = document.createElement("p");
    d.textContent = "quest.level.artisan";
    document.body.appendChild(d);
  });
  const testoSporco = await pg.evaluate(() => document.body.innerText);
  await pg.close();
  check(
    chiaviSospette(testoSporco).includes("quest.level.artisan"),
    "una chiave messa nella pagina VERA viene trovata (la catena intera funziona)",
  );
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nChiavi a schermo: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nChiavi a schermo: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
