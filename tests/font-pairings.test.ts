import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { fonts } from "../src/features/editor/catalogs/fonts";
import {
  COPPIE_ORIGINALI,
  FONT_PAIRINGS,
  fontPairingById,
  larghezzaCoppia,
} from "../src/features/editor/utils/font-pairings";

test("le dodici coppie curate originali restano al loro posto", () => {
  assert.equal(COPPIE_ORIGINALI.length, 12);
  assert.equal(new Set(COPPIE_ORIGINALI.map((pairing) => pairing.id)).size, 12);
  for (const pairing of COPPIE_ORIGINALI) {
    assert.ok(fonts.includes(pairing.titleFont), `${pairing.titleFont} non disponibile`);
    assert.ok(fonts.includes(pairing.bodyFont), `${pairing.bodyFont} non disponibile`);
    assert.notEqual(pairing.titleFont, pairing.bodyFont);
  }
});

test("la griglia di palette (voce 244) porta il catalogo oltre il centinaio", () => {
  // 12 basi × 8 palette curate, meno le varianti identiche alle basi.
  assert.ok(FONT_PAIRINGS.length >= 96, `coppie totali: ${FONT_PAIRINGS.length}`);
  assert.equal(new Set(FONT_PAIRINGS.map((pairing) => pairing.id)).size, FONT_PAIRINGS.length);
  // Ogni base ha la sua variante «notte» e la sua «foresta»: la griglia copre tutte.
  for (const base of COPPIE_ORIGINALI) {
    assert.ok(FONT_PAIRINGS.some((p) => p.id === `${base.id}-notte`), `manca ${base.id}-notte`);
    assert.ok(FONT_PAIRINGS.some((p) => p.id === `${base.id}-foresta`), `manca ${base.id}-foresta`);
  }
  for (const pairing of FONT_PAIRINGS) {
    assert.ok(fonts.includes(pairing.titleFont), `${pairing.titleFont} non disponibile`);
    assert.ok(fonts.includes(pairing.bodyFont), `${pairing.bodyFont} non disponibile`);
    assert.notEqual(pairing.titleFont, pairing.bodyFont);
    assert.equal(fontPairingById(pairing.id), pairing);
  }
});

test("il pannello rende le coppie visibili e le inserisce con testo localizzato", () => {
  const pannello = readFileSync(
    "src/features/editor/components/text-sidebar.tsx",
    "utf8",
  );
  assert.match(pannello, /data-testid="font-pairings"/);
  assert.match(pannello, /font-pairing-\$\{pairing\.id\}/);
  assert.match(pannello, /heading: t\("text\.heading"\)/);
  assert.match(pannello, /body: t\("text\.body"\)/);
});

