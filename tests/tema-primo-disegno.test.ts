import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";

import {
  CHIAVE_TEMA,
  SCELTE_TEMA,
  SCRIPT_TEMA,
  applicaTemaAllaRadice,
  type SceltaTema,
} from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// NESSUN LAMPO DEL TEMA SBAGLIATO (voce 132)
//
// ── IL DIFETTO CHE QUESTA PROVA ESISTE PER IMPEDIRE ──
// Un tema applicato da React è un tema applicato DOPO il montaggio. Fra il
// primo disegno e il montaggio passano centinaia di millisecondi, e in quei
// millisecondi la pagina è del colore sbagliato: chi ha scelto Notte prende una
// lastra bianca in faccia a ogni caricamento. È il difetto che la voce nomina
// per primo, ed è anche quello che nessuna prova «il tema si applica» vede,
// perché a montaggio finito il colore è giusto in tutti e due i casi.
//
// ── COME SI MISURA DAVVERO, SENZA UN BROWSER ──
// Il documento di prova è montato come quello vero: lo script sta all'inizio
// del `<body>`, prima del contenuto della pagina — la stessa posizione che usa
// da sempre la console Admin, e l'unica che l'App Router garantisca. jsdom lo
// esegue MENTRE analizza il documento, e lo script registra se il contenuto
// esisteva già nell'istante in cui ha girato.
//
// ⚠️ È QUESTA la riga che distingue «lo script c'è» da «lo script gira prima».
// Se un giorno scivolasse in fondo alla pagina, o finisse dentro un componente
// React (cioè dopo l'idratazione), il contenuto risulterebbe già presente e
// questa prova diventerebbe rossa — che è esattamente il momento in cui il
// lampo del tema sbagliato tornerebbe.
//
// ── ⚠️ PERCHÉ SI CONFRONTA CON `applicaTemaAllaRadice` ──
// Lo script è scritto a mano e compresso, perché viaggia dentro l'HTML di ogni
// pagina; la funzione è leggibile e la usa React. Sono due implementazioni
// della stessa decisione, ed è esattamente la condizione in cui divergono in
// silenzio: lo script mette la classe `dark`, la funzione se ne dimentica, e il
// lampo torna al primo `setState`. Qui si esercitano tutte e sei le
// combinazioni (tre scelte × due sistemi operativi) e si pretende che i due
// percorsi lascino il documento **identico**.
// ─────────────────────────────────────────────────────────────────────────────

type Esito = {
  tema: string | null;
  scelta: string | null;
  dark: boolean;
  colorScheme: string;
  contenutoEsistevaGia: boolean;
};

/**
 * Analizza un documento che porta lo script vero in `<head>`.
 *
 * `memoria` è quello che il browser aveva in `localStorage`; `cookie` quello che
 * il server aveva mandato; `sistemaScuro` è la risposta di `matchMedia`.
 */
const primoDisegno = (opzioni: {
  memoria?: string | null;
  cookie?: string | null;
  sistemaScuro?: boolean;
  memoriaEsplode?: boolean;
  senzaMatchMedia?: boolean;
}): Esito => {
  const dom = new JSDOM(
    `<!doctype html><html><head></head><body><script>${SCRIPT_TEMA};window.__contenutoAlMomento=document.getElementById("contenuto")!==null;</script><div id="contenuto">ciao</div></body></html>`,
    {
      url: "https://localhost/",
      runScripts: "dangerously",
      beforeParse(finestra) {
        if (opzioni.memoriaEsplode) {
          // ⚠️ Non è un caso di scuola: in una finestra anonima con i cookie di
          // terze parti bloccati `localStorage` LANCIA invece di tornare null.
          Object.defineProperty(finestra, "localStorage", {
            get() {
              throw new Error("accesso negato");
            },
          });
        } else if (opzioni.memoria != null) {
          finestra.localStorage.setItem(CHIAVE_TEMA, opzioni.memoria);
        }
        if (opzioni.cookie != null) {
          finestra.document.cookie = `${CHIAVE_TEMA}=${encodeURIComponent(opzioni.cookie)}`;
        }
        if (opzioni.senzaMatchMedia) {
          Object.defineProperty(finestra, "matchMedia", { value: undefined });
        } else {
          Object.defineProperty(finestra, "matchMedia", {
            value: (query: string) => ({
              matches: query.includes("dark") && opzioni.sistemaScuro === true,
              media: query,
              addEventListener() {},
              removeEventListener() {},
            }),
          });
        }
      },
    },
  );
  const radice = dom.window.document.documentElement;
  return {
    tema: radice.getAttribute("data-tema"),
    scelta: radice.getAttribute("data-scelta-tema"),
    dark: radice.classList.contains("dark"),
    colorScheme: radice.style.colorScheme,
    contenutoEsistevaGia: dom.window.__contenutoAlMomento === true,
  };
};

