import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";
import {
  motivoDellaRisposta,
  spiegaRisposta,
  type MotivoRisposta,
} from "@/lib/frasi-generazione";

// ⚠️ I TIPI VENGONO DALLE DUE ROTTE NUOVE, e non è un dettaglio di forma: la
// richiesta la descrive chi accoda, la risposta la descrive chi consegna. Prima
// venivano tutti e due dalla rotta unica `/generate-image`, che questa barra non
// chiama più.
type ResponseType = InferResponseType<
  typeof client.api.ai["generate-image"]["ritira"]["$post"]
>;
type RequestType = InferRequestType<
  typeof client.api.ai["generate-image"]["avvia"]["$post"]
>["json"];

// ──────────────────────────────────────────────────────────────────────────────
// LA RISPOSTA SI LEGGE COME TESTO, NON COME JSON (22/8/2026).
//
// ── IL DIFETTO, VISTO DA UNA PERSONA ──
// Qui c'era `return await response.json()`. Quando la piattaforma spegne la
// funzione a 60 secondi non manda JSON: manda la sua pagina d'errore. `.json()`
// SOLLEVA, react-query propaga l'eccezione, e la barra dell'editor scriveva in
// faccia a qualcuno:
//
//     Unexpected token 'A', "An error o"...
//
// Sono le parole del parser. Non dicono niente a nessuno, e soprattutto non
// dicono la cosa vera — che l'attesa era finita e il disegno poteva essere
// ancora in corso dall'altra parte.
//
// ── LA FORMA NUOVA ──
// Si legge il corpo come TESTO — che non solleva mai — e poi si prova a
// capirlo. Da qui esce una cosa sola di due: i dati, oppure un
// `ErroreGenerazione` che porta già la frase da mostrare. Il messaggio grezzo
// dell'eccezione, se c'è, finisce nel registro del browser: è lì che serve.
//
// ⚠️ Le frasi si importano STATICAMENTE, non con `import()`. Il caricamento
// pigro sembrava la cosa educata — quel modulo serve solo quando si fallisce —
// ma il pezzo di codice che deve spiegare «rete non raggiungibile» non può
// dipendere dalla rete per esistere: si spegnerebbe esattamente nel caso che
// deve raccontare. Il peso c'è e sta nel budget (misurato: 20 945 B di margine
// sul tetto gzip dell'editor prima delle due fasi).
// ──────────────────────────────────────────────────────────────────────────────

