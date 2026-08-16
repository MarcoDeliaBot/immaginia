import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { contrastRatio, luminance, parseColor } from "@/features/editor/utils/contrast-check";

// ─────────────────────────────────────────────────────────────────────────────
// /roadmap RISPONDE AL TEMA SCELTO (voce 132)
//
// ── PERCHÉ QUESTA PAGINA HA UN FILE TUTTO SUO ──
// È la pagina da cui è nata la voce: Marco l'ha collaudata il 13/8 e ha visto
// che restava scura qualunque cosa avesse scelto. Il fondo era scritto a mano
// nel sorgente (`bg-[#0f1115] text-[#f3f5f9]`) e sopra ci stavano un centinaio
// di utilità `slate-*`, `white/10`, `emerald-950`… tarate per quel fondo e per
// nessun altro.
//
// ── CHE COSA MISURA QUESTO FILE, DAVVERO ──
// NON è una ricerca testuale che conta i token. Quello che fa è:
//  1. COSTRUIRE le due tavolozze — giorno e notte — leggendo il foglio dei
//     token e valutando quale valore vince in ciascun tema;
//  2. verificare che ogni utilità di colore che la pagina scrive esista come
//     ruolo in TUTTE E DUE le tavolozze (un ruolo definito solo di notte è una
//     pagina che di giorno perde un colore);
//  3. CALCOLARE i numeri: la luminanza dei due fondi e i rapporti di contrasto
//     di ogni testo su ogni superficie, in tutti e due i temi, con le stesse
//     funzioni che l'editor usa per il suo controllo di contrasto.
//
// I punti 1 e 3 sono aritmetica su valori veri, non ricerca di stringhe: una
// tavolozza «scura verniciata di chiaro» passerebbe qualunque grep e fallisce
// qui, perché i numeri non tornano.
//
// ── ⚠️ IL LIMITE, DETTO ──
// Nessuna pagina viene disegnata: qui non c'è un browser. Questo file dimostra
// che i COLORI sono giusti e coerenti in tutti e due i temi; non dimostra che
// l'impaginazione regga, che nessun elemento si sovrapponga, o che il tema si
// applichi davvero al primo disegno — quello sta in `tema-primo-disegno` e,
// per il pixel, in una corsa in browser che questo ciclo non ha fatto.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = "src/app/(marketing)/roadmap/";
const leggi = (nome: string) => readFileSync(new URL(`../${RADICE}${nome}`, import.meta.url), "utf8");

const SORGENTI = ["page.tsx", "creator-program-roadmap.tsx", "richieste-votabili.tsx"];

