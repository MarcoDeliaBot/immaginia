// ─────────────────────────────────────────────────────────────────────────────
// CHI GENERA L'IMMAGINE, E IN CHE LINGUA GLI SI CHIEDE LA MISURA (13/8, voce 106).
//
// ── IL DIFETTO DA CUI NASCE ─────────────────────────────────────────────────
// La rotta chiedeva l'immagine con `provider: "auto"` e i parametri generici
// `width` / `height`. Sembra una richiesta di misura. Non lo è, per due motivi
// che si sommano:
//
//   1. «AUTO» NON È UN FORNITORE. È «il primo della lista», e la lista non sta
//      qui: sta nelle preferenze dell'account su huggingface.co. Lo dichiara il
//      client ufficiale nel proprio registro, `getInferenceProviderMapping.js`:
//      «will select the first provider available for the model, sorted by the
//      user's order in https://hf.co/settings/inference-providers». Chi genera
//      l'immagine lo decide un'impostazione su un sito di terzi che nessuno in
//      questo repository controlla, e che può cambiare da sola.
//
//   2. `width` / `height` NON SONO UN CONTRATTO COMUNE. Il client non li
//      traduce: li inoltra tali e quali dentro il corpo del singolo fornitore
//      (`preparePayload` li sparge nel payload, uno per uno, in tutti e cinque
//      i moduli sotto `providers/`). Ogni fornitore ha il suo nome per la
//      stessa cosa, e chi non li riconosce **non risponde «non capisco»**: li
//      ignora e produce la propria misura predefinita.
//
// Le due cose insieme spiegano ciò che sembrava impossibile: la stessa identica
// riga di codice ha dato 1216 × 688 il 12/8 e 1024 × 1024 il 13/8. Nessuno
// aveva toccato il codice — era cambiato l'ordine dei fornitori.
//
// ── LA REGOLA ───────────────────────────────────────────────────────────────
// Il fornitore si NOMINA, e la misura si scrive nella SUA lingua.
//
// E se un fornitore quella misura non sa esprimerla, questo modulo lo dice
// (`null`) invece di sperare: una richiesta che non si può fare va fermata
// **prima** di spendere, non scoperta misurando il file tornato indietro.
//
// ⚠️ QUI NON SI SCRIVE NIENTE «A MEMORIA». Ogni riga della tabella porta in
// `prova` l'indirizzo da cui è stata copiata e il giorno in cui è stato letto.
// Uno schema di terzi cambia; un commento che dice «fidati» invecchia in
// silenzio, ed è esattamente il modo in cui è nato questo difetto.
// ─────────────────────────────────────────────────────────────────────────────

import type { Misura } from "@/lib/proporzioni-immagine";

/**
 * ⚠️ I due parametri di tipo non sono decorazione.
 *
 * `Id` tiene il nome come **letterale**, perché il client ufficiale accetta
 * solo i nomi che conosce: scriverlo `string` farebbe passare «auto» — cioè il
 * difetto — senza che `tsc` dica niente.
 *
 * `P` è la forma dei parametri di QUEL fornitore, e cambia da uno all'altro:
 * è tutto il punto di questo modulo, ed è ciò che permette alla rotta di usarli
 * senza un cast che spegnerebbe il controllo proprio dove serve.
 */
export interface ContrattoFornitore<
  Id extends string = string,
  P extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Il nome con cui si nomina il fornitore al client ufficiale. Mai «auto». */
  readonly id: Id;
  /** Il modello, nella forma che il router si aspetta. */
  readonly modello: string;
  /**
   * I parametri che esprimono **esattamente** quella misura, oppure `null` se
   * questo fornitore non sa esprimerla. `null` non è un errore da nascondere:
   * è la risposta giusta, e chi chiama deve fermarsi prima di spendere.
   */
  readonly misuraIn: (misura: Misura) => P | null;
  /** Da dove viene ciò che c'è scritto sopra. Si rilegge, non si ricorda. */
  readonly prova: string;
}

/** Una misura ha senso se è fatta di due interi positivi e finiti. */
const misuraSensata = ({ width, height }: Misura): boolean =>
  Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0;

/**
 * Il lato massimo che `fal-ai` accetta. Non è un numero tondo scelto da noi:
 * è `maximum: 14142` scritto nello schema (≈ 10 000 × √2).
 */
export const FAL_LATO_MASSIMO = 14_142;

/**
 * ⛔ NON È PIÙ IL FORNITORE CHE USIAMO, e dal 17/8 la rotta non lo chiama mai.
 *
 * Resta scritto qui per due ragioni, e nessuna delle due è «magari domani»:
 *   1. il suo contratto è la MEMORIA del difetto della voce 106 — `image_size` e
 *      non `width`/`height` — e `tests/fornitori-immagine.test.ts` la usa come
 *      controllo positivo: un finto fornitore fedele a quello schema mostra che
 *      il payload vecchio sbagliava la misura. Cancellarlo cancellerebbe la
 *      prova che il difetto era reale;
 *   2. se un giorno si decidesse di pagare un Inference Provider, questa è la
 *      riga da rileggere, con l'indirizzo dello schema e la data.
 *
 * ⚠️ Perché non si usa: MISURATO il 17/8/2026 sull'API ufficiale (vedi
 * `FORNITORI_SCARTATI`), `black-forest-labs/FLUX.1-schnell` non ha nessun
 * mapping `hf-inference`. Tutti e cinque i fornitori vivi sono a consumo:
 * chiamarne uno vuol dire spendere, e la voce 106 chiede una strada **diretta e
 * gratuita**. Chi ricollegasse questo contratto alla rotta lo scoprirebbe da
 * `tests/flux-space-106.test.ts`, che conta gli indirizzi contattati.
 */
