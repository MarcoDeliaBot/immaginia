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

import { apriEditorReale } from "./editor-reale.mjs";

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
  // Il guasto di un upload si prova sul progetto autenticato con server finto.
  await apriEditorReale(pg);
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  await pg.locator('[data-testid="sidebar-images"]').click();
  const campoUpload = pg.getByTestId("image-upload-input");
  await campoUpload.waitFor({ state: "attached", timeout: 10_000 });

  // ── 1. IL LIMITE E' SCRITTO ──
  check(await aspettaTesto("16"), "il limite (16 MB) è scritto sotto il pulsante");

  // ── 2. UNA FOTO TROPPO PESANTE LO DICE, SENZA CARICARE NIENTE ──
  // 17 MB: appena oltre il tetto. Il controllo deve scattare PRIMA di spedire,
  // altrimenti da telefono si aspetta il caricamento per sentirsi dire di no.
  // Si osserva la porta attuale /api/upload: il vecchio endpoint UploadThing
  // non è più usato. Prima zero chiamate; poi il PNG valido deve raggiungere
  // esattamente una volta il server simulato che risponde 500.
  let bytesSpediti = 0;
  let caricamenti = 0;
  pg.on("request", (req) => {
    if (new URL(req.url()).pathname !== "/api/upload") return;
    caricamenti++;
    const corpo = req.postData();
    if (corpo && corpo.length > 1_000_000) bytesSpediti += corpo.length;
  });
  await pg.route("**/api/upload", (r) =>
    r.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
  );
  await campoUpload.setInputFiles({
    name: "foto-telefono.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(17 * 1024 * 1024, 7),
  });
  const avvisata = await aspettaTesto("17");
  check(avvisata, "una foto da 17 MB viene rifiutata dicendo quanto pesa");
  check(bytesSpediti === 0, `e il file non parte nemmeno: nessuna attesa inutile (${bytesSpediti} byte)`);
  check(caricamenti === 0, "la foto oltre il limite non chiama l'upload");

  // ── 3. UN CARICAMENTO CHE FALLISCE LO DICE ──
  // Un PNG minuscolo, quindi sotto il limite: qui a fallire è il server (in
  // produzione una rete caduta, una sessione scaduta, lo spazio non
  // configurato).
  //
  // ── PERCHÉ QUESTO CONTROLLO È STATO RISCRITTO (29/7) ──
  // Cercava la parola «riprova» per 10 secondi e SOLO DOPO la parola «again»
  // per 2. Su una macchina italiana passava; su CI, che parla inglese, i primi
  // 10 secondi finivano a vuoto e quando finalmente cercava «again» il
  // messaggio era **già sparito**: misurato, l'avviso vive 4,2 secondi.
  //
  // Il prodotto non c'entrava: l'errore lo dice in tutte e trentadue le lingue.
  // A essere rotta era la prova, e teneva rosso il ramo principale — cosa che
  // NON ferma la pubblicazione (Vercel costruisce a ogni push,
  // indipendentemente da GitHub Actions: verificato il 29/7), ma toglie la rete
  // sotto a ogni deploy successivo.
  //
  // È la regola di CLAUDE.md pagata una terza volta: una prova non si aggancia
  // a una parola tradotta. Ci si aggancia all'avviso, che ha un tipo stabile.
  const AVVISO_ERRORE = '[data-sonner-toast][data-type="error"]';

  // Prima di provocare il nuovo errore bisogna aspettare che sparisca quello
  // del punto 2: è anche lui `data-type="error"`, quindi trovarlo qui darebbe
  // un verde per il motivo sbagliato — la prova direbbe OK anche se il
  // caricamento tornasse muto.
  await pg.waitForSelector(AVVISO_ERRORE, { state: "detached", timeout: 15_000 });

  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  await campoUpload.setInputFiles({
    name: "piccola.png",
    mimeType: "image/png",
    buffer: png,
  });

  let messaggio = "";
  try {
    await pg.waitForSelector(AVVISO_ERRORE, { timeout: 10_000 });
    messaggio = (await pg.locator(AVVISO_ERRORE).first().innerText()).trim();
  } catch {
    /* resta vuoto: sotto diventa un FAIL che dice cosa è comparso */
  }
  check(messaggio.length > 0, `un caricamento fallito non resta muto (visto: "${messaggio}")`);
  check(caricamenti === 1, "il secondo errore proviene dall'upload simulato, non dal limite di peso");
  // E deve dire qualcosa: un codice d'errore o una sigla non aiutano nessuno.
  // La soglia è bassa apposta — serve a escludere «ko» o «500», non a
  // giudicare la prosa. La frase più corta fra le 32 lingue supera i 30
  // caratteri.
  check(
    messaggio.length > 20,
    `e dice una frase, non un codice (${messaggio.length} caratteri)`,
  );
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ CARICAMENTO OK");
process.exit(fallite.length ? 1 : 0);
