// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO DEI TEMPI — un finto fornitore che ci mette esattamente quello che
// gli diciamo noi (23/8/2026, voce del muro dei 60 secondi).
//
//   npm run test:banco-tempi
//
// ── PERCHÉ ESISTE ──
// Il muro dei 60 secondi è stato curato spezzando la generazione in due fasi:
// si accoda (`accodaSuSpace`) e poi si ritira (`ritiraDaSpace`), così ognuna
// delle due ha i suoi sessanta secondi interi. La cura è scritta, commentata e
// provata dal lato della FORMA — chi viene contattato, quante volte, con quale
// intestazione: `tests/generazione-due-fasi.test.ts` fa esattamente quello.
//
// Quello che nessuna prova poteva ancora dire è il **tempo**. Il finto
// fornitore di quelle prove risponde all'istante, quindi non può rispondere a
// nessuna delle domande che il 22 agosto ci hanno tenuti fermi dodici ore:
// dopo quanto ci arrendiamo, quale delle due chiamate rischia il muro, che cosa
// legge la persona mentre aspetta. E misurarlo contro lo Space vero non è una
// prova: è un sondaggio su un servizio gratuito e condiviso che oggi ci mette
// due secondi e domani novanta, e che una prova non può nemmeno raggiungere in
// un ambiente senza rete.
//
// Qui il fornitore è finto e i suoi ritardi li decidiamo noi. Le domande hanno
// un numero, e il numero è ripetibile.
//
// ── LA SCALA DEL TEMPO, E PERCHÉ NON È UN TRUCCO ────────────────────────────
// **Un secondo del prodotto vale dieci millisecondi qui dentro** (`SCALA`).
// Non è una simulazione dei tempi: è la stessa macchina a orologeria fatta
// girare più in fretta. Le sveglie che scattano sono quelle VERE
// (`AbortSignal.timeout` dentro `flux-space.ts`), il ramo di codice che si
// percorre è quello vero, e `sveglia.aborted` risponde per davvero.
//
// Due orologi, e vanno tenuti distinti o i numeri non vogliono dire niente:
//   · le **scadenze** che passiamo al codice sono in millisecondi REALI
//     (`inScala`), perché `AbortSignal.timeout` vive nel tempo della macchina;
//   · l'**orologio** che passiamo al codice (`adesso`) restituisce millisecondi
//     del PRODOTTO, cioè moltiplicati per la scala. È ciò che permette a questo
//     file di dire «il ritiro si è arreso a 42.000 ms» e di confrontarlo con il
//     muro di 60.000 senza ricopiare né l'uno né l'altro.
// L'unico posto in cui i due orologi si incontrano è il dettaglio del guasto
// («mollata da noi dopo 420 ms»): quel 420 è reale, ed è la scadenza in scala.
//
// ── SENZA RETE, E DIMOSTRATO ────────────────────────────────────────────────
// L'unico `fetch` che il codice vede è quello costruito qui. Se un indirizzo
// non fosse quello dello Space, il finto fornitore **solleva** invece di
// rispondere: non è un controllo di igiene, è la garanzia che questo file non
// possa diventare rosso perché è caduta la linea.
//
// ── ⚠️ IL CONTROLLO POSITIVO ───────────────────────────────────────────────
// Un banco che dice sempre verde è peggio di nessun banco. In fondo al file
// c'è un caso **truccato** — un fornitore che ci mette 70 secondi dove il
// codice ne regge 42 — dichiarato riuscito. Il banco lo esegue, e pretende di
// vederlo ROSSO: se quel caso passasse, lo strumento non saprebbe distinguere
// una cura che regge da una che non c'è, e il banco fallisce dicendolo.
// È lo stesso principio del bianco-su-nero che deve dare 21,00 prima di
// credere a una sonda di contrasto.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from "node:fs";

import {
  accodaSuSpace,
  ritiraDaSpace,
  generaConSpace,
  spiegaGuastoSpace,
  rigaDeiTempi,
  SCADENZE_RITIRO,
  SCADENZE_SPACE,
  SCADENZA_RITIRO_MS,
  SPACE_HOST as HOST_DAL_CODICE,
  type ScadenzeSpace,
  type EsitoSpace,
  type EsitoAccodamento,
} from "../src/lib/server/flux-space";
import { fraseDiAttesa, spiegaRisposta } from "../src/lib/frasi-generazione";

