// ─────────────────────────────────────────────────────────────────────────────
// LA DEMO SI PROVA TUTTA, E NON CONSERVA NIENTE (voce 105)
//
// ── PERCHE' ESISTE ──
// Il divieto ha due meta' che si rompono separatamente: «non esce niente» e
// «si puo' fare tutto». Le prove statiche (`tests/demo-policy.test.ts`,
// `tests/demo-inventario-sink.test.ts`) coprono la prima sul sorgente. Non
// possono dire niente sulla seconda: se un divieto scritto male spegnesse
// anche l'annulla, sarebbero verdi lo stesso.
//
// ── ⚠️ QUELLO CHE QUESTA PROVA **NON** DIMOSTRA ──
// Non dimostra che il blocco sia acceso «al primo istante cliccabile».
// Aspettare `window.__ed` avviene comunque **dopo** gli effetti di React,
// quindi qualunque clic fatto qui arriva a giochi fatti: una prova del genere
// sarebbe verde anche con un `useEffect` normale, cioe' proprio nel caso che
// vuole escludere. La garanzia che accensione e cleanup stiano nello stesso
// `useLayoutEffect` e' **statica**, in `tests/demo-policy.test.ts`. Qui si
// clicca subito lo stesso — non fa male — ma senza promettere quello che la
// misura non regge.
//
// ── ⚠️ E NIENTE `PASS` PER ASSENZA ──
// Se un comando non si trova, questa prova e' ROSSA. Un `if (esiste)` che
// salta il controllo trasforma una regressione dell'interfaccia in un
// successo — ed e' il modo in cui una suite smette di sorvegliare senza che
// nessuno lo veda.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

let ok = true;
const check = (c, m) => { console.log(c ? "  PASS ·" : "  FAIL ·", m); if (!c) ok = false; };

const dallaLingua = (chiave) => {
  const diz = readFileSync(new URL("../src/lib/i18n/it.ts", import.meta.url), "utf8");
  const r = new RegExp(`^\\s*"${chiave}":\\s*"((?:[^"\\\\]|\\\\.)*)"`, "m").exec(diz);
  if (!r) throw new Error(`chiave assente nel dizionario: ${chiave}`);
  return JSON.parse(`"${r[1]}"`);
};
const STATO_ATTESO = dallaLingua("demo.stato");
const MARCATORE = "__immaginia_clip__";
// Il pulsante di uscita della presentazione non ha un `data-testid`: ha un
// `aria-label` tradotto. Si legge dal dizionario come lo stato, cosi' la
// prova non contiene una parola tradotta scritta a mano.
const USCITA_PRESENTAZIONE = dallaLingua("presenter.exit");

// Le sentinelle: contenuto di una sessione «vera» gia' presente nel browser.
const SEME_APPUNTI = JSON.stringify({ v: 1, ts: 1, data: { type: "textbox", text: "SEGRETO-DI-UN-PROGETTO-VERO" } });
const SEME_BLOCCHI = JSON.stringify([{ id: "blk_storico", name: "BLOCCO-STORICO", json: "{}", savedAt: 1 }]);
const CSV_MINIMO = "nome,citta\nAda,Torino\nGrace,Napoli\n";

const b = await chromium.launch(launchOptions);
const contesto = await b.newContext({
  viewport: { width: 1500, height: 950 },
  acceptDownloads: true,
  // La prova usa Ctrl+C/Ctrl+V veri. Senza permesso Chromium può rifiutare la
  // scrittura di sistema: la spia vede il tentativo, ma l'evento paste riceve
  // appunti vuoti e accusa il copia/incolla interno per un limite del runner.
  permissions: ["clipboard-read", "clipboard-write"],
});

