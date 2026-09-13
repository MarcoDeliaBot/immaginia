import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// L'INVENTARIO DEI SINK, MISURATO E NON RICORDATO (voce 105)
//
// ── PERCHÉ ESISTE ──
// La prima stesura della voce 105 chiudeva le voci del menu «Scarica» e si
// dichiarava completa. Mancavano il filmato e la GIF di Anima, lo zip del
// Blocco, l'SVG del codice a barre — scaricato *e copiato negli appunti* —
// «I miei blocchi» che scrive in `localStorage`, il cestino di quei blocchi,
// gli appunti persistenti **letti** all'incolla, e Ctrl+S. Nessuna prova
// poteva accorgersene: guardavano tutte i pulsanti che qualcuno si era
// ricordato di elencare.
//
// Questa prova rovescia la domanda. Non «i divieti che ho scritto
// funzionano?», ma «esiste una via da cui il lavoro esce, o rientra, che
// nessuno ha classificato?». La seconda domanda trova le cose che non so di
// cercare — ed è l'unica che serviva.
//
// ── ⚠️ È UNA PROVA MUTANTE ──
// Un sink nuovo in un file dell'editor la fa diventare **rossa**, e resta
// rossa finché qualcuno non decide da che parte sta e scrive perché. Non
// chiede una guardia: chiede una **decisione**. Un elenco di eccezioni con le
// ragioni accanto è una decisione; senza ragioni è un permesso.
//
// ── IL CONFINE, IN UNA RIGA ──
// Dal 6/9 il disegno esce tramite un download richiesto e si conserva in
// IndexedDB quando l'utente sceglie la registrazione. Restano isolati appunti
// e blocchi delle altre sessioni; nessuna scrittura al progetto demo sul server.
// Persistono anche le
// preferenze dello strumento — pannelli aperti, font recenti, guide — perché
// non ricostruiscono niente di quello che è sul foglio, e toglierle renderebbe
// la demo peggiore senza renderla più onesta.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = fileURLToPath(new URL("../src/", import.meta.url));

/**
 * Le forme in cui qualcosa esce da questa pagina, o rientra da una sessione
 * precedente. Misurate sul sorgente, non immaginate.
 */
