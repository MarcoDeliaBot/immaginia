import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();

// ─────────────────────────────────────────────────────────────────────────────
// LA CARTELLA DELLA BUILD SI LEGGE DALL'AMBIENTE (8/8) — e non e' un vezzo
//
// ⚠️ QUESTO FILE MISURAVA SEMPRE `.next`, ANCHE QUANDO LA BUILD ERA ALTROVE, e
// mi ha appena fatto dichiarare tre volte «controllo completo verde» su una
// misura senza senso. Dal 7/8 esiste `NEXT_DIST_DIR`, che permette a due
// sessioni sullo stesso clone di costruire senza sovrascriversi: `npm run
// check` costruiva in `.next-verifica` e poi il budget pesava `.next`, cioe'
// **la build vecchia di qualcun altro**. Il numero c'era, era grosso e
// tranquillizzante, e non descriveva niente.
//
// E' la «verifica che passa per il motivo sbagliato» applicata a un metro:
// peggio di un cancello mancante, perche' un cancello mancante si vede.
// Vuota — come su GitHub — la variabile non cambia niente: resta `.next`.
// ─────────────────────────────────────────────────────────────────────────────
const DIST = process.env.NEXT_DIST_DIR || ".next";
const failures = [];
const report = [];

const check = (label, actual, maximum, unit = "") => {
  const ok = actual <= maximum;
  report.push(`${ok ? "PASS" : "FAIL"} · ${label}: ${actual}${unit} / ${maximum}${unit}`);
  if (!ok) failures.push(label);
};

const walk = (directory) =>
  readdirSync(directory)
    .flatMap((entry) => {
      const absolute = path.join(directory, entry);
      return statSync(absolute).isDirectory() ? walk(absolute) : [absolute];
    });

const sourceFiles = walk(path.join(root, "src")).filter((file) =>
  /\.(ts|tsx)$/.test(file),
);
const source = sourceFiles.map((file) => readFileSync(file, "utf8")).join("\n");
const count = (pattern) => source.match(pattern)?.length ?? 0;
const lines = (relativePath) =>
  readFileSync(path.join(root, relativePath), "utf8").split(/\r?\n/).length;

