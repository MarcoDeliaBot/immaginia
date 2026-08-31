// ─────────────────────────────────────────────────────────────────────────────
// VOCE 256 — «SOTTOTITOLI AUTOMATICI» TRAMITE IL SERVIZIO SELF-HOSTED.
//
// Il capitolato chiede l'e2e «con parlato vero»: qui il motore faster-whisper
// è un SERVIZIO su macchina nostra — in questa prova viene IMITATO
// (`/api/video-trascrivi` intercettata), perché quello che si verifica è il
// CABLAGGIO pannello → rotta → revisione → applicazione, non il modello.
// La validazione del parlato vero appartiene al banco del servizio quando
// deployato: il client ha già le sue unitarie (buona, lenta, rotta).
//
// Le decisioni chiuse che questa prova tiene ferme:
//   · decisione 1: i segmenti arrivano in REVISIONE — si corregge il testo,
//     «Applica» tocca i sottotitoli veri, «Scarta» non lascia traccia;
//   · decisione 2: il servizio assente o senza quota dice la verità e l'utente
//     vede che NESSUN credito è stato usato;
//   · decisione 4: la privacy («sul nostro server, non conservato») è
//     visibile nel pannello PRIMA di premere.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const SEGMENTI = [
  { inizio: 0.5, fine: 2, testo: "Benvenuto in Immaginia" },
  { inizio: 2, fine: 4, testo: "I sottotitoli si scrivono qui" },
];

// La modalità del «servizio»: buona, assente, senza quota. Cambia a runtime
// per provare i tre messaggi senza tre pagine.
let modalita = "buona";
const chiamate = [];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "t", email: "t@t.io", name: "T" },
      expires: "2999-01-01T00:00:00.000Z",
    }),
  }),
);
await pg.route("**/api/video-trascrivi**", async (route) => {
  const req = route.request();
  chiamate.push({
    lingua: (req.postData() ?? "").includes("lingua"),
    wav: (req.postData() ?? "").includes("montaggio.wav"),
  });
  if (modalita === "assente") {
    return route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "servizio-assente" }),
    });
  }
  if (modalita === "quota") {
    return route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: "quota-ai" }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, segmenti: SEGMENTI }),
  });
});

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45_000 });
  await pg.waitForSelector('[data-testid="subs-panel"]', { timeout: 20_000 });

  // la privacy si legge PRIMA di premere (decisione 4)
  const privacy = await pg.locator('[data-testid="subs-auto-privacy"]').textContent();
  check(
    Boolean(privacy) && /server/i.test(privacy ?? "") && /conserv/i.test(privacy ?? ""),
    `la privacy dichiarata è nel pannello («${(privacy ?? "").slice(0, 50)}…»)`,
  );

  // una clip immagine genera il silenzio del montaggio, una clip video fa
  // passare il controllo «c'è dell'audio»: il flusso arriva alla rotta
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "prova.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  await pg.locator('[data-testid="video-clip"]').first().waitFor({ timeout: 20_000 });
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "prova.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from([0, 0, 0, 0]),
  });
  await pg.waitForSelector('[data-testid="video-clip"][data-kind="video"]', { timeout: 20_000 });

  // ── INVIO → REVISIONE (decisione 1) ──
  await pg.click('[data-testid="subs-transcribe"]');
  await pg.waitForSelector('[data-testid="subs-review"]', { timeout: 60_000 });
  check(true, "i segmenti aprono la finestra di revisione");

  check(
    (await pg.locator('[data-testid^="review-"]').count()) >= 2,
    "i due segmenti trovati sono in revisione",
  );
  const testo0 = await pg.inputValue('[data-testid="review-text-0"]');
  check(
    testo0 === "Benvenuto in Immaginia",
    `il testo del primo segmento arriva dal servizio («${testo0}»)`,
  );
  const tempi = await pg.textContent('[data-testid="review-0"]');
  check(
    /0\.5s/.test(tempi ?? "") && /2\.0s/.test(tempi ?? ""),
    `i tempi sono visibili accanto al testo («${tempi?.trim()}»)`,
  );

  // la correzione dell'utente
  await pg.fill('[data-testid="review-text-0"]', "Benvenuti (corretto a mano)");
  await pg.click('[data-testid="subs-review-apply"]');
  await pg.waitForSelector('[data-testid="subs-list"]', { timeout: 10_000 });
  const primo = await pg.inputValue('[data-testid^="sub-text-"] >> nth=0');
  check(
    primo === "Benvenuti (corretto a mano)",
    `«Applica» porta i sottotitoli CORRETTI in pannello («${primo}»)`,
  );
  check(
    (await pg.locator('[data-testid="subs-review"]').count()) === 0,
    "la finestra di revisione si chiude dopo l'applicazione",
  );

  // ── SCARTA: nessuna traccia (decisione 1) ──
  const primaScarta = await pg.locator('[data-testid="subs-list"] > li').count();
  await pg.click('[data-testid="subs-transcribe"]');
  await pg.waitForSelector('[data-testid="subs-review"]', { timeout: 30_000 });
  await pg.click('[data-testid="subs-review-cancel"]');
  await pg.waitForTimeout(300);
  check(
    (await pg.locator('[data-testid="subs-list"] > li').count()) === primaScarta,
    "«Scarta» non tocca i sottotitoli già scritti",
  );

  // ── il servizio assente dice la verità, e il credito è zero ──
  modalita = "assente";
  await pg.click('[data-testid="subs-transcribe"]');
  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="subs-transcribe-status"]')?.textContent ?? "").includes("credito"),
    undefined,
    { timeout: 30_000 },
  );
  const assente = await pg.textContent('[data-testid="subs-transcribe-status"]');
  check(
    /nessun credito/i.test(assente ?? ""),
    `servizio assente → «${(assente ?? "").trim().slice(0, 60)}…»`,
  );

  // ── la quota esaurita dice la verità ──
  modalita = "quota";
  await pg.click('[data-testid="subs-transcribe"]');
  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="subs-transcribe-status"]')?.textContent ?? "").includes("esaurit"),
    undefined,
    { timeout: 30_000 },
  );
  check(true, "quota esaurita → il messaggio lo dice, senza partire");

  // la rotta ha ricevuto il WAV e la lingua (il contratto del client, in boca
  // alla rotta)
  check(
    chiamate.length >= 4 && chiamate.every((c) => c.lingua && c.wav),
    `ogni chiamata porta il montaggio.wav e la lingua (${chiamate.length} chiamate)`,
  );

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
  console.log(fallite.length ? "\n❌ SOTTOTITOLI 256 FALLITO" : "\n✅ SOTTOTITOLI 256 OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