const FAMIGLIE: Record<string, RegExp> = {
  ancora: /\.download\s*=|setAttribute\(\s*["']download["']/,
  imbuto: /downloadFile\(/,
  blob: /URL\.createObjectURL\(/,
  jsPdf: /\bpdf\.save\(/,
  pptx: /\bpptx\.writeFile\(/,
  appunti: /clipboard\??\.(?:writeText|write)\(/,
  storageScrittura: /localStorage\.setItem\(/,
  storageLettura: /localStorage\.getItem\(/,
  recuperoBrowser: /indexedDB\.open\(/,
};

/**
 * Le famiglie che **non esistono** in questo albero, e che restano sorvegliate
 * proprio perché non esistono: il giorno che qualcuno ne introduce una, questa
 * prova diventa rossa prima che diventi una via aperta.
 *
 * ⚠️ Dichiarare «coperta» una famiglia assente sarebbe stato peggio che
 * tacere: avrebbe fatto sembrare protetto un percorso che nessuno ha scritto.
 */
const FAMIGLIE_ASSENTI: Record<string, RegExp> = {
  condivisioneOs: /navigator\.share\(/,
  salvaConNome: /showSaveFilePicker\(/,
};

const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const files: string[] = [];
const cammina = (dir: string) => {
  for (const voce of readdirSync(dir)) {
    const pieno = join(dir, voce);
    if (statSync(pieno).isDirectory()) cammina(pieno);
    else if (/\.(ts|tsx)$/.test(voce)) files.push(pieno);
  }
};
cammina(join(RADICE, "features", "editor"));
cammina(join(RADICE, "components"));

const rel = (f: string) => f.slice(RADICE.length).split("\\").join("/");
const sorgenti = new Map(files.map((f) => [rel(f), senzaCommenti(readFileSync(f, "utf8"))]));

/** I file che hanno almeno un sink di una famiglia qualsiasi. */
const conSink = [...sorgenti.entries()]
  .filter(([, src]) => Object.values(FAMIGLIE).some((r) => r.test(src)))
  .map(([f]) => f)
  .sort();

// ═══════════════════════════════════════════════════════════════════════════
// LA CLASSIFICAZIONE
// ═══════════════════════════════════════════════════════════════════════════

/** Sink diretti: la guardia deve stare PRIMA del sink, nella stessa funzione. */
const DIRETTI: Record<string, string> = {
  "features/editor/utils.ts": "l'imbuto di tutti i download",
  "features/editor/components/navbar.tsx": "il link di condivisione negli appunti",
  "features/editor/components/hero-sidebar.tsx": "lo zip dei formati hero",
  "features/editor/components/bulk-sidebar.tsx": "lo zip del blocco",
  "features/editor/components/animate-sidebar.tsx": "il filmato e la GIF",
  "features/editor/components/qr-sidebar.tsx": "l'SVG del codice a barre, scaricato E copiato",
  "features/editor/components/blocks-section.tsx": "«I miei blocchi»: salvataggio e cestino",
  "features/editor/hooks/use-clipboard.ts": "gli appunti persistenti, scritti e letti",
  // Debito 31/8 (voce 266 fusa senza classificazione): il dialogo della serie
  // costruisce lo ZIP nel browser e lo scarica con un'ancora sua — la stessa
  // famiglia di `bulk-sidebar`. Aveva l'ingresso nel menu Scarica SENZA guardia:
  // la prova d'inventario l'ha presa ed è uscito un difetto nel CODICE (ora
  // `bloccaInDemo("esporta")` è la prima istruzione di `genera`), non nella prova.
  "features/editor/components/generazione-serie-dialog.tsx":
    "voce 266: lo ZIP della serie — blob e ancora dentro `genera`, guardia come prima istruzione",
};

/**
 * Sink che delegano il divieto a monte. La delega è una catena, e una catena
 * si rompe in silenzio: qui si verifica che regga ancora.
 */
const DELEGATI: Record<string, { perche: string; catena: RegExp }> = {
  "features/editor/components/campaign-panel.tsx": {
    perche: "copia locale della campagna tramite il download condiviso; esportazione senza account autorizzata nei sei percorsi",
    catena: /downloadFile\(/,
  },
  "features/editor/utils/workflow-files.ts": {
    perche: "file dei percorsi guidati tramite il download condiviso; nessuna scrittura cloud implicita",
    catena: /downloadFile\(/,
  },
  "features/editor/utils/editor-exporters.ts": {
    perche:
      "i cinque download passano da `downloadFile`; PDF e PPTX scrivono da sé " +
      "(jsPDF `.save`, pptxgenjs `writeFile`) ma il modulo intero è raggiungibile " +
      "solo dal ponte, che rifiuta prima ancora di caricarlo",
    catena: /downloadFile\(/,
  },
  "features/editor/utils/editor-file-io.ts": {
    perche:
      "`saveJson` passa da `downloadFile` (undicesimo split del 7/9: il " +
      "blocco file-io è uscito da use-editor ed è sceso qui col suo concetto)",
    catena: /downloadFile\(/,
  },
  "features/editor/utils/project-envelope.ts": {
    perche:
      "la copia multipagina passa da `downloadFile`, l'imbuto condiviso che " +
      "rifiuta l'uscita in demo prima di creare il file",
    catena: /downloadFile\(/,
  },
  "features/editor/components/dialogo-stile-pubblico.tsx": {
    perche:
      "voce 149: lo stile estratto (.json) passa da `downloadFile`, l'imbuto " +
      "condiviso che rifiuta l'uscita in demo prima di creare il file; il " +
      "caricamento di uno stile è un FileReader locale, non un rientro",
    catena: /downloadFile\(/,
  },
  "features/editor/components/pannello-componenti-tela.tsx": {
    perche:
      "voce 155: la libreria dei componenti (.json) passa da `downloadFile`, " +
      "l'imbuto condiviso che rifiuta l'uscita in demo prima di creare il " +
      "file; il caricamento è un FileReader locale, non un rientro",
    catena: /downloadFile\(/,
  },
  "features/editor/utils/pptx-export.ts": {
    perche:
      "pptxgenjs scrive il file da sé (`writeFile`), ma questo modulo lo " +
      "importa solo `editor-exporters.savePptx` — che è raggiungibile solo " +
      "dal ponte, e il ponte rifiuta prima di caricarlo",
    catena: /pptx\.writeFile\(/,
  },
  "features/editor/utils/editor-animation.ts": {
    perche:
      "produce Blob e `createObjectURL` ma non scarica: l'ancora la mette " +
      "`animate-sidebar`, che è guardata prima di far partire la registrazione",
    catena: /URL\.createObjectURL\(/,
  },
  "features/editor/utils/editor-confronto.ts": {
    perche:
      "il `blob:` del «prima» non esce da questa pagina e non può uscirne: non " +
      "c'è nessuna ancora, nessun `downloadFile`, nessun invio — l'unico " +
      "consumatore è un `<img src>` dentro l'editor, e il livello è DOM apposta, " +
      "quindi l'istantanea non entra nemmeno in un export del foglio. In demo " +
      "non c'è niente da rifiutare, perché non c'è nessuna uscita. La catena " +
      "che si sorveglia è dunque l'altra metà, quella che può davvero rompersi: " +
      "la REVOCA. Senza, ogni operazione lascerebbe una copia dell'immagine in " +
      "memoria per tutta la vita della scheda — e quella è la perdita vera",
    catena: /URL\.revokeObjectURL\(/,
  },
};

/** Preferenze dello strumento: restano libere, e qui c'è il perché. */
const PREFERENZE: Record<string, string> = {
  "features/editor/components/ai-sidebar.tsx": "un interruttore acceso/spento",
  "features/editor/components/background-sidebar.tsx": "gli sfondi usati di recente",
  "features/editor/components/collapsible-section.tsx": "un pannello aperto o chiuso",
  "features/editor/components/properties/property-sections.tsx": "un pannello aperto o chiuso",
  "features/editor/components/font-sidebar.tsx": "font recenti e preferiti",
  "features/editor/utils/sticker-preferiti.ts":
    "voce 140: adesivi recenti, preferiti e velocità ricordati — lo stesso\n     schema imm-* di font-sidebar, chiavi per superficie. ⚠️ Perse in una\n     fusione e ripristinate il 30/8 (riparazione cancello)",
  "features/editor/components/page-strip.tsx": "dimensione e ingombro della striscia pagine",
  "features/editor/hooks/use-editor-panels.ts": "VOCE 226: quali pannelli (pagine, dock, barra) sono nascosti - la scelta ricordata",
  "features/editor/components/shape-sidebar.tsx": "le forme usate di recente",
  "features/editor/utils/scarica-impostazioni.ts":
    "voce 297 (242): le impostazioni del pannello Scarica ricordate (scheda,\n     dimensione, qualità, stampa, trasparente, comprimi, separati) — la\n     preferenza dell'utente, non dati del documento. Chiave nuova\n     `immaginia.export.pannello`, separata da `immaginia.export.pdf`.",
  "features/editor/components/template-sidebar.tsx":
    "come applicare un modello la prossima volta: sostituire il foglio o\n     aggiungere una pagina (`replace`/`page`). Non è «griglia o elenco»:\n     quella descrizione era inventata, e una riga di inventario che\n     descrive male ciò che copre manda a cercare nel posto sbagliato",
  "features/editor/components/toolbar.tsx": "«questo suggerimento l'ho già visto»",
  "features/editor/help/editor-onboarding.tsx": "«non mostrarmelo più»",
  "features/editor/help/toolbar-feature-coach.tsx": "«questo suggerimento l'ho già visto»",
  "features/editor/hooks/use-rail-prefs.ts": "l'ordine della barra degli strumenti",
  "features/editor/hooks/use-elementi-vista.ts":
    "lettera 375: la vista del pannello Elementi («imm-elementi-vista», lista\n     semplice o vista Canva) — una scelta della persona ricordata, non un\n     pezzo del foglio; copia sull'account con la chiave `elementi-vista`",
  // ── Debito 31/8: tre file fusi senza classificazione, tutti PREFERENZE ──
  "features/editor/components/resize-sidebar.tsx":
    "voce 267: il bleed in mm ricordato fra le sessioni («immaginia.bleedMm») —\n     una preferenza dello strumento di stampa, non pezzo del disegno",
  "features/editor/components/editor.tsx":
    "voce 267: l'overlay del bleed LEGGE «immaginia.bleedMm» scritta da resize-sidebar —\n     la stessa preferenza, vista dal posto che la disegna",
  "features/editor/components/upload-font-panel.tsx":
    "voci 138/140: l'elenco dei MIEI font caricati (nomi e URL dei file propri) —\n     lo stesso schema di font-sidebar; i file restano nello storage dell'utente\n     e ricaricarli non ricostruisce niente di ciò che è sul foglio",
  "features/editor/utils/grid-guides.ts":
    "le guide di ancoraggio accese o spente (`imm-smart-guides`). La riga non è\n     nuova: viveva in `use-editor.ts`, dove la copriva la classificazione\n     DELEGATI di quel file, e il nono split (30/8) l'ha portata accanto al suo\n     motore. Cambiando file ha smesso di essere classificata, e questa prova se\n     n'è accorta — che è esattamente il mestiere per cui esiste. Resta libera:\n     ricorda una scelta sullo STRUMENTO, non un pezzo del foglio, ed è la stessa\n     cosa che il confine in cima a questo file nomina per esteso («pannelli\n     aperti, font recenti, GUIDE»)",
};

/**
 * Le singole righe esentate, con il loro perché. Un'esenzione per FILE sarebbe
 * stata troppo grossa: `use-clipboard.ts` ha tre sink e solo uno va lasciato
 * passare.
 */
const RIGHE_ESENTATE: { file: string; riga: RegExp; perche: string }[] = [
  {
    file: "features/editor/hooks/use-clipboard.ts",
    riga: /localStorage\.setItem\(CLIP_STORAGE_KEY/,
    perche:
      "è protetta, ma da uno SCATTO (`copiaDallaDemo`) preso prima del clone " +
      "asincrono, non da una lettura di `inDemo()` sul posto — ed è giusto " +
      "così: leggere lo stato dentro la callback è la corsa che quel codice " +
      "esiste per chiudere. Questo controllo generico non può distinguere una " +
      "costante da una guardia, quindi la riga la inchioda una prova mirata, " +
      "«appunti: la guardia sta in `copy` E in `paste`», che verifica anche " +
      "l'ordine fra scatto e clone",
  },
  {
    file: "features/editor/hooks/use-clipboard.ts",
    riga: /clipboard\?\.writeText\(INTERNAL_CLIP_MARKER\)/,
    perche:
      "è una sentinella, non contenuto: la stringa `__immaginia_clip__` dice a " +
      "`paste` «l'ultima copia è interna». Toglierla romperebbe l'incolla, che " +
      "in demo deve continuare a funzionare — e non porta fuori un solo pixel",
  },
  {
    file: "features/editor/components/navbar.tsx",
    riga: /localStorage\.setItem\("immaginia\.export\.pdf"/,
    perche:
      "voce 19 pezzo 4 (6aec8f65): è una PREFERENZA, non un pezzo del foglio. " +
      "La chiave contiene { stampa, segni } — i due grilletti del menu Scarica — " +
      "e leggeExport() la legge solo per inizializzare gli useState di quei " +
      "grilletti: ricaricando la pagina il foglio NON cambia, cambia solo COME " +
      "lo si esporta. È lo stesso caso del bleed in mm di resize-sidebar " +
      "(voce 267): un'impostazione dello strumento di stampa ricordata fra le " +
      "sessioni. navbar.tsx resta in DIRETTI per gli appunti — l'esenzione è " +
      "per riga, come vuole l'intestazione di questo array",
  },
  {
    file: "features/editor/components/navbar.tsx",
    riga: /localStorage\.getItem\("immaginia\.export\.pdf"/,
    perche:
      "voce 19 pezzo 4: la LETTURA della stessa preferenza, dentro leggeExport() " +
      "— vale il perché della riga di scrittura qui sopra",
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// LE PROVE
// ═══════════════════════════════════════════════════════════════════════════

const RECUPERO = {
  "features/editor/utils/trial-draft.ts": "Copia esplicita prima della registrazione; IndexedDB separato dagli appunti. Resta dopo un errore, si elimina solo dopo il salvataggio nell'account. Collaudato in smoke-six-workflows.",
};

test("⚠️ ogni via da cui esce (o rientra) qualcosa è classificata", () => {
  const ignoti = conSink.filter(
    (f) => !(f in DIRETTI) && !(f in DELEGATI) && !(f in PREFERENZE) && !(f in RECUPERO),
  );
  assert.deepEqual(
    ignoti,
    [],
    "sink nuovo e non classificato: decidi da che parte sta e scrivi perché — " +
      "in DIRETTI con la guardia prima del sink, in DELEGATI con la catena, " +
      "o in PREFERENZE con la ragione",
  );
});

test("le famiglie che non esistono continuano a non esistere", () => {
  for (const [nome, regola] of Object.entries(FAMIGLIE_ASSENTI)) {
    const trovati = [...sorgenti.entries()].filter(([, s]) => regola.test(s)).map(([f]) => f);
    assert.deepEqual(
      trovati,
      [],
      `«${nome}» è comparso in ${trovati.join(", ")}: è una via nuova da cui il ` +
        "lavoro può uscire, e va classificata come le altre",
    );
  }
});

/**
 * La guardia sta prima del sink, dentro la stessa funzione.
 *
 * ⚠️ «Il file contiene una guardia» non basta: una guardia in fondo, o in
 * un'altra funzione dello stesso file, si legge uguale e non protegge niente.
 * Qui si risale alla funzione che contiene il sink e si guarda lì dentro.
 */
// ── ⚠️ TROVARE LA FUNZIONE CHE CONTIENE IL SINK, E NON UNA QUALSIASI ──────
// Due stesure sbagliate, e tutte e due dicevano «scoperto» su codice
// protetto — cioè il difetto peggiore per un cancello, quello che insegna a
// ignorarlo:
//  1. risalire al più vicino «\n  const » beccava la prima variabile locale,
//     cioè un punto DOPO la guardia: `downloadFile` risultava scoperto pur
//     avendo il divieto come prima istruzione;
//  2. risalire alla più vicina riga che APRE una funzione beccava le
//     funzioni annidate: in `scaricaZip` c'è un `const aggiungi = (…) => {`
//     fra la guardia e l'ancora, e la ricerca si fermava lì.
// La risposta giusta non è testuale, è strutturale: si risale contando le
// graffe, e si guarda in OGNI funzione che racchiude il sink. Se una
// qualunque di loro ha la guardia prima, il sink è protetto.
// ⚠️ `if (…) {` NON È UNA FUNZIONE, e la prima versione di questa riga lo
// credeva: finiva con `) {` esattamente come la firma di una funzione, e
// `downloadFile` risultava scoperto perché la ricerca si fermava sul suo
// `if (file.startsWith("data:")) {`. Un cancello che accusa codice giusto
// si impara a ignorare.
// Le tre forme vere, sulla riga già ripulita dagli spazi: `… => {`,
// `function nome(…) {`, e la riga di sola parentesi chiusa che chiude una
// firma scritta su più righe (`): boolean {`) — che `if`, `for`, `while` e
// `catch` non producono mai, perché la loro parentesi non apre mai la riga.
const APRE_FUNZIONE =
  /(?:=>|function\s*\w*\s*\([^)]*\))\s*\{\s*$|^\)\s*(?::[^=]*)?\s*\{\s*$/;

const guardiaPrimaDelSink = (src: string, indiceSink: number): boolean => {
  let profondita = 0;
  for (let i = indiceSink; i >= 0; i--) {
    const c = src[i];
    if (c === "}") profondita++;
    else if (c === "{") {
      if (profondita > 0) {
        profondita--;
        continue;
      }
      // graffa aperta e mai chiusa prima del sink: è un blocco che lo
      // racchiude. Se la sua riga apre una funzione, si guarda lì dentro.
      const inizioRiga = src.lastIndexOf("\n", i) + 1;
      const riga = src.slice(inizioRiga, i + 1);
      if (APRE_FUNZIONE.test(riga)) {
        // ⚠️ SI FERMA QUI, alla funzione PIÙ INTERNA che contiene il sink, e
        // non si continua verso l'esterno. Continuando, una guardia messa in
        // una callback SORELLA — `copy` accanto a `paste`, `scrivi` accanto
        // all'effetto di montaggio — finiva nella fetta esaminata e faceva
        // passare per protetto un sink che non lo era. È il falso-verde
        // peggiore: la prova resta verde proprio mentre la guardia sparisce.
        return /bloccaInDemo\(|inDemo\(\)/.test(src.slice(inizioRiga, indiceSink));
      }
      i = inizioRiga; // non è una funzione (un `if`, un `try`): si esce di un livello
    }
  }
  return false;
};

test("⚠️ nei sink diretti la guardia precede il sink, nella stessa funzione", () => {
  const scoperti: string[] = [];
  for (const file of Object.keys(DIRETTI)) {
    const src = sorgenti.get(file);
    assert.ok(src, `${file} non trovato`);
    for (const [nome, regola] of Object.entries(FAMIGLIE)) {
      const globale = new RegExp(regola.source, "g");
      for (const m of src!.matchAll(globale)) {
        const riga = src!.slice(src!.lastIndexOf("\n", m.index!) + 1, src!.indexOf("\n", m.index!));
        if (RIGHE_ESENTATE.some((e) => e.file === file && e.riga.test(riga))) continue;
        // `downloadFile(` dentro `utils.ts` è la DEFINIZIONE, non una chiamata
        if (file === "features/editor/utils.ts" && nome === "imbuto") continue;
        if (!guardiaPrimaDelSink(src!, m.index!)) {
          scoperti.push(`${file} → ${nome}: ${riga.trim()}`);
        }
      }
    }
  }
  assert.deepEqual(scoperti, [], "sink senza guardia davanti");
});

test("⚠️ e chi delega delega ancora davvero", () => {
  for (const [file, { perche, catena }] of Object.entries(DELEGATI)) {
    const src = sorgenti.get(file)!;
    assert.ok(catena.test(src), `${file} è dichiarato delegante (${perche}) ma la catena non c'è più`);
    // Un `<a download>` scritto a mano salterebbe la delega senza dirlo.
    assert.ok(
      !FAMIGLIE.ancora.test(src),
      `${file} delega il divieto ma adesso scarica per conto suo: o passa ` +
        "dall'imbuto, o si prende la sua guardia",
    );
  }
});

// ── LA CATENA PROFONDA: PDF E PPTX ──────────────────────────────────────────
// Sono le due uscite che **non** passano dall'imbuto: jsPDF e pptxgenjs
// scrivono il file da soli. La loro unica protezione è che il modulo che li
// contiene sia raggiungibile solo dal ponte, e che il ponte rifiuti prima di
// caricarlo. Tre affermazioni, tre controlli.

test("PDF e PPTX scrivono da sé, quindi la catena va dimostrata", () => {
  const exp = sorgenti.get("features/editor/utils/editor-exporters.ts")!;
  assert.ok(FAMIGLIE.jsPdf.test(exp), "jsPDF `.save` è ancora lì (se sparisce, questa prova va rifatta)");
  const pptx = sorgenti.get("features/editor/utils/pptx-export.ts");
  assert.ok(pptx && FAMIGLIE.pptx.test(pptx), "pptxgenjs `writeFile` è ancora lì");
});

test("⚠️ `createExporters` è consumato SOLO dal ponte", () => {
  const consumatori = [...sorgenti.entries()]
    .filter(([f, s]) => f !== "features/editor/utils/editor-exporters.ts" && /createExporters/.test(s))
    .map(([f]) => f)
    .sort();
  assert.deepEqual(
    consumatori,
    ["features/editor/utils/editor-export-bridge.ts"],
    "se qualcun altro costruisce gli exporter, PDF e PPTX escono dalla demo " +
      "senza passare da nessuna guardia",
  );
});

test("⚠️ nel ponte il rifiuto precede il caricamento del modulo", () => {
  const ponte = sorgenti.get("features/editor/utils/editor-export-bridge.ts")!;
  const guardia = ponte.indexOf('bloccaInDemo("esporta")');
  const chiamata = ponte.indexOf("carica().then(chiama)");
  assert.ok(guardia > -1 && chiamata > -1);
  assert.ok(
    guardia < chiamata,
    "il rifiuto deve arrivare prima di `carica()`: dopo, la demo scaricherebbe " +
      "i motori di jsPDF e pptxgenjs per un'azione che non avverrà mai",
  );
  // E `preparaExport`, che il menu chiama all'apertura, non deve precaricare.
  const prepara = ponte.slice(ponte.indexOf("preparaExport:"));
  assert.match(prepara.slice(0, 200), /inDemo\(\)/);
});

test("gli elenchi non marciscono: ogni voce ha ancora il suo sink", () => {
  // Un'eccezione che non aggancia più niente è un permesso dormiente, ed è
  // anch'essa un errore — la stessa regola di `RIFIUTI_PREVISTI`.
  for (const f of [
    ...Object.keys(DIRETTI),
    ...Object.keys(DELEGATI),
    ...Object.keys(PREFERENZE),
    ...Object.keys(RECUPERO),
  ]) {
    assert.ok(conSink.includes(f), `${f} è nell'elenco ma non ha più nessun sink: togli la riga`);
  }
  for (const e of RIGHE_ESENTATE) {
    assert.ok(
      e.riga.test(sorgenti.get(e.file)!),
      `l'esenzione su ${e.file} non aggancia più niente: togli la riga`,
    );
  }
});

test("⚠️ la guardia dell'imbuto è la PRIMA istruzione di downloadFile", () => {
  // Se scivolasse dopo la creazione dell'`<a>` continuerebbe a funzionare; se
  // scivolasse dopo il `click()` il file uscirebbe lo stesso, e nessuna prova
  // di comportamento se ne accorgerebbe perché il divieto *sembra* esserci.
  const src = readFileSync(join(RADICE, "features/editor/utils.ts"), "utf8");
  const inizio = src.indexOf("export function downloadFile(");
  assert.ok(inizio > -1);
  const corpo = senzaCommenti(src.slice(inizio, src.indexOf("\n}", inizio)));
  const righe = corpo.split("\n").map((r) => r.trim()).filter(Boolean);
  assert.equal(righe[righe.findIndex((r) => r.startsWith("): boolean {")) + 1], 'if (bloccaInDemo("esporta")) return false;');
});

test("⚠️ un download bloccato non lascia dietro un log di export", () => {
  // Il difetto: `downloadFile` rifiutava e la riga dopo mandava comunque
  // `logClientActivity("export.png")` — zero file e un evento inventato, per
  // giunta dalla superficie che deve dimostrare di non mandare niente.
  const exp = sorgenti.get("features/editor/utils/editor-exporters.ts")!;
  // ⚠️ PDF e PPTX restano fuori DA QUESTA prova, e non per comodità: non
  // passano da `downloadFile` — jsPDF e pptxgenjs scrivono il file da soli —
  // quindi non esiste un esito da controllare. La loro protezione è la
  // catena del ponte, e ha le sue tre prove qui sopra. Pretendere qui una
  // guardia che non può esistere avrebbe voluto dire o un rosso perenne o,
  // peggio, aggiungere finta protezione per far tacere un cancello.
  const SENZA_IMBUTO = /export\.(pdf|pptx)/;
  // ⚠️ DUE FORME ONESTE (riparazione cancello del 30/8, da PROMPT-GEMELLA-251
  // PARTE 0.5b): il cancello accettava solo l'uscita anticipata
  // `if (!downloadFile(...)) return` — ma `savePsd` (voce 240) protegge con
  // `const scaricato = downloadFile(...); if (scaricato) { log }`, cioè con
  // il backreference: il log sta sotto la condizione nominata dal RISULTATO
  // di `downloadFile`, che è la stessa promessa scritta al rovescio. La
  // seconda forma era rossa per costruzione: un difetto del cannone, non
  // della protezione. `\2` è il backreference: la stessa variabile.
  const protetto = (prima: string) =>
    /if \(!downloadFile\([\s\S]*?\)\)\s*\n?\s*return/.test(prima) ||
    /\b(const|let)\s+(\w+)\s*=\s*downloadFile\([\s\S]*?\);[\s\S]{0,160}?if\s*\(\2\)/.test(prima);
  for (const m of exp.matchAll(/logClientActivity\("export\.[a-z-]+"/g)) {
    if (SENZA_IMBUTO.test(m[0])) continue;
    const prima = exp.slice(Math.max(0, m.index! - 400), m.index!);
    // ⚠️ `[\s\S]*?` e non `[^)]*`: l'argomento del PNG trasparente contiene
    // `${sanitizeFilename(filename)}`, cioè parentesi chiuse in mezzo — e la
    // prima versione di questa riga dichiarava scoperto un log che era
    // protetto benissimo. Un cancello che sbaglia si impara a ignorare.
    assert.ok(
      protetto(prima),
      `il log ${m[0]} non è protetto dall'esito del download`,
    );
  }
  // Undicesimo split (7/9): `saveJson` è sceso da use-editor in
  // `editor-file-io.ts` con tutto il blocco file-io — il log dell'export JSON
  // segue la funzione, e la guardia dell'imbuto resta la sua prima istruzione.
  const io = sorgenti.get("features/editor/utils/editor-file-io.ts")!;
  const json = io.indexOf('logClientActivity("export.json")');
  assert.ok(json > -1);
  assert.match(io.slice(json - 200, json), /if \(!downloadFile\(/);
});

// ── LE DUE COPPIE CHE UN PARSER GENERICO NON PUÒ DISTINGUERE ────────────────
// `copy`/`paste` e `scrivi`/l'effetto di montaggio vivono nella stessa
// funzione contenitore. Anche fermandosi alla funzione più interna — che è la
// correzione giusta — vale la pena inchiodarle una per una: sono i due punti
// in cui il divieto è stato dimenticato davvero, e una prova che li nomina si
// legge come un promemoria di quello che era successo.

/** Il corpo di una funzione, dal suo `=> {` alla graffa che la chiude. */
const corpoDi = (src: string, firma: string): string => {
  const inizio = src.indexOf(firma);
  assert.ok(inizio > -1, `firma non trovata: ${firma}`);
  let profondita = 0;
  for (let i = src.indexOf("{", inizio); i < src.length; i++) {
    if (src[i] === "{") profondita++;
    else if (src[i] === "}") {
      profondita--;
      if (profondita === 0) return src.slice(inizio, i + 1);
    }
  }
  throw new Error(`corpo non chiuso: ${firma}`);
};

test("⚠️ appunti: la guardia sta in `copy` E in `paste`, ognuna la sua", () => {
  const src = sorgenti.get("features/editor/hooks/use-clipboard.ts")!;
  const copy = corpoDi(src, "const copy = useCallback(");
  const paste = corpoDi(src, "const paste = useCallback(");

  // `copy` legge lo stato PRIMA del clone asincrono: dentro la callback
  // sarebbe una corsa — smontando l'editor in mezzo, la copia della demo
  // finirebbe in `localStorage`.
  const scatto = copy.indexOf("const copiaDallaDemo = inDemo()");
  const clone = copy.indexOf("active.clone(");
  assert.ok(scatto > -1, "`copy` deve fotografare `inDemo()` in una costante");
  assert.ok(scatto < clone, "⚠️ lo scatto deve precedere `active.clone(`");
  const scrittura = copy.indexOf("localStorage.setItem");
  assert.ok(copy.lastIndexOf("if (copiaDallaDemo) return;", scrittura) > clone,
    "e la scrittura deve essere protetta dallo SCATTO, non da una lettura tardiva");
  assert.ok(!/inDemo\(\)/.test(copy.slice(clone)),
    "⚠️ dentro la callback non si deve rileggere `inDemo()`: è la corsa che questa riga chiude");

  const lettura = paste.indexOf("localStorage.getItem");
  assert.ok(lettura > -1);
  assert.ok(
    paste.lastIndexOf("if (inDemo()) return;", lettura) > -1,
    "⚠️ `paste` deve avere la SUA guardia prima della lettura: senza, un " +
      "disegno di una sessione vera rientra nella demo con un Ctrl+V",
  );
});

test("⚠️ blocchi: la guardia sta in `scrivi` E nell'effetto che legge", () => {
  const src = sorgenti.get("features/editor/components/blocks-section.tsx")!;
  const scrivi = corpoDi(src, "const scrivi = (elenco: SavedBlock[]) =>");
  const scrittura = scrivi.indexOf("localStorage.setItem");
  assert.ok(scrittura > -1);
  assert.ok(
    scrivi.indexOf('bloccaInDemo("salva")') < scrivi.indexOf("setMiei(elenco)"),
    "⚠️ la guardia deve precedere anche `setMiei`: lo schermo non può mostrare " +
      "un elenco diverso da quello rimasto su disco",
  );

  // L'effetto di montaggio: legge `MY_BLOCKS_KEY`, e in demo non deve.
  const effetto = corpoDi(src, "useEffect(() => {");
  assert.match(effetto, /localStorage\.getItem\(MY_BLOCKS_KEY\)/);
  assert.ok(
    effetto.indexOf("if (inDemo()) return;") > -1 &&
      effetto.indexOf("if (inDemo()) return;") < effetto.indexOf("localStorage.getItem"),
    "⚠️ in demo l'elenco non si legge nemmeno: i blocchi salvati da una " +
      "sessione vera non devono comparire nella prova anonima",
  );
});

test("⚠️ pptx-export è importato solo da editor-exporters", () => {
  const consumatori = [...sorgenti.entries()]
    .filter(([f, s]) => f !== "features/editor/utils/pptx-export.ts" && /pptx-export/.test(s))
    .map(([f]) => f)
    .sort();
  assert.deepEqual(
    consumatori,
    ["features/editor/utils/editor-exporters.ts"],
    "se qualcun altro importa il motore PPTX, `writeFile` esce dalla demo " +
      "senza passare dal ponte",
  );
});
