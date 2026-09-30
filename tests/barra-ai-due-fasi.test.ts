// ─────────────────────────────────────────────────────────────────────────────
// LA BARRA AI DELL'EDITOR, ANCHE LEI IN DUE TEMPI (23/8/2026).
//
// ── IL FATTO CHE QUESTE PROVE DIFENDONO ──
// Il 22 agosto la generazione ha fallito DIECI volte su dieci in dodici ore,
// sempre con `504 FUNCTION_INVOCATION_TIMEOUT` a 60,1 secondi. Il 23 agosto
// `/genera-immagini` è passata a due chiamate e la cura ha funzionato. La barra
// AI dell'editor era rimasta indietro: stessa rotta unica, stesso muro, e
// nessuna prova che se ne accorgesse.
//
// ── COSA STA QUI E COSA STA NEL BROWSER ──
// Qui c'è ciò che si può provare senza un browser: il TETTO con cui il
// programma molla un ritiro che non torna, che è una funzione pura, e la
// coerenza fra quel tetto e il muro della piattaforma. Chi tocca quali rotte, e
// che cosa vede una persona quando la rete cade in mezzo alle due fasi, si
// prova nel browser — `e2e/smoke-barra-ai-due-fasi.mjs` — perché sono domande
// sull'effetto, non sul sorgente.
//
// ⚠️ Una sola asserzione qui LEGGE il sorgente, ed è dichiarata: quale rotta
// chiama il programma. È la stessa forma usata in `generazione-due-fasi.test.ts`
// per la pagina, e serve a un caso preciso che il browser non copre — la rotta
// unica vecchia che torna dentro di soppiatto in una modifica futura.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  MURO_PIATTAFORMA_MS,
  tettoDelRitiroMs,
} from "@/features/ai/api/use-generate-image";

const SORGENTE_HOOK = "src/features/ai/api/use-generate-image.ts";

/**
 * Il sorgente SENZA i commenti.
 *
 * ⚠️ NON È PULIZIA, è la trappola scritta in `CLAUDE.md` e già pagata una
 * volta: un file curato spiega **perché** una cosa è stata tolta, quindi
 * contiene la cosa tolta. La prima versione di questa prova cercava
 * `response.json()` nel sorgente intero e trovava — giustamente — la riga del
 * commento che racconta il difetto del 22 agosto: rossa su un codice
 * corretto. Cercare in un sorgente commentato vuol dire chiedere «questa parola
 * c'è?» quando la domanda era «questo programma lo fa?».
 */
const senzaCommenti = (testo: string): string =>
  testo.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

describe("il tetto del ritiro: c'è, ed è più alto del muro", () => {
  it("⚠️ il muro si LEGGE dalla rotta, non si ricopia qui", () => {
    const rotta = readFileSync("src/app/api/[[...route]]/route.ts", "utf8");
    const trovato = /export const maxDuration = (\d+)/.exec(rotta);
    assert.ok(trovato, "non trovo più `maxDuration` in route.ts");
    const muroMs = Number(trovato[1]) * 1_000;

    // La costante nel programma AFFERMA il muro, perché dal browser quella
    // riga di `route.ts` non è leggibile. Questa prova è ciò che impedisce
    // all'affermazione di invecchiare in silenzio.
    assert.equal(
      MURO_PIATTAFORMA_MS,
      muroMs,
      `il muro è ${muroMs} ms ma la barra AI ne crede ${MURO_PIATTAFORMA_MS}`,
    );
  });

  it("⚠️ non molla MAI prima del muro, nemmeno se il servitore dicesse una sciocchezza", () => {
    // Il caso che conta: un servitore che dichiara un ascolto piccolo — per un
    // guasto suo o per una scadenza cambiata male. Senza il pavimento, il
    // browser mollerebbe una richiesta ancora viva e butterebbe via
    // un'immagine già disegnata e già pagata sulla quota condivisa.
    for (const assurdo of [0, 1, 500, 10_000, 59_999]) {
      assert.ok(
        tettoDelRitiroMs(assurdo) > MURO_PIATTAFORMA_MS,
        `con un ascolto dichiarato di ${assurdo} ms il tetto scende a ${tettoDelRitiroMs(assurdo)} ms, sotto il muro`,
      );
    }
    // E nemmeno quando il servitore non dice niente.
    assert.ok(tettoDelRitiroMs(undefined) > MURO_PIATTAFORMA_MS);
  });

  it("CONTROLLO POSITIVO: un ascolto lungo alza il tetto, non lo lascia dov'era", () => {
    // Se il tetto fosse una costante travestita da funzione, questa prova
    // sarebbe l'unica ad accorgersene: il giorno in cui il muro salisse e le
    // scadenze del ritiro con lui, un tetto fisso comincerebbe a tagliare.
    const corto = tettoDelRitiroMs(49_000);
    const lungo = tettoDelRitiroMs(300_000);
    assert.ok(lungo > corto, "un ascolto sei volte più lungo non alza il tetto");
    assert.ok(
      lungo > 300_000,
      "il tetto non lascia margine oltre l'ascolto dichiarato: mollerebbe sul filo",
    );
  });

  it("il tetto è un numero finito: un'attesa senza fine è il difetto, non il ripiego", () => {
    // ⚠️ È la domanda che questa cura esiste per chiudere. Un `fetch` senza
    // sveglia contro una rete APPESA — non caduta — non fallisce e non riesce:
    // resta in sospeso, e con lui lo strato d'attesa sul foglio. L'editor
    // direbbe «sto lavorando» per sempre.
    for (const caso of [undefined, 0, 49_000]) {
      const tetto = tettoDelRitiroMs(caso);
      assert.ok(Number.isFinite(tetto), `tetto non finito per ${caso}`);
      assert.ok(tetto > 0, `tetto non positivo per ${caso}`);
    }
  });
});

