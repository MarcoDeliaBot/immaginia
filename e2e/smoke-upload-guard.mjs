// ─────────────────────────────────────────────────────────────────────────────
// CARICARE UNA FOTO: IL LIMITE SI VEDE, E GLI ERRORI SI DICONO (voce 2d).
//
// Marco: «l'importazione delle immagini non funziona». Funzionava: RIFIUTAVA le
// foto oltre 4 MB — cioè quasi tutte quelle di un telefono — e soprattutto lo
// faceva in SILENZIO, perché non c'era alcun gestore dell'errore. Un errore
// muto è peggio di un errore visibile: chi lo subisce riprova la stessa cosa
// convinto di aver sbagliato lui.
//
// Questa prova guarda le tre cose dal punto di vista di chi carica:
// 1. il limite è scritto PRIMA di provare;
// 2. una foto troppo pesante lo dice, col peso vero, senza caricare niente;
// 3. un caricamento che fallisce lo dice.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

/** Aspetta che un testo compaia a schermo (il messaggio è tradotto: si cerca il numero). */
const aspettaTesto = async (frammento, ms = 8000) => {
  try {
    await pg.waitForFunction(
      (f) => document.body.innerText.includes(f),
      frammento,
      { timeout: ms },
    );
    return true;
  } catch {
    return false;
  }
};

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  await pg.locator('[data-testid="sidebar-images"]').click();
  await pg.waitForSelector('input[type="file"]', { state: "attached", timeout: 10_000 });

  // ── 1. IL LIMITE E' SCRITTO ──
  check(await aspettaTesto("16"), "il limite (16 MB) è scritto sotto il pulsante");

  // ── 2. UNA FOTO TROPPO PESANTE LO DICE, SENZA CARICARE NIENTE ──
  // 17 MB: appena oltre il tetto. Il controllo deve scattare PRIMA di spedire,
  // altrimenti da telefono si aspetta il caricamento per sentirsi dire di no.
  // Attenzione a cosa si conta: UploadThing chiama il proprio endpoint anche
  // solo per configurarsi. Contare «una richiesta qualsiasi» direbbe «l'ha
  // spedita» anche quando non ha spedito niente — un rosso per il motivo
  // sbagliato, che e' l'errore che sto cercando di non fare da due giorni.
  // Quello che conta e' se e' partito un corpo grosso, cioe' il FILE.
  let bytesSpediti = 0;
  pg.on("request", (req) => {
    if (!/uploadthing|ingest|utfs\.io/.test(req.url())) return;
    const corpo = req.postData();
    if (corpo && corpo.length > 1_000_000) bytesSpediti += corpo.length;
  });
  await pg.route("**/api/uploadthing**", (r) =>
    r.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
  );
  await pg.locator('input[type="file"]').setInputFiles({
    name: "foto-telefono.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(17 * 1024 * 1024, 7),
  });
  const avvisata = await aspettaTesto("17");
  check(avvisata, "una foto da 17 MB viene rifiutata dicendo quanto pesa");
  check(bytesSpediti === 0, `e il file non parte nemmeno: nessuna attesa inutile (${bytesSpediti} byte)`);

  // ── 3. UN CARICAMENTO CHE FALLISCE LO DICE ──
  // Un PNG minuscolo, quindi sotto il limite: qui a fallire è il server (qui
  // finto, in produzione una rete caduta o una sessione scaduta).
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  await pg.locator('input[type="file"]').setInputFiles({
    name: "piccola.png",
    mimeType: "image/png",
    buffer: png,
  });
  const dettoAllUtente = await aspettaTesto("riprova", 10_000).then(
    (v) => v || aspettaTesto("again", 2000) || aspettaTesto("Riprova", 2000),
  );
  check(dettoAllUtente, "un caricamento fallito non resta muto");
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ CARICAMENTO OK");
process.exit(fallite.length ? 1 : 0);