export const FAL: ContrattoFornitore<
  "fal-ai",
  { readonly image_size: { readonly width: number; readonly height: number } }
> = {
  id: "fal-ai",
  modello: "black-forest-labs/FLUX.1-schnell",
  misuraIn: (misura) =>
    misuraSensata(misura) &&
    misura.width <= FAL_LATO_MASSIMO &&
    misura.height <= FAL_LATO_MASSIMO
      ? { image_size: { width: misura.width, height: misura.height } }
      : null,
  prova:
    "https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=fal-ai/flux/schnell " +
    "— letto il 13/8/2026: `FluxSchnellInput` NON ha `width` né `height`. Ha " +
    "`image_size`, che è o una parola fra sei (`square_hd`, `square`, " +
    "`portrait_4_3`, `portrait_16_9`, `landscape_4_3`, `landscape_16_9`) o un " +
    "oggetto {width, height} con lato massimo 14142. Il predefinito è " +
    "`landscape_4_3`.",
};

/**
 * ✅ IL FORNITORE PRIMARIO dal 17/8: lo Space ufficiale, via API Gradio.
 *
 * Qui i parametri sono POSIZIONALI, quindi il contratto non è un oggetto ma
 * l'ordine: `infer(prompt, seed, randomize_seed, width, height, steps)`.
 * La domanda «questo fornitore sa fare questa misura?» si fa comunque, e prima
 * di toccare la rete: una misura che non si può chiedere si ferma **prima** di
 * consumare la quota, non si scopre misurando il file tornato indietro.
 */
export const SPACE: ContrattoFornitore<
  "space-flux-schnell",
  { readonly width: number; readonly height: number }
> = {
  id: "space-flux-schnell",
  modello: "black-forest-labs-flux-1-schnell.hf.space",
  misuraIn: (misura) =>
    misuraSensata(misura) ? { width: misura.width, height: misura.height } : null,
  prova:
    "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api/info — " +
    "RILETTO il 17/8/2026 (prima lettura 13/8): `/infer` prende (prompt: str, " +
    "seed: number [predefinito 0], randomize_seed: bool [true], width: number " +
    "[1024], height: number [1024], num_inference_steps: number [4]) e " +
    "restituisce (Result: ImageData con `path` e `url`, Seed: number). Le " +
    "misure NASCONO native: provato dal vivo il 16/8 con generazioni reali " +
    "(commit 83cfc4af) — 1216×688 e 688×1216 esatti, quadrato compreso.",
};

/**
 * Perché nessuno degli Inference Provider è la strada, e perché non lo è più
 * nemmeno fal-ai.
 *
 * ⚠️ Le due etichette dicono cose DIVERSE, e la differenza è tutta:
 *   · «MISURATO» = l'ho letto, e so che cosa succede;
 *   · «NON VERIFICATO» = NON ho potuto leggerlo (serve una chiave che qui non
 *     c'è), quindi non so se accetta la misura. Non lo uso proprio per questo:
 *     un fornitore che *forse* capisce la misura è la stessa scommessa da cui
 *     nasce la voce 106.
 *
 * ⚠️ LA RIGA CHE DECIDE TUTTO, misurata il 17/8/2026 su
 * https://huggingface.co/api/models/black-forest-labs/FLUX.1-schnell?expand[]=inferenceProviderMapping :
 * la risposta elenca CINQUE mapping — `nscale`, `fal-ai`, `together`,
 * `replicate`, `wavespeed`, tutti `"status":"live"` — e **nessuno si chiama
 * `hf-inference`**. Cioè per questo modello non esiste nessuna strada
 * «inclusa» sul router: ogni nome di quell'elenco è un fornitore a consumo.
 * Da qui la decisione: si genera sullo Space ufficiale, che è ospitato da
 * Hugging Face e attinge alla quota ZeroGPU dell'account.
 */