// ═════════════════════════════════════════════════════════════════════════════
// GLI STRUMENTI DEL BANCO
// ═════════════════════════════════════════════════════════════════════════════

/** Un secondo del prodotto = dieci millisecondi qui. */
const SCALA = 100;

/** Da millisecondi del prodotto a millisecondi di questa macchina. */
const reali = (delProdotto: number): number => delProdotto / SCALA;

/** Le scadenze vere, rimpicciolite: restano le stesse proporzioni. */
const inScala = (s: ScadenzeSpace): ScadenzeSpace => ({
  invioMs: reali(s.invioMs),
  flussoMs: reali(s.flussoMs),
  scaricamentoMs: reali(s.scaricamentoMs),
});

/**
 * L'orologio che diamo al codice: parte da zero e conta in millisecondi del
 * PRODOTTO. `performance.now()` e non `Date.now()` perché la granularità di un
 * millisecondo, moltiplicata per cento, diventerebbe un errore di cento
 * millisecondi del prodotto su ogni singola lettura.
 */
const orologio = (): (() => number) => {
  const partenza = performance.now();
  return () => Math.round((performance.now() - partenza) * SCALA);
};

/**
 * ⚠️ L'HOST SI AFFERMA QUI, A MANO, e poi si confronta con quello del codice.
 * Importarlo e basta vorrebbe dire che il giorno in cui qualcuno cambia
 * indirizzo il banco lo segue in silenzio, e il finto fornitore continuerebbe a
 * rispondere «giusto» a un indirizzo che nessuno ha più guardato.
 */
const SPACE_HOST = "black-forest-labs-flux-1-schnell.hf.space";

const TOKEN_FINTO = "hf_finto-banco-tempi-QUESTO-NON-DEVE-MAI-USCIRE";

const EVENTO_FINTO = "evento-finto-del-banco";

/**
 * Quanto aspetta un fornitore che «non risponde mai», prima che il banco si
 * arrenda per conto suo.
 *
 * ⚠️ Non è `Infinity` e non è una promessa che non si risolve: un ciclo di
 * eventi senza niente da fare esce, e la prova morirebbe con un messaggio che
 * parla di promesse invece che di sveglie. Trenta minuti del prodotto — cioè
 * diciotto secondi qui — sono un'eternità rispetto ai 42 secondi che il codice
 * concede, quindi se questo timer scatta è perché la sveglia NON ha suonato: è
 * un difetto vero, e il caso lo dirà.
 */
const MAI = 30 * 60_000;

const attesa = (delProdotto: number, segnale?: AbortSignal | null): Promise<void> =>
  new Promise((risolvi, rifiuta) => {
    const timer = setTimeout(risolvi, reali(delProdotto));
    segnale?.addEventListener("abort", () => {
      clearTimeout(timer);
      rifiuta(new Error("interrotta dal segnale"));
    });
  });

// ─────────────────────────────────────────────────────────────────────────────
// IL FINTO FORNITORE
// ─────────────────────────────────────────────────────────────────────────────

/** Che cosa consegna il flusso, quando e se lo consegna. */
type Consegna =
  | { readonly tipo: "immagine" }
  | { readonly tipo: "errore"; readonly testo: string }
  | { readonly tipo: "mai" };

interface Fornitore {
  /** Quanto ci mette il POST che mette in coda il lavoro. */
  readonly invioMs: number;
  /** Quanto ci mette il flusso a consegnare il risultato. */
  readonly flussoMs: number;
  /** Quanto ci mette il file a scendere. */
  readonly scaricamentoMs: number;
  readonly consegna: Consegna;
}

interface Contatto {
  readonly metodo: string;
  readonly percorso: string;
}

/** I byte del «file»: non è un'immagine vera perché nessuno qui la misura. */
const BYTE_FINTI = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x57, 0x45, 0x42]);

const INDIRIZZO_FILE = `https://${SPACE_HOST}/gradio_api/file=/tmp/finto.webp`;

