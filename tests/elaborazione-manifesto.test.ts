import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

import { EDITOR_PLUGIN_MANIFEST } from "../src/features/editor/plugins/editor-plugin-manifest";

// ─────────────────────────────────────────────────────────────────────────────
// OGNI STRUMENTO LENTO HA I SUOI STATI (voce 55 — il confine scritto da Marco)
//
// ⚠️ LA PROVA CHE MARCO HA CHIESTO NON È «L'EFFETTO COMPARE». Le sue parole:
// «*la prova non è "l'effetto compare", è l'elenco delle operazioni: un
// controllo che **deriva gli strumenti asincroni dal manifesto dei plugin** e
// pretende i quattro stati per ognuno, altrimenti il decimo strumento nasce
// senza e non se ne accorge nessuno*».
//
// Quindi qui non si legge un elenco scritto a mano — quello sarebbe di nuovo
// «un elenco che non sa ciò che non contiene», il difetto che il 3/8 ha fatto
// nascere `CODA_CANONICA`. Si legge il **manifesto**, che è la fonte da cui
// nascono i pannelli: uno strumento nuovo o dichiara `lento` e allora deve
// avere gli stati, oppure non lo dichiara e questa prova non lo guarda — ma la
// dichiarazione la fa chi lo scrive, non chi lo dimentica.
//
// ── PERCHÉ DUE FAMIGLIE E NON UNA ──
// `lento: "oggetto"` = il lavoro avviene su qualcosa che è già sul foglio, e lì
// l'effetto deve stare **sull'immagine** (confine 1). `lento: "pannello"` = il
// lavoro PRODUCE qualcosa che ancora non esiste: non c'è nessun oggetto su cui
// posare l'effetto, e pretenderlo sarebbe pretendere l'impossibile.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Il sorgente **senza commenti**.
 *
 * ⚠️ SESTA VOLTA CHE QUESTO PROGETTO PAGA LA STESSA LEZIONE, e questa volta
 * l'ha pagata il collaudo di questa prova: togliendo il cablaggio da un
 * pannello — commentandolo — il controllo restava **verde**, perché
 * `erroreElaborazione(` compare lo stesso dentro `// erroreElaborazione(…`.
 * Un controllo che non distingue il codice dalla prosa che lo descrive non
 * protegge niente: è la stessa famiglia di `CODA_CANONICA` che pescava il
 * commento invece della riga, e del gate che leggeva `cestino=1` nel commento
 * che spiegava perché quell'indirizzo era stato abbandonato.
 */