test("titolo e corpo restano oggetti indipendenti e serializzabili", () => {
  const editor = readFileSync("src/features/editor/utils/creative-library-tools.ts", "utf8");
  const tipi = readFileSync("src/features/editor/types.ts", "utf8");
  const chiavi = readFileSync("src/features/editor/serialization-keys.ts", "utf8");
  assert.match(editor, /name: "font-pairing-title"/);
  assert.match(editor, /name: "font-pairing-body"/);
  assert.match(editor, /new fabric\.ActiveSelection\(\[title, body\]/);
  assert.match(chiavi, /"fontPairingId"/);
  assert.match(chiavi, /"fontPairingRole"/);
  assert.match(tipi, /addTextPairing:/);
});

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ IL PESO CHIESTO DEVE ESISTERE DAVVERO (#138, strato di correzione)
//
// Una coppia curata promette un aspetto preciso: «Fraunces 700 sopra Work Sans
// 400». Ma i pesi non arrivano con la famiglia — si dichiarano uno per uno con
// un `@import "@fontsource/<famiglia>/<peso>.css"`, ed è **voluto**: caricarli
// tutti costerebbe megabyte (vedi la nota in `fonts.css`, «caricamento pigro
// dei pesi»).
//
// Se il peso chiesto non è fra quelli dichiarati, il browser NON dice niente:
// prende il peso più vicino e, se serve, ne sintetizza uno finto ispessendo i
// contorni (*faux bold*). Il risultato somiglia abbastanza da non sembrare un
// guasto, e infatti nessuna prova lo prendeva — ma non è la coppia che il
// pannello mostra in anteprima, perché l'anteprima nel pannello soffre dello
// stesso ripiego. Chi sceglie «Handmade» crede di aver scelto Caveat 700.
//
// Questa prova lega le due metà: il numero scritto nella coppia e la riga di
// CSS che lo rende disponibile. È la stessa famiglia di difetto del gate che
// «vede solo dove lo si punta» in CLAUDE.md — qui il gate guarda entrambi i
// capi, così non si può più cambiarne uno solo.
// ─────────────────────────────────────────────────────────────────────────────

/** `Source Serif 4` → `source-serif-4`, come i pacchetti fontsource. */
const pacchettoDi = (famiglia: string): string =>
  famiglia.toLowerCase().replace(/\s+/g, "-");

const pesiDichiarati = (): Map<string, Set<number>> => {
  const css = ["src/app/fonts.css", "src/app/fonts-design.css"]
    .map((percorso) => readFileSync(percorso, "utf8"))
    .join("\n");
  const dichiarati = new Map<string, Set<number>>();
  // Solo i file di peso puro (`700.css`): `700-italic.css` è un'altra faccia e
  // non copre il tondo, quindi contarlo direbbe una disponibilità che non c'è.
  for (const riga of css.matchAll(/@fontsource\/([a-z0-9-]+)\/(\d{3})\.css/g)) {
    const pacchetto = riga[1];
    if (!dichiarati.has(pacchetto)) dichiarati.set(pacchetto, new Set());
    dichiarati.get(pacchetto)!.add(Number(riga[2]));
  }
  return dichiarati;
};

test("ogni peso chiesto da una coppia e' davvero self-hosted", () => {
  const dichiarati = pesiDichiarati();
  // Controllo positivo: se l'estrazione fosse rotta, la mappa sarebbe vuota e
  // il ciclo qui sotto passerebbe senza guardare niente.
  assert.ok(
    dichiarati.size > 40,
    `estratti solo ${dichiarati.size} pacchetti dal CSS: l'estrazione e' rotta`,
  );
  assert.ok(dichiarati.get("inter")?.has(400), "controllo positivo: Inter 400 deve risultare dichiarato");
  assert.ok(!dichiarati.get("inter")?.has(900), "controllo negativo: Inter 900 non e' dichiarato");

  const mancanti: string[] = [];
  for (const coppia of FONT_PAIRINGS) {
    const richieste: [string, number][] = [
      [coppia.titleFont, coppia.titleWeight],
      [coppia.bodyFont, coppia.bodyWeight],
    ];
    for (const [famiglia, peso] of richieste) {
      const pacchetto = pacchettoDi(famiglia);
      const pesi = dichiarati.get(pacchetto);
      if (!pesi) {
        mancanti.push(`${coppia.id}: ${famiglia} non e' self-hosted (${pacchetto})`);
        continue;
      }
      if (!pesi.has(peso)) {
        mancanti.push(
          `${coppia.id}: ${famiglia} ${peso} non dichiarato (disponibili ${[...pesi].sort().join(", ")})`,
        );
      }
    }
  }
  assert.deepEqual(mancanti, [], `pesi promessi ma non caricati:\n  ${mancanti.join("\n  ")}`);
});

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ LA COPPIA DEVE STARE DENTRO IL FOGLIO (#138, strato di correzione)
//
// La larghezza dei due Textbox era `Math.max(300, Math.min(680, foglio*0.72))`.
// Il 680 è un tetto, il 0,72 è la proporzione — e il **300 è un pavimento senza
// soffitto**: su un foglio da 240px il conto dà 300, cioè sessanta pixel di
// testo fuori dal foglio, invisibili nell'esportazione. Non è un caso di
// laboratorio: i formati verticali stretti (storia, banner laterale, segnalibro)
// stanno sotto i 400px, e lì il pavimento vince sempre sulla proporzione.
//
// Il pavimento serve — su un foglio molto largo e basso una colonna di testo
// larga 0,72 può restare comunque leggibile — ma non può superare il foglio.
// La regola giusta è: il pavimento vale finché ci sta.
// ─────────────────────────────────────────────────────────────────────────────
test("la larghezza della coppia non esce mai dal foglio", () => {
  // I fogli larghi conservano ESATTAMENTE il comportamento di prima: questa
  // correzione non deve spostare le coppie gia' create su formati normali.
  assert.equal(larghezzaCoppia(1080), 680);
  assert.equal(larghezzaCoppia(1920), 680);
  assert.equal(larghezzaCoppia(900), 648);

  // E i fogli stretti smettono di sfondare.
  for (const foglio of [120, 200, 240, 300, 320, 375, 400, 500]) {
    const larghezza = larghezzaCoppia(foglio);
    assert.ok(
      larghezza <= foglio,
      `su un foglio da ${foglio}px la coppia e' larga ${larghezza}px: esce fuori`,
    );
    assert.ok(larghezza > 0, `larghezza non positiva su ${foglio}px`);
  }

  // Il caso che il vecchio conto sbagliava, scritto per esteso perche' e' il
  // difetto: 240 dava 300.
  assert.ok(
    larghezzaCoppia(240) <= 240,
    "il pavimento da 300px vince ancora sul foglio da 240px",
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ SI MISURA DOPO AVER CARICATO, NON PRIMA
//
// Un `Textbox` di Fabric decide dove andare a capo MISURANDO il testo con il
// contesto 2D, e lo fa nell'istante in cui nasce. I font di Immaginia sono
// self-hosted e si scaricano quando servono: se la coppia nasce prima che la
// faccia sia pronta, Fabric misura il RIPIEGO di sistema e fissa altezza e
// andate a capo su metriche di un altro font. Poi la faccia arriva, il testo
// cambia forma, e il riquadro resta quello sbagliato.
//
// `changeFontFamily` fa gia' la cosa giusta piu' in basso nello stesso file
// (`document.fonts.load` e poi un nuovo render): questa e' la stessa cura per
// il punto in cui i due Textbox NASCONO — e con i pesi esatti della coppia,
// perche' `load("16px Fraunces")` non promette il 700.
//
// La prova vera e' nel browser (`smoke-icone-libreria`, con `document.fonts.check`):
// qui si verifica solo che il cablaggio esista, che e' un complemento e non un
// sostituto.
// ─────────────────────────────────────────────────────────────────────────────
test("la coppia carica le facce esatte prima che Fabric misuri", () => {
  const editor = readFileSync("src/features/editor/utils/creative-library-tools.ts", "utf8");
  const blocco = editor.slice(
    editor.indexOf("addTextPairing:"),
    editor.indexOf("addTextPairing:") + 3_000,
  );
  assert.ok(blocco.length > 100, "blocco addTextPairing non trovato");
  assert.match(blocco, /document\.fonts/);
  // I pesi esatti, non una misura generica.
  assert.match(blocco, /pairing\.titleWeight\}[^`]*\$\{pairing\.titleFont/);
  assert.match(blocco, /pairing\.bodyWeight\}[^`]*\$\{pairing\.bodyFont/);
  // E la degradazione: un font che non arriva non deve bloccare l'inserimento.
  assert.match(blocco, /catch/);
  assert.match(blocco, /larghezzaCoppia/);
});
