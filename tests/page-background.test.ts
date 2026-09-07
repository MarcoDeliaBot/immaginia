import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// L'IMMAGINE DI SFONDO RESTA BLOCCATA (7/8)
//
// Marco: «devo poter impostare anche un'immagine come sfondo e quando
// l'immagine è impostata come sfondo non può essere toccata o spostata, come fa
// Canva». Aggiungendo: «è una cosa di cui abbiamo parlato in passato e avevi
// detto che l'avresti sistemata, e non l'hai fatto».
//
// ── CHE COSA PROVANO QUESTE RIGHE, E CHE COSA NO ──
// Il comportamento vero — che il clic passi attraverso, che non si sposti, che
// si possa togliere — lo prova `e2e/smoke-bg-layer.mjs` **in browser**, perche'
// Fabric qui dentro non gira. Queste prove guardano il TESTO del sorgente e
// coprono l'altra meta': gli agganci che si perdono in silenzio.
//
// ⚠️ Il difetto che temo di piu' non e' che il blocco non funzioni: e' che
// qualcuno aggiunga un terzo percorso di caricamento e si dimentichi di
// normalizzare. Quel giorno lo sfondo tornerebbe trascinabile **solo sui
// progetti riaperti**, cioe' mai durante la prova di chi scrive il codice. Il
// difetto peggiore e' quello che si presenta domani, a qualcun altro.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** Il sorgente senza commenti: le prove di assenza non devono pescare le spiegazioni. */
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const util = leggi("src/features/editor/utils/page-background.ts");
// Undicesimo split (7/9): la chiamata a `impostaSfondoPagina` vive nel blocco
// file-io, sceso in `editor-file-io.ts` — il hook la delega come prima.
const editor =
  leggi("src/features/editor/hooks/use-editor.ts") +
  leggi("src/features/editor/utils/editor-file-io.ts");
const bustaProgetto = leggi("src/features/editor/utils/project-envelope.ts");
const cambioPagina = leggi("src/features/editor/utils/carica-pagina.ts");
const pannello = leggi("src/features/editor/components/background-sidebar.tsx");
const livelli = leggi("src/features/editor/components/layers-sidebar.tsx");
const tipi = leggi("src/features/editor/types.ts");

test("lo sfondo e' invisibile al mouse, non solo non selezionabile", () => {
  // `selectable: false` da solo lascerebbe l'oggetto fra i bersagli del mouse:
  // e' `evented` che decide se il clic lo vede. Su un oggetto che copre TUTTO
  // il foglio la differenza e' fra «non lo prendi» e «lo prendi sempre».
  assert.match(util, /selectable: false/);
  assert.match(util, /evented: false/);
  assert.match(util, /hasControls: false/);
});

test("i blocchi di movimento ci sono lo stesso", () => {
  // Non sono ridondanti: se un giorno qualcosa lo rendesse attivo — il
  // pannello, un comando, una selezione multipla — senza questi tornerebbe
  // trascinabile, e il difetto rientrerebbe senza che nessuno tocchi il file.
  for (const p of ["lockMovementX", "lockMovementY", "lockRotation", "lockScalingX", "lockScalingY"]) {
    assert.match(util, new RegExp(`${p}: true`), `manca ${p}`);
  }
});

