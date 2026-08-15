import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { JSDOM } from "jsdom";
import * as ReactNS from "react";

import { CODICI_LINGUA, type Lang } from "../src/lib/i18n/lingue";
import {
  FAMIGLIE_ICONE,
  TOTALE_ICONE,
} from "../src/features/editor/utils/icone-licenze";

// ─────────────────────────────────────────────────────────────────────────────
// LA NOTA SULLE LICENZE DELLE ICONE PARLA ITALIANO A TUTTI (#138, correzione)
//
// ── IL DIFETTO ──
// `shape-sidebar.tsx` scrive a schermo, LETTERALE, «Tabler e Bootstrap: MIT ·
// Material: Apache 2.0». Non passa dal dizionario: chi apre lo Studio in
// tedesco, giapponese o arabo legge il resto del pannello nella propria lingua
// e quella riga in italiano. Sono 35 lingue su 36.
//
// ── PERCHE' QUESTE PROVE ESISTONO IN QUESTA FORMA ──
// Le due prove che c'erano — `tests/icone-animate.test.ts` e la sezione 1 di
// `e2e/smoke-icone-libreria.mjs` — CRISTALLIZZAVANO la frase italiana: la
// cercavano esatta e uscivano verdi. Una prova che congela il difetto lo rende
// permanente, perche' correggerlo diventa «rompere i test».
//
// Qui non si cerca nessuna stringa nel sorgente. Si MONTA il pannello vero in
// jsdom, si scrive nel campo di ricerca con un evento `input` autentico — e'
// l'unico modo di arrivare alla nota, che vive dietro `qq.length >= 2` — e si
// legge il DOM cambiando lingua con il motore i18n di produzione.
//
// ── I CONTROLLI POSITIVI ──
// «La nota e' italiana» e' una misura credibile solo se la misura e' viva.
// Quattro controlli lo dimostrano prima di ogni asserzione: il pannello si e'
// MONTATO, lo STATO della ricerca e' cambiato, la nota e' stata RAGGIUNTA, e il
// DIZIONARIO di ogni lingua e' ARRIVATO (il titolo accanto e' tradotto). Se un
// giorno il cambio lingua si rompe, rosso e' quello, e dice che e' rotta la
// sonda e non il prodotto.
//
// ── ⚠️ IL BANCO, E PERCHE' NON TOCCA IL PRODOTTO ──
// `tsconfig.json` dice `"jsx": "preserve"`: Next compila con la trasformazione
// AUTOMATICA, `tsx` con quella CLASSICA, che emette `React.createElement` e
// pretende `React` in ambito. I 65 `.tsx` dell'editor importano solo hook con
// nomi. Invece di aggiungere un import al prodotto per far contento un banco di
// prova, il banco fornisce la globale che la trasformazione classica si aspetta.
// ─────────────────────────────────────────────────────────────────────────────

// ── il banco: DOM prima di qualunque modulo di prodotto ──────────────────────
const dom = new JSDOM('<!doctype html><html><body><div id="radice"></div></body></html>', {
  url: "https://immaginia.test/",
  pretendToBeVisual: true,
});
const finestra = dom.window as unknown as Record<string, unknown>;
globalThis.window = dom.window as unknown as Window & typeof globalThis;
globalThis.document = dom.window.document;
for (const nome of [
  "Document",
  "HTMLDocument",
  "HTMLElement",
  "HTMLCanvasElement",
  "HTMLInputElement",
  "Element",
  "Node",
  "NodeList",
  "Event",
  "UIEvent",
  "MouseEvent",
  "KeyboardEvent",
  "CustomEvent",
  "DOMRect",
  "MutationObserver",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "SVGElement",
  "Image",
  "navigator",
] as const) {
  const valore = finestra[nome];
  if (valore) Object.defineProperty(globalThis, nome, { value: valore, configurable: true });
}
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { value: true, configurable: true });
Object.defineProperty(globalThis, "React", { value: ReactNS, configurable: true });

