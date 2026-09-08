// ─────────────────────────────────────────────────────────────────────────────
// IL FILE CHE L'UTENTE SCARICA DAVVERO (23/8).
//
// ── LA TERZA LENTE, E PERCHE' E' QUELLA CHE COSTA DI PIU' ──
// Le due prove sorelle nate stanotte guardano due cose diverse:
//   · `smoke-trame-pixel.ts` conta i pixel dei RIQUADRI D'ANTEPRIMA del
//     pannello effetti — le tessere «Aa» che si vedono scegliendo;
//   · `smoke-tela-effetti-pixel.ts` conta i pixel della LETTERA disegnata da
//     Fabric sul foglio.
// Ne mancava una terza. Fra quello che si vede sul foglio e quello che finisce
// nel PNG che il cliente scarica ci sono di mezzo il ritaglio, la scala, il
// nome MIME, la serializzazione e — cosa che nessuno guardava — un pezzo di
// prodotto che **toglie e aggiunge oggetti apposta**: guide e note spariscono,
// le filigrane «solo export» compaiono. Il file NON e' la fotografia della
// tela: e' un'altra immagine, prodotta da un altro giro di codice.
//
// Un'anteprima sbagliata e' un fastidio. Un canvas sbagliato e' un difetto.
// **Un file sbagliato e' gia' in mano al cliente.**
//
// ── QUELLO CHE C'ERA PRIMA, E PERCHE' NON BASTAVA ──
// `e2e/smoke-export.mjs` esiste dal 23/7 e prova le sette esportazioni: per
// ognuna aspetta l'evento «download» e controlla che il file abbia **un nome**.
// Non apre mai il file. Un'esportazione che producesse un foglio bianco, o un
// PNG di 1x1, o un JPG che dentro e' un PNG, passerebbe quella prova senza una
// riga rossa — ed e' esattamente il difetto del 26/7, quando «Salva JPG»
// scaricava un PNG rinominato `.jpg` per tre-cinque volte il peso giusto.
// Questa prova apre il file e lo conta.
//
// ── LE TRE IDEE COPIATE DALLE SORELLE, CHE SONO QUELLE CHE LA RENDONO ONESTA ─
// 1. **i controlli positivi** — numeri noti che devono tornare; se si spostano
//    e' la sonda a essere rotta, e lo dice invece di dare per buono cio' che
//    misura;
// 2. **i controlli negativi** — difetti RICOSTRUITI dalla regola vera, che
//    devono uscire a zero: sono la prova che questa lente li saprebbe vedere
//    tornare;
// 3. **l'elenco letto dal modulo vero** — i formati non sono ricopiati qui:
//    sono `Object.keys` delle funzioni che `createExporters` restituisce
//    davvero. Un formato nuovo aggiunto domani senza una misura fa diventare
//    rossa questa prova, invece di restare scoperto in silenzio.
//
// ── E UNA QUARTA, CHE SERVE SOLO A QUESTA ──
// **Il righello e' uno solo.** I pixel della tela e i pixel del file si contano
// con la stessa funzione (`misura` in `e2e/banco-file-esportato.ts`). Due
// contatori diversi ai due capi del confronto sarebbero una fabbrica di
// differenze inventate: davanti a uno scarto non ci sarebbe modo di sapere se
// e' il file o e' il metro.
//
// ── PERCHE' NON SERVE IL SERVER, MA SERVE UN'ORIGINE ──
// Non si costruisce l'applicazione e non si occupa nessuna porta: su questa
// macchina lavorano piu' agenti insieme e chi monta un server sulla 3000
// ammazza quello degli altri. Il modulo vero e Fabric vengono impacchettati in
// memoria da esbuild.
// Una pagina `about:blank` pero' non basta, e non e' un dettaglio: gli export
// veri chiamano `logClientActivity` e `trackProductEvent`, che spediscono a
// `/api/...`; senza un'origine quell'indirizzo relativo non si risolve e la
// prova morirebbe per un motivo che col file non c'entra niente. Quindi la
// pagina si serve da un'origine finta con `page.route`, che intercetta prima
// della rete: nessuna porta occupata, nessun DNS, e il giro di codice resta
// quello vero fino in fondo.
//
// ── I FILE FINISCONO IN /tmp, E POI SPARISCONO ──
// Con un prefisso mio, riletti dopo averli scritti, e cancellati alla fine.
// Le prove in browser girano in un contenitore dove i file creati qui non sono
// scrivibili: due PNG dimenticati nel repository il 22/8 hanno gia' fatto
// fallire una pubblicazione.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { build } from "esbuild";
import { chromium, type Download, type Page } from "playwright";

import { launchOptions } from "./e2e-base.mjs";
import type {
  Misura,
  OpzioniMisura,
  Scena,
} from "./banco-file-esportato";

const fallite: string[] = [];
let totale = 0;
const check = (condizione: boolean, messaggio: string) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

// ── LA SCENA ────────────────────────────────────────────────────────────────
// La tela e' piu' grande del foglio apposta: cosi' il foglio ci sta in mezzo e
// l'export ha davvero qualcosa da ritagliare. Un foglio grande quanto la tela
// non saprebbe distinguere «ritaglio giusto» da «nessun ritaglio».
//
// I due numeri sono dispari, e non a caso: `createWorkspace` centra il foglio
// con `centerObject`, e il rettangolo che Fabric centra e' largo **401** —
// 400 piu' lo `strokeWidth` di default, che vale 1 anche senza tratto
// disegnato. Con una tela di 560 il foglio finirebbe a `left: 79,5`, cioe' su
// mezzo pixel. Con 561 sta a 80 tondi. La differenza sui conteggi e' stata
// misurata ed e' **zero**, ma un mezzo pixel in mezzo a una prova che confronta
// pixel e' una variabile in piu' da escludere prima, non da sospettare dopo.
const TELA_L = 561;
const TELA_A = 421;
const FOGLIO_L = 400;
const FOGLIO_A = 300;
const CORPO = 72;

/**
 * Il bianco del foglio, che e' `fill: "white"` in `createWorkspace`. Si
 * confronta col colore DOMINANTE del ritaglio, non col pixel dell'angolo:
 * l'angolo, misurato, e' `157,157,157,26` — la frangia del ritaglio.
 */
const BIANCO = "255,255,255,255";

/**
 * Quanto un pixel deve staccarsi dal fondo per contare come «dipinto».
 *
 * ⚠️ NON E' 1, e la ragione e' il JPG. A soglia 1 la compressione conta:
 * intorno alle lettere il JPEG lascia un alone di pixel che differiscono dal
 * bianco di due o tre unita', invisibili all'occhio e per giunta variabili fra
 * due versioni della libreria. Confrontando quel numero con la tela — che
 * l'alone non ce l'ha — uscirebbe uno scarto del 40% che non e' un difetto:
 * e' il metro. Dodici sta sopra il rumore della compressione e sotto
 * l'antialiasing vero della lettera, che dal bianco si stacca di decine di
 * unita'. E si usa lo STESSO valore sui due lati del confronto.
 */
const SOGLIA_SCARTO = 12;

