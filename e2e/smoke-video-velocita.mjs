// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — LA VELOCITÀ DELLE CLIP (30/7).
//
// ── PERCHÉ NON BASTANO LE PROVE UNITARIE ──
// `tests/clip-speed.test.ts` misura l'aritmetica: che a 2× dieci secondi ne
// diventino cinque, che `atempo` non superi mai il fattore ammesso da ffmpeg.
// Non dice NIENTE su ciò che conta per chi monta: che premendo «2×» la barra
// sulla timeline si accorci davvero. È la regola scritta in CLAUDE.md dopo il
// timbro clone — una funzione senza prova in browser non è consegnata.
//
// ── COSA SI FINGE, E PERCHÉ SOLO QUELLO ──
// Un mp4 finto di quattro byte fa comparire una clip, ma la sua durata è
// **zero**: una barra lunga zero resta lunga zero a qualunque velocità, e la
// prova sarebbe verde senza aver misurato niente — il modo peggiore di passare.
//
// La prima strada era registrare un filmato vero nel browser (`captureStream`
// + `MediaRecorder`). Funziona a metà: il file nasce, ma per leggerne la durata
// bisogna cercare oltre la fine, e **quella ricerca fa morire il processo di
// rendering** («Target crashed»). Non è un difetto del prodotto: è un limite
// del browser di prova.
//
// Quindi si finge **una cosa sola**: quanto dura il file, cioè il numero che
// normalmente arriva dal decodificatore. Tutto il resto è vero — il codice
// della pagina che crea la clip, `clipDur`, la timeline, i pulsanti, la barra.
// Fingere il decodificatore non falsa la misura, perché il decodificatore non
// è la cosa in prova: lo è l'aritmetica che gli sta dopo.
//
// ── E LA DURATA «INFINITY» ──
// Lo stesso finto decodificatore permette di provare il difetto trovato per
// strada: i filmati registrati dichiarano durata infinita finché non si cerca
// oltre la fine. Qui si riproduce esattamente, e in modo deterministico.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  console.log(c ? "  ✅" : "  ❌", m);
  (c ? ok : ko).push(m);
};

const DURATA = 6; // secondi dichiarati dal finto decodificatore

const BASE = process.env.E2E_BASE_URL || BASE_URL;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });

await page.addInitScript((durata) => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.removeItem("immaginia.video.project");
  } catch {}

  // ── IL FINTO DECODIFICATORE ──
  // Si sostituiscono solo i valori che verrebbero dal file: durata, misure, e
  // gli eventi che il browser emette quando ha letto le intestazioni. Il
  // codice della pagina resta quello vero, comprese le sue attese.
  const M = HTMLMediaElement.prototype;
  const infinita = () => {
    try {
      return localStorage.getItem("e2e.durata.infinita") === "1";
    } catch {
      return false;
    }
  };
  Object.defineProperty(M, "duration", {
    configurable: true,
    // Come i filmati registrati: infinita finché non si cerca oltre la fine.
    get() {
      return infinita() && !this.__cercato ? Infinity : durata;
    },
  });
  Object.defineProperty(M, "videoWidth", { configurable: true, get: () => 128 });
  Object.defineProperty(M, "videoHeight", { configurable: true, get: () => 72 });
  Object.defineProperty(M, "currentTime", {
    configurable: true,
    get() {
      return this.__t ?? 0;
    },
    set(v) {
      this.__t = v;
      if (v > 1e5) {
        this.__cercato = true;
        setTimeout(() => this.ondurationchange?.(new Event("durationchange")), 0);
      }
      setTimeout(() => this.onseeked?.(new Event("seeked")), 0);
    },
  });
  const srcDesc = Object.getOwnPropertyDescriptor(M, "src");
  Object.defineProperty(M, "src", {
    configurable: true,
    get() {
      return srcDesc.get.call(this);
    },
    set(v) {
      srcDesc.set.call(this, v);
      setTimeout(() => this.onloadedmetadata?.(new Event("loadedmetadata")), 0);
    },
  });
  M.play = () => Promise.resolve();
  M.pause = () => {};
}, DURATA);