describe("lo script d'avvio gira prima del contenuto della pagina", () => {
  it("CONTROLLO POSITIVO: al momento dell'esecuzione il contenuto non esiste ancora", () => {
    // Senza questa riga tutto il file misurerebbe soltanto «lo script funziona»,
    // che è la parte facile. È il controllo positivo della sonda.
    const esito = primoDisegno({ memoria: "notte" });
    assert.equal(
      esito.contenutoEsistevaGia,
      false,
      "lo script ha girato a contenuto già presente: non è più una difesa dal lampo",
    );
  });

  it("con «notte» in memoria la pagina nasce scura", () => {
    const esito = primoDisegno({ memoria: "notte", sistemaScuro: false });
    assert.equal(esito.tema, "notte");
    assert.equal(esito.scelta, "notte");
    assert.equal(esito.dark, true);
    assert.equal(esito.colorScheme, "dark");
  });

  it("con «giorno» in memoria la pagina nasce chiara anche se il sistema è al buio", () => {
    const esito = primoDisegno({ memoria: "giorno", sistemaScuro: true });
    assert.equal(esito.tema, "giorno");
    assert.equal(esito.dark, false);
  });

  it("con «sistema» segue il sistema operativo, in tutte e due le direzioni", () => {
    assert.equal(primoDisegno({ memoria: "sistema", sistemaScuro: true }).tema, "notte");
    assert.equal(primoDisegno({ memoria: "sistema", sistemaScuro: false }).tema, "giorno");
  });
});

describe("da dove viene la scelta quando la memoria non ce l'ha", () => {
  it("senza `localStorage` si legge il cookie", () => {
    // Serve davvero: il cookie è l'unica copia che il SERVER può vedere, ed è
    // quella che rende giusta la prima pagina di una visita nuova.
    const esito = primoDisegno({ cookie: "notte", sistemaScuro: false });
    assert.equal(esito.tema, "notte");
    assert.equal(esito.scelta, "notte");
  });

  it("`localStorage` vince sul cookie, perché è quello che l'utente ha toccato per ultimo", () => {
    const esito = primoDisegno({ memoria: "giorno", cookie: "notte", sistemaScuro: true });
    assert.equal(esito.tema, "giorno");
  });

  it("senza niente da nessuna parte vale «sistema»", () => {
    assert.equal(primoDisegno({ sistemaScuro: true }).scelta, "sistema");
    assert.equal(primoDisegno({ sistemaScuro: true }).tema, "notte");
    assert.equal(primoDisegno({ sistemaScuro: false }).tema, "giorno");
  });
});

describe("lo script non lascia mai la pagina senza tema", () => {
  it("un valore memorizzato non valido ripiega su «sistema»", () => {
    const esito = primoDisegno({ memoria: "dark", sistemaScuro: true });
    assert.equal(esito.scelta, "sistema", "«dark» non è una nostra scelta");
    assert.equal(esito.tema, "notte");
  });

  it("un cookie non valido non copre un `localStorage` valido né rompe il ripiego", () => {
    assert.equal(primoDisegno({ cookie: "%E0%A4%A", sistemaScuro: false }).tema, "giorno");
    assert.equal(primoDisegno({ cookie: "chiaro", sistemaScuro: true }).tema, "notte");
  });

  it("se `localStorage` lancia, la pagina resta usabile e segue il sistema", () => {
    const esito = primoDisegno({ memoriaEsplode: true, sistemaScuro: true });
    assert.equal(esito.tema, "notte", "il ripiego non ha applicato niente");
    assert.equal(esito.scelta, "sistema");
  });

  it("senza `matchMedia` non esplode: ripiega sul giorno", () => {
    const esito = primoDisegno({ senzaMatchMedia: true });
    assert.equal(esito.tema, "giorno");
    assert.equal(esito.scelta, "sistema");
  });
});

describe("lo script compresso e la funzione leggibile decidono la STESSA cosa", () => {
  for (const scelta of SCELTE_TEMA) {
    for (const sistemaScuro of [true, false]) {
      it(`«${scelta}» con sistema ${sistemaScuro ? "scuro" : "chiaro"}`, () => {
        const daScript = primoDisegno({ memoria: scelta, sistemaScuro });

        const dom = new JSDOM("<!doctype html><html><body></body></html>");
        const radice = dom.window.document.documentElement;
        applicaTemaAllaRadice(radice, scelta as SceltaTema, sistemaScuro);

        assert.equal(daScript.tema, radice.getAttribute("data-tema"));
        assert.equal(daScript.scelta, radice.getAttribute("data-scelta-tema"));
        assert.equal(daScript.dark, radice.classList.contains("dark"));
        assert.equal(daScript.colorScheme, radice.style.colorScheme);
      });
    }
  }
});