// ══ E ADESSO LE DUE FASI, ANCHE QUI (23/8/2026) ═══════════════════════════════
//
// ── PERCHÉ ──
// Leggere bene la pagina d'errore della piattaforma ha tolto il messaggio
// incomprensibile, ma non il fatto che lo produceva: il muro dei 60 secondi.
// `maxDuration = 60` sta in `app/api/[[...route]]/route.ts`, e finché invio,
// attesa, scaricamento, misura, conservazione e risposta stavano in UNA sola
// chiamata, all'attesa vera restavano 32 secondi. Il 22 agosto la generazione
// ha fallito dieci volte su dieci, sempre contro quel muro.
//
// Il 23 agosto `/genera-immagini` è passata a due chiamate. Questa barra no —
// era fuori dall'incarico — quindi il muro qui c'era ancora tutto: una persona
// che genera dall'editor incontrava il difetto che sull'altra superficie era
// già curato. Adesso la forma è la STESSA, e volutamente: due modi diversi di
// accodarsi sarebbero due cose da mantenere, e la seconda invecchierebbe.
//
// ── COME ──
//   1. `/generate-image/avvia` mette il disegno in coda dal generatore e torna
//      **subito** un biglietto firmato. È un invio: risponde in un attimo.
//   2. `/generate-image/ritira` aspetta il risultato. È un'altra richiesta HTTP,
//      quindi ha i suoi sessanta secondi interi, e l'attesa vera ne guadagna
//      dieci (da 32 s a 42 s).
//
// ── ⚠️ E PERCHÉ IL RITIRO SI CHIAMA UNA VOLTA SOLA ──
// Verrebbe naturale interrogarlo finché non è pronto, e superare così i 60
// secondi in totale. Non si può: quando smettiamo di ascoltare il flusso, il
// generatore **chiude il lavoro** — è scritto nel codice di Gradio 5.43.1, e il
// perché per esteso, coi tre punti del sorgente, sta in cima alle due fasi di
// `lib/server/flux-space.ts`. Un secondo giro non aspetterebbe di più: farebbe
// aspettare per niente.
//
// ── ⚠️ IL CASO BRUTTO, DETTO PRIMA CHE CAPITI ──
// Fra l'accodamento e il ritiro c'è un momento in cui il lavoro esiste dal
// generatore e il biglietto esiste **solo qui, nella memoria di questa
// scheda**. Se la scheda si chiude in quel momento, il biglietto se ne va con
// lei: nessuno ritirerà mai quel disegno, e la quota condivisa può essere stata
// spesa lo stesso. Si perde, e non c'è modo di ripescarlo — il biglietto non
// è scritto da nessuna parte, e riaprire il flusso non ritroverebbe il lavoro.
// È un debito NOTO, scritto qui apposta perché la prossima persona non lo
// scopra da sola: renderlo recuperabile vorrebbe dire conservare il biglietto
// (una tabella, o `sessionStorage`) e offrire il ritiro alla riapertura — che è
// un lavoro suo, non un dettaglio di questo.
//
// Se invece la scheda resta aperta e cade la RETE, questo codice risponde: il
// `fetch` del ritiro fallisce o viene mollato, e da lì esce una frase. Ciò che
// **non** deve succedere è che l'attesa resti a girare per sempre, ed è la
// ragione del tetto qui sotto.
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Quanto aspettiamo il ritiro PRIMA di mollarlo noi.
 *
 * ⚠️ Non serve a proteggere il servitore, che ha già il suo muro: serve al caso
 * in cui la risposta non torna **affatto**, perché la rete è appesa invece che
 * caduta. Un `fetch` senza sveglia, lì, non fallisce e non riesce: resta in
 * sospeso, e con lui lo strato d'attesa sul foglio — cioè un editor che dice
 * «sto lavorando» per sempre, che è il modo peggiore di rompersi.
 *
 * Il numero si DERIVA da quello che il servitore ha appena dichiarato (per
 * quanto resta in ascolto), più una grazia larga per tutto ciò che viene dopo
 * l'ascolto — scaricamento, misura, conservazione — e per il viaggio di
 * ritorno. La grazia è larga apposta: questo tetto deve poter scattare **solo**
 * quando il servitore non risponderà mai, mai quando sta ancora lavorando. Un
 * tetto troppo stretto butterebbe via un'immagine già disegnata e già pagata,
 * che è un guasto peggiore di quello che cura.
 */
const GRAZIA_RITIRO_MS = 30_000;

/**
 * Il pavimento dell'ascolto: il muro della piattaforma.
 *
 * ⚠️ Serve DUE volte, e sono due cose diverse. La prima: se il servitore non ha
 * detto per quanto resta in ascolto — una risposta più vecchia della cura — non
 * si inventa un numero, si parte da qui. La seconda, e conta di più: se il
 * servitore dicesse un numero PICCOLO, per un guasto suo o per una scadenza
 * cambiata male, senza questo pavimento il tetto del browser scenderebbe sotto
 * il muro e mollerebbe una richiesta ancora viva — cioè butterebbe via
 * un'immagine già disegnata e già pagata sulla quota condivisa. Un guasto
 * peggiore di quello che il tetto cura.
 *
 * Il numero è il `maxDuration` di `app/api/[[...route]]/route.ts`. È l'unico
 * posto in cui questo file lo AFFERMA invece di derivarlo, perché dal browser
 * quella costante non è leggibile: per questo esiste una prova che li confronta
 * (`tests/barra-ai-due-fasi.test.ts`), che diventa rossa il giorno in cui il
 * muro cambia e questa riga resta indietro.
 */
export const MURO_PIATTAFORMA_MS = 60_000;

export const tettoDelRitiroMs = (ascoltoMs?: number): number =>
  Math.max(ascoltoMs ?? 0, MURO_PIATTAFORMA_MS) + GRAZIA_RITIRO_MS;

/**
 * Un guasto GIÀ TRADOTTO in una frase che una persona può leggere.
 *
 * ⚠️ Esiste perché `instanceof` è la domanda che serve a chi mostra il
 * messaggio: «questa frase l'ho scritta io, o è il vomito di una libreria?».
 * Senza un tipo proprio quella domanda non si può fare, e l'unica alternativa è
 * mostrare `err.message` qualunque cosa sia — cioè il difetto di partenza.
 */
export class ErroreGenerazione extends Error {
  readonly motivo: MotivoRisposta;

  constructor(frase: string, motivo: MotivoRisposta) {
    super(frase);
    this.name = "ErroreGenerazione";
    this.motivo = motivo;
  }
}