// Le eccezioni della pagina contano SEMPRE. Gli errori di console che dicono
// solo «una richiesta è andata male» no: in questo ambiente il database non
// c'è, e il 503 che ne segue è il comportamento previsto — ha la sua prova
// dedicata in `test-data-outage`. Si ignora QUELLA riga, non la famiglia: un
// `TypeError` dentro la pagina resta rosso.
const errori = [];
const soloRete = (t) => /Failed to load resource/.test(t);
page.on("console", (m) => {
  if (m.type() === "error" && !soloRete(m.text())) errori.push(m.text().slice(0, 160));
});
page.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

/** La durata scritta sulla barra della clip video, in secondi. */
const durataBarra = async () => {
  const testo = await page
    .locator('[data-testid="video-clip"][data-kind="video"]')
    .first()
    .textContent();
  const m = /([\d.]+)s/.exec(testo ?? "");
  return m ? parseFloat(m[1]) : NaN;
};

const premi = async (v) => {
  await page.locator(`[data-testid="clip-speed-${v}"]`).click();
  await page.waitForFunction(
    (atteso) =>
      document
        .querySelector('[data-testid="video-clip"][data-kind="video"]')
        ?.getAttribute("data-speed") === atteso,
    String(v),
    { timeout: 8_000 },
  );
};

const aggiungiVideo = async () => {
  await page.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "prova.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from([0, 0, 0, 0]),
  });
  await page.waitForSelector('[data-testid="video-clip"][data-kind="video"]', { timeout: 20_000 });
};