await contesto.addInitScript(
  ({ seme, blocchi }) => {
    // ⚠️ I riferimenti originali si prendono PRIMA di installare le spie: sono
    // l'unico modo di guardare `localStorage` senza sporcare i contatori.
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    const rimuovi = Storage.prototype.removeItem;
    window.__leggiSenzaSpia = (k) => get.call(localStorage, k);

    try {
      set.call(localStorage, "immaginia.lang", "it");
      set.call(localStorage, "immaginia.onboarding.v1", "1");
      set.call(localStorage, "__immaginia_clipboard_v1", seme);
      set.call(localStorage, "immaginia.my-blocks.v1", blocchi);
      // ⚠️ QR e Blocco nascono NASCOSTI (`defaultVisible: false`): senza questa
      // riga le loro voci non esistono affatto nella barra, e una prova che le
      // cerca fallisce parlando di un difetto che non c'è. Si accendono qui,
      // prima del primo disegno, con la chiave vera delle preferenze.
      set.call(localStorage, "imm-rail-prefs", JSON.stringify({ qr: true, bulk: true }));
    } catch {}

    window.__letture = [];
    window.__scritture = [];
    Storage.prototype.getItem = function (k) {
      window.__letture.push(String(k));
      return get.call(this, k);
    };
    Storage.prototype.setItem = function (k, v) {
      window.__scritture.push(String(k));
      return set.call(this, k, v);
    };
    Storage.prototype.removeItem = function (k) {
      window.__scritture.push("rm:" + String(k));
      return rimuovi.call(this, k);
    };

    // ⚠️ Spia robusta: se `navigator.clipboard` non esiste (contesto non
    // sicuro) la si crea, altrimenti il marcatore non si vedrebbe e questa
    // prova concluderebbe «zero contenuto» per il motivo sbagliato.
    window.__appunti = [];
    const base = navigator.clipboard ?? {};
    const vero = typeof base.writeText === "function" ? base.writeText.bind(base) : () => Promise.resolve();
    try {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          ...base,
          writeText: async (t) => {
            // Conta una scrittura solo DOPO che Chromium l'ha confermata:
            // segnare il tentativo prima della Promise faceva partire Ctrl+V
            // mentre gli appunti di sistema erano ancora vuoti.
            await vero(t);
            window.__appunti.push(String(t));
          },
        },
      });
    } catch {}

    window.__objectUrl = 0;
    const creaUrl = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (x) => { window.__objectUrl += 1; return creaUrl(x); };
  },
  { seme: SEME_APPUNTI, blocchi: SEME_BLOCCHI },
);

const p = await contesto.newPage();

const scritture = [];
const download = [];
p.on("request", (r) => {
  const m = r.method();
  if (["POST", "PATCH", "PUT", "DELETE"].includes(m) && r.url().includes("/api/")) {
    scritture.push(`${m} ${new URL(r.url()).pathname}`);
  }
});
p.on("download", (d) => download.push(d.suggestedFilename()));

const DIALOGO = '[data-testid="demo-registrazione-dialog"]';

const cliccaObbligatorio = async (sel, cosa) => {
  const n = await p.locator(sel).count();
  if (n < 1) {
    check(false, `${cosa}: il comando «${sel}» non c'e' — assenza = rosso`);
    return false;
  }
  await p.locator(sel).first().click();
  return true;
};

const gestoVietato = async (nome, sel, azioneAttesa) => {
  if (!(await cliccaObbligatorio(sel, nome))) return;
  try {
    await p.waitForSelector(DIALOGO, { timeout: 10_000 });
  } catch {
    check(false, `${nome}: nessuna finestra di registrazione`);
    return;
  }
  check(await p.locator(DIALOGO).count() === 1, `${nome}: UNA sola finestra`);
  check(
    await p.locator(DIALOGO).getAttribute("data-azione") === azioneAttesa,
    `${nome}: la finestra dichiara «${azioneAttesa}»`,
  );
  await cliccaObbligatorio('[data-testid="demo-continua"]', `${nome} → chiudi`);
  await p.waitForSelector(DIALOGO, { state: "detached", timeout: 10_000 });
};