const fintoSpace = (
  f: Fornitore,
): { readonly rete: typeof fetch; readonly contatti: Contatto[] } => {
  const contatti: Contatto[] = [];

  const rete = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    contatti.push({ metodo: init?.method ?? "GET", percorso: url.pathname });

    // ⚠️ SOLLEVA, non risponde. Il banco dichiara di non toccare la rete: se il
    // codice provasse a uscire, questa riga lo rende un guasto rumoroso invece
    // di una risposta finta data a uno sconosciuto.
    if (url.host !== SPACE_HOST) {
      throw new Error(`il banco è stato portato fuori dallo Space: ${url.host}`);
    }

    // ── FASE 1 · l'invio ──
    if (url.pathname === "/gradio_api/call/infer") {
      await attesa(f.invioMs, init?.signal);
      return new Response(JSON.stringify({ event_id: EVENTO_FINTO }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }

    // ── FASE 2a · il flusso ──
    if (url.pathname === `/gradio_api/call/infer/${EVENTO_FINTO}`) {
      if (f.consegna.tipo === "mai") {
        await attesa(MAI, init?.signal);
        throw new Error("il fornitore muto ha risposto: il banco è rotto");
      }
      await attesa(f.flussoMs, init?.signal);
      const corpo =
        f.consegna.tipo === "errore"
          ? `event: error\ndata: ${JSON.stringify(f.consegna.testo)}\n\n`
          : `event: complete\ndata: ${JSON.stringify([{ url: INDIRIZZO_FILE }])}\n\n`;
      return new Response(corpo, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      });
    }

    // ── FASE 2b · il file ──
    if (url.pathname.startsWith("/gradio_api/file=")) {
      await attesa(f.scaricamentoMs, init?.signal);
      return new Response(BYTE_FINTI, {
        status: 200,
        headers: { "content-type": "image/webp" },
      });
    }

    throw new Error(`percorso che il finto Space non conosce: ${url.pathname}`);
  }) as unknown as typeof fetch;

  return { rete, contatti };
};

// ─────────────────────────────────────────────────────────────────────────────
// IL GIRO — le due fasi, cronometrate una per una
// ─────────────────────────────────────────────────────────────────────────────

interface Giro {
  readonly accodato: EsitoAccodamento;
  readonly ritirato: EsitoSpace | null;
  /** Quanto è durata la PRIMA chiamata HTTP, in millisecondi del prodotto. */
  readonly durataAccodamento: number;
  /** Quanto è durata la SECONDA, idem. `0` se non è mai partita. */
  readonly durataRitiro: number;
  readonly contatti: readonly Contatto[];
}

const giroInDueFasi = async (
  f: Fornitore,
  scadenze: ScadenzeSpace = SCADENZE_RITIRO,
): Promise<Giro> => {
  const { rete, contatti } = fintoSpace(f);
  const adesso = orologio();
  const dipendenze = { fetch: rete, adesso, scadenze: inScala(scadenze) };

  const primaDelloInvio = adesso();
  const accodato = await accodaSuSpace(
    { prompt: "un gatto di pietra", token: TOKEN_FINTO, width: 1024, height: 1024 },
    dipendenze,
  );
  const durataAccodamento = adesso() - primaDelloInvio;

  if (accodato.stato !== "accodato") {
    return { accodato, ritirato: null, durataAccodamento, durataRitiro: 0, contatti };
  }

  const primaDelRitiro = adesso();
  const ritirato = await ritiraDaSpace(
    { evento: accodato.evento, token: TOKEN_FINTO },
    dipendenze,
  );
  const durataRitiro = adesso() - primaDelRitiro;
  return { accodato, ritirato, durataAccodamento, durataRitiro, contatti };
};

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DEI VERDETTI
// ─────────────────────────────────────────────────────────────────────────────

interface Verdetto {
  readonly ok: boolean;
  readonly testo: string;
}

let raccolta: Verdetto[] = [];

const check = (ok: boolean, testo: string): void => {
  raccolta.push({ ok, testo });
};

interface Caso {
  readonly titolo: string;
  readonly domanda: string;
  readonly verdetti: readonly Verdetto[];
  /** Quanto è durato il caso su questa macchina, in millisecondi veri. */
  readonly durataRealeMs: number;
}