const apri = async () => {
  await page.goto(`${BASE}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', {
    timeout: 45_000,
  });
};

try {
  await apri();

  // ── UN'IMMAGINE NON HA UNA VELOCITÀ ─────────────────────────────────────
  console.log("— l'immagine: durata sì, velocità no —");
  await page.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "foto.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    ),
  });
  await page.waitForSelector('[data-testid="video-clip"][data-kind="image"]', { timeout: 15_000 });
  await page.locator('[data-testid="video-clip"][data-kind="image"]').first().click();
  await page.waitForSelector('[data-testid="clip-imgdur"]', { timeout: 8_000 });
  check(
    (await page.locator('[data-testid="clip-speed"]').count()) === 0,
    "su un'immagine i comandi di velocità non compaiono: una foto ferma ha una durata, non una velocità",
  );

  // ── IL VIDEO ────────────────────────────────────────────────────────────
  console.log("— il video: la velocità cambia la durata sul montaggio —");
  await aggiungiVideo();
  await page.locator('[data-testid="video-clip"][data-kind="video"]').first().click();
  await page.waitForSelector('[data-testid="clip-speed"]', { timeout: 8_000 });
  check(true, "su una clip video i comandi di velocità ci sono");

  const naturale = await durataBarra();
  check(
    Math.abs(naturale - DURATA) <= 0.15,
    `a velocità naturale la barra dichiara la durata del filmato (${naturale}s)`,
  );
  check(
    (await page.locator('[data-testid="clip-speed-badge"]').count()) === 0,
    "a 1× nessuna etichetta sulla barra: si segnala ciò che è diverso dal normale",
  );

  // ── 2× ──
  await premi(2);
  const doppia = await durataBarra();
  check(
    Math.abs(doppia - naturale / 2) <= 0.15,
    `a 2× la barra si accorcia della metà (${naturale}s → ${doppia}s)`,
  );
  check(
    (await page.locator('[data-testid="clip-speed-badge"]').first().textContent()) === "2×",
    "e sulla barra compare l'etichetta 2×, visibile senza selezionare la clip",
  );
  check(
    (await page.locator('[data-testid="clip-speed-2"]').getAttribute("aria-pressed")) === "true",
    "il pulsante 2× risulta premuto",
  );

  // ── 0.5× (rallentatore) ──
  await premi(0.5);
  const meta = await durataBarra();
  check(
    Math.abs(meta - naturale * 2) <= 0.2,
    `al rallentatore la barra raddoppia (${naturale}s → ${meta}s)`,
  );
  check(
    (await page.locator('[data-testid="clip-speed-badge"]').first().textContent()) === "0.5×",
    "e l'etichetta dice 0.5×",
  );

  // ── 4×: il caso che romperebbe ffmpeg senza la catena di `atempo` ──
  await premi(4);
  const quadrupla = await durataBarra();
  check(
    Math.abs(quadrupla - naturale / 4) <= 0.15,
    `a 4× la barra è un quarto (${naturale}s → ${quadrupla}s)`,
  );

  // ── ritorno a 1× ──
  await premi(1);
  const tornata = await durataBarra();
  check(
    Math.abs(tornata - naturale) <= 0.05,
    `tornando a 1× la durata è quella di prima (${tornata}s): la sorgente non è stata toccata`,
  );
  check(
    (await page.locator('[data-testid="clip-speed-badge"]').count()) === 0,
    "e l'etichetta sparisce",
  );

  // ── LA SCELTA RESTA SULLA CLIP ──────────────────────────────────────────
  await premi(2);
  await page.locator('[data-testid="video-clip"][data-kind="image"]').first().click();
  await page.waitForSelector('[data-testid="clip-imgdur"]', { timeout: 8_000 });
  await page.locator('[data-testid="video-clip"][data-kind="video"]').first().click();
  await page.waitForSelector('[data-testid="clip-speed"]', { timeout: 8_000 });
  check(
    (await page.locator('[data-testid="clip-speed-2"]').getAttribute("aria-pressed")) === "true",
    "la velocità resta sulla clip: passando a un'altra e tornando indietro è ancora 2×",
  );

  // ── LA TESTINA AVANZA SU UNA CLIP ACCELERATA ────────────────────────────
  // Non si misura il ritmo (dipende dalla macchina): si verifica che il motore
  // di riproduzione non si inceppi.
  const testina = () =>
    page.evaluate(() => {
      const el = document.querySelector('[data-testid="timeline-playhead"]');
      return el ? parseFloat(getComputedStyle(el).left) : -1;
    });
  const prima = await testina();
  await page.locator('[data-testid="video-play"]').click();
  await page.waitForTimeout(900);
  const dopo = await testina();
  check(dopo > prima, `la testina avanza su una clip accelerata (${prima}px → ${dopo}px)`);
  await page.locator('[data-testid="video-play"]').click();

  // ── IL FILMATO REGISTRATO: DURATA «INFINITY» ────────────────────────────
  // Prima del 30/7 questa clip nasceva con `end = Infinity`: la barra diventava
  // larga `NaN` e non si poteva né tagliare né accelerare.
  console.log("— il filmato registrato, che dichiara durata infinita —");
  await page.evaluate(() => localStorage.setItem("e2e.durata.infinita", "1"));
  await apri();
  await aggiungiVideo();
  const conInfinity = await durataBarra();
  check(
    Number.isFinite(conInfinity) && Math.abs(conInfinity - DURATA) <= 0.15,
    `un filmato che dichiara durata infinita entra con la sua durata vera (${conInfinity}s)`,
  );
  await page.locator('[data-testid="video-clip"][data-kind="video"]').first().click();
  await page.waitForSelector('[data-testid="clip-speed"]', { timeout: 8_000 });
  await premi(2);
  check(
    Math.abs((await durataBarra()) - DURATA / 2) <= 0.15,
    "e si può accelerare come tutte le altre",
  );
  await page.evaluate(() => localStorage.removeItem("e2e.durata.infinita"));

  check(
    errori.length === 0,
    `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`,
  );
} finally {
  await browser.close();
}

console.log(
  ko.length
    ? `\nVelocità delle clip: ${ko.length} FALLITE su ${ok.length + ko.length} → ${ko.join(" | ")}`
    : `\nVelocità delle clip: ${ok.length} verifiche, tutte superate`,
);
process.exit(ko.length ? 1 : 0);