/**
 * Come `gestoVietato`, ma il comando si aziona con **Invio** invece che con
 * un clic.
 *
 * ── PERCHE' L'INVIO, E SOLO QUI ──
 * E' il percorso da **tastiera** con cui si aziona un trigger Radix: un
 * gesto utente vero e accessibile, non una scorciatoia, e prova anche che
 * il comando risponde a chi non usa il mouse.
 *
 * ⚠️ NON e' un rimedio a un menu che «non reagisce al clic»: una versione
 * precedente di questo commento lo affermava, ed era una spiegazione
 * inventata. Il timeout del giro 2 era causato dall'**overlay della
 * Presentazione**, che era rimasto aperto e copriva la barra; chiuso
 * quello dal suo pulsante, il menu si comporta normalmente.
 * ⚠️ E l'attesa della finestra si arma PRIMA: fra la pressione e la
 * comparsa non c'e' niente da aspettare a occhio, e un'attesa messa dopo
 * puo' perdere un dialogo che si e' gia' aperto.
 */
const gestoVietatoConInvio = async (nome, sel, azioneAttesa) => {
  if ((await p.locator(sel).count()) < 1) {
    check(false, `${nome}: il comando «${sel}» non c'e' — assenza = rosso`);
    return;
  }
  const attesa = p.waitForSelector(DIALOGO, { timeout: 15_000 });
  await p.locator(sel).first().press("Enter");
  try {
    await attesa;
  } catch {
    check(false, `${nome}: nessuna finestra di registrazione`);
    return;
  }
  check(await p.locator(DIALOGO).count() === 1, `${nome}: UNA sola finestra`);
  check(
    await p.locator(DIALOGO).getAttribute("data-azione") === azioneAttesa,
    `${nome}: la finestra dichiara «${azioneAttesa}»`,
  );
  await cliccaObbligatorio('[data-testid="demo-continua"]', `${nome} → chiudi`);
  await p.waitForSelector(DIALOGO, { state: "detached", timeout: 10_000 });
};

/**
 * Apre un pannello della barra e **aspetta che sia davvero montato**.
 *
 * ── ⚠️ PERCHE' IL SELETTORE PRONTO E' OBBLIGATORIO ──
 * I pannelli arrivano a caricamento differito (`editor-tool-panels.tsx` li
 * monta con `dynamic`). La versione precedente cliccava la barra e subito
 * dopo contava i comandi con `.count()`, che **non aspetta**: il pannello
 * non era ancora nel documento e il conteggio dava zero. Nel giro del 14/8
 * ha prodotto cinque rossi su cinque comandi che esistono — e la
 * controprova era nello stesso giro: «Blocco» passava, perche' li' si usa
 * `setInputFiles`, che in Playwright attende da solo.
 *
 * ⚠️ E UN TIMEOUT E' UN ROSSO CON UN NOME, MAI UN SALTO. Se il pannello
 * non compare, questa funzione lo dichiara e torna `false`: chi chiama non
 * esegue i suoi controlli, ma il fallimento resta scritto. Un `return`
 * silenzioso trasformerebbe un pannello rotto in una suite piu' corta e
 * verde.
 */
const apriPannello = async (id, selettorePronto) => {
  if (!selettorePronto) throw new Error(`apriPannello(${id}) senza selettore pronto`);
  if (!(await cliccaObbligatorio(`[data-testid="sidebar-${id}"]`, `pannello ${id}`))) {
    return false;
  }
  try {
    await p.waitForSelector(selettorePronto, { state: "visible", timeout: 30_000 });
    return true;
  } catch {
    check(
      false,
      `pannello ${id}: «${selettorePronto}» non e' comparso entro 30s — il pannello arriva a caricamento differito`,
    );
    return false;
  }
};