describe("la barra AI chiama le DUE rotte, e non più quella unica", () => {
  const sorgente = senzaCommenti(readFileSync(SORGENTE_HOOK, "utf8"));

  it("accoda e ritira, tutti e due", () => {
    // (453) Il MEZZO è cambiato, non la mappa: le due rotte ora si leggono
    // nelle stringhe che il condotto (`postaAi`) spedisce. `[^()]*` attraversa
    // il parametro di tipo del generico; l'intenzione della prova resta quella
    // di sempre: la barra accoda, e poi ritira una volta sola.
    assert.match(
      sorgente,
      /postaAi[^()]*\(\s*"\/api\/ai\/generate-image\/avvia"/,
      "la barra AI non accoda: manca la chiamata ad `avvia`",
    );
    assert.match(
      sorgente,
      /postaAi[^()]*\(\s*"\/api\/ai\/generate-image\/ritira"/,
      "la barra AI non ritira: manca la chiamata a `ritira`",
    );
  });

  it("⚠️ e la rotta unica non è più chiamata da qui", () => {
    // La rotta `/generate-image` esiste ancora nel servitore, e va bene: quello
    // che non deve tornare è una superficie che ci sbatte dentro il muro.
    // Si cerca la CHIAMATA, non il nome: il nome compare in ogni riga di questo
    // file, comprese le due rotte nuove.
    const chiamateUniche = sorgente.match(
      /postaAi[^()]*\(\s*"\/api\/ai\/generate-image",/g,
    );
    assert.equal(
      chiamateUniche,
      null,
      `la barra AI chiama ancora la rotta unica: ${chiamateUniche?.join(", ")}`,
    );
  });

  it("CONTROLLO POSITIVO: il corpo si legge come TESTO, in un posto solo", () => {
    // (453) Il «posto solo» è il CONDOTTO: la barra delega (`postaAi`) e non
    // legge più nessun corpo per conto suo. Il 22/8 resta la storia del perché:
    // `.json()` su una pagina d'errore della piattaforma SOLLEVA, e
    // quell'eccezione è finita in faccia a una persona.
    assert.match(sorgente, /postaAi[^()]*\(/, "la barra non passa dal condotto");
    // ⚠️ CONTROLLO POSITIVO SUL FILTRO, non sul programma: un `senzaCommenti`
    // troppo avido cancellerebbe anche il codice, e allora QUALUNQUE ricerca
    // qui sotto direbbe «non c'è» — cioè verde per il motivo sbagliato.
    assert.ok(
      senzaCommenti("/* response.json() */ const vivo = 1; // response.json()").includes("const vivo = 1"),
      "il filtro dei commenti si mangia anche il codice",
    );
    assert.ok(
      !senzaCommenti("/* response.json() */ const vivo = 1;").includes("json"),
      "il filtro dei commenti non toglie i commenti: la ricerca qui sotto non vuol dire niente",
    );
    const json = sorgente.match(/response\.json\(\)|avvio\.json\(\)/g);
    assert.equal(json, null, `qualcuno legge di nuovo il corpo come JSON: ${json?.join(", ")}`);
  });
});