const esegui = async (
  titolo: string,
  domanda: string,
  corpo: () => Promise<void>,
): Promise<Caso> => {
  raccolta = [];
  const partenza = performance.now();
  await corpo();
  const durataRealeMs = performance.now() - partenza;
  const verdetti = raccolta;
  raccolta = [];
  return { titolo, domanda, verdetti, durataRealeMs };
};

/** Il muro si LEGGE dalla rotta, non si ricopia: se cambia, cambia qui. */
const leggiMuro = (): number => {
  const rotta = readFileSync("src/app/api/[[...route]]/route.ts", "utf8");
  const trovato = /export const maxDuration = (\d+)/.exec(rotta);
  if (!trovato) throw new Error("non trovo più `maxDuration` in route.ts");
  return Number(trovato[1]) * 1_000;
};

const MURO = leggiMuro();

/**
 * La tolleranza dei confronti sui tempi, in millisecondi del prodotto.
 *
 * ⚠️ **Tre secondi non sono generosità: sono la misura del rumore.** Un caso
 * fa scattare fino a tre `setTimeout`, e un timer di Node arriva sempre un po'
 * dopo — un millisecondo di ritardo vero, moltiplicato per cento, sono cento
 * millisecondi del prodotto. Sotto questa soglia il banco non affermerebbe
 * niente sul codice: affermerebbe qualcosa sul carico della macchina. Sopra,
 * ciò che si vuole distinguere — un'attesa in più di secondi interi — resta
 * visibilissimo.
 */
const RUMORE = 3_000;

const vicinoA = (misurato: number, atteso: number): boolean =>
  Math.abs(misurato - atteso) <= RUMORE;

const secondi = (ms: number): string => (ms / 1000).toFixed(1).replace(".", ",");

// ═════════════════════════════════════════════════════════════════════════════
// I CINQUE CASI
// ═════════════════════════════════════════════════════════════════════════════

/** Il ritardo di ogni caso è distribuito sulle TRE tappe, come nella realtà. */
const VELOCE: Fornitore = {
  invioMs: 400,
  flussoMs: 1_200,
  scaricamentoMs: 400,
  consegna: { tipo: "immagine" },
};

/**
 * Quarantacinque secondi in tutto: 1 di invio, 40 di disegno, 4 di
 * scaricamento.
 *
 * ⚠️ I quaranta di disegno sono scelti apposta **in mezzo alle due scadenze**:
 * stanno sotto i 42 della forma nuova e sopra i 32 di quella vecchia. È il caso
 * che la chiamata unica perdeva e le due fasi salvano, e il banco lo fa vedere
 * eseguendo tutte e due le forme sullo stesso identico fornitore.
 */
const MEDIO: Fornitore = {
  invioMs: 1_000,
  flussoMs: 40_000,
  scaricamentoMs: 4_000,
  consegna: { tipo: "immagine" },
};

const LENTO: Fornitore = {
  invioMs: 1_000,
  flussoMs: 88_000,
  scaricamentoMs: 1_000,
  consegna: { tipo: "immagine" },
};

const MUTO: Fornitore = {
  invioMs: 1_000,
  flussoMs: MAI,
  scaricamentoMs: 1_000,
  consegna: { tipo: "mai" },
};

/**
 * Il testo d'errore è OSTILE apposta: dentro c'è il nostro token e una
 * sequenza che in un terminale cancella la riga. Un errore che «arriva a chi
 * guarda» deve arrivare **senza portarsi dietro queste due cose**.
 */
const TESTO_OSTILE = `GPU task aborted\u001b[2K (auth: Bearer ${TOKEN_FINTO})`;

const ROTTO: Fornitore = {
  invioMs: 1_000,
  flussoMs: 3_000,
  scaricamentoMs: 0,
  consegna: { tipo: "errore", testo: TESTO_OSTILE },
};