test("OGNI percorso di caricamento rimette a posto lo sfondo (contratti per-percorso)", () => {
  // ⚠️ La prova che vale piu' di tutte. `selectable` e `evented` non stanno nel
  // JSON: Fabric ricostruisce l'immagine coi suoi valori predefiniti. Un
  // caricamento senza normalizzazione da' uno sfondo di nuovo trascinabile, e
  // solo sui progetti RIAPERTI — cioe' mai mentre lo si prova.
  //
  // NON un aggregato con soglia `>=` (mascherebbe un percorso che non normalizza,
  // e non regge all'alias `load(` del cambio pagina), ma DUE contratti ESATTI,
  // uno per percorso reale, piu' la delega dell'editor:
  //  (A) la busta di progetto: 1 `caricaEProsegui(canvas,` e 1 normalizzazione
  //      NEL SUO successo;
  //  (B) il cambio pagina (`carica-pagina`): 1 `load(canvas,` e 1 normalizzazione
  //      NEL SUO successo;
  //  e `use-editor` delega ESATTAMENTE una volta a `eseguiTransizionePagina`.
  const bustaNuda = senzaCommenti(bustaProgetto);
  const cambioNudo = senzaCommenti(cambioPagina);
  const editorNudo = senzaCommenti(editor);

  // Il CORPO di `suSuccesso:` (arrow) che segue una data apertura di carico,
  // isolato per bilanciamento delle graffe — cosi' non conta cio' che sta nei
  // rami `suErrore`/`sempre`. (I commenti sono gia' stati tolti da senzaCommenti.)
  const successo = (src: string, apertura: string): string => {
    const iOpen = src.indexOf(apertura);
    assert.ok(iOpen >= 0, `apertura non trovata: ${apertura}`);
    const iSucc = src.indexOf("suSuccesso:", iOpen);
    assert.ok(iSucc >= 0, "manca il ramo suSuccesso");
    const iBrace = src.indexOf("{", iSucc);
    assert.ok(iBrace >= 0, "manca il corpo di suSuccesso");
    let depth = 0;
    let i = iBrace;
    for (; i < src.length; i++) {
      if (src[i] === "{") depth += 1;
      else if (src[i] === "}") {
        depth -= 1;
        if (depth === 0) { i += 1; break; }
      }
    }
    assert.ok(depth === 0, "corpo di suSuccesso non bilanciato");
    return src.slice(iBrace, i);
  };
  const conta = (src: string, re: RegExp): number => [...src.matchAll(re)].length;

  // (A) busta di progetto: una sola chiamata reale, che normalizza una sola volta.
  assert.equal(
    conta(bustaNuda, /caricaEProsegui\(canvas,/g), 1,
    "project-envelope: ESATTAMENTE una chiamata reale caricaEProsegui(canvas,",
  );
  assert.equal(
    conta(successo(bustaNuda, "caricaEProsegui(canvas,"), /normalizzaSfondoPagina\(canvas\)/g), 1,
    "project-envelope: il successo deve normalizzare lo sfondo ESATTAMENTE una volta",
  );

  // (B) cambio pagina: una sola chiamata reale (alias `load`), che normalizza una volta.
  assert.equal(
    conta(cambioNudo, /\bload\(canvas,/g), 1,
    "carica-pagina: ESATTAMENTE una chiamata reale load(canvas,",
  );
  assert.equal(
    conta(successo(cambioNudo, "load(canvas,"), /normalizzaSfondoPagina\(canvas\)/g), 1,
    "carica-pagina: il successo deve normalizzare lo sfondo ESATTAMENTE una volta",
  );

  // use-editor non carica a mano: delega una volta sola al modulo del cambio pagina.
  assert.equal(
    conta(editorNudo, /eseguiTransizionePagina\(/g), 1,
    "use-editor: delega ESATTAMENTE una volta a eseguiTransizionePagina",
  );
});

test("chi crea lo sfondo usa la funzione condivisa, non i flag a mano", () => {
  // Due posti che scrivono `selectable: false` prima o poi divergono, ed e'
  // successo davvero al cestino lo stesso giorno. Qui il blocco ha un nome solo.
  // ⚠️ Si guarda in `page-background.ts` e non piu' in `use-editor.ts`: la
  // creazione si e' spostata li' il 7/8 perche' `use-editor` aveva sfondato il
  // suo tetto (2269 su 2245) e il tetto non si alza. Questa prova e' diventata
  // rossa per lo spostamento, ed e' giusto cosi': sorvegliava un indirizzo.
  assert.match(util, /applicaPropSfondoPagina\(img\)/);
  assert.match(editor, /impostaSfondoPagina\(canvas, url, foglio, save\)/);
  // il marchio non si mette a mano da nessuna delle due parti
  for (const [nome, testo] of [["page-background", util], ["use-editor", editor]] as const) {
    const nudo = senzaCommenti(testo).replace(/\(o as OggettoSfondo\)\.isPageBackground = true;/, "");
    assert.doesNotMatch(
      nudo,
      /isPageBackground = true/,
      `${nome}: il marchio si mette a mano invece di passare dalla funzione condivisa`,
    );
  }
});

test("si puo' togliere, e il pannello lo offre", () => {
  // ⚠️ La conseguenza obbligatoria del blocco. Da quando il clic passa
  // attraverso, senza un comando di rimozione chi mette una foto per sbaglio
  // non ha piu' nessun modo di levarla: un blocco senza via d'uscita e' una
  // trappola, non una protezione.
  assert.match(tipi, /removeBackgroundImage: \(\) => void;/);
  assert.match(editor, /removeBackgroundImage: \(\) => \{/);
  assert.match(pannello, /data-testid="bg-photo-remove"/);
  assert.match(pannello, /removeBackgroundImage\(\)/);
});

test("il pannello dice anche PERCHE' non si riesce a selezionarla", () => {
  // Senza una riga che lo spieghi, «non riesco a cliccare la foto» si legge
  // come un guasto, non come una scelta.
  assert.match(pannello, /bg\.photo\.locked/);
});

test("la foto non compare due volte nei livelli", () => {
  // Stava sia nell'elenco normale sia nella riga «Sfondo» in fondo, e
  // dall'elenco la si poteva trascinare davanti al disegno.
  assert.match(livelli, /!eSfondoPagina\(o\)/);
});

test("lo sfondo torna dietro a tutto anche se il file dice altro", () => {
  // Un JSON puo' arrivare da una versione vecchia o da una sessione in cui
  // l'oggetto era ancora spostabile. Uno «sfondo» davanti al disegno e' un
  // velo che copre il lavoro.
  assert.match(util, /moveTo\(canvas\.getObjects\(\)\.indexOf\(foglio\) \+ 1\)/);
});

test("le due chiavi nuove esistono in tutte le lingue", () => {
  // Una chiave mancante non rompe il build: mostra la chiave grezza a chi parla
  // quella lingua, e non se ne accorge nessuno.
  // ⚠️ L'elenco si DERIVA dalla cartella, non si scrive a mano. La prima
  // stesura elencava `tr`, `ar`, `ja`… lingue che questo progetto non ha: una
  // prova rossa per colpa propria. E un elenco scritto a mano invecchia al
  // contrario appena si aggiunge una lingua — resterebbe verde ignorandola.
  const dir = new URL("../src/lib/i18n/", import.meta.url);
  const tutti = readdirSync(dir);
  const lingue = tutti.filter((f) => /^[a-z]{2}\.ts$/.test(f));
  assert.ok(lingue.length >= 30, `mi aspettavo almeno 30 dizionari, trovati ${lingue.length}`);

  // ⚠️ PER L'INGLESE SI GUARDA ANCHE NEI PEZZI STACCATI, e non e' una comodita':
  // la voce 32 sta spostando i gruppi di `en.ts` in `en-<gruppo>.ts`, e l'8/8
  // le due chiavi sono finite in `en-editor.ts` mentre questa prova cercava
  // solo in `en.ts`. Un rosso su un codice giusto. Cercare in tutti e due i
  // posti la rende indifferente a dove il gruppo vive oggi — che e' l'unica
  // cosa che questa prova non deve sapere.
  const inglese = ["en.ts", ...tutti.filter((f) => /^en-[a-z]+\.ts$/.test(f))]
    .map((f) => leggi(`src/lib/i18n/${f}`))
    .join("\n");

  const mancanti: string[] = [];
  for (const f of lingue) {
    const d = f === "en.ts" ? inglese : leggi(`src/lib/i18n/${f}`);
    if (!/"bg\.photo\.remove":/.test(d)) mancanti.push(`${f}:remove`);
    if (!/"bg\.photo\.locked":/.test(d)) mancanti.push(`${f}:locked`);
  }
  assert.deepEqual(mancanti, [], `dizionari incompleti: ${mancanti.join(", ")}`);
});
