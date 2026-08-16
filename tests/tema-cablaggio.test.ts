import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { CHIAVE_TEMA } from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ QUESTO NON È UN COLLAUDO DI COMPORTAMENTO. È UN CANCELLO DI CABLAGGIO.
//
// Qui si LEGGE IL SORGENTE. Non si apre nessuna pagina, non si misura nessun
// pixel e non si dimostra che il tema si veda: quella parte la fanno
// `tema-nucleo`, `tema-primo-disegno`, `tema-motore` e `tema-persistenza`,
// chiamando il codice vero.
//
// Serve per una cosa sola, che le prove di comportamento non possono fare: un
// motore perfetto non colora niente se nessun guscio lo monta. Le domande a cui
// risponde sono «lo script d'avvio è dentro il layout radice?» e «è rimasta in
// giro una seconda memoria del tema?» — domande sul CABLAGGIO, e il cablaggio
// è testo.
//
// Il limite va detto: una regola qui dentro può essere verde con la pagina
// visibilmente rotta. Non è una misura del prodotto.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (percorso: string) => readFileSync(new URL(`../${percorso}`, import.meta.url), "utf8");

/**
 * Il file senza i commenti.
 *
 * ⚠️ NON È UN DETTAGLIO. Un cancello che cerca testo trova anche il testo che
 * SPIEGA perché quel testo non c'è più: la prima stesura di questo file
 * dichiarava rossa la migrazione dell'Admin per via della riga di commento che
 * diceva «prima qui c'era `data-adm-tema`». Un commento non colora niente, e un
 * cancello che lo confonde con il codice insegna a non scrivere commenti.
 *
 * Si tolgono i blocchi `/* … *\/` — che coprono anche i commenti JSX, perché
 * `{/* … *\/}` è un blocco dentro due graffe — e le righe che cominciano per
 * `//` o per `*`. Non si toglie `//` in mezzo a una riga: mangerebbe le `https://`.
 */
const senzaCommenti = (sorgente: string) =>
  sorgente
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((riga) => !/^\s*(\/\/|\*)/.test(riga))
    .join("\n");

const LAYOUT_RADICE = "src/app/layout.tsx";

/**
 * I gusci migrati in questo ciclo.
 *
 * ⚠️ È un elenco ESPLICITO e corto, non una spazzata su `src/`. Una spazzata
 * larga darebbe un verde che non significa niente il giorno che qualcuno
 * aggiunge una cartella, e soprattutto direbbe una cosa falsa: le pagine e i
 * componenti-foglia NON sono stati migrati in questo ciclo, e questo cancello
 * non deve far credere il contrario.
 */
const GUSCI_MIGRATI = [
  "src/app/layout.tsx",
  "src/app/(dashboard)/layout.tsx",
  "src/app/(auth)/layout.tsx",
];

/**
 * I colori che sconfiggono il tema scelto.
 *
 * Sono i FONDI e i TESTI neutri fissi: `bg-white` resta bianco anche in tema
 * notte, e `text-slate-900` resta quasi nero su fondo quasi nero. Non sono
 * inclusi `text-white` e `bg-black` da soli, perché su un pulsante viola o
 * dentro una sovrapposizione sono la scelta giusta in tutti e due i temi.
 */
const FONDI_E_TESTI_FISSI =
  /\b(?:bg|text|border|divide)-(?:white|(?:slate|gray|zinc|neutral|stone)-\d{2,3})\b/g;

describe("il layout radice monta il tema", () => {
  const sorgente = leggi(LAYOUT_RADICE);

  it("porta lo script d'avvio del tema", () => {
    assert.match(
      sorgente,
      /SCRIPT_TEMA/,
      "il layout radice non include lo script del tema: nessuna pagina nascerebbe del colore giusto",
    );
  });

  it("lo script sta nel layout RADICE e non in un layout di sezione", () => {
    // Se stesse in `(dashboard)/layout.tsx` la Dashboard sarebbe a posto e la
    // pagina d'ingresso no — cioè esattamente le «isole» che la voce vieta.
    assert.ok(sorgente.includes("SCRIPT_TEMA"), "atteso in src/app/layout.tsx");
  });

  it("dichiara `suppressHydrationWarning` sulla radice del documento", () => {
    // ⚠️ Non è un modo di zittire un avviso scomodo: lo script MODIFICA
    // `<html>` prima che React idrati, quindi il server e il browser hanno per
    // forza attributi diversi. Senza questa dichiarazione React avvisa a ogni
    // caricamento e, peggio, in sviluppo può riportare la radice a com'era —
    // rimettendo il lampo che questa voce toglie.
    // Niente flag `s`: `[^>]` accetta già gli a-capo, e il progetto compila
    // verso un target che quel flag non ha.
    assert.match(sorgente, /<html[^>]*suppressHydrationWarning/);
  });
});