// ── CASO 1 ───────────────────────────────────────────────────────────────────
const casoVeloce = (): Promise<Caso> =>
  esegui(
    "risponde in 2 s",
    "il giro veloce non è stato rallentato dall'accodamento?",
    async () => {
      const g = await giroInDueFasi(VELOCE);
      check(g.accodato.stato === "accodato", "il lavoro viene accodato");
      check(g.ritirato?.stato === "arrivata", "l'immagine arriva");

      const delFornitore = VELOCE.invioMs + VELOCE.flussoMs + VELOCE.scaricamentoMs;
      const giro = g.durataAccodamento + g.durataRitiro;
      check(
        vicinoA(giro, delFornitore),
        `il giro dura ${secondi(giro)} s contro i ${secondi(delFornitore)} s del fornitore: ` +
          `le due fasi aggiungono ${secondi(giro - delFornitore)} s, non secondi interi`,
      );
      // La domanda dietro la domanda: l'accodamento è un invio, non un'attesa.
      check(
        vicinoA(g.durataAccodamento, VELOCE.invioMs),
        `l'accodamento dura ${secondi(g.durataAccodamento)} s, cioè quanto il solo POST`,
      );
      check(
        g.contatti.length === 3,
        `tre contatti e non uno di più: invio, flusso, file (erano ${g.contatti.length})`,
      );
    },
  );

// ── CASO 2 ───────────────────────────────────────────────────────────────────
const casoMedio = (): Promise<Caso> =>
  esegui(
    "risponde in 45 s",
    "si accoda e si ritira, senza toccare il muro?",
    async () => {
      const g = await giroInDueFasi(MEDIO);
      check(g.ritirato?.stato === "arrivata", "l'immagine arriva");
      check(
        g.durataAccodamento < MURO,
        `la prima chiamata dura ${secondi(g.durataAccodamento)} s, sotto il muro di ${secondi(MURO)} s`,
      );
      check(
        g.durataRitiro < MURO,
        `la seconda chiamata dura ${secondi(g.durataRitiro)} s, cioè ` +
          `${secondi(MURO - g.durataRitiro)} s sotto il muro di ${secondi(MURO)} s`,
      );
      // ⚠️ È QUI CHE SI VEDE A COSA È SERVITA LA CURA: stesso fornitore, forma
      // vecchia. Senza questo confronto «arrivata» non dimostrerebbe niente,
      // perché non si saprebbe se ci sarebbe arrivata anche prima.
      const { rete } = fintoSpace(MEDIO);
      const adesso = orologio();
      const vecchia = await generaConSpace(
        { prompt: "un gatto di pietra", token: TOKEN_FINTO, width: 1024, height: 1024 },
        { fetch: rete, adesso, scadenze: inScala(SCADENZE_SPACE) },
      );
      check(
        vecchia.stato === "non-arrivata" && vecchia.motivo === "flusso-scaduto",
        "lo STESSO fornitore, nella vecchia chiamata unica, sarebbe scaduto " +
          `(${vecchia.stato === "non-arrivata" ? vecchia.motivo : "arrivata"}): ` +
          `${secondi(SCADENZE_SPACE.flussoMs)} s di attesa contro ${secondi(SCADENZE_RITIRO.flussoMs)} s`,
      );
    },
  );

// ── CASO 3 ───────────────────────────────────────────────────────────────────
const casoLento = (): Promise<Caso> =>
  esegui(
    "risponde in 90 s",
    "il muro non viene toccato, e la persona capisce che aspetta?",
    async () => {
      const g = await giroInDueFasi(LENTO);
      const r = g.ritirato;
      check(r?.stato === "non-arrivata", "l'immagine non arriva, e lo diciamo noi");
      if (r?.stato !== "non-arrivata") return;
      check(r.motivo === "flusso-scaduto", `il motivo è «${r.motivo}»`);
      check(r.tempi.mollatoDaNoi, "il registro dice che l'abbiamo mollata NOI");
      check(
        vicinoA(g.durataRitiro, SCADENZE_RITIRO.flussoMs),
        `ci si arrende a ${secondi(g.durataRitiro)} s, cioè alla scadenza del flusso`,
      );
      check(
        g.durataRitiro < MURO,
        `la seconda chiamata resta ${secondi(MURO - g.durataRitiro)} s sotto il muro: ` +
          "la piattaforma non ci spegne, quindi la risposta parte davvero",
      );

      // ── che cosa vede la persona ──
      // Prima: mentre aspetta. Il numero glielo dice il servitore, e deve
      // essere QUELLO vero, non uno scritto a mano dentro la pagina.
      const inAscolto = SCADENZA_RITIRO_MS / 1000;
      const attesaVista = fraseDiAttesa("in-attesa", inAscolto);
      check(
        attesaVista.includes(`${inAscolto} secondi`),
        `mentre aspetta legge il tempo VERO in cui restiamo in ascolto (${inAscolto} s)`,
      );
      check(
        /non lo sappiamo/i.test(attesaVista),
        "e l'attesa ammette di non sapere quanto durerà, invece di promettere",
      );
      // Poi: quando ci arrendiamo.
      const detta = spiegaRisposta({
        codice: 200,
        nostro: true,
        error: spiegaGuastoSpace(r.motivo, r.dettaglio),
      });
      check(detta.includes("flusso-scaduto"), "il guasto le arriva con la sua parola in codice");
      check(
        !/ci siamo quasi|fra pochi second/i.test(detta),
        "e non le viene promesso niente che non sappiamo",
      );
    },
  );