export const FORNITORI_SCARTATI = [
  {
    id: "auto",
    perche:
      "MISURATO: non è un fornitore. È «il primo dell'ordine salvato su " +
      "hf.co/settings/inference-providers», cioè la scelta di chi genera " +
      "l'immagine delegata a un'impostazione fuori da questo repository. E " +
      "siccome nessuno dei cinque è gratuito, «auto» non può nemmeno per caso " +
      "scegliere una strada che non spende.",
  },
  {
    id: "fal-ai",
    perche:
      "MISURATO: il 17/8/2026 è vivo (`\"status\":\"live\"`, providerId " +
      "`fal-ai/flux/schnell`) e il suo schema lo conosciamo — è il contratto " +
      "`FAL` qui sopra. Non si usa lo stesso perché è un Inference Provider a " +
      "CONSUMO: la voce 106 chiede una generazione diretta e gratuita, e " +
      "questa è una spesa. In più il 16/8 rispondeva 401 su tutto con il " +
      "token di produzione (prova viva, commit 83cfc4af), quindi la strada " +
      "era anche morta oltre che a pagamento.",
  },
  {
    id: "replicate",
    perche:
      "NON VERIFICATO: lo schema di `black-forest-labs/flux-schnell` su " +
      "api.replicate.com risponde 401 senza chiave, e una chiave qui non c'è. " +
      "Non so se accetta `width`/`height`. È comunque a consumo.",
  },
  {
    id: "wavespeed",
    perche:
      "NON VERIFICATO: schema non letto. Non so se accetta `width`/`height`. " +
      "È comunque a consumo.",
  },
  {
    id: "together",
    perche:
      "NON VERIFICATO: schema non letto. Non so se accetta `width`/`height`. " +
      "È comunque a consumo.",
  },
  {
    id: "nscale",
    perche:
      "NON VERIFICATO: schema non letto. Non so se accetta `width`/`height`. " +
      "È comunque a consumo.",
  },
] as const;

/**
 * Gli indirizzi che una generazione «diretta e gratuita» non deve toccare.
 *
 * ⚠️ `huggingface.co` è nell'elenco, e non è zelo: è l'indirizzo da cui il
 * client ufficiale SCARICA l'elenco dei fornitori a pagamento prima di
 * sceglierne uno. Contattarlo vuol dire che la scelta di chi genera l'immagine
 * è tornata fuori da questo repository — cioè il difetto della voce 106.
 *
 * Serve alle prove, che contano gli indirizzi contattati davvero: un elenco
 * scritto qui e letto lì è l'unico modo perché la regola e la sua verifica non
 * possano divergere.
 */
export const OSPITI_A_CONSUMO: readonly string[] = [
  "huggingface.co",
  "router.huggingface.co",
  "fal.run",
  "queue.fal.run",
  "rest.alpha.fal.ai",
  "api.replicate.com",
  "api.together.xyz",
  "inference.api.nscale.com",
  "api.wavespeed.ai",
];

/**
 * La riga da scrivere nel registro quando un'immagine è arrivata: quale
 * fornitore, quale modello, che misura è stata chiesta e quale è arrivata.
 *
 * ⚠️ Esiste perché la voce 106 è nata due volte. La prima ci si era fermati a
 * «una prova viva 16:9 aveva dato 1216 × 688»: vero quel giorno, e invisibile
 * il giorno dopo, quando l'ordine dei fornitori è cambiato e nessun registro
 * diceva più *chi* aveva risposto. Una misura senza il nome di chi l'ha
 * prodotta non si può rileggere fra un mese.
 */
export const rigaDiRegistro = (
  fornitore: ContrattoFornitore,
  chiesta: Misura,
  ricevuta: Misura | null,
): string =>
  `[immagini] fornitore=${fornitore.id} modello=${fornitore.modello} ` +
  `chiesta=${chiesta.width}x${chiesta.height} ` +
  `ricevuta=${ricevuta ? `${ricevuta.width}x${ricevuta.height}` : "non-misurabile"}`;

/**
 * L'EVENTO DI UN ESITO AMBIGUO — tecnico, riconciliabile, e per costruzione
 * incapace di dire chi fosse la persona o che cosa avesse chiesto.
 *
 * Serve perché un lavoro accettato dal fornitore e mai arrivato **non viene
 * conteggiato** (la persona non ha ricevuto niente), mentre il costo dalla
 * parte del fornitore può esserci stato. Se quello scarto non lascia traccia,
 * la differenza con la fattura è invisibile e nessuno la sa spiegare.
 *
 * ⚠️ NON PRENDE il testo della richiesta, né l'identità di chi l'ha fatta, né
 * la chiave: non li prende **come parametri**, quindi non è una promessa di
 * disciplina, è una cosa che non può fare. `tests/fallimento-fornitore.test.ts`
 * pretende che la riga combaci con una forma chiusa, campo per campo.
 *
 * Ciò con cui si riconcilia: il momento (lo mette il registro), il fornitore,
 * il modello, la misura chiesta e il codice del submit.
 */
export const rigaDiEventoAmbiguo = (
  fornitore: ContrattoFornitore,
  chiesta: Misura,
  traccia: {
    readonly submitPartiti: number;
    readonly codiceDelPrimoSubmit: number | null;
  },
): string =>
  `[immagini] esito=ambiguo fornitore=${fornitore.id} ` +
  `modello=${fornitore.modello} chiesta=${chiesta.width}x${chiesta.height} ` +
  `submit=${traccia.submitPartiti} ` +
  `codice=${traccia.codiceDelPrimoSubmit ?? "nessuna-risposta"} ` +
  `nota=lavoro-accettato-esito-ignoto-nessuna-seconda-generazione`;