/**
 * Il pezzo di frase da mettere accanto al messaggio tradotto — e SOLO se è una
 * frase nostra.
 *
 * ⚠️ Al suo posto c'era `aiErrorDetail`, che mostrava `err.message` senza
 * chiedersi da dove venisse. Un'eccezione non è un messaggio: va nel registro,
 * non a schermo.
 */
export const dettaglioDelGuasto = (err: unknown): string => {
  if (err instanceof ErroreGenerazione) return ` — ${err.message}`;
  // Non si mostra, ma non si butta: senza questa riga un guasto di specie nuova
  // sparirebbe del tutto, che è l'altro modo di non sapere niente.
  if (err) console.warn("[immagini] guasto senza una frase nostra", err);
  return "";
};

/** Il campo di un corpo JSON, letto solo se è davvero una stringa. */
const stringa = (v: unknown): string | undefined =>
  typeof v === "string" && v ? v : undefined;

/**
 * Il corpo di una risposta, letto come TESTO e poi capito — o `null` se non è
 * una risposta nostra.
 *
 * ⚠️ È una funzione, e non due righe ripetute, perché le fasi sono DUE: se ogni
 * fase leggesse il corpo per conto suo, una delle due imparerebbe prima o poi a
 * ingoiare, e sarebbe di nuovo il difetto del 22 agosto.
 */
const leggiCorpo = async (
  response: Response,
): Promise<Record<string, unknown> | null> => {
  const testo = await response.text().catch(() => "");
  try {
    return JSON.parse(testo) as Record<string, unknown>;
  } catch {
    return null;
  }
};

const fallisci = (
  codice: number,
  corpo: Record<string, unknown> | null,
  grezzo: unknown,
): never => {
  if (grezzo) console.warn("[immagini] la richiesta non è tornata", grezzo);
  const risposta = {
    codice,
    // `null` vuol dire «il corpo non era JSON nostro»: è la distinzione fra
    // «il server non ha detto perché» e «questa risposta non è del server».
    nostro: corpo !== null,
    messaggio: stringa(corpo?.messaggio),
    error: stringa(corpo?.error),
  };
  throw new ErroreGenerazione(
    spiegaRisposta(risposta),
    motivoDellaRisposta(risposta),
  );
};

export const useGenerateImage = () => {
  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationFn: async (json) => {
      // ── FASE 1: si accoda ────────────────────────────────────────────────
      let avvio: Response;
      try {
        avvio = await client.api.ai["generate-image"].avvia.$post({ json });
      } catch (err) {
        // `fetch` solleva quando la richiesta non parte o non torna: non c'è
        // nessuno stato da leggere, e `0` lo dice.
        return fallisci(0, null, err);
      }

      const corpoAvvio = await leggiCorpo(avvio);
      const lavoro = stringa(corpoAvvio?.lavoro);
      // ⚠️ Senza biglietto NON si passa alla seconda fase, e non si finge che
      // sia un guasto della seconda: il rifiuto è dell'accodamento — quota
      // esaurita, limite a raffica, servizio spento — e la frase deve venire
      // dallo stato HTTP di CHI ha rifiutato. Chiamare il ritiro con un
      // biglietto vuoto darebbe una seconda risposta che racconta la prima.
      if (!lavoro) return fallisci(avvio.status, corpoAvvio, null);

      // ── FASE 2: si ritira ────────────────────────────────────────────────
      // Il tetto lo dice il servitore, e il perché sta su `tettoDelRitiroMs`.
      const ascolto =
        typeof corpoAvvio?.attesaMassimaMs === "number"
          ? corpoAvvio.attesaMassimaMs
          : undefined;

      let response: Response;
      try {
        response = await client.api.ai["generate-image"].ritira.$post(
          { json: { lavoro } },
          { init: { signal: AbortSignal.timeout(tettoDelRitiroMs(ascolto)) } },
        );
      } catch (err) {
        // Rete caduta, rete appesa e sveglia scattata escono tutte da qui, e
        // finiscono nella stessa frase: da questa parte del filo la differenza
        // non è osservabile, e affermarla sarebbe indovinare.
        return fallisci(0, null, err);
      }

      const corpo = await leggiCorpo(response);

      // ⚠️ IL CONTROLLO STA QUI E NON NEL PANNELLO. Prima il pannello faceva
      // `if (!res?.data) throw new Error(...)`, cioè costruiva un'eccezione
      // senza frase proprio nel caso in cui il server aveva spiegato tutto.
      // Chi legge la risposta è l'unico che ha in mano lo stato HTTP: è qui che
      // si decide se è riuscita.
      if (corpo && stringa(corpo.data)) return corpo as unknown as ResponseType;
      return fallisci(response.status, corpo, null);
    },
  });

  return mutation;
};