// ── CASO 4 ───────────────────────────────────────────────────────────────────
const casoMuto = (): Promise<Caso> =>
  esegui(
    "non risponde mai",
    "dopo quanto ci si arrende, e che cosa vede la persona?",
    async () => {
      const g = await giroInDueFasi(MUTO);
      const r = g.ritirato;
      check(r?.stato === "non-arrivata", "ci arrendiamo NOI, invece di aspettare il muro");
      if (r?.stato !== "non-arrivata") return;
      check(r.motivo === "flusso-scaduto", `il motivo è «${r.motivo}»`);
      check(
        vicinoA(r.tempi.flussoMs ?? -1, SCADENZE_RITIRO.flussoMs),
        `ci si arrende a ${secondi(r.tempi.flussoMs ?? 0)} s, come da scadenza`,
      );
      check(r.tempi.mollatoDaNoi, "e il registro lo dice: `lavoro-dall-altra-parte`");
      check(
        rigaDeiTempi(r, "ritiro").includes("fase=ritiro"),
        "la riga del registro nomina la fase, così `invio=non-raggiunta` si legge",
      );

      const detta = spiegaRisposta({
        codice: 200,
        nostro: true,
        error: spiegaGuastoSpace(r.motivo, r.dettaglio),
      });
      check(
        detta.includes("perso"),
        "la persona legge che quel disegno è perso, non che «forse arriva»",
      );
      check(!detta.includes(TOKEN_FINTO), "e nella frase non c'è la credenziale");
    },
  );

// ── CASO 5 ───────────────────────────────────────────────────────────────────
const casoRotto = (): Promise<Caso> =>
  esegui(
    "risponde con un errore",
    "l'errore arriva a chi guarda, o si perde?",
    async () => {
      const g = await giroInDueFasi(ROTTO);
      const r = g.ritirato;
      check(r?.stato === "non-arrivata", "l'errore non viene scambiato per un'immagine");
      if (r?.stato !== "non-arrivata") return;
      // ⚠️ `errore-nel-flusso` e non `senza-file`: sono due guasti diversi, e
      // confonderli riporterebbe «non ha consegnato» di un servizio che si è
      // rotto dicendolo.
      check(r.motivo === "errore-nel-flusso", `il motivo è «${r.motivo}», non «senza-file»`);
      check(
        vicinoA(g.durataRitiro, ROTTO.flussoMs),
        `l'errore torna subito, a ${secondi(g.durataRitiro)} s: non si aspetta la scadenza`,
      );
      check(!r.tempi.mollatoDaNoi, "e non risulta mollato da noi, perché non lo è");

      const detta = spiegaRisposta({
        codice: 200,
        nostro: true,
        error: spiegaGuastoSpace(r.motivo, r.dettaglio),
      });
      check(
        detta.includes("GPU task aborted"),
        "le parole del servizio arrivano fino alla persona, invece di perdersi",
      );
      check(
        !detta.includes(TOKEN_FINTO),
        "⚠️ ma senza la credenziale che il servizio ci aveva rimandato indietro",
      );
      check(
        // eslint-disable-next-line no-control-regex
        !/[\u0000-\u001f\u007f]/.test(detta),
        "⚠️ e senza i caratteri che riscrivono una riga di terminale",
      );
    },
  );

