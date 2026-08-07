import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
    const src = sorgente(file);
    const manca: string[] = [];
    // I tre stati obbligatori. `avvia` è anche la difesa contro il doppio clic
    // (confine 4), `errore` è ciò che sostituisce il toast che scivola via
    // (confine 5), `fine` è ciò che impedisce all'immagine di restare attenuata
    // per sempre su un lavoro già finito.
    if (!/avviaElaborazione\(/.test(src)) manca.push("avviaElaborazione");
    if (!/fineElaborazione\(/.test(src)) manca.push("fineElaborazione");
    if (!/erroreElaborazione\(/.test(src)) manca.push("erroreElaborazione");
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
  const src = sorgente("../src/features/editor/components/properties/use-upscale.ts");
  assert.ok(/avviaElaborazione\(/.test(src), "l'ingrandimento non avvia nessuno stato");
  assert.ok(/fineElaborazione\(/.test(src), "l'ingrandimento non chiude lo stato");
  assert.ok(/erroreElaborazione\(/.test(src), "un ingrandimento fallito non lo dice sull'immagine");
  // E il pannello deve USARLO: un gancio che nessuno chiama non ingrandisce
  // niente, e la prova sopra sarebbe verde su codice morto.
  const pannello = sorgente("../src/features/editor/components/properties-panel.tsx");
  assert.ok(/useUpscale\(/.test(pannello), "il pannello non usa più il gancio dell'ingrandimento");
  assert.ok(/onClick=\{onUpscale\}/.test(pannello), "il pulsante non è collegato all'ingrandimento");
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
