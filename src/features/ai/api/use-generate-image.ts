import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";
import {
  motivoDellaRisposta,
  spiegaRisposta,
  type MotivoRisposta,
} from "@/lib/frasi-generazione";

type ResponseType = InferResponseType<typeof client.api.ai["generate-image"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["generate-image"]["$post"]>["json"];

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
// deve raccontare. Il peso c'è e sta nel budget (misurato: 20 953 B di margine
// sul tetto gzip dell'editor prima di questa modifica).
// ──────────────────────────────────────────────────────────────────────────────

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
      let response: Response;
      try {
        response = await client.api.ai["generate-image"].$post({ json });
      } catch (err) {
        // `fetch` solleva quando la richiesta non parte o non torna: non c'è
        // nessuno stato da leggere, e `0` lo dice.
        return fallisci(0, null, err);
      }

      const testo = await response.text().catch(() => "");
      let corpo: Record<string, unknown> | null = null;
      try {
        corpo = JSON.parse(testo) as Record<string, unknown>;
      } catch {
        /* non è una risposta nostra: lo dice `nostro: false` in `fallisci` */
      }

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