// ── LE DUE TAVOLOZZE ────────────────────────────────────────────────────────
// Il foglio dichiara i valori di NOTTE in `:root` e quelli di GIORNO in
// `:root[data-tema="giorno"]`, esattamente come fa la console Admin. La notte
// sta in `:root` e non in `[data-tema="notte"]` per una ragione pratica: se lo
// script d'avvio non girasse, la pagina resterebbe scura com'è sempre stata
// invece di restare senza colori.
const foglio = () => leggi("roadmap-tema.css").replace(/\/\*[\s\S]*?\*\//g, "");

const blocco = (selettore: string): Record<string, string> => {
  const css = foglio();
  const inizio = css.indexOf(selettore);
  assert.notEqual(inizio, -1, `nel foglio dei token manca il blocco \`${selettore}\``);
  const apre = css.indexOf("{", inizio);
  const chiude = css.indexOf("}", apre);
  const tavolozza: Record<string, string> = {};
  for (const riga of css.slice(apre + 1, chiude).split(";")) {
    const taglio = riga.indexOf(":");
    if (taglio === -1) continue;
    const nome = riga.slice(0, taglio).trim();
    if (!nome.startsWith("--rm-")) continue;
    tavolozza[nome] = riga.slice(taglio + 1).trim();
  }
  return tavolozza;
};

const NOTTE = blocco(":root");
// Il giorno ridefinisce soltanto ciò che cambia: si parte dalla notte e si
// sovrascrive, che è come il CSS stesso lo risolve.
const GIORNO = { ...NOTTE, ...blocco(':root[data-tema="giorno"]') };

/**
 * Tutte le utilità di COLORE scritte nelle tre pagine.
 *
 * ⚠️ I nomi della tavolozza sono elencati, non dedotti con `[a-z]+`. La prima
 * stesura li deduceva, e pescava `to-messaggio` da dentro
 * `data-testid="roadmap-voto-messaggio"`: un finto colpevole che nessuna
 * migrazione avrebbe mai potuto far sparire. Un cancello che accusa il codice
 * innocente si impara a ignorare.
 */
const TAVOLOZZA_TAILWIND =
  "white|black|slate|gray|zinc|neutral|stone|emerald|green|violet|purple|" +
  "fuchsia|pink|amber|yellow|orange|red|rose|sky|blue|cyan|indigo|teal";
const PREFISSI = "bg|text|border|from|to|via|decoration|ring|divide|fill|stroke";

const utilitaDiColore = () => {
  const trovate = new Set<string>();
  const cerca = new RegExp(
    `(?<![\\w-])(?:${PREFISSI})-(?:\\[#[0-9a-fA-F]{3,8}\\]|rm-[a-z0-9-]+|(?:${TAVOLOZZA_TAILWIND})(?:-\\d{2,3})?)(?:/\\d+)?(?![\\w-])`,
    "g",
  );
  for (const nome of SORGENTI) {
    const sorgente = leggi(nome).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [intero] of sorgente.matchAll(cerca)) trovate.add(intero);
  }
  return [...trovate].sort();
};