const sorgente = (p: string) =>
  readFileSync(new URL(p, import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");

/** Il sorgente intero, commenti compresi: serve solo per leggere la mappa. */
const sorgenteIntero = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

/** Da id del plugin al file del pannello. Derivata, non scritta a mano. */
const PANNELLI = sorgenteIntero("../src/features/editor/plugins/editor-tool-panels.tsx");

const fileDelPannello = (id: string): string | null => {
  // `"magic-layers": lazy(() => import("@/features/editor/components/x").then(…`
  // ⚠️ `[\s\S]*?` e non `[^)]*?`: fra la chiave e l'`import` c'è `lazy(() =>`,
  // che di parentesi ne ha già due. La prima stesura si fermava lì, non trovava
  // NESSUN pannello, e la prova falliva dicendo «manca il cablaggio» su codice
  // cablato — un rosso che accusa il file sbagliato manda a correggere ciò che
  // è già giusto.
  const re = new RegExp(
    `["']?${id.replace(/[-]/g, "\\-")}["']?\\s*:\\s*lazy\\([\\s\\S]*?import\\(\\s*["']([^"']+)["']`,
  );
  const m = PANNELLI.match(re);
  if (!m) return null;
  return m[1].replace("@/", "../src/") + ".tsx";
};

/**
 * I tre stati obbligatori, cercati in un pezzo di codice.
 *
 * `avvia` è anche la difesa contro il doppio clic (confine 4), `errore` è ciò
 * che sostituisce il toast che scivola via (confine 5), `fine` è ciò che
 * impedisce all'immagine di restare attenuata per sempre su un lavoro finito.
 *
 * Sta in una funzione sola perché la usano quattro controlli: se ognuno
 * riscrivesse le tre espressioni, al primo rinominamento due resterebbero
 * indietro — e resterebbero **verdi**, che è il modo peggiore di sbagliare.
 */
/**
 * I corridoi condivisi. Chi ci passa ha i tre stati **per costruzione**, e non
 * è uno sconto: sono corse intere scritte una volta sola in
 * `editor-elaborazione.ts` e provate lì dal comportamento, non dal testo.
 *
 *  · `corsaConImmagine` — lavoro asincrono che finisce con un'immagine sul
 *    foglio: avvio che rispetta la fila, completamento **dopo l'inserimento
 *    vero**, errore col «Riprova».
 *  · `changeImageFilter` — gli EFFETTI (preset): il pannello DELEGA a questo
 *    metodo async dell'editor, che porta il lavoro FUORI dal thread
 *    (`applicaFiltriFuoriThread`) e possiede i tre stati, il mutex, «Riprova»,
 *    il worker, il render e UN salvataggio atteso. Il pannello lo chiama e basta.
 */
// corsaConConfronto (voce 114) e' un involucro sottile attorno alla corsa
// condivisa: la delega e' provata piu' sotto, non dichiarata.
const RUNNER = ["corsaConImmagine", "corsaConConfronto", "changeImageFilter"] as const;

const runnerDi = (src: string): string | null =>
  RUNNER.find((r) => new RegExp(`${r}\\(`).test(src)) ?? null;

const statiMancanti = (src: string): string[] => {
  if (runnerDi(src)) return [];
  const manca: string[] = [];
  if (!/avviaElaborazione\(/.test(src)) manca.push("avviaElaborazione");
  if (!/fineElaborazione\(/.test(src)) manca.push("fineElaborazione");
  if (!/erroreElaborazione\(/.test(src)) manca.push("erroreElaborazione");
  return manca;
};

/**
 * I collegamenti da cui QUESTO pezzo di codice dipende davvero — cioè quelli la
 * cui rimozione deve farlo diventare rosso. Derivati, non scritti a mano: un
 * elenco fisso qui direbbe «togli `avviaElaborazione`» a un pannello che passa
 * dalla corsa condivisa e non lo chiama mai, e la controprova fallirebbe per il
 * motivo sbagliato — o peggio, verrebbe ammorbidita fino a non provare niente.
 */
const collegamentiDi = (src: string): string[] => {
  const runner = runnerDi(src);
  return runner
    ? [runner]
    : ["avviaElaborazione", "fineElaborazione", "erroreElaborazione"];
};

/**
 * Il corpo di UNA funzione, non il file intero.
 *
 * ⚠️ Serve perché `floating-toolbar.tsx` contiene DUE operazioni lente: con un
 * controllo sul file intero, cablarne una sola sarebbe bastato a far passare
 * anche l'altra — cioè esattamente il buco che questa voce è venuta a chiudere.
 */
const corpo = (src: string, da: string, a: string): string => {
  const i = src.indexOf(da);
  if (i < 0) return "";
  const j = src.indexOf(a, i + da.length);
  return src.slice(i, j < 0 ? undefined : j);
};

const LENTI = EDITOR_PLUGIN_MANIFEST.filter(
  (p): p is typeof p & { lento: "oggetto" | "pannello" } => "lento" in p && Boolean(p.lento),
);

test("il manifesto dichiara davvero degli strumenti lenti (senza, il resto non prova niente)", () => {
  // ⚠️ Se il campo sparisse o venisse rinominato, tutti i controlli sotto
  // passerebbero su un elenco vuoto: verde per il motivo sbagliato, che questo
  // progetto ha già pagato tre volte.
  assert.ok(LENTI.length >= 6, `strumenti lenti dichiarati: ${LENTI.length}`);
  const suOggetto = LENTI.filter((p) => p.lento === "oggetto");
  assert.ok(suOggetto.length >= 4, `di cui su un oggetto: ${suOggetto.length}`);
});

test("ogni strumento «lento: oggetto» posa i tre stati SULL'IMMAGINE", () => {
  const senza: string[] = [];
  for (const p of LENTI.filter((x) => x.lento === "oggetto")) {
    const file = fileDelPannello(p.id);
    if (!file) {
      senza.push(`${p.id}: nessun pannello trovato in editor-tool-panels`);
      continue;
    }
    const manca = statiMancanti(sorgente(file));
    if (manca.length) senza.push(`${p.id} (${file}): manca ${manca.join(", ")}`);
  }
  assert.deepEqual(
    senza,
    [],
    "Uno strumento dichiarato lento su un oggetto non mostra l'attesa sull'immagine.\n" +
      "O lo cabli con `editor-elaborazione`, o togli `lento: \"oggetto\"` dal manifesto\n" +
      "spiegando perché:\n  " +
      senza.join("\n  "),
  );
});

test("l'ingrandimento è cablato, anche se non ha un pannello suo", () => {
  // ⚠️ È l'eccezione che il manifesto non può coprire: l'ingrandimento parte
  // dalle proprietà, non da uno strumento della barra, quindi non ha un `id`.
  // Senza questa riga sarebbe l'unica operazione lenta fuori dal controllo —
  // ed era esattamente la sua condizione fino al 7/8.
  // ⚠️ Vive in `properties/use-upscale`, non nel pannello: cablare i tre stati
  // portava `properties-panel.tsx` oltre il suo tetto di righe, e il tetto non
  // si alza (regola 18). Questa prova ha PRESO quello spostamento — era rossa
  // finché puntava al vecchio file — ed è la dimostrazione che guarda il codice
  // e non un elenco scritto a mano.
  // ⚠️ 21/8 — SECONDO spostamento, stessa lezione: il PULSANTE ora vive in
  // `properties/gruppo-aiuto-ai.tsx` (riga ~127), portato lì dal riordino del
  // pannello in quattro gruppi; il gancio `useUpscale` resta invece in
  // `properties-panel.tsx` (riga ~224). La prova era rossa di nuovo perché
  // cercava `onClick={onUpscale}` nel vecchio file. Controlla ESATTAMENTE la
  // stessa cosa — che l'ingrandimento sia collegato a un click — solo al
  // nuovo indirizzo, e sempre dentro UN file preciso: cercare in tutta la
  // cartella la renderebbe più debole.
  const src = sorgente("../src/features/editor/components/properties/use-upscale.ts");
  assert.ok(/avviaElaborazione\(/.test(src), "l'ingrandimento non avvia nessuno stato");
  assert.ok(/fineElaborazione\(/.test(src), "l'ingrandimento non chiude lo stato");
  assert.ok(/erroreElaborazione\(/.test(src), "un ingrandimento fallito non lo dice sull'immagine");
  // E il pannello deve USARLO: un gancio che nessuno chiama non ingrandisce
  // niente, e la prova sopra sarebbe verde su codice morto.
  const pannello = sorgente("../src/features/editor/components/properties-panel.tsx");
  assert.ok(/useUpscale\(/.test(pannello), "il pannello non usa più il gancio dell'ingrandimento");
  const gruppo = sorgente("../src/features/editor/components/properties/gruppo-aiuto-ai.tsx");
  assert.ok(/onClick=\{onUpscale\}/.test(gruppo), "il pulsante non è collegato all'ingrandimento");
});

test("gli strumenti «lento: pannello» hanno almeno un segnale, e si sa perché non è sull'oggetto", () => {
  const muti: string[] = [];
  for (const p of LENTI.filter((x) => x.lento === "pannello")) {
    const file = fileDelPannello(p.id);
    if (!file) {
      muti.push(`${p.id}: nessun pannello trovato`);
      continue;
    }
    const src = sorgente(file);
    // Qui l'oggetto non esiste ancora, quindi il segnale corretto è nel
    // pannello: uno stato di attesa che l'interfaccia sappia mostrare.
    const haSegnale = /Loader|animate-spin|inCorso|loading|working|busy/i.test(src);
    if (!haSegnale) muti.push(`${p.id} (${file}): nessuno stato di attesa`);
  }
  assert.deepEqual(muti, [], `Strumenti lenti senza nessun segnale:\n  ${muti.join("\n  ")}`);
});

test("le soglie stanno in un posto solo (se ogni chiamante le ridichiara, divergono)", () => {
  // Confine 3 di Marco. Si controlla che nessun pannello scriva un proprio 400
  // o 6000 accanto a `Elaborazione`: il numero vive in `editor-elaborazione.ts`.
  const meccanismo = sorgente("../src/features/editor/utils/editor-elaborazione.ts");
  assert.ok(/SOGLIA_MOSTRA_MS\s*=\s*400/.test(meccanismo));
  assert.ok(/SOGLIA_RASSICURA_MS\s*=\s*6000/.test(meccanismo));
  for (const p of LENTI) {
    const file = fileDelPannello(p.id);
    if (!file) continue;
    const src = sorgente(file);
    assert.ok(
      !/SOGLIA_MOSTRA_MS\s*=/.test(src) && !/SOGLIA_RASSICURA_MS\s*=/.test(src),
      `${p.id} ridichiara una soglia: deve importarla, non copiarla`,
    );
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 95 — LE OPERAZIONI CHE MARCO AVEVA NOMINATO E CHE ERANO RESTATE FUORI
//
// Il suo criterio, testuale: «*ogni operazione asincrona sull'immagine deve
// avere tre stati visibili e coerenti*», e l'elenco: «*Rimuovi sfondo,
// generazione AI, miglioramento qualità, filtri complessi o ritaglio
// intelligente*». La voce 55 aveva consegnato le prime due. Queste sono le tre
// che mancavano, più una quarta che l'audit non aveva chiesto e che è saltata
// fuori leggendo il codice — vedi il caso `rimuovi sfondo (barra flottante)`.
//
// ⚠️ PERCHE' NON BASTA IL CONTROLLO DERIVATO DAL MANIFESTO, QUI SOPRA.
// Due di queste tre non hanno un `id` da cui derivarle: gli effetti ce l'hanno
// (ed è per questo che `filter` ora dichiara `lento: "oggetto"`), ma la barra
// flottante non è un pannello, e la generazione AI resta `lento: "pannello"`
// perché produce un'immagine che ancora non esiste. Sono eccezioni **dichiarate
// invece che dimenticate**, esattamente come l'ingrandimento.
// ─────────────────────────────────────────────────────────────────────────────

/** Nome leggibile → il pezzo di codice che deve contenere i tre stati. */
const CABLAGGI: ReadonlyArray<readonly [string, () => string]> = [
  [
    "generazione AI (ai-sidebar)",
    () =>
      corpo(
        sorgente("../src/features/editor/components/ai-sidebar.tsx"),
        "const lanciaGenerazione",
        "const onGenerate",
      ),
  ],
  [
    "effetti (filter-sidebar)",
    () =>
      corpo(
        sorgente("../src/features/editor/components/filter-sidebar.tsx"),
        "const applicaEffetto",
        "return (",
      ),
  ],
  [
    "adatta riquadro (barra flottante)",
    () =>
      corpo(
        sorgente("../src/features/editor/components/floating-toolbar.tsx"),
        "const onFitBox",
        "return (",
      ),
  ],
  [
    "rimuovi sfondo (barra flottante)",
    () =>
      corpo(
        sorgente("../src/features/editor/components/floating-toolbar.tsx"),
        "const onRemoveBg",
        "const onFitBox",
      ),
  ],
];

test("le operazioni lente rimaste fuori dalla voce 55 hanno i tre stati (voce 95)", () => {
  const senza: string[] = [];
  for (const [nome, leggi] of CABLAGGI) {
    const src = leggi();
    // ⚠️ Un corpo vuoto vuol dire che l'ancora non c'è più: rinominare la
    // funzione renderebbe il controllo verde su un file che non guarda più.
    if (!src.trim()) {
      senza.push(`${nome}: non trovo più la funzione — l'ancora è cambiata`);
      continue;
    }
    const manca = statiMancanti(src);
    if (manca.length) senza.push(`${nome}: manca ${manca.join(", ")}`);
  }
  assert.deepEqual(
    senza,
    [],
    "Un'operazione lenta nominata da Marco non mostra i tre stati:\n  " +
      senza.join("\n  "),
  );
});

test("l'inserimento non scala mai su ZERO: senza foglio non entra, invece di entrare invisibile", () => {
  // ⚠️ QUESTA PROVA GUARDA IL TESTO, e va detto perché: `fabric` è il pacchetto
  // «browser» e senza DOM non si carica, quindi `addImage` non si può eseguire
  // qui. La prova comportamentale vera vive un livello sopra — «senza foglio,
  // zero richieste» in `editor-elaborazione.test.ts` — e questa fa da fermo
  // sulla riga esatta che era sbagliata: `scaleToWidth(workspace?.width || 0)`.
  // Un ripiego a zero è un'immagine 0×0, cioè invisibile, dichiarata inserita.
  const corpoAdd = corpo(
    sorgente("../src/features/editor/hooks/use-editor.ts"),
    "addImage:",
    "delete:",
  );
  assert.ok(corpoAdd.trim(), "non trovo più `addImage`: l'ancora è cambiata");
  assert.ok(
    !/scaleTo(Width|Height)\([^)]*\|\|\s*0\s*\)/.test(corpoAdd),
    "`addImage` scala di nuovo su un ripiego a ZERO: 0×0 è invisibile, e dichiararla inserita è una bugia",
  );
  // ⚠️ Il rifiuto si chiede FALSO, non letteralmente `false` (voce 114).
  // `addImage` adesso torna il livello creato invece di un `true`, perche' il
  // confronto prima/dopo deve posare la tenda proprio su quello: il rifiuto e'
  // diventato `resolve(null)`. Cio' che questa sonda difende non e' cambiato di
  // una virgola — «senza foglio non entra, e lo dice» — e chi legge continua a
  // leggere vero/falso.
  assert.ok(
    /!foglio\?\.width/.test(corpoAdd) &&
      /!foglio\?\.height/.test(corpoAdd) &&
      /resolve\((false|null)\)/.test(corpoAdd),
    "manca la guardia che, senza foglio, rifiuta l'inserimento invece di far finta",
  );
  assert.ok(
    !/resolve\(true\)/.test(corpoAdd),
    "`addImage` torna di nuovo un `true`: chi aspetta il livello creato non saprebbe QUALE",
  );
});

test("`corsaConConfronto` delega davvero alla corsa condivisa", () => {
  // ⚠️ E' il prezzo di averlo accettato qui sopra. Senza questo controllo,
  // «passa da `corsaConConfronto`» sarebbe una parola magica: chiunque potrebbe
  // scrivere una funzione con quel nome che non fa la fila, non chiude
  // l'attesa e non mostra l'errore, e i quattro controlli qui sopra
  // resterebbero verdi. Il comportamento dell'involucro — istantanea buttata
  // quando la corsa non parte, tenda sul livello nuovo — sta in
  // `confronto-integrazione.test.ts`, che lo esegue.
  const src = sorgente("../src/features/editor/utils/editor-confronto.ts");
  const corpoInvolucro = corpo(src, "export const corsaConConfronto", "\n};");
  assert.ok(corpoInvolucro.trim(), "non trovo piu' `corsaConConfronto`: l'ancora e' cambiata");
  assert.ok(
    /corsaConImmagine\(/.test(corpoInvolucro),
    "`corsaConConfronto` non chiama piu' `corsaConImmagine`: e' diventato una fila parallela",
  );
  assert.ok(
    /conConfronto\(/.test(corpoInvolucro),
    "`corsaConConfronto` non accende piu' il confronto: allora e' solo un alias inutile",
  );
});

test("CONTROPROVA: togliendo un collegamento questo controllo diventa rosso", () => {
  // ⚠️ QUESTA E' LA PROVA DELLA PROVA, e non è zelo: il 9/8 un controllo di
  // questa stessa famiglia restava verde su un pannello a cui il cablaggio era
  // stato tolto, perché pescava la parola dentro il commento che la descriveva.
  // Un controllo che non è mai stato visto fallire non è un controllo: è una
  // decorazione. Qui si mutila il sorgente VERO, uno stato per volta, e si
  // pretende che la sonda se ne accorga.
  for (const [nome, leggi] of CABLAGGI) {
    const vero = leggi();
    // Controllo negativo: il file com'è davvero deve essere completo.
    assert.deepEqual(statiMancanti(vero), [], `${nome}: il codice vero è completo`);
    // Controllo positivo, un collegamento per volta. Quali siano dipende da
    // come il pezzo è cablato: chi passa dalla corsa condivisa ne ha UNO — e
    // toglierlo lo lascia senza tutti e tre — chi se li scrive ne ha tre.
    for (const stato of collegamentiDi(vero)) {
      const mutilato = vero.split(`${stato}(`).join("collegamentoTolto(");
      assert.ok(
        statiMancanti(mutilato).length > 0,
        `${nome}: togliendo ${stato} la sonda deve accorgersene, e non se n'è accorta`,
      );
    }
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// IL CENSIMENTO DELLE TRE PORTE CON CUI UNA FOTO ENTRA NEL DOCUMENTO (voce 95)
//
// ⚠️ IL CONTROLLO DERIVATO DAL MANIFESTO, PIU' SU, NON PUO' VEDERE QUESTE.
// Guarda i pannelli degli strumenti; ma «Importa immagine» e «Apri PDF» stanno
// nella barra in alto, e l'incolla non e' nemmeno un pulsante. Sono proprio i
// posti in cui, il 13/8, la voce 95 NON era arrivata: `editor?.addImage(...)`
// chiamata senza aspettarla e l'esito annunciato subito dopo — un'attesa che si
// spegne, o un «PDF aggiunto al foglio», col foglio ancora vuoto.
//
// ⚠️ E LA PRIMA STESURA DI QUESTO CENSIMENTO GUARDAVA UNA SOLA API. Cercava
// `addImage` e basta, e dichiarava «nessuna porta scoperta» mentre
// `fillFrameWithImage` — la seconda strada, quella che il pannello Immagini
// prende ogni volta che c'e' una cornice selezionata — faceva lo stesso difetto
// e non veniva nemmeno contata. Un censimento che guarda una porta sola non
// dice «e' tutto a posto»: dice «di quella porta so».
//
// Quindi qui l'elenco e' ESPLICITO e il nome della prova dice quali sono: non
// «tutte le API di inserimento», che sarebbe una promessa che nessuno puo'
// mantenere, ma le tre che `types.ts` dichiara come modi di far entrare
// un'immagine. Una quarta che nascesse non sarebbe vista da qui — e per questo
// c'e' il controllo positivo, che diventa rosso se una di queste tre sparisce
// dalla ricerca invece di sparire dal codice.
// ─────────────────────────────────────────────────────────────────────────────

/** Sorgente senza commenti, letto per percorso relativo alla radice del repo. */
const sorgenteRepo = (relativo: string) => sorgente(`../${relativo}`);

const fileDelRepo = (cartella: string): string[] =>
  readdirSync(new URL(`../${cartella}`, import.meta.url), {
    recursive: true,
    encoding: "utf8",
  })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => `${cartella}/${f.split("\\").join("/")}`);

/**
 * Le tre porte. `addImage` mette una foto sul foglio, `fillFrameWithImage` la
 * mette dentro una cornice, `fillEmptyFrames` ne mette tante in un collage.
 */
const PORTE_INSERIMENTO = ["addImage", "fillFrameWithImage", "fillEmptyFrames"] as const;

/**
 * Le chiamate che NON passano dal corridoio, e il motivo — vero, non di
 * comodo.
 *
 * ⚠️ La chiave e' `file | api(argomento)`, non il solo file: `editor.tsx`
 * inserisce da TRE punti — due data URL locali e una sorgente remota — e un
 * permesso per file avrebbe coperto anche quella remota, che invece e' cablata.
 */
// Voce 180 (18/8): la mappa e' VUOTA e non e' un traguardo da festeggiare —
// e' il riflesso di un fatto: gli ultimi due inserimenti silenziosi (il QR e
// i due rami locali dell'incolla/trascinamento in editor.tsx) passano dal
// corridoio. Se una nuova chiamata scoperta ha bisogno di un permesso, lo si
// scrive qui con la verita' sul perche' — e il controllo qui sotto continua a
// pretendere che ogni permesso corrisponda a una chiamata che esiste davvero.
const INSERIMENTI_SENZA_ATTESA = new Map<string, string>([]);

/** Ogni chiamata alle tre porte: file, api, argomento, e se passa dal corridoio. */
const censimentoInserimenti = () => {
  const trovate: { api: string; chiave: string; cablata: boolean }[] = [];
  for (const file of fileDelRepo("src")) {
    const src = sorgenteRepo(file);
    for (const api of PORTE_INSERIMENTO) {
      // ⚠️ Le parentesi si contano, non si cercano con `[^)]*`: l'argomento
      // vero di una di queste chiamate e' `urls.filter(Boolean)`, e una ricerca
      // che si ferma alla prima parentesi chiusa avrebbe prodotto una chiave
      // monca — cioe' un permesso che non combacia mai con la chiamata che
      // dovrebbe coprire.
      const apertura = new RegExp(`editor\\??\\.${api}\\(`, "g");
      let m: RegExpExecArray | null;
      while ((m = apertura.exec(src))) {
        const da = m.index + m[0].length;
        let i = da;
        let livello = 1;
        while (i < src.length && livello > 0) {
          if (src[i] === "(") livello += 1;
          else if (src[i] === ")") livello -= 1;
          i += 1;
        }
        const prima = src.slice(Math.max(0, m.index - 240), m.index);
        trovate.push({
          api,
          chiave: `${file} | ${api}(${src.slice(da, i - 1).trim()})`,
          // I corridoi che aspettano l'inserimento vero sono due, e sono due
          // perche' le porte non tornano tutte la stessa cosa:
          //  · `inserisci: (…) => …` — il runner condiviso, per chi torna un
          //    un veritiero (`addImage`, `fillFrameWithImage`: oggetto o null);
          //  · `const x = await …` — per chi torna un CONTEGGIO
          //    (`fillEmptyFrames`): li' il runner non serve, serve che l'esito
          //    sia atteso e legato a un nome, cosi' l'annuncio non puo'
          //    precederlo.
          // ⚠️ `[^;]*` e non `\s*` nel primo: fra `inserisci:` e la chiamata
          // puo' esserci una scelta — nel pannello Immagini «se c'e' una
          // cornice, dentro la cornice; altrimenti sul foglio» — e pretendere
          // la chiamata attaccata alla freccia avrebbe dichiarato scoperta una
          // porta cablata, mandando a correggere cio' che e' gia' giusto.
          cablata:
            /inserisci:\s*\([^)]*\)\s*=>[^;]*$/.test(prima) || /=\s*await\s*$/.test(prima),
        });
      }
    }
  }
  return trovate;
};

test("CENSIMENTO: le tre porte sono tutte davvero cercate (controllo positivo)", () => {
  // ⚠️ Senza questo, restringere la ricerca a una sola API renderebbe tutto
  // verde su un insieme piu' piccolo — che e' esattamente com'era nata la
  // prima stesura, e nessuno se n'era accorto.
  const trovate = censimentoInserimenti();
  for (const api of PORTE_INSERIMENTO) {
    assert.ok(
      trovate.some((x) => x.api === api),
      `il censimento non trova nessuna chiamata a \`${api}\`: la ricerca e' rotta, non il codice`,
    );
  }
  assert.ok(
    trovate.some((x) => x.cablata),
    "nessuna chiamata risulta cablata: il riconoscimento del corridoio e' rotto",
  );
  assert.ok(trovate.length >= 8, `chiamate censite: ${trovate.length}`);
});

test("CENSIMENTO: nessuna delle tre porte inserisce e annuncia prima (voce 95)", () => {
  const scoperte = censimentoInserimenti()
    .filter((x) => !x.cablata && !INSERIMENTI_SENZA_ATTESA.has(x.chiave))
    .map((x) => x.chiave);
  assert.deepEqual(
    [...new Set(scoperte)],
    [],
    "Una porta fa entrare un'immagine senza aspettare che ci sia davvero.\n" +
      "O passa da `annunciaDopoInserimento`/`corsaConImmagine`, o la dichiari in\n" +
      "`INSERIMENTI_SENZA_ATTESA` scrivendo la verita' sul perche':\n  " +
      [...new Set(scoperte)].join("\n  "),
  );
});

test("CENSIMENTO: i permessi dichiarati esistono ancora davvero", () => {
  // Un permesso per una chiamata che non c'e' piu' e' un permesso che copre
  // qualcosa che nessuno controlla piu': si toglie.
  const chiavi = new Set(censimentoInserimenti().map((x) => x.chiave));
  const morti = [...INSERIMENTI_SENZA_ATTESA.keys()].filter((k) => !chiavi.has(k));
  assert.deepEqual(
    morti,
    [],
    `permessi che non corrispondono a nessuna chiamata:\n  ${morti.join("\n  ")}`,
  );
});

test("CONTROPROVA: il censimento si accorge di una porta che annuncia prima", () => {
  // ⚠️ La prova della prova, come per i cablaggi: si rimette il difetto vero —
  // la chiamata scritta di seguito, senza il corridoio — e la sonda deve
  // vederla, per tutte e tre le porte.
  for (const api of PORTE_INSERIMENTO) {
    const finto = `const apri = () => { editor?.${api}(x); toast.dismiss(id); };`;
    const m = new RegExp(`editor\\??\\.${api}\\(`).exec(finto);
    assert.ok(m, `la ricerca non trova nemmeno la forma di \`${api}\``);
    const prima = finto.slice(0, m!.index);
    assert.equal(
      /inserisci:\s*\([^)]*\)\s*=>[^;]*$/.test(prima) || /=\s*await\s*$/.test(prima),
      false,
      `la sonda considera cablata una chiamata a \`${api}\` che non passa da nessun corridoio`,
    );
  }
  // E il verso opposto, per tutti e due i corridoi: dentro, la stessa
  // chiamata e' cablata. Senza questo controllo, restringere una delle due
  // espressioni renderebbe il censimento rosso su codice giusto.
  const runner = `  inserisci: () => editor?.addImage(url)`;
  assert.equal(
    /inserisci:\s*\([^)]*\)\s*=>[^;]*$/.test(runner.slice(0, runner.indexOf("editor?."))),
    true,
    "la sonda non riconosce piu' il runner condiviso",
  );
  const atteso = `    const esito = await editor?.fillEmptyFrames(urls)`;
  assert.equal(
    /=\s*await\s*$/.test(atteso.slice(0, atteso.indexOf("editor?."))),
    true,
    "la sonda non riconosce piu' l'esito atteso e legato a un nome",
  );
});