class Ridimensionamento {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(globalThis, "ResizeObserver", { value: Ridimensionamento, configurable: true });
finestra.ResizeObserver = Ridimensionamento;
finestra.matchMedia = () => ({
  matches: false,
  media: "",
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
});

// `charts.ts` misura il testo su una tela: in jsdom la tela non disegna.
const contesto = new Proxy(
  { measureText: (testo: string) => ({ width: testo.length * 8 }) } as Record<string, unknown>,
  {
    get: (obiettivo, chiave) =>
      chiave in obiettivo ? obiettivo[chiave as string] : () => undefined,
  },
);
Object.defineProperty(
  (finestra.HTMLCanvasElement as typeof HTMLCanvasElement).prototype,
  "getContext",
  { value: () => contesto, configurable: true },
);

// ── che cosa la nota deve dire, letto dai pacchetti INSTALLATI ───────────────
// `node_modules/react-icons/LICENSE` righe 28-29, 55-56, 91-92, e la tabella
// del README righe 76, 85, 97. Il PACCHETTO e' MIT (`package.json` riga 9), ma
// il suo stesso LICENSE avverte che le icone vengono da progetti diversi: la
// licenza del pacchetto non e' la licenza degli ASSET, e la nota deve dirle
// tutte e due senza accorparle.
const FAMIGLIE_ATTESE = [
  { nome: "Tabler Icons", licenza: "MIT" },
  { nome: "Bootstrap Icons", licenza: "MIT" },
  { nome: "Material Design Icons", licenza: "Apache-2.0" },
] as const;
const PACCHETTO_ATTESO = "react-icons";

// La frase cablata oggi. Serve a UN SOLO scopo: provare che il rilevatore la
// vedrebbe. Nessuna asserzione la pretende, ne' la vieta per confronto diretto.
const FRASE_CABLATA_OGGI = "Tabler e Bootstrap: MIT · Material: Apache 2.0";

// ── il rilevatore di italiano rimasto dove l'italiano non c'entra ────────────
// Parole di almeno cinque lettere, tolte quelle tecniche: i nomi delle famiglie
// e del pacchetto sono nomi propri, restano uguali ovunque e non sono una
// perdita di traduzione.
const TECNICHE = new Set([
  "react",
  "icons",
  "tabler",
  "bootstrap",
  "material",
  "design",
  "apache",
]);
const paroleSignificative = (testo: string) =>
  (testo.toLowerCase().match(/\p{L}+/gu) ?? []).filter(
    (parola) => parola.length >= 5 && !TECNICHE.has(parola),
  );
const perdite = (nota: string, marcatori: Set<string>) =>
  paroleSignificative(nota).filter((parola) => marcatori.has(parola));

/** Il nome accessibile di un elemento, per come lo calcolerebbe un lettore. */
const nomeAccessibile = (elemento: Element | null): string | null => {
  if (!elemento) return null;
  const diretto = elemento.getAttribute("aria-label");
  if (diretto && diretto.trim()) return diretto.trim();
  const riferimenti = elemento.getAttribute("aria-labelledby");
  if (riferimenti) {
    const testo = riferimenti
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
    if (testo) return testo;
  }
  return null;
};

/**
 * Il nome accessibile di un CONTROLLO, nell'ordine in cui lo calcola un lettore:
 * `aria-label`, poi `aria-labelledby`, poi il contenuto, poi `title`.
 */
const nomeDelControllo = (elemento: Element): string => {
  const diretto = nomeAccessibile(elemento);
  if (diretto) return diretto;
  const contenuto = elemento.textContent?.trim();
  if (contenuto) return contenuto;
  return (elemento.getAttribute("title") ?? "").trim();
};

let nomeDelCampoRicerca = "";
const nomiIconeCurate: string[] = [];
const nomiIconeLibreria: string[] = [];

type Misura = {
  nota: string;
  titolo: string | null;
  ruolo: string | null;
  nome: string | null;
  dizionarioArrivato: boolean;
  totale: string;
};

const misure = new Map<Lang, Misura>();
const montaggio = {
  campoTrovato: false,
  sezioneACampoVuoto: true,
  valoreCampo: "",
  sezioneDopo: false,
};
let smonta: () => void = () => {};

before(async () => {
  const React = await import("react");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { ShapeSidebar } = await import("../src/features/editor/components/shape-sidebar");
  const { setLang } = await import("../src/lib/i18n");

  // ⚠️ IN PRODUZIONE QUESTO LO FA LA PAGINA CHE OSPITA L'EDITOR.
  // `en-editor.ts` sta FUORI da `en.ts` (voce 32): le sue chiavi raggiungono il
  // ripiego inglese solo quando la superficie le registra, e lo fanno le quattro
  // pagine che montano l'editor (`src/app/demo/page.tsx` e le altre). Qui si
  // monta il solo pannello, quindi il banco fa la stessa cosa che fa la pagina.
  // Senza questa riga l'inglese cade sul NOME GREZZO della chiave — ed e'
  // esattamente cio' che R4b ha misurato al primo giro dopo la correzione.
  // Che in produzione la registrazione ci sia davvero lo sorveglia PC7.
  const { registraDizionarioExtra } = await import("../src/lib/i18n/extra");
  const { enEditor } = await import("../src/lib/i18n/en-editor");
  registraDizionarioExtra(enEditor);

  const radice = createRoot(document.getElementById("radice") as HTMLElement);
  smonta = () => radice.unmount();

  await act(async () => {
    radice.render(
      React.createElement(ShapeSidebar, {
        editor: undefined,
        activeTool: "shapes",
        onChangeActiveTool: () => {},
      }),
    );
  });

  const campo = document.querySelector('[data-testid="shapes-search"]') as HTMLInputElement | null;
  montaggio.campoTrovato = campo !== null;
  if (campo) nomeDelCampoRicerca = nomeDelControllo(campo);
  montaggio.sezioneACampoVuoto = document.querySelector('[data-testid="library-section"]') !== null;

  // Un evento `input` vero: il campo e' controllato da React, quindi si scrive
  // con il setter nativo e si lascia risalire l'evento, come farebbe una persona.
  const descrittore = Object.getOwnPropertyDescriptor(
    (finestra.HTMLInputElement as typeof HTMLInputElement).prototype,
    "value",
  );
  await act(async () => {
    descrittore?.set?.call(campo, "cl");
    campo?.dispatchEvent(new (finestra.Event as typeof Event)("input", { bubbles: true }));
  });
  montaggio.valoreCampo = campo?.value ?? "";
  montaggio.sezioneDopo = document.querySelector('[data-testid="library-section"]') !== null;

  // ── LE DUE GRIGLIE DI ICONE, UNA ACCANTO ALL'ALTRA ──────────────────────
  // Stessa forma, stessa pagina, due esiti diversi: e' la ragione per cui la
  // misura sta qui e non altrove. La griglia della LIBRERIA da' un nome ai suoi
  // pulsanti (`title`); quella delle icone CURATE no, e un lettore di schermo
  // annuncia soltanto «pulsante» quarantotto volte.
  for (const bottone of Array.from(document.querySelectorAll("button[data-testid]"))) {
    const testid = bottone.getAttribute("data-testid") ?? "";
    if (/^icon-\d+$/.test(testid)) nomiIconeCurate.push(nomeDelControllo(bottone));
    if (testid === "lib-icon") nomiIconeLibreria.push(nomeDelControllo(bottone));
  }

  const leggiNota = () => document.querySelector('[data-testid="icon-library-licenses"]');
  const leggiTitolo = () =>
    document.querySelector('[data-testid="library-section"] p')?.textContent ?? null;

  // Attesa LIMITATA e a uscita anticipata: il dizionario di una lingua arriva
  // con un import() dinamico. Non e' un timeout gonfiato, e' un polling che
  // finisce appena la condizione e' vera.
  const attendi = async (condizione: () => boolean) => {
    for (let giro = 0; giro < 80; giro += 1) {
      if (condizione()) return true;
      await act(async () => {
        await new Promise((risolvi) => setTimeout(risolvi, 25));
      });
    }
    return condizione();
  };

  await act(async () => {
    setLang("en");
  });
  await attendi(() => leggiTitolo() !== null);
  const titoloInglese = leggiTitolo();

  for (const lingua of CODICI_LINGUA) {
    await act(async () => {
      setLang(lingua);
    });
    const arrivato =
      lingua === "en" ? true : await attendi(() => leggiTitolo() !== titoloInglese);
    const nodo = leggiNota();
    misure.set(lingua, {
      nota: nodo?.textContent ?? "",
      titolo: leggiTitolo(),
      ruolo: nodo?.getAttribute("role") ?? null,
      nome: nomeAccessibile(nodo),
      dizionarioArrivato: arrivato,
      totale:
        document.querySelector('[data-testid="icon-motion-picker"] p')?.textContent ?? "",
    });
  }
});

after(() => {
  smonta();
  (finestra.close as (() => void) | undefined)?.call(dom.window);
});

const nota = (lingua: Lang) => misure.get(lingua)?.nota ?? "";
const elenco = (righe: string[], quante = 8) =>
  righe.length > quante ? righe.slice(0, quante).concat(`… e altre ${righe.length - quante}`) : righe;

describe("#138 · la nota licenze della libreria icone", () => {
  // ── CONTROLLI POSITIVI: la misura e' viva ─────────────────────────────────
  it("PC1 · il pannello si e' montato, e a campo vuoto la libreria non si disegna", () => {
    assert.ok(
      montaggio.campoTrovato,
      "il campo di ricerca non e' nel DOM: il pannello non si e' montato",
    );
    assert.equal(
      montaggio.sezioneACampoVuoto,
      false,
      "la sezione libreria compare senza che nessuno abbia cercato",
    );
  });

  it("PC2 · lo stato della ricerca e' cambiato davvero", () => {
    assert.equal(montaggio.valoreCampo, "cl", "l'evento input non ha aggiornato lo stato");
    assert.ok(montaggio.sezioneDopo, "dopo due lettere la sezione libreria deve esserci");
  });

  it("PC3 · la nota e' stata raggiunta in tutte le lingue", () => {
    const vuote = CODICI_LINGUA.filter((lingua) => nota(lingua).trim().length === 0);
    assert.deepEqual(vuote, [], "in queste lingue la nota non e' stata raggiunta");
  });

  it("PC4 · il dizionario di ogni lingua e' arrivato (il titolo accanto e' tradotto)", () => {
    const ferme = CODICI_LINGUA.filter((lingua) => !misure.get(lingua)?.dizionarioArrivato);
    assert.deepEqual(ferme, [], "dizionari non caricati: e' rotta la sonda, non il prodotto");
  });

  it("PC5 · le lingue sono 36 e vengono dall'elenco di produzione", () => {
    assert.equal(CODICI_LINGUA.length, 36);
    assert.equal(misure.size, 36);
  });

  it("PC6 · il rilevatore di italiano vedrebbe davvero un residuo", () => {
    const marcatori = new Set(
      paroleSignificative(
        "Ridistribuite tramite react-icons (MIT); ogni famiglia conserva la propria licenza:",
      ),
    );
    assert.ok(marcatori.size >= 4, "il rilevatore non ha estratto abbastanza marcatori");
    assert.ok(
      perdite("Verteilt uber react-icons (MIT); ogni famiglia conserva la propria Lizenz:", marcatori)
        .length > 0,
      "un residuo italiano dentro una frase tedesca NON e' stato visto: rilevatore rotto",
    );
    assert.deepEqual(
      perdite("Verteilt uber react-icons (MIT); jede Familie behaelt ihre eigene Lizenz:", marcatori),
      [],
      "una frase tedesca sana e' stata segnalata: rilevatore troppo largo",
    );
    assert.ok(
      FRASE_CABLATA_OGGI.includes("Tabler"),
      "la frase cablata di riferimento non e' piu' quella osservata",
    );
  });

  it("PC7 · in produzione l'editor registra davvero il suo pezzo di dizionario", () => {
    // ⚠️ Questa e' l'UNICA asserzione statica del file, e misura una cosa sola:
    // che le pagine che ospitano l'editor chiamino `registraDizionarioExtra`.
    // Non prova nessun comportamento — serve a impedire che la riga aggiunta al
    // banco qui sopra copra un giorno una registrazione sparita dal prodotto.
    const ospiti = [
      "src/app/demo/page.tsx",
      "src/app/dev/color-preview/page.tsx",
    ];
    const senza = ospiti.filter(
      (percorso) => !readFileSync(percorso, "utf8").includes("registraDizionarioExtra(enEditor)"),
    );
    assert.deepEqual(senza, [], "queste pagine non registrano piu' en-editor");
  });

  // ── N · IL TOTALE MOSTRATO VIENE DAL MANIFEST, E SI LEGGE NELLA LINGUA ───
  // Il pannello scriveva «12.294 · SVG» a mano. Due difetti in una riga:
  //  · il numero non veniva da `FAMIGLIE_ICONE`, quindi poteva restare fermo
  //    mentre il pacchetto cambiava — e nessuno se ne sarebbe accorto;
  //  · «12.294» e' formattazione italiana, servita a tutte e 36 le lingue: per
  //    chi legge in inglese quel testo dice «dodici virgola due-nove-quattro».
  const atteso = (lingua: Lang) => TOTALE_ICONE.toLocaleString(lingua) + " · SVG";

  it("N0 · la misura e' viva e sa distinguere (controllo positivo)", () => {
    assert.equal(
      TOTALE_ICONE,
      FAMIGLIE_ICONE.reduce((somma, f) => somma + f.icone, 0),
      "il totale non e' la somma delle famiglie del manifest",
    );
    const vuoti = CODICI_LINGUA.filter((l) => (misure.get(l)?.totale ?? "").trim() === "");
    assert.deepEqual(vuoti, [], "il riquadro col totale non e' stato raggiunto");
    const forme = new Set(CODICI_LINGUA.map((l) => TOTALE_ICONE.toLocaleString(l)));
    assert.ok(
      forme.size >= 2,
      "se tutte le lingue formattassero uguale, N2 non saprebbe distinguere un letterale da un valore derivato",
    );
  });

  it("N1 · inglese e italiano formattano il totale in modo diverso", () => {
    const it = misure.get("it")?.totale ?? "";
    const en = misure.get("en")?.totale ?? "";
    assert.notEqual(it, en, "italiano e inglese mostrano la stessa stringa: il numero e' cablato");
    assert.equal(it, atteso("it"), "italiano");
    assert.equal(en, atteso("en"), "inglese");
  });

  it("N2 · in tutte e 36 le lingue il totale e' quello derivato dal manifest", () => {
    const sbagliate = CODICI_LINGUA.filter((l) => (misure.get(l)?.totale ?? "") !== atteso(l)).map(
      (l) => l + ": mostra " + JSON.stringify(misure.get(l)?.totale ?? "") + " invece di " + JSON.stringify(atteso(l)),
    );
    assert.deepEqual(elenco(sbagliate), [], sbagliate.length + " lingue mostrano un totale non derivato");
  });

  // ── A · I NOMI ACCESSIBILI DELLE DUE GRIGLIE DI ICONE ────────────────────
  it("A0 · le due griglie sono state raggiunte (controllo positivo)", () => {
    assert.ok(nomiIconeCurate.length > 0, "nessuna icona curata resa: la misura non ha visto niente");
    assert.ok(nomiIconeLibreria.length > 0, "nessuna icona di libreria resa: la misura non ha visto niente");
  });

  it("A3 · il campo che apre la libreria ha un nome accessibile", () => {
    // ⚠️ UN `placeholder` NON E' UN NOME. Sparisce appena si scrive, e i lettori
    // di schermo non lo trattano come etichetta. Questo campo e' l'UNICA porta
    // per la libreria da 12.294 icone: senza nome, chi naviga a voce trova un
    // campo di testo muto in mezzo al pannello.
    assert.ok(
      nomeDelCampoRicerca.length > 0,
      "il campo di ricerca del pannello Elementi non ha nome accessibile",
    );
  });

  it("A1 · la griglia accanto (libreria) da un nome a ogni pulsante", () => {
    const senza = nomiIconeLibreria.filter((n) => n.length === 0);
    assert.equal(
      senza.length,
      0,
      "su " + nomiIconeLibreria.length + " icone di libreria, " + senza.length + " senza nome",
    );
  });

  it("A2 · anche le icone curate danno un nome a ogni pulsante", () => {
    const senza = nomiIconeCurate.filter((n) => n.length === 0);
    assert.equal(
      senza.length,
      0,
      "su " + nomiIconeCurate.length + " icone curate, " + senza.length +
        " sono pulsanti senza nome: un lettore di schermo annuncia solo «pulsante»",
    );
  });

  // ── R1 · nessuna lingua straniera legge l'italiano ────────────────────────
  it("R1 · nessuna delle 35 lingue non italiane rende la frase italiana", () => {
    const italiana = nota("it");
    const uguali = CODICI_LINGUA.filter(
      (lingua) => lingua !== "it" && nota(lingua) === italiana,
    );
    assert.deepEqual(
      elenco(uguali.map(String)),
      [],
      "queste lingue leggono la frase italiana: " + JSON.stringify(italiana),
    );
  });

  it("R1b · nessuna parola italiana sopravvive dove l'italiano non c'entra", () => {
    const marcatori = new Set(paroleSignificative(nota("it")));
    const sporche = CODICI_LINGUA.filter(
      (lingua) => lingua !== "it" && perdite(nota(lingua), marcatori).length > 0,
    ).map((lingua) => lingua + ": " + perdite(nota(lingua), marcatori).join(", "));
    assert.deepEqual(elenco(sporche), [], "parole italiane rimaste in altre lingue");
  });

  // ── R2 · l'attribuzione e' completa, per famiglia, e non accorpa ──────────
  it("R2 · ogni famiglia e' nominata con la SUA licenza, in tutte le lingue", () => {
    const mancanti: string[] = [];
    for (const lingua of CODICI_LINGUA) {
      const testo = nota(lingua);
      for (const famiglia of FAMIGLIE_ATTESE) {
        if (!testo.includes(famiglia.nome + ": " + famiglia.licenza)) {
          mancanti.push(lingua + " · manca «" + famiglia.nome + ": " + famiglia.licenza + "»");
        }
      }
    }
    assert.deepEqual(elenco(mancanti), [], "attribuzioni incomplete: " + mancanti.length);
  });

  it("R2b · la licenza del PACCHETTO non e' confusa con quella degli asset", () => {
    const senza = CODICI_LINGUA.filter((lingua) => !nota(lingua).includes(PACCHETTO_ATTESO));
    assert.deepEqual(
      elenco(senza.map(String)),
      [],
      "queste lingue non nominano chi ridistribuisce le icone: " + PACCHETTO_ATTESO,
    );
  });

  it("R2c · i token tecnici sono esatti: Apache-2.0, non Apache 2.0", () => {
    const sbagliate = CODICI_LINGUA.filter((lingua) => !nota(lingua).includes("Apache-2.0"));
    assert.deepEqual(elenco(sbagliate.map(String)), [], "il token SPDX non e' in forma esatta");
  });

  // ── R3 · la nota ha un nome accessibile ───────────────────────────────────
  it("R3 · la nota espone un nome accessibile e un ruolo che lo porta", () => {
    const senzaNome = CODICI_LINGUA.filter(
      (lingua) => (misure.get(lingua)?.nome ?? "").trim().length === 0,
    );
    assert.deepEqual(elenco(senzaNome.map(String)), [], "la nota non ha nome accessibile");
    const senzaRuolo = CODICI_LINGUA.filter(
      (lingua) => !["note", "group", "region"].includes(misure.get(lingua)?.ruolo ?? ""),
    );
    assert.deepEqual(
      elenco(senzaRuolo.map(String)),
      [],
      "senza un ruolo, il nome accessibile non arriva a chi legge con un lettore",
    );
  });

  // ── R4 · viene dal dizionario di quella lingua ────────────────────────────
  it("R4 · nessuna lingua ripiega sull'inglese", () => {
    const inglese = nota("en");
    const ripiegate = CODICI_LINGUA.filter(
      (lingua) => lingua !== "en" && nota(lingua) === inglese,
    );
    assert.deepEqual(elenco(ripiegate.map(String)), [], "queste lingue leggono la frase inglese");
  });

  it("R4b · a schermo non finisce mai il nome grezzo di una chiave", () => {
    const grezze = CODICI_LINGUA.filter((lingua) => /^[a-z][a-z0-9.]*$/.test(nota(lingua).trim()));
    assert.deepEqual(elenco(grezze.map(String)), [], "una chiave non tradotta e' finita a schermo");
  });
});