try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await p.waitForSelector('[data-testid="navbar-export"]', { timeout: 30_000 });

  // ── 1. GLI STRUMENTI CREATIVI RESTANO TUTTI ───────────────────────────────
  await p.evaluate(() => { window.__ed.addText("prova demo"); window.__ed.addRectangle?.(); });
  const dopoAggiunte = await p.evaluate(() => window.__ed.canvas.getObjects().length);
  await p.evaluate(() => window.__ed.onUndo());
  check(await p.evaluate(() => window.__ed.canvas.getObjects().length) < dopoAggiunte, "si disegna e si annulla");
  await p.evaluate(() => window.__ed.onRedo());
  check(await p.evaluate(() => window.__ed.canvas.getObjects().length) === dopoAggiunte, "e si ripristina");
  await p.evaluate(() => window.__ed.addImage("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"));
  await p.waitForTimeout(400);
  check(await p.evaluate(() => window.__ed.canvas.getObjects().length) > dopoAggiunte, "e si importa un'immagine");

  if (await cliccaObbligatorio('[data-testid="navbar-present"]', "presentazione")) {
    // ⚠️ Si aspetta che la presentazione ci SIA, invece di contare fino a
    // millecinquecento: un'attesa cieca dichiara «nessun divieto» anche
    // quando la presentazione non si e' aperta affatto — verde per il
    // motivo sbagliato.
    await p.waitForSelector('[data-testid="presenter-mode"]', {
      state: "visible",
      timeout: 30_000,
    });
    check(await p.locator(DIALOGO).count() === 0, "la presentazione NON e' vietata: non porta fuori niente");
    // E si esce dal SUO pulsante, non con Escape: il tasto e' una scorciatoia
    // che esiste, ma quello che deve funzionare per una persona e' il comando.
    await p
      .locator('[data-testid="presenter-mode"]')
      .getByRole("button", { name: USCITA_PRESENTAZIONE })
      .click();
    await p.waitForSelector('[data-testid="presenter-mode"]', {
      state: "detached",
      timeout: 15_000,
    });
  }

  // ── 2. LO STATO DICE LA VERITA' ───────────────────────────────────────────
  const stato = (await p.locator('[data-testid="navbar-stato-demo"]').innerText()).trim();
  check(stato === STATO_ATTESO, `lo stato dice «${STATO_ATTESO}» (letto: «${stato}»)`);

  // ── 3. UNA SUPERFICIE PER OGNI FAMIGLIA ───────────────────────────────────
  // ── «ESPORTA» IN DEMO APRE IL PANNELLO (7/9, Marco) ──
  // Il divieto della 105 resta sui download: il cartello arriva quando il
  // visitatore prova davvero a scaricare, dentro il pannello.
  await p.locator('[data-testid="navbar-export"]').click();
  await p.waitForSelector('[data-testid="pannello-scarica"]', { timeout: 15_000 });
  check(true, "«Esporta» in demo apre il pannello con le opzioni");
  const attesaEsporta = p.waitForSelector(DIALOGO, { timeout: 15_000 });
  await p.locator('[data-testid="scarica-fmt-png"]').click();
  try {
    await attesaEsporta;
  } catch {
    check(false, "Esporta: il download in demo non mostra l'invito");
  }
  check(
    await p.locator(DIALOGO).getAttribute("data-azione") === "esporta",
    "e il download in demo dichiara «esporta»",
  );
  await cliccaObbligatorio('[data-testid="demo-continua"]', "Esporta → chiudi");
  await p.waitForSelector(DIALOGO, { state: "detached", timeout: 10_000 });

  await p.keyboard.press("Control+s");
  await p.waitForSelector(DIALOGO, { timeout: 10_000 });
  check(await p.locator(DIALOGO).getAttribute("data-azione") === "salva", "Ctrl+S → «salva»");
  await cliccaObbligatorio('[data-testid="demo-continua"]', "Ctrl+S → chiudi");
  await p.waitForSelector(DIALOGO, { state: "detached", timeout: 10_000 });

  // Tavolozza dei comandi → campagna multi-formato. Il DOM vero e':
  // `[data-testid="command-palette-item"][data-command="campaign"]`.
  await p.keyboard.press("Control+k");
  await p.waitForSelector('[data-testid="command-palette"]', { timeout: 10_000 });
  await gestoVietato(
    "campagna (Ctrl+K)",
    '[data-testid="command-palette-item"][data-command="campaign"]',
    "esporta",
  );

  if (await apriPannello("hero", '[data-testid="hero-export-webp"]')) {
    await gestoVietato("Hero WebP", '[data-testid="hero-export-webp"]', "esporta");
    await gestoVietato("Hero ZIP", '[data-testid="hero-export-zip"]', "esporta");
  }
  if (await apriPannello("animate", '[data-testid="animate-export"]')) {
    await gestoVietato("Anima filmato", '[data-testid="animate-export"]', "esporta");
    await gestoVietato("Anima GIF", '[data-testid="animate-export-gif"]', "esporta");
  }

  // Blocco: lo zip compare SOLO dopo un CSV. Si carica una tabella minima,
  // invece di pretendere un pulsante che senza dati non esiste.
  if (await apriPannello("bulk", '[data-testid="bulk-pick"]')) {
    // ⚠️ `bulk-pick` è un `<button>` che apre la finestra di sistema: il file
    // si consegna all'input nascosto, che adesso ha il suo nome stabile.
    await p.setInputFiles('[data-testid="bulk-file"]', {
      name: "prova.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(CSV_MINIMO, "utf8"),
    });
    await p.waitForSelector('[data-testid="bulk-as-zip"]', { timeout: 15_000 });
    await gestoVietato("Blocco ZIP", '[data-testid="bulk-as-zip"]', "esporta");
  }

  // Codice a barre: i due gesti esistono solo in modalita' ARTISTICA, dove
  // nasce `artSvg`. In standard i pulsanti non ci sono affatto.
  if (await apriPannello("qr", '[data-testid="code-mode-barcode"]')) {
    // ⚠️ SI PROSEGUE SOLO SE IL TAB E' STATO CLICCATO DAVVERO. Prima il
    // risultato del clic veniva ignorato e la riga dopo aspettava comunque
    // `barcode-mode`: un comando mancante diventava un'eccezione che
    // fermava tutta la suite, e le famiglie successive non venivano
    // misurate affatto. Un rosso deve restare un rosso, non una frana.
    if (await cliccaObbligatorio('[data-testid="code-mode-barcode"]', "modalita' codice a barre")) {
      // ⚠️ UNA PORTA SOLA, E SI APRE SOLO SE L'ARTISTICA C'E' DAVVERO.
      // I due gesti esistono unicamente in modalita' artistica, dove nasce
      // `artSvg`. Provandoli comunque, un intoppo nella modalita' avrebbe
      // prodotto DUE rossi in piu' che parlano dei pulsanti invece che
      // della causa — rumore che copre il difetto vero.
      // ⛔ E `artisticaPronta` non e' un salto verde: se resta `false`, il
      // rosso della modalita' qui sotto e' gia' stato dichiarato col suo
      // nome. Si tace sui sintomi, mai sulla causa.
      let artisticaPronta = false;
      try {
        await p.waitForSelector('[data-testid="barcode-mode"]', { state: "visible", timeout: 10_000 });
        await p.locator('[data-testid="barcode-mode"] button').nth(1).click();
        await p.waitForSelector('[data-testid="barcode-scarica-svg"]', { state: "visible", timeout: 20_000 });
        artisticaPronta = true;
      } catch {
        check(false, "codice a barre: la modalita' artistica non si e' aperta");
      }
      if (artisticaPronta) {
        await gestoVietato("Barcode scarica", '[data-testid="barcode-scarica-svg"]', "esporta");
        await gestoVietato("Barcode copia", '[data-testid="barcode-copia-svg"]', "esporta");
      }
    }
  }

  await cliccaObbligatorio('[data-testid="navbar-share"]', "menu Condividi");
  await p.waitForSelector('[data-testid="share-copy-link"]', { timeout: 10_000 });
  check(await p.locator('[data-testid="navbar-publish"]').count() === 1, "«Pubblica» si VEDE in demo");
  check(await p.locator('[data-testid="navbar-collaboration"]').count() === 1, "e anche «Collabora»");
  await gestoVietato("Copia link", '[data-testid="share-copy-link"]', "condividi");
  await cliccaObbligatorio('[data-testid="navbar-share"]', "menu Condividi (2)");
  await p.waitForSelector('[data-testid="navbar-publish"]', { timeout: 10_000 });
  await gestoVietato("Pubblica", '[data-testid="navbar-publish"]', "pubblica");
  await cliccaObbligatorio('[data-testid="navbar-share"]', "menu Condividi (3)");
  await p.waitForSelector('[data-testid="navbar-collaboration"]', { timeout: 10_000 });
  await gestoVietato("Collabora", '[data-testid="navbar-collaboration"]', "condividi");
  check(!p.url().includes("/collaboration/"), "«Collabora» non naviga verso un progetto che non esiste");

  // ── 4. «I MIEI BLOCCHI»: IL SEME NON SI VEDE, E NON SI TOCCA ──────────────
  // Voce 176 (26/8): la sezione NON e' piu' in Elementi — sta sotto i Testi,
  // per decisione di Marco. Il pannello da aprire e' quello, e la prova del
  // seme (un blocco salvato da una sessione vera) vale identica: cambia la
  // stanza, non il divieto.
  if (await apriPannello("text", '[data-testid="blocks-section"]')) {
    const testoBlocchi = await p.locator('[data-testid="blocks-section"]').innerText();
    check(!testoBlocchi.includes("BLOCCO-STORICO"), "il blocco di una sessione vera NON compare in demo");
    check(await p.locator('[data-testid="my-blocks-empty"]').count() === 1, "l'elenco «I miei blocchi» e' vuoto");
    await gestoVietato("Salva blocco", '[data-testid="block-save"]', "salva");
  }

  // ── 5. UN GESTO CHE OGGI REGISTRA: applicare un modello ───────────────────
  // `template.use` chiama `logClientActivity`, che senza progetto attivo non
  // deve spedire niente. Serve un gesto vero, non una promessa.
  if (await apriPannello("templates", '[data-testid="template-card"]')) {
    await p.waitForSelector('[data-testid="template-card"]', { timeout: 20_000 });
    const oggettiPrima = await p.evaluate(() => window.__ed.canvas.getObjects().length);
    if (!(await cliccaObbligatorio('[data-testid="template-card"]', "modello"))) {
      check(false, "nessun modello da applicare");
    } else {
      // Il modello chiede SEMPRE come applicarsi: sostituire il foglio o
      // aggiungere una pagina. Si sceglie esplicitamente invece di sperare.
      await p.waitForSelector('[data-testid="tpl-dialog"]', { timeout: 15_000 });
      await cliccaObbligatorio('[data-testid="tpl-replace"]', "sostituisci col modello");
      await p.waitForSelector('[data-testid="tpl-dialog"]', { state: "detached", timeout: 15_000 });
      await p.waitForTimeout(1200);
      // ⚠️ L'effetto creativo si MISURA: il foglio deve essere cambiato. Senza
      // questo, «zero /api/activity» sarebbe vero anche se il modello non si
      // fosse applicato affatto — cioè un verde per il motivo sbagliato.
      const oggettiDopo = await p.evaluate(() => window.__ed.canvas.getObjects().length);
      check(
        oggettiDopo !== oggettiPrima,
        `il modello si applica davvero (${oggettiPrima} → ${oggettiDopo} oggetti)`,
      );
    }
  }

  // ── 6. COPIA/INCOLLA: DI SESSIONE, E SOLO LA SENTINELLA ───────────────────
  await p.evaluate(() => window.__ed.canvas.setActiveObject(window.__ed.canvas.getObjects()[0]));
  await p.keyboard.press("Control+c");
  await p.waitForFunction(
    (marcatore) => (window.__appunti ?? []).includes(marcatore),
    MARCATORE,
    { timeout: 5_000 },
  );
  const primaIncolla = await p.evaluate(() => window.__ed.canvas.getObjects().length);
  await p.keyboard.press("Control+v");
  let incollaRiuscito = true;
  try {
    await p.waitForFunction(
      (prima) => window.__ed.canvas.getObjects().length > prima,
      primaIncolla,
      { timeout: 5_000 },
    );
  } catch {
    incollaRiuscito = false;
  }
  check(incollaRiuscito, "copia/incolla nella sessione funziona");

  const appunti = await p.evaluate(() => window.__appunti ?? []);
  check(appunti.includes(MARCATORE), `il marcatore interno arriva negli appunti (${appunti.length} scritture)`);
  const conContenuto = appunti.filter((t) => t !== MARCATORE);
  check(conContenuto.length === 0, `e NIENTE altro (${conContenuto.length ? conContenuto[0].slice(0, 40) : "solo il marcatore"})`);

  // ⚠️ Si legge con il riferimento originale: passando dalla spia, questa
  // stessa riga finirebbe fra le letture e falserebbe il controllo qui sotto.
  check(
    await p.evaluate(() => window.__leggiSenzaSpia("__immaginia_clipboard_v1")) === SEME_APPUNTI,
    "il seme degli appunti non e' stato sovrascritto",
  );
  const letture = await p.evaluate(() => window.__letture ?? []);
  check(!letture.includes("__immaginia_clipboard_v1"), "e non e' stato nemmeno letto");
  check(!letture.includes("immaginia.my-blocks.v1"), "ne' il seme dei blocchi");

  // ── 7. I CONTATORI ────────────────────────────────────────────────────────
  const vietate = scritture.filter((s) =>
    /\/api\/(projects|social\/(publish|like)|collaboration|activity)/.test(s),
  );
  check(vietate.length === 0, `nessuna scrittura verso progetti/condivisione/pubblicazione/log (${vietate.join(", ") || "zero"})`);
  check(!scritture.some((s) => s.includes("/api/activity")), "in particolare NESSUNA verso /api/activity");
  check(download.length === 0, `nessun file scaricato (${download.join(", ") || "zero"})`);
  check(await p.evaluate(() => window.__objectUrl) === 0, "nessun URL oggetto creato per portare fuori qualcosa");
  const scrittureStorage = await p.evaluate(() => window.__scritture ?? []);
  const suContenuto = scrittureStorage.filter((k) => /clipboard|my-blocks/.test(k));
  check(suContenuto.length === 0, `nessuna scrittura di contenuto in localStorage (${suContenuto.join(", ") || "zero"})`);

  // ── 7b. DOPO OGNI RIFIUTO SI CONTINUA A DISEGNARE ─────────────────────────
  // È la meta' della voce 105 che i divieti possono rompere senza accorgersene:
  // chiudere la finestra deve riportare esattamente al foglio di prima.
  await p.evaluate(() => window.__ed.addText("dopo i divieti"));
  await p.waitForTimeout(300);
  check(
    await p.evaluate(() => window.__ed.canvas.getObjects().some((o) => o.text === "dopo i divieti")),
    "dopo tutti i rifiuti si disegna ancora",
  );

  // ── 8. LA GARA DEL CLONE, CON UNA BARRIERA VERA ───────────────────────────
  // `clone` e' asincrona: si sospende la sua callback, si esce dalla demo, e
  // solo DOPO la si rilascia. Se il divieto fosse letto dentro la callback
  // troverebbe l'interruttore gia' spento e scriverebbe il disegno su disco.
  // ⚠️ L'uscita e' una navigazione di Next lato client: il documento non si
  // ricarica, quindi `window.__rilascia` sopravvive ed e' rilasciabile.
  await p.evaluate(() => {
    const o = window.__ed.canvas.getObjects()[0];
    window.__ed.canvas.setActiveObject(o);
    const vero = o.clone.bind(o);
    window.__rilascia = null;
    window.__rilasciata = false;
    window.__callbackEseguita = false;
    // ⚠️ I due marcatori vivono nel WRAPPER, che sopravvive alla navigazione
    // di Next (stesso documento): senza, «la callback e' partita» resterebbe
    // una supposizione, e il controllo sul seme sarebbe verde anche se la
    // callback non fosse mai stata eseguita — cioe' verde per il motivo
    // sbagliato, che e' la forma di verde peggiore.
    o.clone = (cb, chiavi) =>
      vero((copia) => {
        window.__rilascia = () => {
          window.__rilasciata = true;
          cb(copia);
          window.__callbackEseguita = true;
        };
      }, chiavi);
  });
  await p.keyboard.press("Control+c");
  await p.waitForFunction(() => typeof window.__rilascia === "function", undefined, { timeout: 10_000 });
  check(true, "la callback del clone e' sospesa: la gara e' aperta");

  await cliccaObbligatorio('[data-testid="editor-back-dashboard-wordmark"]', "comando Home");
  await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
  check(await p.locator('[data-testid="uscita-scarica"]').count() === 0, "l'uscita NON offre la copia di soccorso");
  check(await p.locator('[data-testid="uscita-registrati"]').count() === 1, "al suo posto c'e' la registrazione");
  await cliccaObbligatorio('[data-testid="uscita-registrati"]', "registrati dall'uscita");
  await p.waitForURL((u) => String(u).includes("/sign-up"), { timeout: 20_000 });
  check(p.url().includes("/sign-up"), "«Registrati» porta alla registrazione");
  check(await p.locator('[data-testid="uscita-dialog"]').count() === 0, "e NON apre una seconda finestra");

  // ⚠️ IL RILASCIO E' OBBLIGATORIO. Con `window.__rilascia?.()` una callback
  // sparita — contesto perso, wrapper mai installato — avrebbe fatto passare
  // il controllo sul seme senza che la gara fosse mai corsa: la prova si
  // sarebbe auto-assolta. Qui si pretende che ci sia, la si invoca, e si
  // aspetta la conferma che sia arrivata in fondo PRIMA di guardare il seme.
  const tipoRilascio = await p.evaluate(() => typeof window.__rilascia);
  check(
    tipoRilascio === "function",
    `la callback sospesa e' sopravvissuta alla navigazione (${tipoRilascio})`,
  );
  if (tipoRilascio === "function") {
    await p.evaluate(() => window.__rilascia());
    try {
      await p.waitForFunction(() => window.__callbackEseguita === true, undefined, { timeout: 10_000 });
    } catch {
      check(false, "la callback del clone non e' arrivata in fondo entro il tempo");
    }
    const stato = await p.evaluate(() => ({
      rilasciata: window.__rilasciata === true,
      eseguita: window.__callbackEseguita === true,
    }));
    check(stato.rilasciata && stato.eseguita, "la callback e' stata eseguita DOPO l'uscita");
    check(
      await p.evaluate(() => window.__leggiSenzaSpia("__immaginia_clipboard_v1")) === SEME_APPUNTI,
      "⚠️ e non ha scritto niente: lo scatto preso prima del clone ha retto",
    );
  }

  check(download.length === 0, `in tutta la sessione nessun file (${download.length})`);
  check(!scritture.some((s) => s.includes("/api/projects/demo")), "e nessuna scrittura su /api/projects/demo");
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 220));
} finally {
  await b.close();
}

console.log(ok ? "\n✅ DEMO LIMITATA OK" : "\n❌ DEMO LIMITATA FALLITA");
process.exit(ok ? 0 : 1);