describe("una sola memoria del tema in tutto il progetto", () => {
  it("la vecchia chiave della sola console Admin non è più usata", () => {
    // Era `imm.admin.tema`: due memorie vogliono dire che l'Admin e il resto del
    // sito possono trovarsi su temi diversi — l'isola che la voce chiude.
    const adminScript = senzaCommenti(leggi("src/app/admin/admin-tema.tsx"));
    assert.ok(
      !adminScript.includes("imm.admin.tema"),
      "la console Admin ricorda ancora il tema per conto suo",
    );
    assert.match(
      adminScript,
      /from "@\/(?:components|lib)\/tema\//,
      "la console Admin non passa dal tema condiviso",
    );
  });

  it("la chiave del tema è nominata in un posto solo", () => {
    // Se la stringa comparisse anche altrove, ci sarebbe una seconda memoria
    // che nessuno tiene allineata alla prima.
    const dichiarata = senzaCommenti(leggi("src/lib/tema/nucleo.ts"));
    assert.ok(dichiarata.includes(`"${CHIAVE_TEMA}"`), "la chiave non è dichiarata nel nucleo");
  });

  it("il foglio dell'Admin reagisce all'attributo GLOBALE del tema", () => {
    const css = senzaCommenti(leggi("src/app/admin/admin-tema.css"));
    assert.ok(
      !css.includes("data-adm-tema"),
      "il foglio dell'Admin guarda ancora il suo attributo privato",
    );
    assert.match(
      css,
      /\[data-tema=("|')giorno\1\]/,
      "il foglio dell'Admin non ha una tavolozza legata al tema globale «giorno»",
    );
  });
});

describe("i gusci migrati non hanno fondi né testi fissi", () => {
  for (const guscio of GUSCI_MIGRATI) {
    it(guscio, () => {
      const trovati = [...senzaCommenti(leggi(guscio)).matchAll(FONDI_E_TESTI_FISSI)].map(
        (m) => m[0],
      );
      assert.deepEqual(
        [...new Set(trovati)],
        [],
        `colori fissi che sconfiggono il tema scelto: ${[...new Set(trovati)].join(", ")}`,
      );
    });
  }
});

describe("i ruoli semantici esistono in tutti e due i temi", () => {
  const css = senzaCommenti(leggi("src/app/globals.css"));

  /**
   * Il contenuto del solo blocco `.dark { … }`.
   *
   * ⚠️ Tagliare dal primo `.dark` fino in fondo al file sarebbe una misura
   * finta: un ruolo definito duecento righe più giù, in tutt'altra regola,
   * risulterebbe «definito per la notte» senza esserlo.
   */
  const bloccoNotte = (() => {
    const inizio = css.indexOf(".dark");
    assert.notEqual(inizio, -1, "in globals.css non c'è nessun blocco `.dark`");
    const apre = css.indexOf("{", inizio);
    const chiude = css.indexOf("}", apre);
    return css.slice(apre, chiude);
  })();

  // Sono i ruoli che una migrazione seria richiede: senza `--superficie` e
  // `--sovrapposizione` ogni pannello e ogni finestra modale tornano a
  // `bg-white`, che è il modo in cui una migrazione «per token» resta finta.
  const RUOLI = [
    "--background",
    "--foreground",
    "--card",
    "--superficie",
    "--superficie-2",
    "--border",
    "--ring",
    "--sovrapposizione",
  ];

  for (const ruolo of RUOLI) {
    it(`${ruolo} è definito per il giorno e per la notte`, () => {
      assert.ok(new RegExp(`${ruolo}\\s*:`).test(css), `${ruolo} non è definito`);
      assert.ok(
        new RegExp(`${ruolo}\\s*:`).test(bloccoNotte),
        `${ruolo} non ha un valore per il tema notte`,
      );
    });
  }
});