/**
 * Lo scarto tollerato fra i pixel della tela e quelli del file.
 *
 * Due bande, perche' i formati sbagliano in modi diversi: PNG e' lo stesso
 * disegno riscritto senza perdite e deve tornare quasi identico (1%); JPG e
 * WebP buttano via informazione per costruzione, e pretendere da loro l'1%
 * vorrebbe dire un rosso che compare da solo al primo cambio di libreria.
 */
const BANDA_ESATTA = 0.01;
const BANDA_CON_PERDITA = 0.08;

/** ±15%, come nelle sorelle: assorbe l'antialiasing, non un foglio che si svuota. */
const TOLLERANZA = 0.15;

/**
 * I pixel misurati il 23/8 nel PNG scaricato, caso per caso. Sono i controlli
 * positivi: se si spostano tutti insieme e' cambiato il carattere o la sonda;
 * se se ne sposta uno solo, si sa gia' dove guardare.
 */
const ATTESI_NEL_FILE: Record<string, number> = {
  "testo semplice": 2373,
  "testo con trama": 2381,
  "testo nero con trama": 2353,
};

/**
 * Quanti pixel a opacita' piena servono perche' la misura dello stacco valga
 * qualcosa. Senza, un conteggio rotto darebbe zero pixel interni — e lo stacco
 * di zero pixel e' zero, cioe' «lettera piatta»: un rosso finto sulle trame e
 * un verde finto sul testo normale. Lo stesso guasto mente in due direzioni.
 */
const SOGLIA_INTERNI = 100;

/**
 * Lo stacco preteso fra il motivo e il colore del testo, su 255.
 *
 * ⚠️ RICOPIATO di proposito, come nelle due sorelle e in
 * `tests/forme-testo.test.ts`: importare `STACCO_MINIMO` vorrebbe dire che
 * abbassandolo nel sorgente per far passare un caso scomodo scenderebbe anche
 * il metro, e la prova resterebbe verde. Questo 16 e' il patto.
 */
const STACCO_PRETESO = 16;

const FONT = "node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2";

/** L'origine finta. Non esiste: `page.route` risponde prima della rete. */
const ORIGINE = "http://prova-esportato.immaginia.test/";

/** Il prefisso dei file di questa prova in /tmp. */
const PREFISSO = "q8-esportato-";
const scritti: string[] = [];

// ─────────────────────────────────────────────────────────────────────────────
// IL FIUTATORE DI BYTE — cioe' la parte che sa dire «questo file NON e' quello
// che dice il suo nome».
//
// Guarda i primi byte, che sono l'unica cosa che i programmi veri guardano: il
// 26/7 «Salva JPG» produceva un PNG chiamato `.jpg`, e i lettori che leggono
// l'intestazione invece dell'estensione lo rifiutavano. Un controllo
// sull'estensione non avrebbe visto niente.
// ─────────────────────────────────────────────────────────────────────────────
const fiuta = (buf: Buffer): string => {
  if (buf.length >= 8 && buf[0] === 0x89 && buf.toString("latin1", 1, 4) === "PNG")
    return "png";
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
    return "jpeg";
  if (
    buf.length >= 12 &&
    buf.toString("latin1", 0, 4) === "RIFF" &&
    buf.toString("latin1", 8, 12) === "WEBP"
  )
    return "webp";
  if (buf.toString("latin1", 0, 5) === "%PDF-") return "pdf";
  if (buf.length >= 2 && buf[0] === 0x50 && buf[1] === 0x4b) return "zip";
  const testa = buf.toString("utf8", 0, 400).trim();
  if (testa.startsWith("<?xml") || testa.startsWith("<svg")) return "svg";
  return "sconosciuto";
};

/**
 * Le dimensioni lette dall'intestazione PNG, in Node.
 *
 * ⚠️ E' un secondo parere di proposito: il browser le sa gia' dire con
 * `naturalWidth`, ma e' lo stesso browser che ha prodotto il file. Se il
 * ritaglio e la scala fossero sbagliati **allo stesso modo** in scrittura e in
 * lettura, il browser tornerebbe due numeri coerenti fra loro e sbagliati
 * insieme. Il blocco IHDR sta a byte fissi, e questa lettura non passa da
 * nessun decodificatore.
 */
const dimensioniPng = (buf: Buffer) => ({
  larg: buf.readUInt32BE(16),
  alt: buf.readUInt32BE(20),
});

/** Il MIME per far rivivere il file come immagine dentro la pagina. */
const MIME: Record<string, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO, impacchettato per il browser insieme ai moduli VERI del prodotto.
//
// `platform: "browser"` fa scegliere a esbuild la build giusta di Fabric, e
// `tsconfig` gli fa risolvere gli alias `@/…` come li risolve Next.
// ⚠️ esbuild non e' una dipendenza in piu': e' il traduttore che **tsx** usa
// per eseguire questo stesso file. Se mancasse, questa prova non partirebbe.
// ─────────────────────────────────────────────────────────────────────────────
const impacchetta = async () => {
  const esito = await build({
    entryPoints: ["e2e/banco-file-esportato.ts"],
    bundle: true,
    format: "iife",
    globalName: "BANCO",
    platform: "browser",
    target: "es2020",
    tsconfig: "tsconfig.json",
    write: false,
    logLevel: "warning",
  });
  return esito.outputFiles[0].text;
};