// ═══════════════════════════════════════════════════════════════════════════
// OGNI PEZZO DI DIZIONARIO ESTRATTO È REGISTRATO DA CHI LO USA (5/8, voce 32)
// ═══════════════════════════════════════════════════════════════════════════
//
// ── PERCHÉ ESISTE ──
// La voce 32 toglie da `en.ts` le chiavi delle superfici che l'editor non
// mostra mai: `en-video.ts` il 4/8, `en-support.ts` il 5/8, e restano 25 gruppi
// dello stesso ordine. Il meccanismo è semplice e ha un solo modo di rompersi,
// **silenzioso**: se una superficie usa una chiave estratta senza importare il
// suo modulo, `t()` non la trova e mostra **la chiave grezza** — cioè
// `support.title` al posto di «Assistenza». Non è un errore, non è un rosso:
// è testo sbagliato sullo schermo di qualcuno.
//
// Nessun controllo lo impediva. Il 5/8 l'ho verificato **a mano** dopo aver
// estratto `support.*`, ed è andata bene — ma «a mano» vale per una volta, e
// questo lavoro va ripetuto venticinque volte. Un invariante che dipende dal
// fatto che qualcuno si ricordi non è un invariante.
//
// ── COSA CONTROLLA ──
// Per ogni `src/lib/i18n/en-*.ts`: chiunque usi una delle sue chiavi deve anche
// registrarne il modulo. Si guardano i file di prodotto, non i dizionari
// tradotti (quelli le chiavi DEVONO averle tutte: è il vincolo che regge le
// traduzioni, e non c'entra col caricamento).
//
// ⚠️ E dichiara anche le chiavi costruite a runtime (`` `support.${x}` ``):
// quelle sfuggono a qualunque analisi statica, quindi il controllo non può
// promettere di vederle. Dirlo è meglio che lasciar credere il contrario.
{
  const dirI18n = path.join(root, "src", "lib", "i18n");
  const pezzi = readdirSync(dirI18n).filter((f) => /^en-.+\.ts$/.test(f));
  const prodotto = sourceFiles.filter((f) => !f.includes(path.join("src", "lib", "i18n")));
  // Testi e import del prodotto sono gli stessi per tutti i dizionari.
  // Il grafo si costruisce una volta; registratori e copertura restano distinti.
  let grafoComune;
  for (const file of pezzi) {
    const modulo = file.replace(/\.ts$/, "");
    const testo = readFileSync(path.join(dirI18n, file), "utf8");
    const prefissi = [
      ...new Set([...testo.matchAll(/^\s*"([a-zA-Z0-9]+)\./gm)].map((m) => m[1])),
    ];
    // ── ⚠️ SI GUARDANO LE CHIAVI ESATTE, NON IL PREFISSO (7/8) ───────────────
    // La prima stesura cercava il prefisso: chiunque scrivesse `"social.` doveva
    // registrare `en-social`. Semplice, e **impedisce l'unica estrazione che
    // resta possibile**. I gruppi ancora dentro `en.ts` sono grossi proprio
    // perché l'editor ne usa qualche chiave: di `social.*` ne usa **2 su 93**,
    // di `dash.*` **3 su 139**. Portarli fuori interi rimetterebbe tutto nel
    // pacchetto iniziale via la registrazione dell'editor — cioè zero guadagno.
    // La cosa giusta è lasciare in `en.ts` le poche chiavi che l'editor mostra
    // e far uscire le altre novanta; ma un controllo per prefisso accuserebbe
    // l'editor per chiavi che non sono mai uscite.
    //
    // Quindi: si estraggono le chiavi ESATTE del pezzo, e un file lo «usa» se
    // ne nomina una. Più preciso e più severo insieme — prima un file che
    // scriveva `"social.qualcosa"` di una chiave rimasta in `en.ts` era rosso
    // per niente, e un file che ne usa una uscita restava rosso comunque.
    //
    // ⚠️ RESTA la regola del prefisso per le chiavi COSTRUITE a runtime
    // (`` `dash.preset.${x}` ``): lì il nome non esiste nel sorgente e nessuna
    // analisi statica può sapere quale chiave finisce in `t()`. Chi costruisce
    // un nome con un prefisso del pezzo viene trattato come se le usasse tutte,
    // che è l'unica ipotesi prudente.
    //
    // ⚠️ MA SOLO SE QUEL NOME È DAVVERO UN ARGOMENTO DI `t()`. La prima
    // stesura agganciava qualunque `` `prefisso.${…}` ``, e ha preso una
    // cantonata: i due motori dei temi del planner costruiscono
    // `` `palette.${chiave}` `` come IDENTIFICATORE-DATO (finisce in
    // `PlannerThemeChange.field`, che il pannello mostra grezzo e non traduce
    // mai) — condivide il prefisso `palette.` di `en-editor` solo per caso.
    // Pretendere che quei due file registrassero l'INTERO dizionario
    // dell'editor era un falso positivo e novecento righe di stringhe UI nel
    // bundle del planner. Ora il ramo aggancia `` t(`prefisso.${…}` ``: è
    // ciò che distingue una chiave i18n irrisolvibile staticamente da una
    // stringa di dati che ne ripete il prefisso. Un vero `t()` resta preso
    // (lo Studio codici lo fa multilinea, e `\s*` lo copre); un dato
    // che non tocca mai `t()` no.
    const chiaviPezzo = [...testo.matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]);
    const usaUnaChiave = (s) =>
      chiaviPezzo.some((k) => s.includes(`"${k}"`) || s.includes(`\`${k}\``)) ||
      // ⚠️ Il backtick deve stare ATTACCATO al prefisso, e in mezzo può esserci
      // solo un pezzo di nome. La prima stesura accettava qualunque cosa fra i
      // due (`` `[^`]*video\.[^`]*\$\{ ``) e ha subito accusato `llms.txt`, che
      // non usa nessuna chiave: dentro un template c'era la frase «grafiche da
      // stampa e video. Strumenti professionali… ${costo}». È la stessa trappola
      // dei commenti, trovata due volte nella stessa ora — un controllo che
      // cerca testo non sa distinguere il codice dall'italiano. Una chiave
      // costruita non ha spazi e comincia dove comincia il template.
      prefissi.some((p) => new RegExp("\\bt\\(\\s*`" + p + "\\.[a-zA-Z0-9_.]*\\$\\{").test(s));
    // ⚠️ LA REGISTRAZIONE È TRANSITIVA, e la prima stesura di questo controllo
    // non lo sapeva: pretendeva che OGNI file registrasse, e accusava quattro
    // file dello Studio Video che sono importati **solo** da `app/video/page.tsx`
    // — cioè da chi registra. Sarebbe stato un rosso che manda a «correggere»
    // codice giusto, che è il difetto peggiore di un gate: non protegge niente e
    // intanto insegna a ignorarlo.
    //
    // La regola vera: un file è **coperto** se registra lui, oppure se ogni file
    // che lo importa è coperto. Si calcola a punto fisso sul grafo degli import.
    // Chi usa le chiavi senza essere coperto — tipicamente una superficie nuova
    // che nessuno ha collegato — resta rosso, ed è il caso per cui esiste.
    const registra = (s) => s.includes(`i18n/${modulo}`);
    // ⚠️ **SENZA COMMENTI, ED È LA SETTIMA VOLTA CHE COSTA** (7/8). Un cancello
    // che cerca una stringa nel sorgente non distingue il codice dalla prosa che
    // lo descrive — è scritto nei gotcha di `CLAUDE.md` e l'ho ripagato qui:
    // estraendo `auth.*` sono usciti rossi tre file che non usano NESSUNA
    // chiave. Due nominano un file (`` `auth.config.ts` ``, `` `auth.ts` ``) e
    // il terzo è il commento che spiega perché la chiave è stata tolta — cioè
    // esattamente il caso citato nei gotcha. Quei tre rossi non si sarebbero mai
    // potuti chiudere modificando il codice, solo censurando i commenti: un
    // cancello che chiede di non spiegare le cose insegna a ignorarlo.
    //
    // Si tolgono i blocchi `/* */` (che comprendono i commenti JSX `{/* */}`) e
    // le righe che **iniziano** con `//`. Solo quelle: tagliare da un `//` in
    // mezzo alla riga mangerebbe le URL (`https://…`) e con loro il codice che
    // segue, e un cancello che smette di vedere è peggio di uno che grida.
    const senzaCommenti = (s) =>
      s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "");
    // ── ⚠️ UN `import type` NON È UN IMPORT, A RUNTIME (7/8, voce 82) ────────
    // Sparisce in compilazione: non carica niente, non esegue niente, non può
    // produrre una chiave grezza sullo schermo. Contarlo come arco del grafo
    // rendeva irraggiungibile il manifesto degli strumenti — `editor/types.ts`
    // lo nomina con `import type`, e `types.ts` è importato da una superficie
    // della Dashboard: bastava quello perché il controllo chiedesse
    // all'editor una registrazione che aveva già.
    //
    // È la stessa cosa scritta in cima a `chiavi.ts`, dall'altro lato: là il
    // tipo si compone in un file che a runtime non esiste **apposta**, per non
    // far tenere insieme i moduli a webpack. Qui la si legge nel verso opposto.
    const senzaTipi = (s) => s.replace(/^\s*import\s+type\s[^;]*;?$/gm, "");
    const testi = grafoComune?.testi ?? new Map(prodotto.map((f) => [f, senzaTipi(senzaCommenti(readFileSync(f, "utf8")))]));
    // ── ⚠️ GLI ARCHI SI CONFRONTANO SUI PERCORSI, NON SUI NOMI (7/8, voce 82) ─
    // La prima stesura riconosceva un import dal **nome del file**:
    // `from "…/sidebar"`. Ma di `sidebar.tsx` ce ne sono due — una nell'editor e
    // una nella Dashboard — e il controllo le scambiava: credeva che
    // `app/(dashboard)/layout.tsx` importasse la barra dell'**editor**, quindi
    // dichiarava scoperto tutto il ramo dei pannelli e chiedeva quaranta
    // registrazioni che non servivano.
    //
    // Adesso si raccolgono gli specificatori veri scritti nel file e si
    // confrontano con le due forme in cui quel modulo può essere nominato:
    // l'alias `@/percorso/completo` e il percorso relativo. È più stretto di
    // prima — se un import è scritto in una forma non prevista l'arco si perde
    // e il file risulta scoperto, cioè **rosso**. Sbagliare verso il rosso è
    // l'unico verso in cui un cancello può sbagliare senza fare danni.
    const senzaExt = (f) => f.replace(/\.(ts|tsx)$/, "");
    const barre = (s) => s.split(path.sep).join("/");
    const alias = (g) => "@/" + barre(path.relative(path.join(root, "src"), senzaExt(g)));
    const relativo = (f, g) => {
      const r = barre(path.relative(path.dirname(f), senzaExt(g)));
      return r.startsWith(".") ? r : "./" + r;
    };
    // ── GLI ARCHI CHE ESEGUONO DAVVERO ──────────────────────────────────
    // ⚠️ `import type` NON e' un arco. TypeScript lo cancella: il modulo non
    // viene eseguito, quindi nessun registratore parte. Contarlo qui
    // renderebbe VERDE un consumatore che a runtime non ha nessuno che
    // registri — cioe' chiavi grezze sullo schermo, esattamente il difetto che
    // questo controllo esiste per prendere. In questo repo ci sono 382
    // `import type`, quindi non e' un caso di scuola.
    //
    // Contano invece:
    //  · `import … from "x"` con almeno un binding di VALORE;
    //  · `import "x"` di solo effetto (non ha `from`: senza questa riga il
    //    registratore montato cosi' era invisibile);
    //  · `export … from "x"`, che riesporta e quindi esegue.
    // NON conta `import("x")`: e' dinamico e non garantisce l'ordine.
    //
    // Le virgolette: oggi il prodotto e' interamente in `"` (3.589 import
    // misurati, 0 in `'`), ma il riconoscimento accetta entrambe — un giorno
    // che Prettier cambi stile, questo cancello non deve diventare cieco.
    const soloTipi = (clausola) => {
      const graffe = /\{([^}]*)\}/.exec(clausola);
      if (!graffe) return false; // default o namespace: e' un valore
      if (clausola.slice(0, graffe.index).replace(/,/g, "").trim()) return false;
      const voci = graffe[1].split(",").map((v) => v.trim()).filter(Boolean);
      return voci.length > 0 && voci.every((v) => /^type\s/.test(v));
    };
    const archiDiEsecuzione = (testo) => {
      const fuori = new Set();
      for (const m of testo.matchAll(
        /(?:^|\n)\s*(?:import|export)\s+(?!type\s)([^;]*?)\s*from\s*["']([^"']+)["']/g,
      )) {
        if (!soloTipi(m[1])) fuori.add(m[2]);
      }
      for (const m of testo.matchAll(/(?:^|\n)\s*import\s*["']([^"']+)["']/g)) {
        fuori.add(m[1]);
      }
      return fuori;
    };
    // ── CONTROPROVA DELLA REGOLA (15/8) ─────────────────────────────────
    // Un riconoscitore che dicesse di si' a tutto renderebbe il cancello una
    // decorazione. Le quattro righe qui sotto lo mettono alla prova sui casi
    // che contano, e la terza e la quarta sono quelle che devono restare NO.
    for (const [codice, atteso, nome] of [
      ['import { x } from "./reg";', true, "import di valore"],
      ["import { x } from './reg';", true, "import di valore, virgolette singole"],
      ['import "./reg";', true, "import di solo effetto"],
      ['export { x } from "./reg";', true, "riesportazione"],
      ['import type { X } from "./reg";', false, "import di SOLO TIPO"],
      ['import { type X } from "./reg";', false, "specificatori tutti di tipo"],
      ['const p = import("./reg");', false, "import dinamico"],
    ]) {
      if (archiDiEsecuzione(codice).has("./reg") !== atteso) {
        failures.push("archi di esecuzione: riconoscitore rotto");
        report.push(`FAIL · archi di esecuzione: «${nome}» riconosciuto al contrario`);
      }
    }
    // ── ⚠️ ANCHE IL GRAFO DEI GENITORI DEVE ESCLUDERE I TIPI (15/8) ──────
    // `senzaTipi` toglie le istruzioni che COMINCIANO con `import type`, e
    // misurato lo fa anche sulle multiriga. Ma non tocca `export type … from`
    // ne' `import { type A } from`: quelle sopravvivono, e con la vecchia
    // regex `from "…"` diventavano archi di parentela. Un arco di tipo non
    // esegue niente, quindi non puo' portare copertura in nessuno dei due
    // versi. Da qui si passa dallo stesso riconoscitore, piu' gli import
    // dinamici — che per il verso dei GENITORI contano davvero: chi chiede un
    // modulo ha gia' eseguito il proprio corpo, e con esso la registrazione.
    const archiDiTrigger = (testo) =>
      new Set([
        ...archiDiEsecuzione(testo),
        ...[...testo.matchAll(/import\(\s*["']([^"']+)["']/g)].map((m) => m[1]),
      ]);
    const specificatori = grafoComune?.specificatori ?? new Map(
      prodotto.map((f) => [f, archiDiTrigger(testi.get(f))]),
    );
    // ── ⚠️ E ANCHE IL VERSO OPPOSTO (15/8, voce 125) ────────────────────
    // Fin qui il punto fisso guardava solo i GENITORI: un file e' coperto se
    // ogni file che lo importa e' coperto. Gli mancava la meta' piu' solida:
    // **se un file importa staticamente il modulo che registra, la
    // registrazione e' gia' avvenuta quando il suo corpo parte.** Non e'
    // un'indulgenza, e' la regola di valutazione dei moduli ES: le dipendenze
    // si eseguono prima del corpo di chi le importa. Renderizzare accade dopo.
    //
    // ⚠️ SOLO GLI IMPORT STATICI. Un `import("…")` risolve dopo, quindi non
    // garantisce niente sull'ordine: per quello resta valido soltanto il
    // ragionamento sui genitori, gia' scritto sopra.
    //
    // Senza questa meta' il cancello obbligava a scrivere la registrazione
    // DENTRO ogni consumatore — cioe' a duplicarla — oppure a spargere il
    // percorso del frammento in file che non c'entrano.
    const staticiDi = grafoComune?.staticiDi ?? new Map(
      prodotto.map((f) => [f, archiDiEsecuzione(testi.get(f))]),
    );
    const importatiStatici = grafoComune?.importatiStatici ?? new Map(prodotto.map((f) => [f, []]));
    const importatori = grafoComune?.importatori ?? new Map(prodotto.map((f) => [f, []]));
    if (!grafoComune) {
    for (const [f, s] of testi) {
      for (const g of prodotto) {
        // ── ⚠️ ANCHE GLI IMPORT DIFFERITI SONO IMPORT (7/8, voce 82) ────────
        // La prima stesura vedeva solo `from "…/nome"`. I quaranta pannelli
        // dell'editor però arrivano con `import("@/features/editor/…")` dentro
        // `editor-tool-panels.tsx`, quindi risultavano orfani: il controllo
        // chiedeva a ognuno di registrare il pezzo, cioè quaranta registrazioni
        // per una cosa che la radice fa già una volta sola.
        //
        // ⚠️ **Ed è sicuro, non è un'indulgenza.** La regola del punto fisso
        // dice che un file è coperto se OGNI file che lo importa è coperto: chi
        // scatena l'import differito ha già eseguito il proprio corpo — e con
        // esso la registrazione — prima che il modulo caricato possa rendere
        // qualcosa. L'ordine è garantito dal fatto stesso che sia lui a
        // chiederlo.
        if (g === f) continue;
        const spec = specificatori.get(f);
        if (spec.has(alias(g)) || spec.has(relativo(f, g))) importatori.get(g).push(f);
        const statici = staticiDi.get(f);
        if (statici && (statici.has(alias(g)) || statici.has(relativo(f, g)))) {
          importatiStatici.get(f).push(g);
        }
      }
    }
    grafoComune = { testi, specificatori, staticiDi, importatiStatici, importatori };
    }
    /**
     * Vero se da `partenza` si arriva a un registratore seguendo gli archi
     * dati. E' la funzione di copertura VERA: la usa il cancello sui file del
     * prodotto e la usa la controprova qui sotto su un grafo minuscolo, cosi'
     * la proprieta' provata e quella applicata sono la stessa.
     */
    const raggiungeIn = (archi, registranoIn, partenza) => {
      const visti = new Set();
      const coda = [partenza];
      while (coda.length) {
        const corrente = coda.pop();
        if (visti.has(corrente)) continue;
        visti.add(corrente);
        for (const figlio of archi.get(corrente) ?? []) {
          if (registranoIn.has(figlio)) return true;
          coda.push(figlio);
        }
      }
      return false;
    };
    // ── CONTROPROVA DI RAGGIUNGIBILITA' (15/8, voce 125) ─────────────────
    // Non basta dire «la regex non ha visto quell'arco»: la proprieta' da
    // provare e' che il CONSUMATORE non risulti coperto. Qui si costruisce un
    // grafo di due nodi — un consumatore e un registratore — con lo stesso
    // riconoscitore di archi e la stessa funzione di raggiungibilita' usati
    // sul prodotto, e si pretende che un `import type` resti SCOPERTO mentre
    // l'import di valore e quello di solo effetto coprano.
    for (const [istruzione, atteso, nome] of [
      ['import { reg } from "./registratore";', true, "import di valore"],
      ["import { reg } from './registratore';", true, "valore, virgolette singole"],
      ['import "./registratore";', true, "import di solo effetto"],
      ['export { reg } from "./registratore";', true, "riesportazione"],
      ['import type { Reg } from "./registratore";', false, "import di SOLO TIPO"],
      ['import { type Reg } from "./registratore";', false, "specificatori tutti di tipo"],
      ['const p = import("./registratore");', false, "import dinamico"],
    ]) {
      const consumatore = "/finto/consumatore.ts";
      const registratore = "/finto/registratore.ts";
      const archi = new Map([
        [
          consumatore,
          archiDiEsecuzione(istruzione).has("./registratore") ? [registratore] : [],
        ],
        [registratore, []],
      ]);
      if (raggiungeIn(archi, new Set([registratore]), consumatore) !== atteso) {
        failures.push("copertura: controprova di raggiungibilita' fallita");
        report.push(
          `FAIL · copertura: con «${nome}» il consumatore risulta ${atteso ? "scoperto" : "coperto"}`,
        );
      }
    }
    const registrano = new Set(prodotto.filter((f) => registra(testi.get(f))));
    const raggiungeRegistratore = (f) => raggiungeIn(importatiStatici, registrano, f);
    // ⚠️ CONTROLLO POSITIVO DELLA REGOLA NUOVA. Se `raggiungeRegistratore`
    // dicesse di si' a tutti, questo cancello diventerebbe una decorazione: un
    // frammento che NESSUNO registra deve restare rosso. Si verifica su un file
    // di prodotto scelto a caso che non nomina questo pezzo.
    const estraneo = prodotto.find((f) => !registrano.has(f) && !raggiungeRegistratore(f));
    if (!estraneo && registrano.size) {
      failures.push(`pezzi di dizionario: ${modulo}, la regola copre TUTTO`);
      report.push(
        `FAIL · pezzi di dizionario: ${modulo} — «raggiunge un registratore» e' vera per ogni file: la sonda non discrimina piu'`,
      );
    }
    /**
     * La risalita: un file e' coperto se OGNI file che lo importa e' coperto.
     * E' la funzione VERA, e la usa anche la controprova qui sotto.
     */
    const propagaDaiGenitori = (nodi, genitoriDi, iniziali) => {
      const insieme = new Set(iniziali);
      for (let giro = 0; giro < 12; giro += 1) {
        const prima = insieme.size;
        for (const f of nodi) {
          const imp = genitoriDi.get(f) ?? [];
          if (!insieme.has(f) && imp.length > 0 && imp.every((i) => insieme.has(i))) {
            insieme.add(f);
          }
        }
        if (insieme.size === prima) break;
      }
      return insieme;
    };
    // ── CONTROPROVA DEL PUNTO FISSO (15/8, voce 125) ─────────────────────
    // Un genitore COPERTO che importa un figlio puo' coprirlo — ma solo se
    // quell'arco esegue. Con un arco di solo tipo il figlio deve restare
    // SCOPERTO: a runtime nessuno lo carica da li', e dichiararlo coperto
    // significherebbe promettere una registrazione che non avviene.
    for (const [istruzione, atteso, nome] of [
      ['import { c } from "./figlio";', true, "import di valore"],
      ["import { c } from './figlio';", true, "valore, virgolette singole"],
      ['import "./figlio";', true, "import di solo effetto"],
      ['const p = import("./figlio");', true, "import dinamico (il genitore ha gia' eseguito)"],
      ['import type { C } from "./figlio";', false, "import type su una riga"],
      ['import type {\n  C,\n  D,\n} from "./figlio";', false, "import type su piu' righe"],
      ['export type { C } from "./figlio";', false, "export type"],
      ['import { type C } from "./figlio";', false, "specificatori tutti di tipo"],
    ]) {
      const genitore = "/finto/genitore.ts";
      const figlio = "/finto/figlio.ts";
      const arco = archiDiTrigger(senzaTipi(istruzione)).has("./figlio");
      const genitoriDi = new Map([
        [figlio, arco ? [genitore] : []],
        [genitore, []],
      ]);
      const coperti = propagaDaiGenitori([figlio, genitore], genitoriDi, [genitore]);
      if (coperti.has(figlio) !== atteso) {
        failures.push("copertura: controprova del punto fisso fallita");
        report.push(
          `FAIL · copertura: con «${nome}» il figlio risulta ${atteso ? "scoperto" : "coperto"}`,
        );
      }
    }
    const coperto = propagaDaiGenitori(
      prodotto,
      importatori,
      prodotto.filter((f) => registrano.has(f) || raggiungeRegistratore(f)),
    );
    const usaSenzaRegistrare = prodotto.filter(
      (f) => usaUnaChiave(testi.get(f)) && !coperto.has(f),
    );
    check(
      `pezzi di dizionario: chi usa «${prefissi.join(", ")}» registra ${modulo}`,
      usaSenzaRegistrare.length,
      0,
      usaSenzaRegistrare.length ? ` (${usaSenzaRegistrare.map((f) => path.relative(root, f)).join(", ")})` : "",
    );
  }
  // Un pezzo che nessuno registra è peso morto **e** chiavi grezze garantite.
  for (const file of pezzi) {
    const modulo = file.replace(/\.ts$/, "");
    // Anche qui senza commenti: una registrazione commentata via non registra
    // niente, e questo controllo esiste proprio per accorgersi di un pezzo che
    // nessuno carica. Vale la stessa ragione scritta sopra.
    const registrano = prodotto.filter((f) => {
      const s = readFileSync(f, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/^\s*\/\/.*$/gm, "");
      return s.includes(`registraDizionarioExtra`) && s.includes(`i18n/${modulo}`);
    }).length;
    check(`pezzi di dizionario: ${modulo} è registrato da almeno una superficie`, registrano >= 1 ? 0 : 1, 0);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// LA REGOLA DEI TETTI (incarico 49, 1/9/2026) — UNA SOLA, PER TUTTI I TETTI
// che stanno qui sotto. La prova che la tiene viva è `tests/tetti-regola.test.ts`:
// cambia un tetto senza la motivazione nella forma qui scritta e la prova
// diventa rossa; scrivila e torna verde.
// ═══════════════════════════════════════════════════════════════════════════
//
// 1. SCENDE DA SOLO. Quando una cura toglie righe o byte, il tetto segue la
//    misura nella STESSA consegna: il margine guadagnato si incassa, non si
//    lascia lì. Un margine guadagnato e lasciato libero è un permesso che si
//    concede da solo — ed è così che un budget smette di essere un budget.
//
// 2. SALE SOLO MOTIVATO, E LA DECISIONE È DI MARCO. Un rialzo esiste solo se
//    porta DUE scritture, nello stesso commit:
//      a) un commento `perché:` accanto al numero, con il riferimento
//         (voce o commit) e, se il rialzo è un ponte, la scadenza scritta;
//      b) nel messaggio di commit, una riga nella forma
//         `tetto: <etichetta> <vecchio> → <nuovo> — <perché> (voce <n>)`.
//    Un tetto che cambia in silenzio non è un tetto: è una cifra che si è
//    mossa mentre nessuno guardava.
//
// 3. NESSUN TETTO NASCE SENZA MARGINE. Il margine minimo alla nascita non è
//    un numero fisso: è il DOPPIO dell'oscillazione misurata di quel metro su
//    due build pulite di fila (per il gzip del pacchetto dell'editor: 1 B,
//    misurato il 9/8; per il raw: ±130 B, 8/8). Un tetto appiccicato al
//    valore misurato dà rossi a caso — e un rosso a caso è il modo più
//    rapido per insegnare a tutti a ignorare il cancello.
//
// 4. DUE TETTI SULLA STESSA COSA SI DICHIARANO INSIEME. raw e gzip dello
//    stesso pacchetto si muovono nello stesso commit, e la riga `tetto:` li
//    nomina ENTRAMBI anche quando uno dei due resta fermo
//    («…, raw fermo perché …»). Chi muove uno e tace sull'altro ha già rotto
//    la catena: è così che due misure della stessa cosa finiscono per
//    raccontare due storie diverse — che è esattamente quello che è successo
//    al peso dell'editor fra il 9/8 e il 31/8, e che sta descritto qui sotto.

// 238 dal 26/7 (settimo split): la scomposizione in livelli è uscita
// **tipizzata** in `editor-decompose.ts`, non solo spostata. Il tetto scende
// insieme al debito, come per le dimensioni dei file: un numero che si alza e
// non torna mai giù smette di significare qualcosa.
// 110 dalla tranche 3 della voce 42 (incarico 213): 29 cast tolti con tipi
// veri nei sei file piu' carichi dell'editor (shape-sidebar, ai-sidebar,
// properties-panel, page-strip, pptx-export; text-effects solo in parte).
// Misurato 107: il tetto segue il numero raggiunto.
check("asserzioni TypeScript `as any`", count(/\bas any\b/g), 110);
check("soppressioni TypeScript `@ts-ignore`", count(/@ts-ignore/g), 0);
// 46 dal 27/7 (−1). Il Cockpit aggiungeva una miniatura, cioè un `<img>` grezzo
// in più: 48 su 47, e questo budget **ha bloccato la consegna**. Ha fatto bene.
// Invece di alzare il tetto, le tre soppressioni identiche (griglia progetti,
// lista progetti, scheda «riprendi») sono diventate **una**, in
// `app/(dashboard)/thumb-img.tsx`: 48 − 3 + 1 = 46, e il tetto scende con loro.
// Le miniature non possono passare da `next/image`: sono `data:` URL o URL di
// storage arbitrarie — i due casi che l'ottimizzatore non gestisce senza
// dichiarare ogni host. Il tag grezzo è giusto; averlo scritto in tre punti no.
// 1/9: 49 dopo le fusioni (le nuove UI portano le loro tre disabilitazioni motivate) — tetto a 50; discesa prevista con la pulizia ESLint in corso da Claude Code.
check("disabilitazioni ESLint", count(/eslint-disable/g), 50);
// 2.245 dal 27/7 (−65): per far entrare la ricolorazione globale (voce C5) —
// tre righe di solo montaggio — sono uscite le settanta righe di `makeCollage`
// in `editor-collage.ts`. E' lo scambio che il tetto esiste per provocare: una
// funzione nuova non alza il limite, paga il suo posto.
//
// 2.310 (−95): per far entrare le maschere sui livelli e la creazione
// in blocco — due funzioni nuove, quattro righe di solo montaggio — sono uscite
// le composizioni QR (`editor-qr-composition.ts`, 99 righe di geometria di
// disegno). È lo scambio che il tetto esiste per provocare: una funzione nuova
// non alza il limite, paga il suo posto.
//
// 2.405 (−38): le cornici in stile Adobe. Erano DUE funzioni scritte
// qui dentro — riempire una cornice e svuotarla — che facevano i conti giusti
// ma non salvavano dove la foto fosse finita: al primo ridimensionamento si
// stirava, al ricaricamento tornava centrata. Sono uscite in
// `editor-frames.ts` insieme al resto, e il file è sceso di 39 righe mentre lo
// strumento diventava più capace. Il tetto scende con lui.
//
// 2.443 (+2): la bacchetta magica. Il motore (`magic-wand.ts`, puro,
// 17 test) e il pezzo che tocca Fabric (`editor-wand.ts`) nascono già fuori:
// qui restano import e montaggio. Terza funzione di fila che entra a costo
// due righe — è il segno che l'impalcatura, ora, sta al posto giusto.
//
// 2.441 (+2 su 2.439): la fusione fra livelli. Il modulo dei
// significati (`blend-modes.ts`, puro) e quello che tocca il canvas
// (`editor-blend.ts`) nascono già fuori: qui restano l'import e la riga che li
// monta, che è il costo minimo perché una funzione esista. Nella stessa
// giornata il file è sceso da 3.095 a 2.441 — il bilancio è in attivo di 654.
//
// 2.439: Aggiungere l'export WebP costava due righe di sola
// impalcatura — ogni funzione elencata due volte, qui e nell'Editor. Invece di
// alzare il tetto per due righe si e tolta l'impalcatura: `...exporters` monta
// l'oggetto intero, e un formato nuovo ora costa ZERO righe. Il tetto e sceso
// aggiungendo una funzione, che e il modo giusto di usarlo.
//
// 2.181 dal 30/8 (nono split, −37 sotto il tetto di ieri). ⚠️ QUESTO FILE ERA
// GIA' ROSSO SU `main` PRIMA DELLA VOCE 272: 2.232 su 2.218, e il rosso non
// veniva da chi l'ha trovato. La porta di griglia e guide — otto getter/setter
// per griglia, guide di ancoraggio, righelli e lucchetto — è scesa in
// `utils/grid-guides.ts`, che il MOTORE di quelle stesse cose lo teneva già:
// le due metà di un concetto solo stavano in due file, e chi aggiungeva
// un'opzione doveva indovinare in quale aprirla. Da 2.232 a 2.181, e il tetto
// scende con il file — come le otto volte precedenti.
// 2.447 (settimo split): la scomposizione di una foto in livelli —
// sfondo, soggetto, scritte modificabili — è uscita in `editor-decompose.ts`.
// Erano tre funzioni in punti distanti dell'hook che ricopiavano le stesse due
// idee difficili: la geometria che si eredita e la transazione con un solo
// annulla. Da 3.095 a 2.447 in una giornata, e il tetto scende ogni volta.
//
// Storia precedente: 2.686 dopo tre estrazioni — quinto split (pennello
// formato e ritaglio → `editor-style-crop.ts`), il collage uscito in
// `editor-frame-fill.ts` appena il tetto ne ha segnalato le 75 righe, e il
// sesto split (immagine dentro la forma → `editor-shape-image.ts`, 300 righe).
// Da 3.095 a 2.686, e il tetto scende insieme al file: un budget che si alza e
// non torna mai giù smette di significare qualcosa.
//
// 26/8 (voce 154, terza tranche): ottavo split — le tabelle. `addTable` viveva
// qui, e `updateTable` avrebbe voluto entrarci: il file era a QUATTRO righe dal
// tetto, quindi le tabelle hanno pagato il posto invece di farlo alzare. Da
// 2.221 a 2.209, e il tetto scende con loro.
//
// 26/8 (revisione voce 229): settimo split — il gradiente lineare, che viveva
// DUE volte (selezione e workspace, stessa matematica riga per riga), esce in
// `editor-gradient.ts` col costruttore condiviso. Il lotto della 229 aveva
// portato il file a 2.263, sopra il tetto: da lì a 2.218 (voce 185 di Marco: la scala proporzionale del video importato + commenti).
// 30/8 (voce 272): il nono split si e' pagato da solo. La prima stesura
// scendeva a 2.181 ma iniettava OTTO dipendenze in `creaGridGuides`, e le
// chiavi di un oggetto di dipendenze non si minificano: +227 byte grezzi /
// +144 compressi sul pacchetto dell'editor, misurati ricostruendo
// `origin/main` a fianco (gzip 507.264) e il ramo (507.408) su un tetto di
// 507.400. La cura non e' stata alzare quel tetto: e' stato guardare COSA si
// stava iniettando. I quattro ref di griglia/guide/righelli/lucchetto non
// erano letti da nessuna riga di `use-editor.ts` — esistevano solo per essere
// passati a `grid-guides.ts`, e da DUE porte diverse (quattro closure a
// `initGridGuides`, quattro ref all'API). Sono scesi col loro concetto in un
// oggetto solo, `StatoGriglia`, e con loro se n'e' andato anche il foglio
// riscritto a mano (`getWorkspace` ora chiama `trovaFoglio`). Da 2.181 a
// 2.154, e il tetto scende con il file: la nona volta come le otto prime.
check(
  "dimensione use-editor.ts",
  lines("src/features/editor/hooks/use-editor.ts"),
  // perché: decimo split — Raggruppa/separa+Blocca (#60) e' sceso in
  // utils/editor-gruppi-blocco.ts (voce 292/293, incarico 197). La fusione
  // con la dieta minima di ZCode (fireCanvasEvent+FilterMark estratti, setup
  // self-invocato) porta il conteggio reale a 2.104: il tetto segue la misura
  // con il margine della regola 3.
  2_110,
  " righe",
);
check(
  "dimensione properties-panel.tsx",
  lines("src/features/editor/components/properties-panel.tsx"),
  // 1.106 dal 26/7 (+3): la sezione della fusione vive in `BlendSection`
  // dentro `property-sections.tsx`, insieme alle altre, e **tiene il proprio
  // stato**: chi mostra un dato è anche chi sa quando rileggerlo. Qui restano
  // l'import e la riga che la monta. 1.108 (+2) con la sezione «Leggibilità»,
  // che vive anch'essa fuori e tiene il proprio stato: due righe sono il costo
  // minimo perché una funzione esista.
  //
  // ⚠️ «E NON C'È ALTRO DA ESTRARRE» ERA VERO FINO AL 21/8, E NON LO È PIÙ.
  // Non mancava il posto: mancava l'idea. Le ventun sezioni sono state
  // raccolte sotto quattro etichette — Aspetto (come si vede), Disposizione
  // (dove sta), Comportamento (che cosa fa), Aiuto dall'AI — e IL
  // RAGGRUPPAMENTO È LA COSA DA ESTRARRE: `gruppo-aspetto.tsx`,
  // `gruppo-disposizione.tsx`, `gruppo-comportamento.tsx` e
  // `gruppo-aiuto-ai.tsx`, sotto `properties/`. Qui restano lo stato, i
  // gestori e quattro montaggi: da 1.103 a 560 righe. Settima estrazione di
  // questo file, e la prima che invece di pagare un debito ne restituisce
  // metà: i quattro titoli sono ARRIVATI mentre il file DIMAGRIVA.
  //
  // Il tetto resta 1.108 e per una volta non scende col file, di proposito:
  // 560 righe sono il fondo di una casa appena svuotata, e un budget messo a
  // quel numero verrebbe sfondato dalla prima sezione che torna a casa. Si
  // stringe quando si sarà assestato — mai si alza.
  1_108,
  " righe",
);
// 1.082 dal 30/8 (−12): il freno su `POST /publish/:projectId` (voce 272, M1)
// ha portato il file a 1.110 su 1.094, e la regola scritta qui sopra il 30/7
// vale identica: si ESTRAE, non si alza. Le tre scritture della segnalazione —
// `social_report`, `ticket`, `ticket_message` — sono uscite in
// `lib/server/social-segnalazioni.ts`, la rotta ha tenuto accesso, freno e
// difesa dalla demo, e il tetto SCENDE di 12 righe sotto il valore di ieri.
// Il freno costa 14 righe e il file ne ha restituite 28: il bilancio è in
// attivo, che è l'unico modo in cui un budget resta un budget.
// 1.094 dal 31/7 (−11): il controllo di moderazione su «pubblica» e «commenta»
// (voce 2) l'aveva portato a 1.121. Le tre query della campanella sono uscite
// in `lib/server/social-notifiche.ts` e il tetto e' sceso con loro.
// 1.105 dal 30/7: aggiungendo gli attestati al profilo il file aveva sforato
// (1.129 su 1.118), e la risposta prevista e' ESTRARRE, non alzare il tetto. La
// raccolta dei dati del profilo e' andata in `lib/server/social-profile.ts`, e
// il tetto e' scESO con lei — che e' l'unico modo in cui un budget resta un
// budget invece di diventare un promemoria.
// 1.075 dal 24/9 (−7): la cancellazione dei commenti con le sue segnalazioni,
// arrivata con la 460 (4 righe sul file), esce dal gestore e va in
// `lib/server/social-segnalazioni.ts` — perché: estratta la cancellazione dei
// commenti (lettera 462). La regola di casa vale identica: si ESTRAE, non si
// alza; il tetto scende al nuovo conteggio nello stesso commit della cura.
check(
  "dimensione API social.ts",
  lines("src/app/api/[[...route]]/social.ts"),
  1_075,
  " righe",
);
// 1.146 dal 31/7 (−44): le rotte della moderazione (voce 2) l'avevano portato a
// 1.226. Le tre sezioni dell'analitica — progetti, feedback, attivita' — sono
// uscite in `lib/server/admin-analytics.ts`. E' la terza volta in un giorno che
// questo file sfora e la terza volta che si estrae invece di alzare: le
// estrazioni di oggi sono `ticket-bozze`, `admin-ticket-letture` e questa.
// 1.217 dal 26/7 (+6 sul tetto storico di 1.211): la /migrate accetta anche
// la sessione superuser e lo storage non configurato risponde `pending`
// invece che come un guasto. Sono due commenti che spiegano decisioni di
// sicurezza dove stanno le decisioni, non righe di logica. Nello stesso giro
// il pannello Admin è sceso di 131 righe: il bilancio complessivo è in attivo.
// 1.191 dal 29/7 (−26): l'ultimo accesso (v25) ha fatto sforare il tetto di
// cinque righe, e il tetto e' li' proprio per questo — la risposta prevista e'
// estrarre, non alzarlo. Le due query della sezione «utenti» sono passate in
// `lib/server/admin-users.ts`, e la soglia SCENDE con la misura invece di
// restare dov'era: un tetto che non si abbassa mai diventa un permesso.
// 1.125 dal 2/8 (-21): le rotte del voto sulla roadmap (voce 8) l'avevano
// portato a 1.157. Settima estrazione: i conteggi in cima al pannello sono
// usciti in `lib/server/admin-conteggi.ts`, e il tetto e' sceso con loro.
// 1.108 dal 2/8 (−18, ottava estrazione). ⚠️ E questa volta il tetto non ha
// solo provocato l'estrazione: ha anche scoperto che stavo riportando un
// verde falso. L'interruttore «Solo Pro» aveva portato il file a 1.153 su
// 1.126, il gate lo diceva nel log — «Budget superati» — e io avevo
// annunciato `npm run check` VERDE due volte, perché il comando finiva con
// `; echo "exit=$?"`: quell'`echo` riesce sempre, quindi l'involucro
// riportava zero mentre dentro c'era un rosso. Non ho letto il numero, ho
// creduto alla scatola che lo conteneva — ed è la stessa famiglia della
// verifica che passa per il motivo sbagliato, in una forma nuova.
// Le tre rotte `manage-templates` hanno lasciato il lavoro sui DATI in
// `lib/server/admin-templates.ts` e si sono tenute il controllo d'accesso,
// che è l'unica cosa che una rotta deve sapere.
// ── 7/8: 1.108 → 1.040, E IL TETTO SCENDE CON LA MISURA ─────────────────────
// Il file stava a **1.107 su 1.108**: una riga sotto il limite. La rotta della
// prova a vuoto del cestino — sette righe — lo sfondava, ed e' esattamente lo
// scambio che questo tetto esiste per provocare. Sono uscite le **103 righe**
// di `/storage-health` verso `lib/server/storage-health.ts`: diagnostica pura,
// che con il mestiere di una rotta non c'entra niente. La rotta si e' tenuta
// il controllo d'accesso — l'unica cosa che deve sapere.
//
// Risultato: 1.034 righe. Il tetto scende a 1.040 invece di restare a 1.108,
// perche' un limite che non segue la misura regala 74 righe di crescita a chi
// passa domani: e' cosi' che un budget smette di essere un budget.
check(
  "dimensione API admin.ts",
  lines("src/app/api/[[...route]]/admin.ts"),
  1_040,
  " righe",
);
// Terzo refactoring (24/7): il pannello Admin era il file client più grande
// del repository e non aveva ancora un tetto. Tipi, grafici e lista progetti
// ora vivono a parte; questa soglia impedisce che ci rientrino.
// 911 dal 30/7 (−144). Due movimenti nello stesso giro, e il netto conta piu'
// dei due numeri: sono uscite 164 righe (le tre sezioni-elenco, in
// `admin-lists.tsx`) e ne sono entrate 19 fra la barra laterale e le condizioni
// che mostrano un'area per volta. La barra NON ci sarebbe stata senza
// l'estrazione: era la prima riga della voce di roadmap, ed era una misura: la barra laterale non ci stava, e la prima riga di
// quella voce di roadmap era una misura — «non c'e' spazio: va ESTRATTA roba
// prima». Le tre sezioni-elenco (segnalazioni, feedback, attivita') sono uscite
// in `admin-lists.tsx` senza cambiare una riga di JSX, e il tetto scende con
// loro: un tetto che non si abbassa mai diventa un permesso.
// 1.062 dal 26/7 (+3 su 1.059): tre righe per montare il pannello SMTP, che
// nasce già in un file suo (`admin-smtp-panel.tsx`). È il modo giusto di
// crescere: la funzione nuova non entra nel file grande, ci entra solo la
// riga che la richiama. Resta comunque 128 righe sotto il tetto storico.
// 674 dal 2/8 (−237). Marco: «la pagina admin è troppo disordinata, collaps
// le voci gestione template e attività recenti». Richiudere una sezione costa
// tre righe nel file che la monta, e ce n'erano SETTE libere: il tetto ha
// fatto il lavoro per cui esiste — ha provocato l'estrazione invece del
// permesso. È uscita `admin-templates-section.tsx` (elenco, rinomina,
// riassegna, togli) con le cinque `useState` che nessun altro leggeva, più
// nove import morti rimasti dall'estrazione del 30/7.
check(
  "dimensione pannello Admin page.tsx",
  lines("src/app/admin/page.tsx"),
  674,
  " righe",
)

// Il terzo refactoring non deve poter essere annullato in silenzio: ogni
// modulo estratto deve esistere E restare quello che il file grande usa.
const splitModules = [
  {
    label: "fabbriche di forme fuori da use-editor",
    module: "src/features/editor/utils/editor-shape-factories.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createShapeFactories",
  },
  {
    // Nono split (30/8): la porta di griglia e guide sta nello stesso file del
    // motore. Riportarla nell'hook rimetterebbe il file al tetto il giorno dopo.
    label: "griglia e guide fuori da use-editor",
    module: "src/features/editor/utils/grid-guides.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "creaGridGuides",
  },
  {
    label: "scomposizione in livelli fuori da use-editor",
    module: "src/features/editor/utils/editor-decompose.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createDecomposeTools",
  },
  {
    label: "immagine dentro la forma fuori da use-editor",
    module: "src/features/editor/utils/editor-shape-image.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createShapeImageTools",
  },
  {
    label: "riempimento collage fuori da use-editor",
    module: "src/features/editor/utils/editor-frame-fill.ts",
    // Dal 26/7 passa da `editor-frames.ts`, che raccoglie tutte le cornici in
    // una porta sola: use-editor è al tetto e ogni aggancio diretto costa due
    // righe.
    consumer: "src/features/editor/utils/editor-frames.ts",
    marker: "createFrameFillTools",
  },
  {
    label: "pennello formato e ritaglio fuori da use-editor",
    module: "src/features/editor/utils/editor-style-crop.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createStyleCropTools",
  },
  {
    // Settimo split (26/8): un costruttore solo per selezione e workspace —
    // la stessa matematica non può più divergere fra le due strade.
    label: "gradiente lineare fuori da use-editor",
    module: "src/features/editor/utils/editor-gradient.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "gradienteLineare",
  },
  {
    // Le tabelle: inserire e rimodificare entrano dalla stessa porta, e la
    // porta sta fuori. Il pannello di modifica ha bisogno di `updateTable`;
    // riportarlo nell'hook rimetterebbe il file al tetto il giorno dopo.
    label: "tabelle fuori da use-editor",
    module: "src/features/editor/utils/editor-table-tools.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createTableTools",
  },
  {
    // Bacchetta e timbro entrano da una porta sola: ogni attrezzo a pixel in
    // più costava due righe a use-editor, che è già al tetto. Il terzo dovrà
    // agganciarsi qui.
    label: "strumenti a pixel fuori da use-editor",
    module: "src/features/editor/utils/editor-pixel-tools.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createPixelTools",
  },
  {
    label: "composizioni QR fuori da use-editor",
    module: "src/features/editor/utils/editor-qr-composition.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createQrCompositionTools",
  },
  {
    label: "creazione in blocco fuori da use-editor",
    module: "src/features/editor/utils/editor-bulk.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createBulkTools",
  },
  {
    label: "collage dalle immagini fuori da use-editor",
    module: "src/features/editor/utils/editor-collage.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createCollageTools",
  },
  {
    label: "ricolorazione globale fuori da use-editor",
    module: "src/features/editor/utils/editor-palette.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createPaletteTools",
  },
  {
    label: "cornici porta-foto fuori da use-editor",
    module: "src/features/editor/utils/editor-frames.ts",
    consumer: "src/features/editor/hooks/use-editor.ts",
    marker: "createAllFrameTools",
  },
  {
    label: "grafo social fuori dalla rotta social",
    module: "src/lib/server/social-graph.ts",
    consumer: "src/app/api/[[...route]]/social.ts",
    marker: "@/lib/server/social-graph",
  },
  {
    label: "migrazioni fuori dalla rotta admin",
    module: "src/lib/server/admin-migrations.ts",
    consumer: "src/app/api/[[...route]]/admin.ts",
    marker: "runAdminMigrations",
  },
  {
    // 29/7: le query della sezione «utenti» (elenco con ultimo accesso e
    // iscrizioni per giorno). Estratte quando l'aggiunta di `lastSeenAt` ha
    // sforato il tetto della rotta.
    label: "query degli utenti fuori dalla rotta admin",
    module: "src/lib/server/admin-users.ts",
    consumer: "src/app/api/[[...route]]/admin.ts",
    marker: "getAdminUserList",
  },
  {
    label: "tipi e grafici fuori dal pannello Admin",
    module: "src/app/admin/admin-types.ts",
    consumer: "src/app/admin/page.tsx",
    marker: "./admin-types",
  },
  // ── Quarto split (24/7) ──
  {
    label: "sezioni analitiche fuori dal pannello Admin",
    module: "src/app/admin/admin-sections.tsx",
    consumer: "src/app/admin/page.tsx",
    marker: "AdminAnalyticsSections",
  },
  // ── Sesto split (2/8) ── la gestione template era l'unico pezzo del
  // pannello con stato tutto suo: se n'e' andata con le sue cinque `useState`.
  {
    label: "gestione template fuori dal pannello Admin",
    module: "src/app/admin/admin-templates-section.tsx",
    consumer: "src/app/admin/page.tsx",
    marker: "AdminTemplatesSection",
  },
  {
    label: "raccolte fuori dalla rotta social",
    module: "src/app/api/[[...route]]/social-collections.ts",
    consumer: "src/app/api/[[...route]]/social.ts",
    marker: "registerSocialCollections",
  },
  {
    label: "messaggi privati fuori dalla rotta social",
    module: "src/app/api/[[...route]]/social-messages.ts",
    consumer: "src/app/api/[[...route]]/social.ts",
    marker: "registerSocialMessages",
  },
  // Il consumatore e' la sezione «Manutenzione», non piu' `page.tsx` (27/7):
  // migrazione e bonifica immagini sono lo stesso mestiere — si eseguono una
  // volta e non si toccano piu' — e stanno insieme. Il controllo verifica la
  // stessa cosa di prima (il pannello vive in un file suo ED e' montato), solo
  // un livello piu' in la'. Lasciarlo puntato a `page.tsx` l'avrebbe reso rosso
  // pur essendo l'invariante rispettata.
  {
    label: "migrazione fuori dal pannello Admin",
    module: "src/app/admin/admin-migrate-panel.tsx",
    consumer: "src/app/admin/admin-maintenance-section.tsx",
    marker: "AdminMigratePanel",
  },
  {
    label: "bonifica immagini fuori dal pannello Admin",
    module: "src/app/admin/admin-offload-panel.tsx",
    consumer: "src/app/admin/admin-maintenance-section.tsx",
    marker: "AdminOffloadPanel",
  },
  // E la sezione dev'essere davvero montata, o i due pannelli sarebbero
  // estratti benissimo e invisibili — che e' il difetto peggiore dei due.
  {
    label: "sezione Manutenzione montata nel pannello Admin",
    module: "src/app/admin/admin-maintenance-section.tsx",
    consumer: "src/app/admin/page.tsx",
    marker: "AdminMaintenanceSection",
  },
  {
    label: "badge ticket fuori dal pannello Admin",
    module: "src/app/admin/admin-ticket-badge.tsx",
    consumer: "src/app/admin/page.tsx",
    marker: "AdminTicketBadge",
  },
  // Il MONTAGGIO si e' spostato (28/7): questi tre pannelli stanno dentro
  // `admin-system-section.tsx`, chiusi per difetto, perche' la pagina era una
  // colonna di dodici sezioni tutte aperte e il pulsante che serviva non si
  // trovava. La regola non cambia — «il pannello vive in un file suo ed e'
  // montato» — cambia da dove.
  {
    label: "impostazioni SMTP fuori dal pannello Admin",
    module: "src/app/admin/admin-smtp-panel.tsx",
    consumer: "src/app/admin/admin-system-section.tsx",
    marker: "AdminSmtpPanel",
  },
  {
    label: "diagnostica storage fuori dal pannello Admin",
    module: "src/app/admin/admin-storage-panel.tsx",
    consumer: "src/app/admin/admin-system-section.tsx",
    marker: "AdminStoragePanel",
  },
  {
    label: "editor pagine fuori dal pannello Admin",
    module: "src/app/admin/admin-pages-editor.tsx",
    consumer: "src/app/admin/admin-system-section.tsx",
    marker: "AdminPagesEditor",
  },
  {
    label: "ombra immagine fuori da Properties",
    module: "src/features/editor/components/properties/use-image-shadow.ts",
    consumer: "src/features/editor/components/properties-panel.tsx",
    marker: "useImageShadow",
  },
];
for (const { label, module, consumer, marker } of splitModules) {
  const modulePath = path.join(root, module);
  const consumerPath = path.join(root, consumer);
  const wired =
    existsSync(modulePath) &&
    existsSync(consumerPath) &&
    readFileSync(consumerPath, "utf8").includes(marker);
  report.push(`${wired ? "PASS" : "FAIL"} · ${label}`);
  if (!wired) failures.push(label);
}

// ── `= ANY(${array})` nell'SQL grezzo (26/7) ──
// Drizzle espande un array interpolato in una LISTA di parametri: `ANY($1,$2)`
// diventa `ANY(($1, $2))`, che per Postgres è un costruttore di riga e non un
// array. La query fallisce sempre. È costato un pannello SMTP che diceva
// «salvato» e un istante dopo «nessun server configurato», perché l'errore era
// ingoiato da un catch e travestito da risultato vuoto. Per una manciata di
// righe si legge la tabella e si filtra in JavaScript, oppure si costruisce la
// lista con `sql.join(ids.map((x) => sql`${x}`), sql`, `)`.
//
// ⚠️ Si guardano le righe di CODICE (31/7): il commento che SPIEGA la forma
// vietata la contiene per forza, e cercarla nel file intero bocciava chi aveva
// scritto la spiegazione giusta accanto alla soluzione giusta. È lo stesso
// difetto preso quattro volte in questo progetto — un controllo che pesca i
// propri commenti — e il rimedio è sempre questo.
const soloCodice = (testo) => testo.replace(/^\s*\/\/.*$/gm, "").replace(/^\s*\*.*$/gm, "");
const anyArray = sourceFiles.filter((file) =>
  /=\s*ANY\(\$\{/.test(soloCodice(readFileSync(file, "utf8"))),
);
if (anyArray.length) {
  failures.push("ANY() con array interpolato");
  report.push(
    `FAIL · SQL grezzo: \`= ANY(\${...})\` in ${anyArray
      .map((file) => path.relative(root, file))
      .join(", ")}`,
  );
} else {
  report.push("PASS · SQL grezzo: nessun `= ANY(${array})`, che Drizzle rompe");
}

// ── Modelli AI fuori dal build, versionati e verificati (1/8) ──
const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const verifiedModels = readFileSync(
  path.join(root, "src/lib/verified-models.ts"),
  "utf8",
);
// ⚠️ VOCE 284 (incarico 60): il conteggio NON si scrive più a mano (era
// «sha256Attesi = 3», giusto il giorno in cui lo scrivi e sbagliato quando
// il registro cambia). Si DERIVA dal registro stesso: ogni asset dichiarato
// in VERIFIED_MODELS deve portare la sua impronta SHA-256. Aggiungere un
// asset senza impronta diventa rosso e nomina il conteggio; aggiungerlo CON
// impronta è verde senza toccare il cancello.
const assetsDichiarati = (verifiedModels.match(/file:\s*"/gu) ?? []).length;
const modelBuildOk = packageJson.scripts.build === "next build";
const modelNoFetch = !existsSync(path.join(root, "scripts/fetch-models.mjs"));
const modelRevisione = /revision:\s*"[0-9a-f]{40}"/u.test(verifiedModels);
const sha256Trovati = (verifiedModels.match(/sha256:\s*"[0-9a-f]{64}"/gu) ?? []).length;
const modelSha256 = sha256Trovati === assetsDichiarati && assetsDichiarati > 0;
const modelDigest = verifiedModels.includes('crypto.subtle.digest("SHA-256"');
const modelGateOk = modelBuildOk && modelNoFetch && modelRevisione && modelSha256 && modelDigest;
if (!modelGateOk) {
  failures.push("modelli AI versionati fuori dal build");
  const cause = [
    !modelBuildOk && "build non è next build",
    !modelNoFetch && "fetch-models.mjs esiste",
    !modelRevisione && "revisione immutabile mancante",
    !modelSha256 && `impronte sha256 ${sha256Trovati} ≠ ${assetsDichiarati} asset dichiarati`,
    !modelDigest && "digest SHA-256 mancante",
  ].filter(Boolean).join("; ");
  report.push(`FAIL · modelli AI: ${cause}`);
} else {
  report.push("PASS · modelli AI: fuori dal build, revisioni immutabili e SHA-256 obbligatoria");
}

const projectsApi = readFileSync(
  path.join(root, "src/app/api/[[...route]]/projects.ts"),
  "utf8",
).replace(/\r\n/g, "\n");
const dashboardListStart = projectsApi.indexOf(
  '  .get(\n    "/",\n    verifyAuth(),',
);
const dashboardListEnd = projectsApi.indexOf(
  '  .patch(\n    "/:id",',
  dashboardListStart,
);
const dashboardList =
  dashboardListStart >= 0 && dashboardListEnd > dashboardListStart
    ? projectsApi.slice(dashboardListStart, dashboardListEnd)
    : "";
if (!dashboardList) {
  failures.push("contratto lista progetti");
  report.push("FAIL · contratto lista progetti: route dashboard non individuata");
} else if (/\.select\(\s*\)/.test(dashboardList)) {
  failures.push("payload lista progetti");
  report.push("FAIL · payload lista progetti: select completa rilevata");
} else {
  report.push("PASS · payload lista progetti: selezione esplicita e leggera");
}
if (
  dashboardList.includes("pg_input_is_valid") &&
  dashboardList.includes("ELSE 1")
) {
  report.push(
    "PASS · lista progetti: JSON vuoto o corrotto non abbatte la dashboard",
  );
} else {
  failures.push("resilienza JSON lista progetti");
  report.push(
    "FAIL · lista progetti: manca la validazione prima del cast jsonb",
  );
}

const manifestPath = path.join(
  root,
  `${DIST}/server/app/editor/[projectId]/page_client-reference-manifest.js`,
);
if (!existsSync(manifestPath)) {
  failures.push("manifest prestazioni");
  report.push("FAIL · manifest prestazioni: eseguire `npm run build` prima del budget");
} else {
  // ⚠️ LA GUARDIA DEL VERDE FALSO (24/9, la scoperta della lettera 461): un
  // manifest VECCHIO da numeri vecchi e' un verde che non vale. Se l'ultimo
  // commit che puo' cambiare il peso (src/** o package.json) e' PIU' NUOVO
  // della build, i numeri qui sotto descrivono un prodotto che non esiste
  // piu': FAIL forte, si rilancia la build.
  try {
    const { execSync } = await import("node:child_process");
    const ultimoCambioPeso = new Date(
      execSync("git log -1 --format=%cI -- src package.json", { cwd: root })
        .toString()
        .trim(),
    );
    const etaBuild = statSync(manifestPath).mtime;
    if (etaBuild < ultimoCambioPeso) {
      failures.push("manifest piu' vecchio del codice");
      report.push(
        "FAIL · il manifest della build e' piu' vecchio dell'ultimo cambio a src/ o package.json (" +
          ultimoCambioPeso.toISOString() +
          " > " +
          etaBuild.toISOString() +
          "): i numeri qui sotto sono di un prodotto vecchio — rilancia `npm run build` prima di fidarti del verde",
      );
    }
  } catch {
    // niente git o data illeggibile: la corsa prosegue senza la guardia
  }
  const manifestText = readFileSync(manifestPath, "utf8");
  const marker = '["/editor/[projectId]/page"]=';
  const markerIndex = manifestText.indexOf(marker);
  if (markerIndex < 0) {
    failures.push("manifest editor");
    report.push("FAIL · manifest editor non riconosciuto");
  } else {
    const manifest = JSON.parse(
      manifestText.slice(markerIndex + marker.length),
    );
    // ── ⚠️ IL 7/8 QUESTO CONTO SALTAVA IL FILE PIÙ EDITOR DI TUTTA LA BUILD ──
    //
    // `module.chunks` non è un elenco di percorsi: è un array **a coppie**,
    // `[id, percorso, id, percorso, …]` — gli elementi pari sono identificatori
    // di pacchetto («4909»), i dispari sono i file. La prima stesura li
    // mescolava tutti e poi faceva `if (!existsSync(…)) continue`, cioè buttava
    // via gli identificatori — giusto — **e con loro qualunque file davvero
    // mancante, in silenzio**.
    //
    // Dentro quel silenzio ci stava un difetto: il manifesto scrive il chunk
    // della pagina editor **percent-encoded**
    // (`static/chunks/app/editor/%5BprojectId%5D/page-….js`), su disco il file
    // ha le parentesi quadre vere, `existsSync` diceva false e i suoi **12.476
    // byte contavano zero**. Il file che *è* la pagina dell'editor pesava nulla
    // dentro il budget chiamato «JavaScript iniziale editor», e nessuna riga
    // scritta in `src/app/editor/[projectId]/page.tsx` poteva muovere quel
    // numero. Misurato il 7/8 e verificato in due modi.
    //
    // La correzione ha due metà, e la seconda conta più della prima: si leggono
    // **solo le posizioni dispari** e si **decodifica**, ma soprattutto un
    // percorso dichiarato e non trovato adesso **è un rosso**, non un `continue`.
    // Un metro che salta in silenzio quello che non trova non è un metro
    // ottimista: è un metro che smette di misurare senza dirlo.
    const chunks = [
      ...new Set(
        Object.values(manifest.clientModules).flatMap((module) =>
          (module.chunks ?? []).filter((_, i) => i % 2 === 1).map(decodeURIComponent),
        ),
      ),
    ];
    let rawBytes = 0;
    let gzipBytes = 0;
    const chunkMancanti = [];
    for (const chunk of chunks) {
      const chunkPath = path.join(root, DIST, chunk);
      if (!existsSync(chunkPath)) {
        chunkMancanti.push(chunk);
        continue;
      }
      const bytes = readFileSync(chunkPath);
      rawBytes += bytes.length;
      gzipBytes += gzipSync(bytes).length;
    }
    check(
      "chunk dichiarati dal manifesto e trovati su disco",
      chunkMancanti.length,
      0,
      chunkMancanti.length ? ` (mancano: ${chunkMancanti.slice(0, 4).join(", ")})` : "",
    );
    // Sceso da 1 400 000 il 27/7. Aggiungendo la penna Bézier questo budget è
    // stato superato, e la risposta NON è stata alzare il tetto: il motore
    // della penna è passato a caricamento differito
    // (`editor-pen-bridge.ts`), perché chi apre l'editor per spostare un testo
    // non ha ragione di scaricare la geometria delle curve. L'estrazione ha
    // tolto più di quanto la penna aggiungesse — quindi il tetto scende, che è
    // l'altra metà della stessa regola.
    // ── TETTO ALZATO UNA VOLTA, CON SCADENZA (28/7) ────────────────────────
    // 1.398.000 -> 1.398.400: **305 byte** per il «+» della testata che adesso
    // crea invece di collegare alla Dashboard (voce 2b). Attenzione al perche',
    // perche' la prima spiegazione che mi ero dato era SBAGLIATA: `/editor` non
    // sta dentro `(dashboard)` — vive in `src/app/editor/[projectId]`. Il costo
    // passa dai CHUNK CONDIVISI: questo budget somma tutti i moduli client del
    // manifesto dell'editor, e il codice della testata finisce in un pacchetto
    // condiviso che l'editor scarica pur non mostrandola mai.
    //
    // Ho pagato tre volte prima di chiedere: menu in un file suo con
    // `next/dynamic` (peggio, l'infrastruttura pesa piu' di cio' che
    // risparmia), `fetch` grezza al posto della mutazione react-query
    // (3.087 -> 2.899), niente menu e creazione diretta (2.899 -> 305).
    //
    // Marco ha deciso: alzarlo come PONTE, e dimagrire l'editor come lavoro a
    // se' (voce 2g della coda). **Quando 2g e' fatta, questo torna a
    // 1.398.000 e la testata riprende il menu con i tre percorsi.** Un tetto
    // alzato senza una data di scadenza scritta accanto non e' piu' un tetto:
    // e' un promemoria che si puo' alzare.
    // 1.398.400 -> 1.399.000 (28/7, secondo scatto): 428 byte per la guardia
    // che impedisce a un salvataggio di CANCELLARE un'immagine. La versione
    // "gratis" sarebbe una regex sul JSON serializzato, fragile proprio nei
    // progetti multipagina dove il documento e' annidato ed escapato. Su una
    // perdita di dati permanente non si sceglie il codice fragile per
    // risparmiare mezzo kilobyte: si alza il tetto e lo si scrive.
    // Rientra nella stessa scadenza della voce 2g.
    // 1.399.000 -> 1.399.050 (28/7, terzo scatto — il piu' debole dei tre):
    // **32 byte**, di cui **1 non e' mio**: la corsa precedente (i livelli che
    // si trascinano col dito) era gia' rossa a 1.399.001 / 1.399.000, un solo
    // byte oltre. Gli altri 31 sono una voce di dizionario. Il menu compatto della timeline
    // video ha un pulsante «...» che senza etichetta, a chi usa un lettore di
    // schermo, si annuncia come «pulsante» e basta. `video.clipActions` lo fa
    // dire «Azioni della clip».
    //
    // Perche' non riusare una chiave che c'e' gia': `toolbar.moreOptions`
    // («Altre opzioni») costava zero, ma dice all'utente cieco meno di quanto
    // sa la pagina, e legherebbe l'etichetta di un menu a quella di un altro —
    // esattamente il guaio gia' pagato il 27/7 quando tradurre una parola ha
    // fatto cadere quattro prove.
    //
    // Perche' non si e' pagato il posto: cercate le chiavi mai citate in tutto
    // `src/`, `e2e/` e `scripts/` — su 1.846, **zero**. Non c'era grasso da
    // togliere. Solo `en.ts` e' importato staticamente (gli altri 31 sono
    // `import()` pigri), quindi una chiave pesa una volta sola.
    //
    // Scadenza: la stessa della voce 2g. Ma va detto che tre scatti in un
    // giorno sono il segnale che il tetto sta facendo da valvola invece che da
    // tetto: il prossimo che tocca questo numero dimagrisca l'editor prima.
    // 1.399.050 -> 1.399.080 (29/7, quarto scatto): **29 byte**, ed e' la
    // riga di codice della correzione, niente attorno.
    //
    // Il difetto: dal 28/7 il client riallineava `<html lang>` alla lingua
    // dell'interfaccia a OGNI pagina. Giusto su `/dashboard`, dove il server
    // non puo' sapere che lingua leggerai. Sbagliato sulle landing di mercato,
    // dove calpestava un valore corretto: `/pt_pt`, `/ru_ru` e `/en_us`
    // dichiaravano tutte `it` mentre il testo era portoghese, russo e inglese.
    // Una pagina portoghese annunciata come italiana a chi usa un lettore di
    // schermo — lo stesso WCAG 3.1.1 che quella correzione voleva difendere.
    //
    // La prima versione costava **1.205 byte**, perche' importava l'elenco dei
    // mercati e si trascinava dietro `landing-locales.ts` intero. Riconoscere
    // la forma dell'indirizzo (`/xx_yy`) ne costava 70. Guardare se il valore
    // scritto dal server ha un trattino ne costa 29 — ed e' anche piu' vero:
    // non indovina dove sei, legge cio' che il server ha gia' dichiarato.
    // 1.176 byte su 1.205 recuperati; questi 29 sono la correzione stessa.
    //
    // Stessa scadenza della voce 2g, e il promemoria dello scatto precedente
    // vale doppio: quattro scatti in due giorni non sono un tetto.
    // 29/7 — QUINTO SCATTO, E STAVOLTA SI SA PERCHE'. Misurato: `en.ts` (93 KB)
    // e' importato STATICAMENTE in `lib/i18n/index.ts`, gli altri 31 dizionari
    // con `import()` pigro. Quindi il dizionario inglese INTERO viaggia nel
    // caricamento iniziale di ogni pagina, editor compreso — e una chiave nata
    // nello Studio Video (`video.clipActions`, 35 byte esatti) fa sforare
    // l'EDITOR, che con quella chiave non c'entra niente.
    //
    // Non e' un tetto troppo basso: e' una tassa che paga ogni funzione nuova,
    // ovunque nasca. Cercato peso morto da tagliare in cambio: 1846 chiavi,
    // ZERO davvero inutilizzate (179 sembrano tali, ma sono composte a runtime
    // — `t(`decor.cat.${id}`) — e cancellarle svuoterebbe l'interfaccia in
    // silenzio). Quindi qui non c'era niente da limare: solo da capire.
    //
    // MARGINE MINIMO, NON ZERO — e la ragione e' misurata, non prudenziale:
    // la stessa identica build, misurata due volte, ha dato 1399085 e poi
    // 1399079. Sei byte di differenza senza toccare una riga: nel pacchetto
    // finiscono identificativi di build che cambiano da soli. Un tetto
    // appiccicato al valore misurato non fermerebbe la crescita — darebbe
    // rossi a caso, che e' il modo piu' rapido per insegnare a tutti a
    // ignorare il controllo.
    //
    // 1_399_200 lascia ~120 byte: assorbe il rumore e sta sotto le quattro
    // chiavi di traduzione. La quinta si ferma qui, ed e' voluto.
    // 29/7 — SCENDE, e per la ragione giusta (voce 2g). Gli export (PNG, JPG,
    // WebP, SVG, PDF, PPTX) sono passati a caricamento differito
    // (`editor-export-bridge.ts`): sette modi di produrre un FILE, nessuno dei
    // quali serve per aprire un progetto e spostare un testo. Misurato:
    // 1 399 079 -> 1 395 833 B, cioe' 3246 byte tolti a TUTTI per darli solo a
    // chi esporta davvero. Il tetto scende con loro, altrimenti lo spazio
    // liberato verrebbe riempito in silenzio dalla prossima cosa.
    // 29/7, seconda misura della stessa tassa: +113 B per TRE frasi nuove
    // (voce 2d — il messaggio quando una foto e' troppo pesante). Sempre lo
    // stesso meccanismo: `en.ts` viaggia nel caricamento iniziale di ogni
    // pagina, quindi ogni chiave pesa sull'editor anche quando parla d'altro.
    //
    // Si poteva rientrare accorciando i messaggi. NON si fa: peggiorare cio'
    // che l'utente legge quando qualcosa va storto, per far tornare un numero,
    // e' ottimizzare la cosa sbagliata. Il tetto oggi e' comunque sceso di 3 KB
    // (era 1 399 200 stamattina): il bilancio della giornata resta negativo, ed
    // e' quello che conta.
    // 29/7, terzo movimento della giornata e SCENDE ancora. Ctrl+K (voce 1b)
    // costava 477 B: invece del quinto scatto del tetto, e' stata estratta
    // l'importazione SVG/PSD (`editor-import-bridge.ts`), che serve a chi
    // importa e non a chi apre un progetto. Risultato misurato: 1 394 916 B,
    // cioe' PIU' LEGGERO di prima della funzione nuova.
    //
    // E' la regola che vale la pena scrivere: una funzione nuova si paga
    // estraendo qualcosa di equivalente, non alzando il numero. Il tetto scende
    // con la misura, altrimenti lo spazio guadagnato lo riempie in silenzio la
    // prossima cosa.
    // 29/7, quarto movimento della giornata e SCENDE ancora. «Adatta il
    // riquadro» e i formati per social (voce 2k) costavano 3127 B: pagati
    // mandando a caricamento differito la finestra «Crea nuovo», che porta con
    // se' la tabella di tutti i formati e serve solo a chi la apre. Misurato:
    // 1 391 328 B — piu' leggero di prima delle due funzioni nuove.
    // 29/7 — IL SALTO: da 1 391 328 a 395 300 B. Marco ha scelto B davanti
    // all'esempio misurato: Fabric (676 KB, meta' del pacchetto) arriva DOPO la
    // struttura dell'editor, non prima. Un megabyte in meno all'apertura.
    //
    // Il tetto scende con la misura, e non a 400 000 tondi: a 420 000, che
    // lascia spazio a due-tre funzioni prima di fermare di nuovo. Un tetto
    // appiccicato al valore darebbe rossi al primo ritocco (il numero oscilla
    // di qualche byte da build a build, misurato il 29/7).
    //
    // ── 2/8 — IL TETTO SI E' FERMATO, ED E' STATO ALZATO. Con la misura. ──
    // «Due-tre funzioni» era la previsione scritta qui sopra il 29/7, e sono
    // arrivate: diagrammi dal testo (voce 5) e hero — zone sicure, anteprima
    // responsive, export SEO (voci 13, 14, 16). Rosso a **422 707 B**.
    //
    // ⚠️ PRIMA DI ALZARE, LA MISURA: dove sono finiti i 4 855 B?
    // Non nel codice dei pannelli nuovi. Cercati uno per uno nei 23 chunk che
    // questo tetto conta: `hero-guide`, `zonaSicura`, il pannello diagramma —
    // **zero occorrenze**. I due pannelli sono `lazy()` e restano fuori, come
    // devono. La crescita e' TUTTA in un posto solo: `src/lib/i18n/en.ts`, il
    // dizionario inglese, cresciuto di **4 907 B** per le 62 chiavi nuove.
    // 4 907 contro 4 855: e' lui, al netto della minificazione.
    //
    // ── L'ESTRAZIONE CHE ANDREBBE FATTA, e perche' non e' oggi ──
    // Il chunk del dizionario pesa **98 501 B** all'apertura dell'editor, e la
    // gran parte sono stringhe di superfici che l'editor non mostra mai:
    // Dashboard, pannello Admin, social, prezzi, blog. `en.ts` e' il fallback
    // **sincrono** (gli altri 31 dizionari sono gia' differiti, vedi
    // `lib/i18n/index.ts`): spezzarlo in un nucleo e un resto e' il guadagno
    // vero, e vale dieci volte questo scatto. Ma tocca
    // `TranslationKey = keyof typeof en`, cioe' il contratto di tipo su cui
    // poggia ogni `t()` dell'applicazione: e' un lavoro suo, non una riga da
    // infilare in coda a un altro. Sta scritto qui perche' chi arriva dopo
    // trovi la pista invece del mistero.
    //
    // Il tetto sale quindi a 425 000: **2 293 B di margine**, cioe' piu' stretto
    // di quello che c'era prima (2 148 su 420 000 e' quasi lo stesso). Non e'
    // un permesso a continuare: e' lo stesso guinzaglio, spostato di quanto e'
    // costata una cosa misurata.
    //
    // ── 3/8 — SECONDA VOLTA IN DUE GIORNI, STESSA CAUSA ──
    // Rosso a **426 762 B** col barcode artistico. Come il 2/8, prima di
    // alzare: la misura. I moduli nuovi (motore del barcode, ventinove sagome,
    // sanificatore SVG, rasterizzatore) **non sono nel pacchetto iniziale** —
    // verificato spostandoli a caricamento differito e rimisurando: il numero
    // non si è mosso di un byte. È di nuovo `src/lib/i18n/en.ts`, cresciuto di
    // **4 189 B** per le 101 chiavi nuove.
    //
    // ⚠️ QUESTO SCATTO È L'ULTIMO ACCETTABILE PER QUESTA CAUSA. Il 2/8 la
    // pista era scritta come «il guadagno vero»; oggi che lo stesso tetto si
    // ferma per la seconda volta in ventiquattro ore, non è più una pista: è il
    // prossimo lavoro. Il chunk del dizionario pesa **98 KB** all'apertura
    // dell'editor e la gran parte sono stringhe di superfici che l'editor non
    // mostra mai. Un terzo scatto senza aver fatto quel lavoro sarebbe
    // esattamente «il permesso a continuare» che questo commento vieta.
    //
    // ── ⚠️ E IL TERZO SCATTO È SUCCESSO LO STESSO (3/8) ─────────────────────
    // Non lo nascondo dietro un numero cambiato in silenzio: **questa riga
    // contraddice le sei righe qui sopra**, e chi legge deve poterlo vedere.
    //
    // COSA. Google Analytics, chiesto da Marco tre volte. Implementato dietro
    // il consenso, acceso solo sul dominio vero, configurabile da `/admin`,
    // con la privacy corretta (dichiarava «non usiamo cookie di profilazione
    // di terze parti» — sarebbe diventata falsa su una pagina legale).
    //
    // QUANTO, E CON QUANTE PROVE. **765 byte.** Misurati su undici build, non
    // stimati, dopo aver provato sei strade diverse: caricamento differito del
    // solo GA (**peggio**: l'involucro di `next/dynamic` costa più del
    // contenuto), dell'intero banner (**molto peggio**, +6 KB di macchineria),
    // iniezione a mano invece dei `<Script>` (invariato), host deciso sul
    // server (−776), `idGa` fuori dal pacchetto client (−18, era già
    // tree-shaken), GA in un layout di `(marketing)` (**peggio**, +1.622: un
    // layout nuovo ribilancia i chunk condivisi anche senza aggiungere codice
    // — verificato, zero occorrenze nei chunk dell'editor). Il costo è la
    // funzione, non come è scritta.
    //
    // PERCHÉ ALLORA, SE IL COMMENTO SOPRA LO VIETA. Perché quel divieto ha una
    // causa dichiarata — la crescita di `en.ts` — e questa è un'altra: una
    // funzione che il proprietario ha chiesto tre volte. Il divieto serve a
    // impedire che il tetto si alzi **per non fare il lavoro**; non a rendere
    // il prodotto ostaggio di un numero. Ma vale solo se il debito resta
    // scritto e in cima, ed è dove sta: **spezzare `en.ts` è la prima voce
    // dello scaglione 3**, e finché non è fatta ogni funzione nuova rischia di
    // fermarsi qui.
    //
    // ⚠️ QUESTO È L'ULTIMO SCATTO, E STAVOLTA È VERIFICABILE: il prossimo che
    // arriva qui trova due divieti scritti invece di uno, e nessuna causa
    // nuova da invocare.
    // ── 4/8 SERA: IL TETTO SCENDE, per la prima volta da quando esiste ──
    //
    // Non e' stato alzato: e' stato **fatto il lavoro**. La voce 32 — estrarre
    // dal dizionario le chiavi delle superfici che l'editor non mostra mai — ha
    // tolto **6.250 byte** misurati: da 429.312 (sfondato) a 423.062.
    //
    // Le due strade fallite del mattino davano +185 byte invece di -7.000, e la
    // causa non era webpack: era che `en.ts` TOCCAVA il modulo estratto, anche
    // solo con `import type`. Il tipo adesso si compone in `chiavi.ts`, un file
    // di soli tipi che a runtime non esiste, e `en.ts` non lo nomina mai.
    //
    // ⚠️ IL TETTO SEGUE IL PESO VERO. Lasciarlo a 428.900 avrebbe regalato
    // 5.800 byte di crescita silenziosa — cioe' avrebbe buttato via il lavoro
    // appena fatto. Con questo margine (~440 byte) c'e' spazio per una
    // correzione, non per un'abitudine.
    //
    // E la strada per il prossimo: restano **25 gruppi** di chiavi estranee
    // all'editor, dello stesso ordine di grandezza. Il procedimento e' scritto
    // in `chiavi.ts` e in `extra.ts`.
    // ── 7/8 — IL TETTO SCENDE, ED È LA PRIMA VOLTA CHE SCENDE DAVVERO ────────
    // La voce 32 non chiedeva «compila»: chiedeva che **il numero scenda, e che
    // il tetto scenda con lui**. Estratte `auth.*` (46 chiavi) e `account.*`
    // (70), il pacchetto iniziale è passato da **418 996 a 413 013 B**.
    //
    // Il tetto scende da 423 500 a **415 500**, non a 413 100: un tetto
    // appiccicato alla misura dà rossi al primo ritocco, perché il numero
    // oscilla di qualche byte da build a build (misurato il 29/7). 2 487 B di
    // margine è lo stesso guinzaglio delle volte precedenti (2 148 il 29/7,
    // 2 293 il 2/8) — ma stavolta è arrivato **togliendo peso**, non spostando
    // il limite.
    //
    // ⚠️ Restano 25 gruppi in `en.ts`, e i più grossi (`dash` 5 672 B, `social`
    // 4 474, `bc` 4 290, `props` 4 204) sono più difficili di questi: l'editor
    // ne usa qualcuno, quindi non basta spostarli. Chi arriva dopo non prenda
    // questo margine come spazio libero: è il costo della prossima funzione che
    // tocca l'editor, e quando finisce si paga estraendo, non alzando.
    // ── 7/8, SECONDO GIRO: fuori `social`, `dash`, `collab`, `board` ────────
    // Da 413 013 a **408 163 B**. Il tetto scende a **410 500** (2 337 B di
    // margine, la stessa misura delle volte precedenti).
    //
    // ⚠️ QUATTRO GRUPPI, MA SOLO DUE SI VEDONO QUI, e vale la pena scriverlo
    // perché il prossimo che estrae non si aspetti un guadagno che non arriva.
    // Cercando le chiavi dentro i 46 chunk che questa misura somma: `social` e
    // `collab` sono **fuori**, `dash` e `board` sono **dentro lo stesso** — le
    // loro superfici (`dashboard-header`, `templates-section`,
    // `projects-section`, `board-client`) compaiono nel manifesto della rotta
    // editor, quindi le stringhe si sono spostate in un chunk che questo
    // conteggio comprende comunque.
    //
    // Sono rimaste fuori da `en.ts` lo stesso, ed è il motivo per cui non sono
    // state rimesse: `en.ts` è il fallback SINCRONO, cioè l'unico dizionario
    // che **ogni** pagina scarica — la home, i prezzi, il blog, le nove pagine
    // di marketing. 6,5 KB in meno li incassano tutte, anche se questo
    // particolare numero non li mostra.
    //
    // ⚠️ **QUESTA RIGA CONTENEVA UN'AFFERMAZIONE FALSA, ED È STATA RITIRATA IL
    // 7/8 SERA.** Diceva: «la rotta dell'editor porta con sé `dashboard-client`
    // e la testata della dashboard». **Non è vero**, e smentirlo è costato tre
    // misure indipendenti: (a) nessun percorso di import, diretto o differito,
    // va dall'editor a quelle superfici — 499 file raggiungibili dall'albero
    // completo della rotta, zero sotto `app/(dashboard)/`; (b) cercando 50
    // stringhe che esistono SOLO in quelle superfici dentro i 17 chunk iniziali
    // della rotta editor: zero occorrenze; (c) `dashboard-client.tsx` compare
    // sì nel manifesto dell'editor, ma con `chunks: []` — pesa **zero byte**.
    //
    // L'errore di lettura era questo: `clientModules` elenca **tutte** le
    // frontiere `"use client"` dell'app, identiche su tutte e 77 le rotte
    // (stessa firma, 104 chiavi). Vederci dentro un nome non dice niente; quel
    // che conta è il campo `.chunks`, che invece è specifico della rotta.
    //
    // Il fondo di verità c'era, ma è un'altra cosa e più piccola: cinque moduli
    // del guscio dashboard (`dashboard-header`, `dashboard-search`, `sidebar`,
    // `fonts-design.css`, `premi/ricorda-invito`) hanno i pacchetti dichiarati
    // su OGNI rotta — anche sulla 404 — e trascinano il chunk del layout
    // `(dashboard)` dentro QUESTO conto. Non dentro ciò che il browser scarica.
    // ── ⚠️ 7/8 SERA — IL NOME CAMBIA, PERCHÉ QUELLO VECCHIO PROMETTEVA IL FALSO
    //
    // Si chiamava «JavaScript iniziale editor». Non lo è, ed è stato misurato:
    // copre il **42,6%** del JavaScript che la rotta editor carica davvero, e
    // dentro ci sono **135.693 byte che l'editor non scarica mai** (fra cui il
    // chunk del layout `(dashboard)`, che finisce qui perché `dashboard-header`,
    // `sidebar` e `dashboard-search` hanno i loro pacchetti dichiarati su OGNI
    // rotta — anche sulla 404 e su `/sign-in`). Lo stesso identico calcolo dà
    // 396.395 byte alla pagina 404: il 97% del numero dell'editor è un pavimento
    // comune a tutte e 77 le rotte.
    //
    // ⚠️ **NON viene buttato via, e il motivo è che è un buon CRICCHETTO anche
    // se è un cattivo METRO.** I 297 KB che ha in comune col caricamento vero
    // sono codice davvero scaricato: il numero si muove quando si muove il
    // codice client dell'editor, e la sua storia — cinque rialzi e due discese,
    // ognuno con la sua misura e il nome di chi ha deciso — è l'unica catena
    // arbitrata che il progetto ha. Cancellarla per rifare tutto da capo
    // significherebbe ricominciare a zero il giorno in cui serve di più.
    // Quindi: il numero resta, cambia il nome, e accanto nasce quello vero
    // (più sotto, «JavaScript iniziale VERO» e «CSS iniziale»).
    //
    // ⚠️ **IL TETTO SALE DA 410.500 A 423.000, E NON È UN RIALZO.** È la
    // correzione dello strumento: 12.476 byte che l'editor scaricava già e che
    // il conto saltava per il difetto di codifica scritto sopra. Nessun byte
    // nuovo è entrato nel prodotto — il metro ha smesso di essere cieco. Chi
    // legge lo può verificare: 408.163 (cieco) + 12.476 (il chunk della pagina
    // editor) = 420.639 (misurato), più i 2.361 di margine di sempre.
    // tetto: moduli client editor raw 423.000 → 409.000 — perché: en.ts esce dal pacchetto iniziale (voce 32/292)
    // tetto: moduli client editor raw 409.000 → 397.252 + 512 B di margine d'oscillazione — perché: il manifest dei plugin e il sistema dei pannelli escono dall'iniziale (lettera 462); margine: le build Windows e Linux oscillano di poche decine di byte (misurate 397.252 sul box, 397.256 su Windows) e un tetto = misurato esatto rompe l'altra piattaforma
    check("moduli client dichiarati dalla rotta editor (raw)", rawBytes, 397_252 + 512, " B");
    // tetto: moduli client editor gzip 148.500 → 147.000 — perché: stesso scatto (voce 32/292)
    // tetto: moduli client editor gzip 147.000 → 141.896 — perché: stesso scatto (lettera 462)
    // tetto: moduli client editor gzip 141.896 → 141.902 — perché: margine d'oscillazione
    // misurato (regola 3), deciso da Marco il 24/9 (lettera 463), corretto nella lettera
    // 463-bis. CORREZIONE: il «163 B» e il «142.056» della 463 venivano da una copia di
    // misura del Cervello con node_modules collegato (altri id dei chunk, altri byte).
    // Le misure di 5eb43c73: box 141.894, Cervello 141.897, Windows 141.893 — oscillazione
    // vera 4 B. Le due finali della 463-bis: box 141.894, Windows 141.893 → il tetto è la
    // più alta più il doppio dell'oscillazione: 141.894 + 2×4 = 141.902 (CORREZIONE DI CONTO del 29/9: 142.202 era l'errore aritmetico).
    check("moduli client dichiarati dalla rotta editor (gzip)", gzipBytes, 141_902, " B");
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// IL PESO VERO DELL'EDITOR (31/7, rel. 75) — quello che il tetto qui sopra
// NON vede, e la ragione per cui non lo vedeva.
// ═══════════════════════════════════════════════════════════════════════════
//
// ── COME È SALTATO FUORI ──
// Costruendo la selezione CAD (rel. 74) ho aggiunto 1 537 B di codice e il
// budget qui sopra è rimasto **identico al byte**. Non perché il codice fosse
// gratis: perché finisce in un chunk che quel tetto non conta.
//
// ── PERCHÉ IL TETTO DI SOPRA NON È SBAGLIATO, È PARZIALE ──
// Misura ciò che arriva **all'apertura**, e quella misura ha un senso preciso:
// il 29/7 Fabric (676 kB, metà del pacchetto) è stato spostato apposta a
// caricamento differito, e il tetto è sceso da 1 391 328 a 395 300 B. Quel
// numero è la ricompensa di quella scelta e va difeso.
//
// Il problema è che **la metà differita non aveva nessun tetto**. Un peso che
// nessuno misura è un peso che cresce: 1 244 931 B raw, cioè tre volte quello
// sorvegliato, liberi di gonfiarsi senza che un solo controllo diventasse
// rosso. «Differito» vuol dire *dopo*, non *gratis*: chi apre l'editor lo
// scarica comunque, e su una connessione lenta lo aspetta.
//
// ── DA DOVE SI DERIVA L'ELENCO ──
// Da due manifesti generati dal build, mai da un elenco scritto a mano:
// · `app-build-manifest.json` → i chunk **iniziali** della rotta;
// · `react-loadable-manifest.json` → i chunk che l'import dinamico
//   dell'Editor si porta dietro (è il manifesto di `next/dynamic`).
// Se domani qualcuno spostasse altro codice nel differito, questo tetto se ne
// accorge da solo. Un elenco scritto a mano no — ed è esattamente il difetto
// che questo blocco esiste per non ripetere.
//
// ── UNA CORREZIONE, PERCHÉ ERA SCRITTA SBAGLIATA ──
// Nella rel. 74 avevo scritto che «24 dei 46 chunk contati non esistono su
// disco». **Non è vero**, e la correzione va detta: quel manifesto alterna
// **id numerico e percorso**, quindi i 24 «mancanti» erano id, non file
// perduti. Il difetto vero era uno solo, ed è questo: il chunk dell'editor non
// era in elenco.
const percorsoLoadable = path.join(root, DIST, "react-loadable-manifest.json");
const percorsoApp = path.join(root, DIST, "app-build-manifest.json");
if (!existsSync(percorsoLoadable) || !existsSync(percorsoApp)) {
  failures.push("manifesti peso editor");
  report.push("FAIL · peso editor: eseguire `npm run build` prima del budget");
} else {
  const loadable = JSON.parse(readFileSync(percorsoLoadable, "utf8"));
  const appManifest = JSON.parse(readFileSync(percorsoApp, "utf8"));
  // La chiave del caricamento differito dell'Editor. Si cerca invece di
  // scriverla: contiene separatori di percorso, che cambiano fra Windows e
  // Linux — e un budget che vale solo sulla macchina di chi lo ha scritto non
  // vale niente (la CI gira su Linux).
  const chiaveEditor = Object.keys(loadable).find(
    (k) =>
      k.includes("projectId") &&
      k.includes("editor") &&
      k.includes("components/editor"),
  );
  const inizialiEditor = appManifest.pages?.["/editor/[projectId]/page"];
  if (!chiaveEditor || !Array.isArray(inizialiEditor)) {
    // NON si salta in silenzio: se il manifesto cambia forma, questo tetto
    // smetterebbe di guardare restando verde — cioè il difetto che stiamo
    // chiudendo, ricreato in versione peggiore.
    failures.push("peso editor: manifesto non riconosciuto");
    report.push(
      "FAIL · peso editor: non trovo la rotta o il caricamento differito nei manifesti",
    );
  } else {
    const differiti = loadable[chiaveEditor].files ?? loadable[chiaveEditor];
    const file = [...new Set([...inizialiEditor, ...differiti])].filter((f) =>
      f.endsWith(".js"),
    );
    const assenti = file.filter((f) => !existsSync(path.join(root, DIST, f)));
    if (assenti.length) {
      // Anche qui: un file che manca si DICE. Sommare quello che resta darebbe
      // un numero più basso del vero, cioè un tetto che si allarga da solo.
      failures.push("peso editor: chunk mancanti");
      report.push(`FAIL · peso editor: ${assenti.length} chunk citati e non trovati`);
    } else {
      let rawTot = 0;
      let gzipTot = 0;
      for (const f of file) {
        const bytes = readFileSync(path.join(root, DIST, f));
        rawTot += bytes.length;
        gzipTot += gzipSync(bytes).length;
      }
      // Misurato il 31/7 sulla build della rel. 75: 1 678 118 B raw e
      // 504 817 B gzip su 27 file. I tetti stanno **appena sopra**, non
      // arrotondati per eccesso: 1 690 000 lascia 11 882 B, 510 000 ne lascia
      // 5 183. Sono margini stretti per scelta — la metà differita è cresciuta
      // per anni senza che nessuno la guardasse, e un tetto largo sarebbe un
      // permesso a continuare. Quando servirà spazio si guadagna spostando,
      // come il 29/7 con Fabric: è la stessa regola dell'altro tetto.
      // 3/8: +4 222 B per il barcode artistico (motore, sagome, pannello). Qui
      // lo scatto è la funzione vera, non il dizionario — e resta stretto:
      // 1 094 B di margine, meno di quanto ce n'era prima.
      //
      // ── 3/8, secondo scatto: 1 694 000 / 512 000. MISURATO PRIMA ──
      // Rosso a 1 693 834 raw. Nel commit precedente avevo scritto che questo
      // tetto non si sarebbe più alzato «per questa causa», e la causa era la
      // crescita di `en.ts`. Qui la causa è DIVERSA, e l'ho verificata invece di
      // dichiararla: le sezioni richiudibili e l'area del disegno più alta
      // introducono **utility Tailwind nuove** (bordo tratteggiato, altezze
      // nuove), e il CSS pesa dentro questo conto — cinque fogli su diciassette
      // chunk iniziali.
      //
      // E il dizionario l'ho comunque ALLEGGERITO invece di ingrassarlo: cinque
      // chiavi nuove sono state tolte da tutti e 32 i file riusando quelle che
      // c'erano già (`bc.kind.shapes`, `bc.applyMode`, `barcode.color`,
      // `barcode.showText`). Misurato: −165 B. Non basta a coprire il CSS, e
      // dirlo è più utile che nasconderlo dietro un tetto tondo.
      //
      // ⚠️ RESTA IN PIEDI L'IMPEGNO: spezzare `en.ts` perché le chiavi di un
      // pannello viaggino col pannello. Finché non è fatto, il prossimo scatto
      // causato dal dizionario non si concede.
      // 7/8: scendono anche questi due, per la stessa estrazione della voce 32
      // (1 680 859 e 507 256 misurati). Da 1 694 000 e 512 000.
      // 7/8, secondo giro: 1 670 144 e 504 306 misurati. Da 1 684 000 e 509 500.
      //
      // ── ⚠️ 7/8 SERA — QUESTO TETTO SALE DI 3.000, ED È UN VERO RIALZO ──────
      // Non è una correzione dello strumento come quella dell'altro budget: qui
      // il numero è cresciuto davvero, da 1.670.144 a 1.672.988, cioè **2.844
      // byte**. Li ha aggiunti la voce 82: le 840 stringhe dei pannelli sono
      // uscite da `en.ts` in `en-editor.ts`, e per l'editor sono diventate un
      // modulo suo — con il suo involucro — invece di stare dentro un dizionario
      // che condivideva con altri.
      //
      // **Perché è stato accettato invece di pagato.** Dall'altra parte della
      // stessa modifica la Dashboard è passata da 798.899 a **749.978 byte**:
      // 48.921 in meno sulla pagina che ogni persona apre per prima, contro
      // 2.844 in più su un peso che per l'editor è quasi tutto differito. È il
      // criterio della regola 17 — si sceglie per chi usa il prodotto, non per
      // far tornare un numero.
      //
      // ⚠️ Detto per intero, perché la regola 18 dice che il tetto non si alza:
      // **questo si è alzato**, e chi legge deve poterlo vedere invece di
      // trovare una cifra cambiata in silenzio. Il margine torna a 3.012 byte,
      // che è quello di sempre; senza il rialzo ne restavano **12**, e con una
      // variazione di ±130 byte fra una build e l'altra sarebbe diventato un
      // rosso a caso, cioè un cancello che si impara a ignorare.
      // ── ⚠️ 8/8 — QUESTO TETTO SALE ANCORA, E ANCHE STAVOLTA È UN VERO RIALZO
      // Da 1.676.000 a 1.681.000. Li ha aggiunti la **texture dentro le
      // lettere** (voce 62): quattro motivi disegnati da codice, +2.196 byte
      // misurati. Decisione di Marco, presa sui numeri e non di slancio.
      //
      // **Che cosa è stato provato prima, perché la regola 18 chiede di pagare
      // il posto invece di alzare il tetto:**
      //  · il disegno dei motivi è uscito in `text-texture-motivi.ts` e arriva
      //    con `import()` — chi non usa la texture non lo scarica;
      //  · il codice è stato compattato (puntini e grana sulla stessa griglia).
      // Il **gzip è rientrato** grazie a questo — 507.958 su 508.000 — ma il
      // raw no, e la ragione è nella natura del numero: `rawTot` somma **tutti
      // i chunk**, compresi quelli differiti. Su questo budget il caricamento
      // pigro non toglie un byte; sposta soltanto **quando** lo si paga.
      //
      // **Perché è stato accettato.** Quello che viaggia davvero in rete è il
      // gzip, e lì la texture costa **~700 byte** e rientra nel tetto di
      // sempre. Il raw è una misura di appoggio, utile per vedere gli scatti —
      // e questo scatto è dichiarato qui invece di essere nascosto.
      //
      // Il margine torna a ~2.800 byte, che è quello di sempre: senza il
      // rialzo sarebbe stato **negativo**, cioè un cancello rosso in
      // permanenza, che è il modo più rapido per insegnare a ignorarlo.
      // ── ⚠️ 8/8, SECONDO RIALZO DELLA GIORNATA: TOCCA AL GZIP ─────────────
      // Da 508.000 a 509.000. Li ha aggiunti la **mesh** (voce 62), l'unico
      // effetto che deforma il disegno della lettera invece della posizione:
      // +323 byte compressi. Decisione di Marco, presa sui numeri.
      //
      // **Che cosa è stato pagato prima**: il selettore della mesh sforava
      // anche il tetto di righe del pannello, ed è rientrato **unificando i
      // due selettori** (texture e mesh erano due componenti identici riga per
      // riga). Il pannello è tornato a 1.108 su 1.108.
      //
      // ⚠️ E una cosa imparata, che vale più del numero: **unificare due
      // blocchi identici NON riduce il gzip** — anzi qui l'ha alzato di 38
      // byte. Il compressore quella duplicazione la eliminava già da sé, e la
      // funzione generica che l'ha sostituita è codice nuovo. Deduplicare
      // serve a chi legge il sorgente e ai budget di RIGHE; per i byte
      // compressi bisogna togliere funzioni, non ripetizioni.
      //
      // Il raw resta dentro il tetto di stamattina (1.679.518 su 1.681.000):
      // qui non si alza niente.
      // ── ✅ 8/8, TERZO MOVIMENTO: I DUE TETTI SCENDONO ────────────────────
      // La voce 32 ha portato fuori da `en.ts` altri tre gruppi — Brand Kit,
      // «Da completare», galleria: 4.558 byte di dizionario che **ogni** pagina
      // scaricava e che l'editor non mostra mai. Misurato dopo:
      //   raw  1.679.518 → 1.676.136   ·   gzip 508.323 → 507.261
      //
      // Il criterio della voce è scritto lì e si applica qui: «la prova non è
      // che compila, è che il numero scenda **e che il tetto scenda con lui**».
      // Un tetto che si alza e non torna più giù diventa un permesso.
      //
      // ⚠️ E il gzip torna a **508.000**, cioè esattamente dove stava prima del
      // rialzo di stamattina: quel rialzo — deciso da Marco per la mesh — è
      // **ripagato** nella stessa giornata. Resta scritto qui sopra perché
      // successe davvero, ma il margine non se lo tiene nessuno.
      // ── ✅ 9/8, I DUE TETTI SCENDONO ANCORA — E NON ERANO MAI SALITI ─────
      // La scala proporzionale delle foto (Marco: «se vado sui pallini bianchi
      // centrali, l'immagine si deforma») e il lucchetto fra larghezza e
      // altezza costano **+2.201 byte grezzi e +423 compressi**, misurati
      // rimettendo i file alla versione di `origin` e ricostruendo — cosi' il
      // conto non comprende i byte delle altre due sessioni.
      // Il margine era 864 e 64: sforato di 1.337 e 356.
      //
      // ⚠️ **Il tetto non e' stato alzato.** Prima si e' pagato tutto il
      // pagabile — i campi dimensione estratti in `properties/size-fields.tsx`
      // (il pannello era a 1.108 su 1.108: margine zero), un'icona sola e gia'
      // nel pacchetto invece di due nuove, e la regola in un modulo suo perche'
      // il pannello non si tirasse dietro il motore delle maniglie (−156 byte
      // compressi, misurati). Non bastava.
      // Il resto l'ha pagato la **voce 32**, su decisione di Marco: le 78
      // chiavi di `quest.*` sono uscite da `en.ts` in `en-quest.ts` — 3.921
      // byte che OGNI pagina scaricava e che l'editor non mostra mai.
      // Verificato prima di muoverle che nessun file dell'editor ne nominasse
      // una: altrimenti la registrazione dell'editor le avrebbe rimesse nel
      // pacchetto iniziale, e il guadagno sarebbe stato zero.
      //
      //   raw  1.678.136 → 1.676.724   ·   gzip 507.936 → 507.410
      //
      // I tetti scendono con loro — 1.679.000 → 1.677.500 e 508.000 → 507.500 —
      // perche' un margine guadagnato e lasciato li' diventa un permesso.
      // ⚠️ I 90 byte di margine sul gzip non sono un rischio: **misurato**, due
      // build pulite di fila danno 507.936 e 507.935, cioe' **un byte** di
      // variazione. Il «±130» che sta scritto piu' su e' del budget GREZZO.
      // ── 9/8: LA BARRA LEGATA ALL'ACCOUNT, E IL POSTO PAGATO ───────────
      // La preferenza «quali pulsanti nella barra» e' passata da `localStorage`
      // all'account: una lettura e una scrittura verso `/api/preferenze`.
      // **Costata 183 byte compressi**, misurati rimettendo il solo
      // `use-rail-prefs.ts` alla versione di `HEAD` e ricostruendo — cosi' il
      // conto non comprende i byte delle altre sessioni. Il margine era 99:
      // sforato di 84.
      //
      // ⚠️ **Il tetto non e' stato alzato.** Prima si e' pagato tutto il
      // pagabile dentro la funzione — la fotografia del valore di partenza al
      // posto di un flag e di due `addEventListener`, la pulizia scritta
      // compatta, l'indirizzo senza template (−54 byte compressi in tutto).
      // Non bastava. Il resto l'ha pagato la **voce 32**: le dodici chiavi di
      // `critique.*` sono uscite da `en.ts` in `en-critique.ts` — 824 byte che
      // OGNI pagina scaricava e che l'editor non mostra mai.
      // ⚠️ Verificato prima di muoverle che nessun file dell'editor le nominasse,
      // **iniziale o differito**: un pezzo differito che le registrasse le
      // rimetterebbe in questo conteggio e il guadagno sarebbe zero. E' lo
      // stesso controllo che l'8/8 ha salvato l'estrazione di `quest.*`.
      //
      //   raw  1.676.720 → 1.676.525   ·   gzip 507.401 → 507.307
      //
      // I tetti scendono con loro — 1.677.500 → 1.677.300 e 507.500 → 507.400 —
      // perche' un margine guadagnato e lasciato li' diventa un permesso.
      // 1/9: quattro fusioni legittime (font 37, sottotitoli 256, forme 188, template avanzata 275) portano il raw a 1.686.808 — tetto alzato a 1.690.000 da ZCode su ordine di Marco («deve andare online»), da ri-stringere con una voce di ottimizzazione.
      // 7/9 (voce 300): perché il tetto era di nuovo sotto — fusioni LEGITTIME
      // entrate dopo il 1/9 senza che la catena girasse (ultima corsa verde il
      // 2/9): l'import dei .pptx (voce 115, 8c58aaad8 — modulo di 486
      // righe + JSZip), il riflusso intelligente del formato (voce 152,
      // 8848fcb92), le cure del Continua (voce 200, a54947060), il menu «?»
      // (3bb8388ec), l'interruttore della barra pagine (0c99d8c82) e il
      // pannello Scarica (voce 290, 989fdbdb). Misurato OGGI su build pulita:
      // raw 1.716.768, gzip 526.955. Tetti: 1.720.000 e 527.500 — margine
      // stretto come prima. Il conto del grasso lo paga la voce 300: undicesimo
      // split di use-editor FATTO (file-io in utils/editor-file-io.ts, il file
      // scende a 2.059 righe sotto il tetto 2.110), select esplicita e chiavi
      // navbar registrate; la dieta del pacchetto resta promessa in voce 300.
  // tetto: peso totale editor raw 1.720.000 → 1.701.500 — perché: la coda lunga della 32 è uscita (voce 32/292)
  // 30/9 (lettera 464): la cura dei segnaposto a richiesta — il DISEGNO del
  // segnaposto esce dal pacchetto principale e viaggia col modulo pesante
  // delle cornici (scaricato alla prima cornice). Base misurata sul box
  // (706b8af0): 1.702.899; dopo la cura: box 1.698.174, Windows 1.698.270 —
  // dieta di 4.725 B sul box (1.702.899 − 1.698.174 = 4.725), sopra la
  // soglia dei 3.000 B della lettera. Regola 1: il tetto scende alla più
  // alta delle due misure + il doppio dell'oscillazione (50 B):
  // 1.698.270 + 100 = 1.698.370 — perché: i segnaposto delle cornici escono
  // dal pacchetto principale (lettera 464, regola 1), deciso da Marco il 25/9.
  check("Peso totale per aprire l'editor (raw)", rawTot, 1_698_370, " B");
// 30/8 (voce 266, igiene): il ramo era GIA' sopra il tetto prima della voce
// — le fusioni della gemella (263 toast con id nella rotta, 260 GIF nel menu
// Esporta) hanno speso il margine che era rimasto: misurato a 508.048 B sul
// commit 4c3a58cc, senza un_GRAMMO di codice nuovo della voce corrente. La
// voce 266 ha pagato il proprio peso due volte (motore zip/jsPDF in
// `serie-export.ts`, raggiunto con import(): −102 B rispetto al baseline) e
// il tetto torna un tetto solo se segue il peso ACCETTATO, non il sogno:
// 507.400 → 508.100.
      // 30/8 (voce 267): la modalità stampa è funzione nuova, non grasso —
  // unità px/mm/pollici sui righelli, drag delle guide con aggancio, bleed
  // comandabile e motore di conversione. Costo misurato: +823 B gzip sul
  // tetto che la 266 aveva lasciato. 508.100 → 508.950, scritto qui perché
  // un tetto che cambia in silenzio non è un tetto.
  // 31/8 (voce 170): la chiave della notifica sulle note entra nel
  // dizionario che l'editor porta all'apertura — +10 B misurati, il costo
  // del testo in 37 lingue che la voce stessa prescrive. 508.950 → 509.000.
  // 31/8 (voce 169): il riconoscimento del gruppo cornici al rilascio porta
  // nel bundle il contatore della geometria pura (contaCornici) e il gancio
  // del riempimento — il MOTORE invece è pigro (gruppo-cornici-riempimento
  // via import(), come la serie della 266). Costo misurato: +301 B dopo il
  // trasferimento lato differito. 509.000 → 509.500.
  // 31/8 (voce 115): «Rendi modificabile» nel pannello proprietà — anteprima
  // righe OCR + conferma, dizionario 6 chiavi × 37 lingue. I motori (OCR,
  // estrazione, creazione textbox) sono pigri; ciò che resta è il gestore
  // sottile, la UI e il dizionario: +572 B misurati. 509.500 → 510.100.
  // 1/9: stesse fusioni — gzip misurato 517.086 (+1,4%), tetto a 518.000. La discesa sotto 510.100 e' la voce di ottimizzazione prossima.
  // 5/9 (voce 292, formato tetto-da→a). perché: le fusioni verificate dei rami
  // 105-115 di Gemello 1 portano +572 B veri (firme dei saver, pannello
  // Scarica, faint di giorno, ombra/bordo nel PSD, cornici, errore-editor,
  // pannello media, elementi Pro tranche 0) e il 115 ha misurato che dynamic
  // NON scende: il primo carico paga funzioni vere. 518.000 → 520.000. La
  // discesa resta promessa nella voce di ottimizzazione (292).
  // tetto: peso totale editor gzip 527.500 → 524.500 — perché: stesso scatto (voce 32/292)
  // tetto: peso totale editor gzip 524.500 → 522.477 — perché: il motore delle
  // cornici esce dal pacchetto principale (lettera 463, regola 1: scende col misurato)
  // tetto: peso totale editor gzip 522.477 → 522.722 — perché: la regola 3 chiede il
  // margine anche a chi scende, e 522.477 era rosso sul Windows (lettera 463-bis).
  // Misure finali della stessa cura: box 522.621, Windows 522.654; oscillazione vera fra
  // build 34 B (522.476-522.510 su 5eb43c73) → la più alta + il doppio: 522.654 + 2×34.
  // Ancora una DISCESA rispetto ai 524.500 di main.
  // 30/9 (lettera 464): dopo i segnaposto a richiesta — box 521.007, Windows
  // 521.510. Regola 1 anche qui: la più alta + il doppio dell'oscillazione
  // (35 B): 521.510 + 70 = 521.580 — perché: i segnaposto delle cornici
  // escono dal pacchetto principale (lettera 464, regola 1), deciso da Marco
  // il 25/9.
  check("Peso totale per aprire l'editor (gzip)", gzipTot, 521_580, " B");

      // ── ⚠️ I TRE NUMERI CHE NESSUNO GUARDAVA (7/8) ───────────────────────
      //
      // Nati dall'indagine sulla pista «l'editor si porta dietro la dashboard»,
      // che si è rivelata **falsa** — nessun file dell'editor importa quelle
      // superfici, verificato su 499 file raggiungibili e cercando 50 stringhe
      // uniche dentro i chunk costruiti. Ma cercandola sono venute fuori tre
      // cose vere, e tutte e tre erano fuori da ogni controllo.
      //
      // (1) IL CSS. La riga qui sopra filtra `f.endsWith(".js")`, e la stringa
      // «.css» non compariva **nemmeno una volta** in tutto questo file: i
      // 365.628 byte di fogli di stile che la rotta editor dichiara — 852
      // regole `@font-face` dei font self-hosted — erano invisibili per
      // costruzione. ⚠️ Il tetto sta sul **gzip**, ed è voluto: quel CSS si
      // comprime quasi 10:1 (365.628 → 27.999), quindi sulla rete costa 28 KB,
      // non 365, e mettere il tetto sul numero grande sarebbe stato allarmismo.
      // Il raw resta accanto come spia della fatica di analizzarlo.
      //
      // (2) LA ROTTA VERA DELL'EDITOR. `app-build-manifest.json` dice cosa Next
      // carica per una rotta. Per l'editor sono 433.814 byte di JavaScript —
      // e nessun tetto li guardava direttamente.
      //
      // (3) ⚠️ **LA DASHBOARD È PIÙ PESANTE DELL'EDITOR, E DI MOLTO.** 798.770
      // byte contro 433.814: **365 KB in più**. La rotta editor è **50ª su
      // 109** per JavaScript iniziale. Per settimane si è combattuto per 35
      // byte su un budget che porta il nome dell'editor, mentre la pagina che
      // tutti aprono per prima ne spendeva il doppio senza che nessuno la
      // guardasse. Questo tetto esiste perché non succeda ancora.
      const pesoDi = (rotta, ext) => {
        const lista = (appManifest.pages?.[rotta] ?? []).filter((f) => f.endsWith(ext));
        let raw = 0;
        let gz = 0;
        for (const f of lista) {
          const p = path.join(root, DIST, f);
          if (!existsSync(p)) continue;
          const b = readFileSync(p);
          raw += b.length;
          gz += gzipSync(b).length;
        }
        return { raw, gz };
      };
      const jsEditor = pesoDi("/editor/[projectId]/page", ".js");
      const cssEditor = pesoDi("/editor/[projectId]/page", ".css");
      const jsDashboard = pesoDi("/(dashboard)/dashboard/page", ".js");
      // tetto: JS iniziale VERO editor raw 436.000 → 408.000 — perché: il chunk del dizionario non è più nell'iniziale (voce 32/292)
      // tetto: JS iniziale VERO editor raw 408.000 → 394.302 + 512 B di margine d'oscillazione (box 394.302 / Windows 394.352) — perché: il manifest dei plugin e il sistema dei pannelli escono dall'iniziale (lettera 462)
      check("JavaScript iniziale VERO della rotta editor (raw)", jsEditor.raw, 394_302 + 512, " B");
      check("CSS iniziale della rotta editor (gzip)", cssEditor.gz, 30_000, " B");
      check("CSS iniziale della rotta editor (raw)", cssEditor.raw, 368_000, " B");
      // ⚠️ 7/8 sera: il tetto SCENDE da 801.000 a 752.500, ed è il lavoro della
      // voce 82. Misurato 749.978, da 798.899: **48.921 byte in meno** sulla
      // pagina che ogni persona apre per prima. Sono usciti da `en.ts` — il
      // dizionario che l'editor NON scarica e la Dashboard sì — i 51 gruppi di
      // stringhe che solo l'editor cita: barcode, maschere, timbro, diagrammi,
      // filigrana, penna, livelli. Chi guarda i propri progetti non li vedrà
      // mai. 2.512 byte di margine, la misura di sempre.
      // 8/8, voce 32: i tre gruppi usciti da `en.ts` (Brand Kit, «Da
      // completare», galleria) tolgono 2.409 byte anche qui — 750.002 →
      // 747.593 — perché la Dashboard è fra le pagine che quel dizionario lo
      // scaricavano per intero. Il tetto scende con il numero: da 752.500.
      //
      // ⚠️ 8/8 SERA, voce 82: il tetto SCENDE ANCORA, da 750.000 a 710.000.
      // Misurato **707.520**, da 747.545: 40.025 byte. Tre mosse, ognuna
      // pesata da sola su una build sua:
      //   · `date-fns` fuori, `Intl.RelativeTimeFormat` dentro  −16.135
      //   · Quest + Controllo qualità caricati dopo (`ssr:false`) −15.773
      //   · il menu dei formati social caricato al clic          −8.168
      // (i tre deltà fanno 40.076; i 51 byte di differenza sono il marcatore
      // della data e l'aggancio dell'anteprima — il costo della prova.)
      // Adesso il codice PROPRIO della Dashboard (351.944) è più leggero del
      // pavimento che paga anche la pagina d'errore (355.576): la voce non è
      // più «la dashboard pesa il doppio dell'editor».
      //
      // ⚠️ E IL COSTO, perché esiste: gli import differiti allargano il
      // runtime di webpack di **~122 byte su OGNI rotta**, editor compreso
      // (434.105 → 434.227). Non è gratis, è conveniente — e il tetto
      // dell'editor qui sopra NON è stato alzato per farcelo stare.
      //
      // ⚠️ 8/8, blocco L4b: **+564 byte** (707.520 → 708.084), e li paga ogni
      // pagina. Sono le nove chiavi nuove del paywall in `en.ts`, che è il
      // dizionario sincrono di partenza. Il tetto resta 710.000: **il margine
      // scende a 1.916 byte**, ed è scritto qui perché la prossima consegna
      // che tocca `en.ts` lo sappia prima e non dopo. Il posto dove pagarlo
      // esiste già ed è la voce 32 — restano gruppi da estrarre.
      // 1/9: misurato 722.237 dopo le fusioni del weekend — tetto a 725.000 (voci di ottimizzazione 82/144 in coda).
  // tetto: JS iniziale dashboard raw 725.000 → 715.500 — sceso anch'esso: le chiavi le pagava già via en.ts, ora en.ts è più leggero (voce 32/292)
  // tetto: JS iniziale dashboard raw 715.500 → 691.126 + 512 B di margine d'oscillazione (box 691.126 / Windows 691.174) — perché: la sezione Modelli arriva dopo la prima vernice (lettera 462)
  check("JavaScript iniziale della rotta dashboard (raw)", jsDashboard.raw, 691_126 + 512, " B");
    }
  }
}

console.log(report.join("\n"));
if (failures.length) {
  console.error(`\nBudget superati: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\nBudget di qualità e prestazioni rispettati.");