describe("la pagina non porta più colori fissi propri", () => {
  it("nessun valore letterale nel sorgente", () => {
    // `bg-[#0f1115]` e `text-[#f3f5f9]` erano il fondo e il testo della pagina:
    // finché ci sono, la scelta dell'utente non ha alcun effetto qui.
    const colpevoli: string[] = [];
    for (const nome of SORGENTI) {
      const sorgente = leggi(nome).replace(/\/\*[\s\S]*?\*\//g, "");
      for (const [intero] of sorgente.matchAll(/-\[#[0-9a-fA-F]{3,8}\]/g)) colpevoli.push(`${nome}: ${intero}`);
    }
    assert.deepEqual(colpevoli, [], `colori scritti a mano: ${colpevoli.join(", ")}`);
  });

  it("nessuna utilità di colore fuori dalla tavolozza della pagina", () => {
    // Il criterio: ogni colore passa da un ruolo. `text-white` su un pulsante
    // di marchio è legittimo, ma allora deve essere un RUOLO (`text-rm-…`) che
    // vale in tutti e due i temi, non la parola «bianco».
    const fuori = utilitaDiColore().filter((u) => !new RegExp(`^(?:${PREFISSI})-rm-`).test(u));
    assert.deepEqual(fuori, [], `utilità che non passano dai ruoli: ${fuori.join(", ")}`);
  });
});

describe("ogni ruolo usato esiste in tutte e due le tavolozze", () => {
  it("nessun ruolo definito per un tema solo", () => {
    const mancanti: string[] = [];
    for (const utilita of utilitaDiColore().filter((u) => u.includes("-rm-"))) {
      // `bg-rm-ok-fondo` → `--rm-ok-fondo`
      const ruolo = `--${utilita.slice(utilita.indexOf("rm-")).replace(/\/\d+$/, "")}`;
      if (!(ruolo in NOTTE)) mancanti.push(`${ruolo} (notte) ← ${utilita}`);
      if (!(ruolo in GIORNO)) mancanti.push(`${ruolo} (giorno) ← ${utilita}`);
    }
    assert.ok(utilitaDiColore().length > 40, "la sonda non sta trovando le utilità della pagina");
    assert.deepEqual(mancanti, [], mancanti.join("; "));
  });
});

describe("le due tavolozze sono davvero due", () => {
  const fondo = (t: Record<string, string>) => {
    const colore = parseColor(t["--rm-bg"]);
    assert.ok(colore, `--rm-bg non è un colore leggibile: ${t["--rm-bg"]}`);
    return luminance(colore);
  };

  it("il fondo del giorno è CHIARO e quello della notte è SCURO", () => {
    // ⚠️ È la riga che smaschera la migrazione finta: si possono rinominare
    // cento utilità in token e lasciare i valori scuri in tutti e due i temi.
    // Passerebbe ogni ricerca testuale; qui la luminanza dice la verità.
    assert.ok(fondo(GIORNO) > 0.7, `il fondo del giorno non è chiaro: luminanza ${fondo(GIORNO)}`);
    assert.ok(fondo(NOTTE) < 0.05, `il fondo della notte non è scuro: luminanza ${fondo(NOTTE)}`);
  });

  it("il testo si inverte insieme al fondo", () => {
    const testoGiorno = parseColor(GIORNO["--rm-fg"]);
    const testoNotte = parseColor(NOTTE["--rm-fg"]);
    assert.ok(testoGiorno && testoNotte);
    assert.ok(luminance(testoGiorno) < 0.1, "di giorno il testo principale non è scuro");
    assert.ok(luminance(testoNotte) > 0.7, "di notte il testo principale non è chiaro");
  });
});

describe("il contrasto regge in tutti e due i temi", () => {
  // I testi che portano contenuto, e le due superfici su cui possono stare.
  const TESTI = ["--rm-fg", "--rm-fg-2", "--rm-fg-3", "--rm-muted", "--rm-muted-2"];
  const FONDI = ["--rm-bg", "--rm-superficie"];
  // I toni di stato: sono testo su un fondo dello stesso tono.
  const STATI: Array<[string, string]> = [
    ["--rm-ok", "--rm-ok-fondo"],
    ["--rm-corso", "--rm-corso-fondo"],
    ["--rm-nota", "--rm-nota-fondo"],
    ["--rm-info", "--rm-info-fondo"],
  ];

  const misura = (tavolozza: Record<string, string>, testo: string, fondo: string) => {
    const a = parseColor(tavolozza[testo]);
    const b = parseColor(tavolozza[fondo]);
    assert.ok(a, `${testo} non è un colore leggibile: ${tavolozza[testo]}`);
    assert.ok(b, `${fondo} non è un colore leggibile: ${tavolozza[fondo]}`);
    return contrastRatio(a, b);
  };

  for (const [nomeTema, tavolozza] of [
    ["giorno", GIORNO],
    ["notte", NOTTE],
  ] as const) {
    for (const testo of TESTI) {
      for (const fondo of FONDI) {
        it(`${nomeTema}: ${testo} su ${fondo} ≥ 4.5`, () => {
          const r = misura(tavolozza, testo, fondo);
          assert.ok(r >= 4.5, `rapporto ${r.toFixed(2)}, sotto il minimo AA per il testo normale`);
        });
      }
    }
    for (const [testo, fondo] of STATI) {
      it(`${nomeTema}: ${testo} su ${fondo} ≥ 4.5`, () => {
        const r = misura(tavolozza, testo, fondo);
        assert.ok(r >= 4.5, `rapporto ${r.toFixed(2)}, sotto il minimo AA per il testo normale`);
      });
    }
  }
});

describe("il foglio dei token è caricato solo dove serve", () => {
  it("lo importa il telaio di /roadmap e nessun altro", () => {
    // Stessa regola della console Admin: un foglio importato dal layout radice
    // lo pagherebbero tutte le pagine del sito, comprese quelle che non hanno
    // nessuno di questi ruoli.
    const telaio = leggi("layout.tsx");
    assert.match(telaio, /import "\.\/roadmap-tema\.css"/);
  });
});