const paginaHtml = (fontBase64: string) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {
  font-family: 'ProvaInter';
  src: url(data:font/woff2;base64,${fontBase64}) format('woff2');
  font-weight: 600;
  font-style: normal;
}
html, body { margin: 0; padding: 0; }
</style></head><body><canvas id="tela" width="${TELA_L}" height="${TELA_A}"></canvas>
<button id="scarica" type="button">Scarica</button></body></html>`;

const main = async () => {
  const fontBase64 = readFileSync(FONT).toString("base64");
  check(
    fontBase64.length > 1000,
    `il carattere della prova viene dal progetto (${FONT})`,
  );

  const codice = await impacchetta();
  check(
    codice.includes("createExporters") && codice.length > 500_000,
    `il modulo vero delle esportazioni e Fabric sono nel pacchetto (${codice.length} byte)`,
  );

  const browser = await chromium.launch(launchOptions);
  const errori: string[] = [];
  const chiamateApi: string[] = [];
  try {
    const contesto = await browser.newContext({
      viewport: { width: 700, height: 520 },
      deviceScaleFactor: 1,
      acceptDownloads: true,
    });
    // Tutto passa di qui e niente esce dalla macchina: la pagina, e le
    // chiamate che gli export veri fanno al registro attivita' e agli eventi
    // di prodotto. Vengono anche CONTATE, perche' dicono che il giro di codice
    // percorso e' quello vero e non una scorciatoia.
    await contesto.route("**/*", (route) => {
      const url = route.request().url();
      if (url.includes("/api/")) {
        chiamateApi.push(url.replace(ORIGINE, "/"));
        return route.fulfill({ status: 204, body: "" });
      }
      return route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        body: paginaHtml(fontBase64),
      });
    });

    const pg: Page = await contesto.newPage();
    pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
    await pg.goto(ORIGINE);

    // ── LE FUNZIONI DI SERVIZIO ────────────────────────────────────────────
    // ⚠️ LA PAGINA SI RICARICA OGNI OTTO FILE, e non e' prudenza: e' una
    // misura. Chromium concede **nove** scaricamenti per caricamento di
    // pagina e poi smette, in silenzio — nessun errore, nessuna eccezione, il
    // download semplicemente non parte. Contato: al decimo si ferma sempre.
    // Non basta nemmeno partire da un clic vero dell'utente, provato: il
    // contatore non si azzera. Nella prima stesura la prova cadeva sempre
    // all'undicesimo file, sul WebP del testo nero, e sembrava un difetto del
    // prodotto — chiamato da solo, `saveWebp` su quella scena torna `true` e
    // produce `data:image/webp`. Ricaricare la pagina azzera il contatore;
    // rimontare la scena dopo costa un decimo di secondo.
    let scenaCorrente: Scena = { tinta: "#1A1533" };
    let scaricatiDaCapo = 0;
    const TETTO_DOWNLOAD = 8;

    const preparaPagina = async () => {
      await pg.addScriptTag({ content: codice });
      await pg.evaluate(() => window.BANCO.collegaPulsante());
      // Il carattere si carica PRIMA di disegnare: Fabric misura la scritta con
      // `ctx.measureText`, e su un carattere non ancora arrivato misurerebbe il
      // ripiego di sistema — i conteggi cambierebbero da una macchina all'altra.
      await pg.evaluate(async () => {
        await document.fonts.load("600 72px ProvaInter");
        await document.fonts.ready;
      });
    };

    const montaDavvero = (scena: Scena) =>
      pg.evaluate(
        (a) =>
          window.BANCO.monta(
            a.scena,
            a.telaL,
            a.telaA,
            a.foglioL,
            a.foglioA,
            a.corpo,
          ),
        {
          scena,
          telaL: TELA_L,
          telaA: TELA_A,
          foglioL: FOGLIO_L,
          foglioA: FOGLIO_A,
          corpo: CORPO,
        },
      );

    const monta = (scena: Scena) => {
      scenaCorrente = scena;
      return montaDavvero(scena);
    };

    /** Ricarica la pagina e rimette la scena com'era: azzera il contatore. */
    const riavvia = async () => {
      await pg.goto(ORIGINE);
      await preparaPagina();
      await montaDavvero(scenaCorrente);
      scaricatiDaCapo = 0;
    };

    const misuraTela = (opzioni: OpzioniMisura) =>
      pg.evaluate((o) => window.BANCO.misuraTela(o), opzioni);

    /**
     * Chiede un'esportazione VERA, aspetta il download, lo salva in /tmp e
     * torna i byte.
     *
     * ⚠️ Il file si RILEGGE dal disco dopo averlo scritto, e non e' pignoleria:
     * `/tmp` e' condiviso fra gli agenti di questa macchina e stanotte una
     * scrittura e' fallita in silenzio lasciando un file da 6 byte che nessuno
     * ha riletto. Qui una scrittura vuota si vede subito.
     */
    const scarica = async (
      etichetta: string,
      nome: string,
      argomenti: unknown[],
    ): Promise<{ buf: Buffer; suggerito: string } | null> => {
      if (scaricatiDaCapo >= TETTO_DOWNLOAD) await riavvia();
      scaricatiDaCapo += 1;
      let dl: Download;
      try {
        // ⚠️ L'export si avvia con un CLIC vero, non con una chiamata: nel
        // prodotto un file lo chiede sempre un dito su un pulsante, e questa
        // prova percorre la stessa strada. (Il contatore dei download di
        // Chromium non si azzera per questo — quello lo azzera solo la
        // ricarica di pagina qui sopra.)
        await pg.evaluate((a) => window.BANCO.metti(a.nome, a.argomenti), {
          nome,
          argomenti,
        });
        [dl] = await Promise.all([
          pg.waitForEvent("download", { timeout: 20_000 }),
          pg.click("#scarica"),
        ]);
      } catch (e) {
        check(false, `${etichetta}: nessun download (${String(e).slice(0, 90)})`);
        return null;
      }
      const suggerito = dl.suggestedFilename();
      const percorso = join(tmpdir(), `${PREFISSO}${etichetta.replace(/[^a-z0-9]+/gi, "-")}-${suggerito}`);
      await dl.saveAs(percorso);
      scritti.push(percorso);
      const dimensione = statSync(percorso).size;
      if (dimensione < 64) {
        check(false, `${etichetta}: il file scritto e' di ${dimensione} byte`);
        return null;
      }
      return { buf: readFileSync(percorso), suggerito };
    };

    const misuraFile = (buf: Buffer, mime: string, opzioni: OpzioniMisura) =>
      pg.evaluate(
        (a) => window.BANCO.misuraFile(a.b64, a.mime, a.opzioni),
        { b64: buf.toString("base64"), mime, opzioni },
      );

    const dentroBanda = (v: number, atteso: number, banda: number) =>
      atteso > 0 && Math.abs(v - atteso) <= atteso * banda;

    await preparaPagina();

    // ── 1 · L'ELENCO DEI FORMATI E' QUELLO VERO ────────────────────────────
    // Non un elenco ricopiato: sono le chiavi dell'oggetto che
    // `createExporters` restituisce davvero. Se domani nascesse un
    // `saveAvif`, questa prova diventa rossa il giorno stesso — invece di
    // restare zitta su un formato che nessuno misura.
    console.log("\n— i formati, letti dal modulo vero —");
    const primo = await monta({ tinta: "#1A1533" });
    const formati = primo.formati;

    /** Quelli di cui questa prova conta i pixel del file scaricato. */
    const MISURATI = [
      "savePng",
      "savePngTransparent",
      "saveJpg",
      "saveWebp",
      "saveSvg",
      "immagineDataUrl",
    ];
    /**
     * Quelli misurati in un altro modo, con il perche' scritto accanto —
     * perche' un elenco di eccezioni senza motivazione e' il posto dove si
     * nasconde la copertura che manca.
     */
    const ALTRIMENTI: Record<string, string> = {
      savePdf:
        "non e' un'immagine: si leggono le dimensioni del raster incorporato dai byte del PDF (vedi il capitolo della scala)",
      savePptx:
        "e' uno zip: si apre e si contano i pixel dell'immagine di sfondo che ci sta dentro",
      // ⚠️ AGGIUNTE IL 2/9, ED ERANO IL DEBITO VERO DELLE FUSIONI DI IERI.
      // `savePsd` (voce 240) e `saveGif` (voce 260) sono nate in
      // `editor-exporters.ts` senza entrare in nessuno dei due elenchi, e questa
      // riga e' diventata rossa il giorno stesso: e' il suo mestiere. Stanno
      // qui e non fra i MISURATI perche' nessuno dei due e' un fotogramma che
      // il browser sappia decodificare e contare — ma misurati lo sono, e la
      // prova che li misura e' nominata qui accanto, non sottintesa.
      savePsd:
        "non e' un'immagine decodificabile dal browser: i byte si leggono con ag-psd in e2e/smoke-psd-export.mjs — firma 8BPS, peso del file, e i nomi dei livelli ritrovati dentro i byte",
      saveGif:
        "e' un'animazione, non un fotogramma: e2e/smoke-gif.mjs controlla la firma GIF89a, il terminatore 0x3B e l'estensione NETSCAPE senza la quale non ripete — contare i pixel del primo fotogramma direbbe meno, non di piu'",
      // generateSaveOptions (voce 290/105) non e un formato scaricabile: e
      // il motore delle opzioni che ogni save* riceve. La prova che la misura
      // e tests/exporters-opzioni-105.test.ts, chiamata attraverso la fabbrica vera.
      generateSaveOptions:
        "non e un formato scaricabile: e la funzione che costruisce le opzioni di un export; la sua prova e tests/exporters-opzioni-105.test.ts, chiamata attraverso la fabbrica vera",
    };

    const scoperti = formati.filter(
      (f) => !MISURATI.includes(f) && !(f in ALTRIMENTI),
    );
    const inventati = [...MISURATI, ...Object.keys(ALTRIMENTI)].filter(
      (f) => !formati.includes(f),
    );
    console.log(`     ${formati.length} formati: ${formati.join(", ")}`);
    check(
      scoperti.length === 0,
      `ogni esportazione del modulo e' misurata da questa prova (scoperte: ${scoperti.join(", ") || "nessuna"})`,
    );
    check(
      inventati.length === 0,
      `questa prova non misura esportazioni che non esistono (${inventati.join(", ") || "nessuna"})`,
    );
    check(
      primo.foglio.width === FOGLIO_L && primo.foglio.height === FOGLIO_A,
      `il foglio del prodotto e' ${primo.foglio.width}x${primo.foglio.height} (atteso ${FOGLIO_L}x${FOGLIO_A})`,
    );

    // ── 2 · TELA CONTRO FILE, CASO PER CASO ────────────────────────────────
    const CASI: { nome: string; scena: Scena }[] = [
      { nome: "testo semplice", scena: { tinta: "#1A1533" } },
      { nome: "testo con trama", scena: { tinta: "#1A1533", trama: "righe" } },
      // Il nero e' il colore di testo piu' comune che esista, ed e' quello che
      // stamattina produceva un quadratino di un colore solo: `0 x 0,45 = 0`.
      { nome: "testo nero con trama", scena: { tinta: "#000000", trama: "righe" } },
    ];

    for (const caso of CASI) {
      console.log(`\n— ${caso.nome} —`);
      await monta(caso.scena);
      const opz: OpzioniMisura = { soglia: SOGLIA_SCARTO };
      const tela = await misuraTela(opz);
      console.log(
        `     tela: ${tela.dentro} pixel dipinti dentro la cornice su ${tela.larg}x${tela.alt}, ${tela.bordo} sulla cornice (fondo ${tela.fondo.join(",")} per ${tela.fondoQuanti} pixel, angolo ${tela.angolo.join(",")})`,
      );
      check(
        tela.fondo.join(",") === BIANCO,
        `${caso.nome}: il ritaglio della tela e' il foglio bianco (dominante ${tela.fondo.join(",")} su ${tela.fondoQuanti} pixel)`,
      );

      const guasti: string[] = [];
      for (const [nome, formatoAtteso, estensione, banda] of [
        ["savePng", "png", "png", BANDA_ESATTA],
        ["saveJpg", "jpeg", "jpg", BANDA_CON_PERDITA],
        ["saveWebp", "webp", "webp", BANDA_CON_PERDITA],
      ] as const) {
        const esito = await scarica(caso.nome, nome, ["prova"]);
        if (!esito) {
          guasti.push(`${nome}: nessun file`);
          continue;
        }
        const tipo = fiuta(esito.buf);
        const file = await misuraFile(esito.buf, MIME[tipo] ?? "image/png", opz);
        console.log(
          `     ${nome} → "${esito.suggerito}" (${esito.buf.length} byte, ${tipo}, ${file.larg}x${file.alt}): ${file.dentro} pixel dentro, ${file.bordo} sulla cornice, angolo ${file.angolo.join(",")}`,
        );
        if (tipo !== formatoAtteso)
          guasti.push(`${nome}: dentro e' ${tipo}, non ${formatoAtteso}`);
        if (!esito.suggerito.endsWith(`.${estensione}`))
          guasti.push(`${nome}: il nome e' "${esito.suggerito}"`);
        if (file.larg !== FOGLIO_L || file.alt !== FOGLIO_A)
          guasti.push(`${nome}: ${file.larg}x${file.alt} invece di ${FOGLIO_L}x${FOGLIO_A}`);
        if (file.fondo.join(",") !== BIANCO)
          guasti.push(`${nome}: il dominante del file e' ${file.fondo.join(",")}`);
        if (!dentroBanda(file.dentro, tela.dentro, banda))
          guasti.push(
            `${nome}: ${file.dentro} pixel nel file contro ${tela.dentro} sulla tela`,
          );
        if (nome === "savePng") {
          const testa = dimensioniPng(esito.buf);
          if (testa.larg !== FOGLIO_L || testa.alt !== FOGLIO_A)
            guasti.push(
              `${nome}: l'intestazione del file dice ${testa.larg}x${testa.alt}`,
            );
          if (!dentroBanda(file.dentro, ATTESI_NEL_FILE[caso.nome], TOLLERANZA))
            guasti.push(
              `controllo positivo: ${file.dentro} pixel, atteso ${ATTESI_NEL_FILE[caso.nome]} ±${Math.round(ATTESI_NEL_FILE[caso.nome] * TOLLERANZA)}`,
            );
        }
      }
      check(
        guasti.length === 0,
        `${caso.nome}: il file scaricato e' quello che la tela mostrava (${guasti.join(" · ") || "nessuno scarto"})`,
      );

      // ── IL MOTIVO DENTRO LE LETTERE, MISURATO NEL FILE ───────────────────
      // Il PNG trasparente non e' un formato in piu': e' l'unico file in cui
      // «dentro la lettera» si trova senza soglie. Un pixel con alfa 255 e'
      // coperto per intero dal glifo, quindi il suo colore viene solo dal
      // riempimento — il colore del testo, o l'inchiostro del motivo. Il fondo
      // li' non entra per definizione, non per approssimazione.
      const trasparente = await scarica(caso.nome, "savePngTransparent", ["prova"]);
      if (!trasparente) {
        check(false, `${caso.nome}: il PNG trasparente non si e' scaricato`);
        continue;
      }
      const opzStacco: OpzioniMisura = { soglia: SOGLIA_SCARTO, base: caso.scena.tinta };
      const dentro = await misuraFile(trasparente.buf, "image/png", opzStacco);
      const inchiostro = await pg.evaluate(
        (t) => window.BANCO.inchiostro(t),
        caso.scena.tinta,
      );
      console.log(
        `     savePngTransparent → "${trasparente.suggerito}": ${dentro.interni} pixel interni, stacco ${dentro.stacco} (inchiostro ${inchiostro})`,
      );
      const problemi: string[] = [];
      if (fiuta(trasparente.buf) !== "png") problemi.push("non e' un PNG");
      if (!trasparente.suggerito.includes("-trasparente"))
        problemi.push(`nome "${trasparente.suggerito}" senza suffisso distintivo`);
      if (dentro.fondo[3] !== 0)
        problemi.push(`il fondo del file ha alfa ${dentro.fondo[3]}, non e' trasparente`);
      if (dentro.interni < SOGLIA_INTERNI)
        problemi.push(`solo ${dentro.interni} pixel interni`);
      if (caso.scena.trama) {
        if (dentro.stacco < STACCO_PRETESO)
          problemi.push(`la trama non si stacca dal testo: stacco ${dentro.stacco}`);
      } else if (dentro.stacco !== 0) {
        problemi.push(
          `il testo senza trama non e' di un colore solo dentro: stacco ${dentro.stacco}`,
        );
      }
      check(
        problemi.length === 0,
        `${caso.nome}: nel PNG trasparente il dentro della lettera e' giusto (${problemi.join(" · ") || "niente da ridire"})`,
      );
    }

    // ── 2 bis · IL BORDO DEL FOGLIO, CHE NESSUNO AVEVA CONTATO ────────────
    // Il ritaglio dell'export comincia esattamente sul bordo del rettangolo
    // del foglio — e li' non c'e' solo bianco: c'e' l'ombra del foglio
    // (`shadow: rgba(0,0,0,0.8)` in `createWorkspace`) e il bordo della
    // maschera di ritaglio, che e' larga 401x301 perche' Fabric somma lo
    // `strokeWidth`. Risultato misurato: la riga in alto e la colonna a
    // sinistra di OGNI file esportato non sono bianche.
    //
    // Su PNG e WebP restano semitrasparenti, quindi su una pagina bianca non
    // si vedono. Sul JPG no: il JPEG non ha trasparenza, e Chromium appiattisce
    // su NERO — quelle stesse posizioni diventano grigio scuro OPACO. E' la
    // differenza piu' netta fra «quello che si vede» e «quello che si scarica»
    // che questa prova abbia trovato.
    //
    // ⚠️ Questo capitolo MISURA, non pretende. Il controllo che fa e' che la
    // frangia resti confinata a un pixel su due lati: se un giorno si
    // allargasse — o se qualcuno la togliesse — il numero lo direbbe.
    console.log("\n— il bordo del foglio —");
    await monta({ tinta: "#1A1533" });
    const telaBordo = await misuraTela({ soglia: SOGLIA_SCARTO });
    const pngBordo = await scarica("bordo", "savePng", ["prova"]);
    const jpgBordo = await scarica("bordo", "saveJpg", ["prova"]);
    if (pngBordo && jpgBordo) {
      const p = await misuraFile(pngBordo.buf, "image/png", { soglia: SOGLIA_SCARTO });
      const j = await misuraFile(jpgBordo.buf, "image/jpeg", { soglia: SOGLIA_SCARTO });
      const cornice = 2 * FOGLIO_L + 2 * FOGLIO_A - 4;
      const luminanza = Math.round((j.angolo[0] + j.angolo[1] + j.angolo[2]) / 3);
      console.log(
        `     la cornice e' ${cornice} pixel. Non bianchi: ${telaBordo.bordo} sulla tela, ${p.bordo} nel PNG, ${j.bordo} nel JPG`,
      );
      console.log(
        `     l'angolo in alto a sinistra: tela ${telaBordo.angolo.join(",")} · PNG ${p.angolo.join(",")} · JPG ${j.angolo.join(",")} (opaco, luminanza ${luminanza} su 255)`,
      );
      const guastiBordo: string[] = [];
      // Un pixel su due lati: la riga in alto piu' la colonna a sinistra, meno
      // l'angolo in comune. Se la frangia si allargasse, questo numero
      // raddoppierebbe subito.
      if (p.bordo > FOGLIO_L + FOGLIO_A)
        guastiBordo.push(
          `nel PNG la frangia occupa ${p.bordo} pixel, piu' di un lato in alto piu' uno a sinistra (${FOGLIO_L + FOGLIO_A})`,
        );
      if (Math.abs(p.bordo - telaBordo.bordo) > 4)
        guastiBordo.push(
          `il PNG ha ${p.bordo} pixel di frangia e la tela ${telaBordo.bordo}: l'export ne aggiunge di suoi`,
        );
      if (p.angolo[3] === 255)
        guastiBordo.push(
          `nel PNG l'angolo e' opaco (${p.angolo.join(",")}): allora la frangia si VEDE anche su fondo chiaro`,
        );
      check(
        guastiBordo.length === 0,
        `la frangia del ritaglio resta un pixel su due lati, la stessa che ha la tela (${guastiBordo.join(" · ") || `${p.bordo} pixel, angolo alfa ${p.angolo[3]}`})`,
      );
      // ⚠️ Nessun `check` su questa riga, ed e' voluto: il JPEG non ha
      // trasparenza, quindi «l'angolo e' opaco» sarebbe vero per definizione e
      // non proverebbe niente. Il numero che conta e' la LUMINANZA — quanto
      // scuro diventa cio' che sullo schermo non si vedeva — e va letto da una
      // persona, non pareggiato da una soglia.
      console.log(
        `     ⚠️ nel JPG quei ${j.bordo} pixel sono opachi e scuri (luminanza ${luminanza}): sullo schermo non si vedono, nel file scaricato si.`,
      );
    }

    // ── 3 · L'SVG, CHE NON E' UN'IMMAGINE RASTERIZZATA ─────────────────────
    // Va guardato a parte: e' testo, e quello che arriva al cliente dipende da
    // che cosa il file porta con se'. Qui si misura senza pretendere: si
    // scrive il numero.
    console.log("\n— l'SVG —");
    await monta({ tinta: "#1A1533" });
    const telaSvg = await misuraTela({ soglia: SOGLIA_SCARTO });
    const svg = await scarica("svg", "saveSvg", ["prova"]);
    if (svg) {
      const testo = svg.buf.toString("utf8");
      const misuraSvg = await misuraFile(svg.buf, "image/svg+xml", {
        soglia: SOGLIA_SCARTO,
      });
      const dimensioni = /width="(\d+)"\s+height="(\d+)"/.exec(testo);
      console.log(
        `     saveSvg → "${svg.suggerito}" (${svg.buf.length} byte, ${fiuta(svg.buf)}), dichiara ${dimensioni?.[1]}x${dimensioni?.[2]}, reso ${misuraSvg.larg}x${misuraSvg.alt}: ${misuraSvg.dentro} pixel contro ${telaSvg.dentro} sulla tela`,
      );
      const carattereIncorporato = /@font-face|<font-face|data:font/.test(testo);
      console.log(
        `     il carattere e' incorporato nell'SVG: ${carattereIncorporato ? "si" : "NO — chi apre il file usa i propri caratteri"}`,
      );
      const guastiSvg: string[] = [];
      if (fiuta(svg.buf) !== "svg") guastiSvg.push(`dentro e' ${fiuta(svg.buf)}`);
      if (!svg.suggerito.endsWith(".svg")) guastiSvg.push(`nome "${svg.suggerito}"`);
      if (dimensioni?.[1] !== String(FOGLIO_L) || dimensioni?.[2] !== String(FOGLIO_A))
        guastiSvg.push(`dichiara ${dimensioni?.[1]}x${dimensioni?.[2]}`);
      if (!/<text|<tspan/.test(testo))
        guastiSvg.push("non contiene testo vettoriale: e' un raster rinominato");
      // ⚠️ La soglia e' larga apposta, ed e' la meta'. Un `<img>` che rende un
      // SVG e' un documento ISOLATO: non vede i caratteri della pagina che lo
      // ospita, esattamente come non li vedrebbe chi apre il file a casa sua
      // senza avere ProvaInter installato. Le lettere ci sono, ma sono di
      // un'altra forma — misurato: 1.648 pixel contro i 2.373 della tela, il
      // 31% in meno. Non e' un difetto dell'export, e' cio' che significa
      // «carattere non incorporato»: il numero sta nel rapporto. Quello che
      // questa soglia impedisce e' un SVG che non disegni PIU' NIENTE.
      const resa = telaSvg.dentro > 0 ? misuraSvg.dentro / telaSvg.dentro : 0;
      console.log(
        `     reso senza il carattere del progetto: ${Math.round(resa * 100)}% dei pixel della tela`,
      );
      if (misuraSvg.dentro < 200 || resa < 0.5)
        guastiSvg.push(`reso, dipinge ${misuraSvg.dentro} pixel (${Math.round(resa * 100)}% della tela)`);
      check(
        guastiSvg.length === 0,
        `l'SVG e' vettoriale, delle dimensioni del foglio, e disegna (${guastiSvg.join(" · ") || "tutto a posto"})`,
      );
    }

    // ── 4 · LE SCALE ───────────────────────────────────────────────────────
    // Il prodotto produce a quattro scale diverse, e non e' un dettaglio
    // estetico: e' la differenza fra un PDF che si stampa e uno che sgrana.
    //   · ×1  — PNG, JPG, WebP, SVG, PDF «standard»
    //   · ×2  — l'immagine di sfondo dentro il PPTX
    //   · ×3  — PDF «stampa»
    //   · a richiesta — `immagineDataUrl(formato, moltiplicatore)`
    console.log("\n— le scale —");
    await monta({ tinta: "#1A1533" });
    const telaScala = await misuraTela({ soglia: SOGLIA_SCARTO });

    const guastiScala: string[] = [];
    for (const moltiplicatore of [1, 3]) {
      const url = (await pg.evaluate(
        (m) => window.BANCO.esporta("immagineDataUrl", "png", m),
        moltiplicatore,
      )) as string | null;
      if (typeof url !== "string" || !url.startsWith("data:image/png")) {
        guastiScala.push(`immagineDataUrl ×${moltiplicatore}: ${String(url).slice(0, 40)}`);
        continue;
      }
      const buf = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
      const testa = dimensioniPng(buf);
      const m = await misuraFile(buf, "image/png", { soglia: SOGLIA_SCARTO });
      const attesa = telaScala.dentro * moltiplicatore * moltiplicatore;
      console.log(
        `     immagineDataUrl("png", ${moltiplicatore}) → ${testa.larg}x${testa.alt}, ${m.dentro} pixel (area attesa ~${Math.round(attesa)})`,
      );
      if (testa.larg !== FOGLIO_L * moltiplicatore || testa.alt !== FOGLIO_A * moltiplicatore)
        guastiScala.push(
          `×${moltiplicatore}: ${testa.larg}x${testa.alt} invece di ${FOGLIO_L * moltiplicatore}x${FOGLIO_A * moltiplicatore}`,
        );
      // L'area di una lettera cresce col quadrato della scala. La banda e'
      // larga perche' il bordo cresce solo in modo lineare e a ×3 pesa meno
      // in proporzione: non e' una legge esatta, e' un ordine di grandezza che
      // separa «ingrandito» da «ingrandito e basta il contenitore».
      if (!dentroBanda(m.dentro, attesa, 0.2))
        guastiScala.push(`×${moltiplicatore}: ${m.dentro} pixel contro ~${Math.round(attesa)} attesi`);
    }
    check(
      guastiScala.length === 0,
      `l'immagine a richiesta rispetta il moltiplicatore (${guastiScala.join(" · ") || "×1 e ×3 giusti"})`,
    );

    // Il PDF. Non si rasterizza: si leggono le dimensioni del raster che jsPDF
    // ha incorporato, cioe' `/Width` e `/Height` dell'oggetto immagine. E' una
    // lettura sui byte, senza decodificatori di mezzo.
    const guastiPdf: string[] = [];
    for (const [variante, moltiplicatore] of [
      ["standard", 1],
      ["stampa", 3],
    ] as const) {
      const pdf = await scarica(`pdf-${variante}`, "savePdf", ["prova", variante]);
      if (!pdf) {
        guastiPdf.push(`${variante}: nessun file`);
        continue;
      }
      const testo = pdf.buf.toString("latin1");
      const larghezze = [...testo.matchAll(/\/Width (\d+)/g)].map((x) => Number(x[1]));
      const altezze = [...testo.matchAll(/\/Height (\d+)/g)].map((x) => Number(x[1]));
      console.log(
        `     savePdf("${variante}") → "${pdf.suggerito}" (${pdf.buf.length} byte, ${fiuta(pdf.buf)}), raster ${larghezze.join("/")}x${altezze.join("/")}`,
      );
      if (fiuta(pdf.buf) !== "pdf") guastiPdf.push(`${variante}: dentro e' ${fiuta(pdf.buf)}`);
      const nomeAtteso = variante === "stampa" ? "prova-stampa.pdf" : "prova.pdf";
      if (pdf.suggerito !== nomeAtteso)
        guastiPdf.push(`${variante}: nome "${pdf.suggerito}" invece di "${nomeAtteso}"`);
      if (!larghezze.includes(FOGLIO_L * moltiplicatore))
        guastiPdf.push(
          `${variante}: nessun raster largo ${FOGLIO_L * moltiplicatore} (trovati ${larghezze.join(", ") || "nessuno"})`,
        );
      if (!altezze.includes(FOGLIO_A * moltiplicatore))
        guastiPdf.push(
          `${variante}: nessun raster alto ${FOGLIO_A * moltiplicatore} (trovati ${altezze.join(", ") || "nessuno"})`,
        );
    }
    check(
      guastiPdf.length === 0,
      `il PDF di stampa e' davvero a ×3 e quello standard a ×1 (${guastiPdf.join(" · ") || "tutti e due giusti"})`,
    );

    // ── 5 · IL PPTX, CHE E' UNO ZIP E NON UN'IMMAGINE ─────────────────────
    // Qui il file diverge dalla tela piu' che in ogni altro formato, e in
    // parte e' una scelta scritta in `pptx-export.ts`: i testi SEMPLICI escono
    // dal raster e diventano testo modificabile nella slide, cosi' chi riceve
    // la presentazione puo' correggerli. Quelli con un riempimento che
    // PowerPoint non sa dire — un motivo, un gradiente — dovrebbero invece
    // restare dipinti nell'immagine: il confine passa da `toPptxColor`, che
    // torna `null` su tutto cio' che non e' una stringa di colore.
    //
    // ⚠️ QUESTO CAPITOLO MISURA, E CIO' CHE MISURA NON TORNA. Sul testo con
    // la trama il confine non regge: la parola esce lo stesso come testo
    // modificabile, con un colore PIENO, e il motivo non c'e' ne' nel testo
    // ne' nel raster. Il perche' e' a monte di `toPptxColor` — `savePptx`
    // passa dal JSON del foglio (`canvas.toJSON`), e un `fabric.Pattern` il
    // cui `source` e' un elemento canvas non si sa serializzare: si riapre
    // come tinta unita. Quando `isEditableText` guarda quel riempimento vede
    // gia' una stringa, e decide bene su un dato sbagliato.
    // I numeri stanno nel rapporto; la correzione non e' mia da fare. Le due
    // righe qui sotto FOTOGRAFANO il comportamento di oggi: se qualcuno lo
    // sistema diventano rosse, e allora vanno aggiornate — quello e' il
    // momento in cui questa nota ha finito il suo lavoro.
    console.log("\n— il PPTX —");
    const { default: JSZip } = await import("jszip");
    const guastiPptx: string[] = [];
    for (const [etichetta, scena] of [
      ["testo semplice", { tinta: "#1A1533" }],
      ["testo con trama", { tinta: "#1A1533", trama: "righe" }],
    ] as [string, Scena][]) {
      await monta(scena);
      const pptx = await scarica(`pptx-${etichetta}`, "savePptx", ["prova"]);
      if (!pptx) {
        guastiPptx.push(`${etichetta}: nessun file`);
        continue;
      }
      if (fiuta(pptx.buf) !== "zip")
        guastiPptx.push(`${etichetta}: dentro e' ${fiuta(pptx.buf)}`);
      const zip = await JSZip.loadAsync(pptx.buf);
      const immagini = Object.keys(zip.files).filter((n) =>
        /^ppt\/media\/.+\.(png|jpe?g)$/i.test(n),
      );
      if (!immagini.length) {
        guastiPptx.push(`${etichetta}: nessuna immagine dentro lo zip`);
        continue;
      }
      const slide = Object.keys(zip.files).find(
        (n) => n === "ppt/slides/slide1.xml",
      );
      const xml = slide ? await zip.files[slide].async("string") : "";
      const haIlTesto = /<a:t>\s*Aa\s*<\/a:t>/.test(xml);
      const tinta = /<a:srgbClr val="([0-9A-Fa-f]{6})"\/>/.exec(xml)?.[1] ?? "nessuna";
      const dentroLoZip = Buffer.from(await zip.files[immagini[0]].async("uint8array"));
      const testa = fiuta(dentroLoZip) === "png" ? dimensioniPng(dentroLoZip) : null;
      const m = await misuraFile(
        dentroLoZip,
        MIME[fiuta(dentroLoZip)] ?? "image/png",
        { soglia: SOGLIA_SCARTO },
      );
      console.log(
        `     ${etichetta} → ${immagini[0]}: ${dentroLoZip.length} byte, ${fiuta(dentroLoZip)}, ${testa?.larg}x${testa?.alt}, ${m.dentro} pixel dipinti · la parola nello slide XML: ${haIlTesto ? `si, tinta piena #${tinta}` : "no"}`,
      );
      // ── ⚠️ LA TERZA SCALA, E LA SUA STONATURA ──────────────────────────
      // Lo sfondo del PPTX si costruisce a ×2 (`multiplier: 2` in
      // `pptx-export.ts`). Ma NON e' 800x600: e' **802x602**, misurato.
      // Il motivo e' che quel modulo prende le misure con
      // `ws.getScaledWidth()`, che in Fabric somma lo `strokeWidth` (1 di
      // default, anche senza tratto disegnato) — quindi 401x301 — mentre
      // tutte le altre esportazioni leggono `workspace.width`, cioe' 400x300.
      // Un pixel per lato, e una via su otto che legge il foglio in un modo
      // diverso dalle altre sette.
      // La banda e' di 2 pixel perche' questa prova misura, non decide: se
      // qualcuno pareggiasse le due letture il numero scenderebbe a 800 e
      // questo controllo resterebbe verde, com'e' giusto.
      if (
        testa &&
        (Math.abs(testa.larg - FOGLIO_L * 2) > 2 ||
          Math.abs(testa.alt - FOGLIO_A * 2) > 2)
      )
        guastiPptx.push(
          `${etichetta}: ${testa.larg}x${testa.alt}, lontano da ${FOGLIO_L * 2}x${FOGLIO_A * 2}`,
        );
      // La parola dev'esserci: comunque vada il riempimento, un PPTX senza il
      // testo ne' nel raster ne' nella slide sarebbe una slide vuota.
      if (!haIlTesto && m.dentro < 200)
        guastiPptx.push(
          `${etichetta}: la parola non c'e' ne' nel raster (${m.dentro} pixel) ne' nello slide XML`,
        );
    }
    check(
      guastiPptx.length === 0,
      `il PPTX porta il foglio a ×2 e la parola arriva a destinazione (${guastiPptx.join(" · ") || "tutti e due i casi"})`,
    );
    console.log(
      "     ⚠️ e la trama NON arriva: nel PPTX la parola esce a tinta unita in tutti e due i casi. Vedi la nota qui sopra.",
    );

    // ── 6 · QUELLO CHE CAMBIA FRA LA TELA E IL FILE, DI PROPOSITO ──────────
    // Qui il file NON deve somigliare alla tela, ed e' il pezzo di prodotto
    // che nessun'altra prova guarda: `withExportObjectsHidden` toglie guide e
    // note e ACCENDE le filigrane «solo export». Tre differenze volute, e
    // tutte e tre invisibili a una prova che si limita ad aspettare un
    // download.
    console.log("\n— quello che si perde, e quello che si aggiunge —");
    await monta({ tinta: "#1A1533", conIntrusi: true });
    const COLORI = { guida: "#FF0000", nota: "#00A000", filigrana: "#0000FF" };
    const intrusi = await scarica("intrusi", "savePng", ["prova"]);
    const guastiIntrusi: string[] = [];
    if (!intrusi) {
      guastiIntrusi.push("nessun file");
    } else {
      for (const [chi, colore, sullaTela, nelFile] of [
        ["la guida", COLORI.guida, true, false],
        ["la nota", COLORI.nota, true, false],
        ["la filigrana «solo export»", COLORI.filigrana, false, true],
      ] as const) {
        const opz: OpzioniMisura = { soglia: SOGLIA_SCARTO, cerca: colore };
        const t = await misuraTela(opz);
        const f = await misuraFile(intrusi.buf, "image/png", opz);
        console.log(
          `     ${chi} (${colore}): ${t.trovati} pixel sulla tela, ${f.trovati} nel file`,
        );
        if (sullaTela !== t.trovati > 0)
          guastiIntrusi.push(
            `${chi}: sulla tela ${t.trovati} pixel, ne servivano ${sullaTela ? ">0" : "0"}`,
          );
        if (nelFile !== f.trovati > 0)
          guastiIntrusi.push(
            `${chi}: nel file ${f.trovati} pixel, ne servivano ${nelFile ? ">0" : "0"}`,
          );
      }
    }
    check(
      guastiIntrusi.length === 0,
      `guide e note restano fuori dal file, la filigrana «solo export» ci entra (${guastiIntrusi.join(" · ") || "tutte e tre giuste"})`,
    );

    // ── 7 · I CONTROLLI NEGATIVI ───────────────────────────────────────────
    // Tre difetti veri, ricostruiti dalla regola vera. Se uno di loro non
    // uscisse al numero previsto, vorrebbe dire che questa lente non saprebbe
    // vederlo tornare — ed e' l'unico modo che ha una sonda per dimostrare di
    // non essere cieca.
    console.log("\n— i controlli negativi —");

    // (a) IL FORMATO INVENTATO — il difetto del 26/7. «image/jpg» non esiste:
    // il canvas non protesta, produce un PNG. Il fiutatore lo deve vedere.
    await monta({ tinta: "#1A1533" });
    const inventato = await pg.evaluate(() => window.BANCO.esportaConFormatoInventato());
    const bytesInventato = Buffer.from(
      inventato.slice(inventato.indexOf(",") + 1),
      "base64",
    );
    console.log(
      `     chiedendo «jpg» invece di «jpeg» esce: ${inventato.slice(0, 22)}… → i byte dicono ${fiuta(bytesInventato)}`,
    );
    check(
      fiuta(bytesInventato) === "png",
      `col formato inventato di allora il file e' un PNG travestito, e il fiutatore lo dice (${fiuta(bytesInventato)})`,
    );

    // (b) LA TINTA INVISIBILE — il difetto curato stamattina, portato fin
    // dentro il file: «contorno» disegna il testo vuoto e la lettera e' tutta
    // nel tratto. Se il tratto arriva in un colore che non dipinge, il cliente
    // scarica un foglio bianco. Senza errori, senza avvisi.
    const cieco = await monta({
      tinta: "#1A1533",
      effetto: "contorno",
      trattoInvisibile: true,
    });
    void cieco;
    const trattoLetto = await pg.evaluate(() => window.BANCO.trattoVero());
    const riempimentoLetto = await pg.evaluate(() => window.BANCO.riempimento());
    const fileCieco = await scarica("cieco", "savePng", ["prova"]);
    if (fileCieco) {
      const m = await misuraFile(fileCieco.buf, "image/png", { soglia: SOGLIA_SCARTO });
      console.log(
        `     «contorno» col tratto invisibile: tratto vero "${trattoLetto}", riempimento "${riempimentoLetto}", ${m.dentroFini} pixel dentro la cornice (e ${m.bordo} sulla cornice, che c'e' sempre)`,
      );
      check(
        trattoLetto === "#1A1533",
        `il difetto si ricostruisce dalla regola vera: «contorno» aveva messo il tratto ${trattoLetto}, non una copia scritta qui`,
      );
      check(
        riempimentoLetto === "transparent",
        `«contorno» lascia il riempimento invisibile (${riempimentoLetto}): e' per questo che il tratto e' tutta la lettera`,
      );
      check(
        m.dentroFini === 0,
        `col tratto invisibile il file scaricato e' un foglio bianco: ${m.dentroFini} pixel diversi dal bianco dentro la cornice (se non fosse zero, questa lente non vedrebbe il difetto)`,
      );
    }

    // (c) IL MOTIVO PIATTO — il difetto del nero, ricostruito col prodotto:
    // si applica la trama col codice vero, poi si rifa' il quadratino con
    // `creaMotivo` chiedendogli l'inchiostro uguale al colore del testo. E'
    // *precisamente* cio' che l'ex `scurisci` restituiva sul nero.
    for (const tinta of ["#000000", "#1A1533"]) {
      await monta({ tinta, trama: "righe", motivoPiatto: true });
      const piatto = await scarica("piatto", "savePngTransparent", ["prova"]);
      if (!piatto) continue;
      const m = await misuraFile(piatto.buf, "image/png", {
        soglia: SOGLIA_SCARTO,
        base: tinta,
      });
      console.log(
        `     ${tinta} · righe con l'inchiostro del testo: ${m.interni} interni, stacco ${m.stacco}`,
      );
      // ⚠️ «Piatta» qui vuol dire `<= 1`, non `=== 0`, ed e' misurato: sul NERO
      // — cioe' sul difetto che e' davvero successo — lo stacco esce zero
      // esatto; su `#1A1533` esce 1, che e' l'arrotondamento del motivo
      // ricampionato da Fabric mentre lo ripete dentro il glifo. Un'unita' su
      // 255 non e' un motivo che si vede: la soglia che decide e' 16.
      check(
        m.interni >= SOGLIA_INTERNI && m.stacco <= 1,
        `col difetto del nero il file scaricato ha la lettera piatta su ${tinta}: ${m.interni} interni, stacco ${m.stacco} (la soglia che decide e' ${STACCO_PRETESO})`,
      );
    }

    // ── 8 · IL GIRO PERCORSO E' QUELLO VERO ────────────────────────────────
    // Gli export veri registrano l'attivita' e l'evento di prodotto. Se questa
    // prova avesse preso una scorciatoia — chiamando `toDataURL` invece delle
    // funzioni del modulo — quelle chiamate non partirebbero. Sono il segno
    // che il codice attraversato e' quello che attraversa il cliente.
    console.log("\n— il giro —");
    await pg.waitForTimeout(1200);
    const eventi = chiamateApi.filter((u) => u.includes("/api/analytics/events"));
    console.log(`     ${chiamateApi.length} chiamate all'API durante gli export`);
    check(
      eventi.length > 0,
      `gli export veri hanno registrato l'evento di prodotto (${eventi.length} invii a /api/analytics/events)`,
    );

    check(
      errori.length === 0,
      `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`,
    );
  } finally {
    await browser.close();
    // I file se ne vanno. `/tmp` e' condiviso, e un file dimenticato la' e'
    // un file che qualcun altro trovera' domani senza sapere di chi sia.
    let rimasti = 0;
    for (const percorso of scritti) {
      try {
        rmSync(percorso, { force: true });
      } catch {
        rimasti += 1;
      }
    }
    console.log(
      `\n${scritti.length} file scritti in ${tmpdir()} col prefisso «${PREFISSO}», ${scritti.length - rimasti} cancellati`,
    );
    check(rimasti === 0, `nessun file lasciato in ${tmpdir()} (${rimasti} rimasti)`);
  }
};

main().then(() => {
  console.log(
    `\n${fallite.length ? "✗" : "✓"} il file esportato: ${totale - fallite.length}/${totale}`,
  );
  if (fallite.length) {
    console.error(fallite.map((f) => `- ${f}`).join("\n"));
    process.exit(1);
  }
});

declare global {
  interface Window {
    BANCO: {
      monta: (
        scena: Scena,
        telaL: number,
        telaA: number,
        foglioL: number,
        foglioA: number,
        corpo: number,
      ) => Promise<{
        formati: string[];
        foglio: { left: number; top: number; width: number; height: number };
      }>;
      misuraTela: (opzioni: OpzioniMisura) => Misura;
      misuraFile: (
        base64: string,
        mime: string,
        opzioni: OpzioniMisura,
      ) => Promise<Misura>;
      esporta: (nome: string, ...argomenti: unknown[]) => Promise<unknown>;
      collegaPulsante: () => void;
      metti: (nome: string, argomenti: unknown[]) => void;
      esportaConFormatoInventato: () => string;
      trattoVero: () => string | null;
      riempimento: () => string | null;
      inchiostro: (tinta: string) => string;
    };
  }
}