// ═════════════════════════════════════════════════════════════════════════════
// ⚠️ IL CONTROLLO POSITIVO — il banco deve saper diventare rosso
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Lo stesso caso da 45 secondi, con un fornitore che ce ne mette **70**: sopra
 * la scadenza del ritiro (42 s) e sopra il muro della piattaforma (60 s).
 * Le attese restano quelle del caso riuscito, quindi devono fallire.
 */
const TRUCCATO: Fornitore = { ...MEDIO, flussoMs: 70_000 };

const controlloPositivo = (): Promise<Caso> =>
  esegui(
    "CONTROLLO POSITIVO · 70 s dove il codice ne regge 42",
    "il banco sa dire di no?",
    async () => {
      const g = await giroInDueFasi(TRUCCATO);
      check(g.ritirato?.stato === "arrivata", "l'immagine arriva");
      check(
        g.durataRitiro < SCADENZE_RITIRO.flussoMs,
        `la seconda chiamata dura ${secondi(g.durataRitiro)} s, sotto la scadenza di ` +
          `${secondi(SCADENZE_RITIRO.flussoMs)} s`,
      );
    },
  );

// ═════════════════════════════════════════════════════════════════════════════
// LA CORSA
// ═════════════════════════════════════════════════════════════════════════════

const stampa = (caso: Caso): number => {
  const rossi = caso.verdetti.filter((v) => !v.ok).length;
  console.log(`\n▸ ${caso.titolo} — ${caso.domanda}`);
  for (const v of caso.verdetti) console.log(`  ${v.ok ? "OK  " : "FAIL"} ${v.testo}`);
  console.log(`  · ${caso.durataRealeMs.toFixed(0)} ms di macchina`);
  return rossi;
};

void (async () => {
  const partenza = performance.now();
  const guasti: string[] = [];

  // Prima di ogni misura: lo strumento parla dello Space giusto?
  if (HOST_DAL_CODICE !== SPACE_HOST) {
    console.error(
      `✗ banco-tempi: il codice genera su ${HOST_DAL_CODICE}, il banco finge ${SPACE_HOST}.\n` +
        "  Nessuna misura di questo file vale finché i due non sono lo stesso servizio.",
    );
    process.exit(1);
  }

  console.log(
    `banco dei tempi · 1 secondo del prodotto = ${1000 / SCALA} ms di macchina · ` +
      `muro della piattaforma ${secondi(MURO)} s · ritiro ${secondi(SCADENZA_RITIRO_MS)} s`,
  );

  // ⚠️ UN GIRO A VUOTO, E IL SUO RISULTATO SI BUTTA. Alla scala di cento, un
  // millisecondo di macchina è un secondo del prodotto: la prima chiamata paga
  // la compilazione dei moduli e la messa in moto del motore, e il primo caso
  // la vedeva come **due secondi di attesa in più** che non erano di nessuno.
  // Non è un modo di far passare una misura: è togliere dalla misura una cosa
  // che non appartiene al codice misurato — e senza, due corse di fila danno
  // due numeri diversi, cioè il banco non sarebbe ripetibile.
  await giroInDueFasi(VELOCE);

  const casi = [
    await casoVeloce(),
    await casoMedio(),
    await casoLento(),
    await casoMuto(),
    await casoRotto(),
  ];
  for (const caso of casi) {
    if (stampa(caso) > 0) guasti.push(caso.titolo);
  }

  // ── e adesso lo strumento su sé stesso ──
  const prova = await controlloPositivo();
  const rossiVoluti = stampa(prova);
  if (rossiVoluti === 0) {
    guasti.push(
      "IL CONTROLLO POSITIVO È PASSATO: un fornitore da 70 s è stato accettato " +
        "come riuscito, quindi questo banco non sa distinguere una cura che " +
        "regge da una che non c'è. Nessuna riga verde qui sopra vale niente.",
    );
  } else {
    console.log(
      `  ✓ lo strumento sa dire di no: ${rossiVoluti} righe rosse, come dovevano essere.`,
    );
  }

  const durata = (performance.now() - partenza) / 1000;
  console.log(
    `\n${guasti.length ? "✗" : "✓"} banco-tempi: ${casi.length - guasti.length}/${casi.length} casi, ` +
      `${durata.toFixed(2)} s`,
  );
  if (guasti.length) {
    console.error(guasti.join("\n"));
    process.exit(1);
  }
})();
