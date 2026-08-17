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
 * Il fornitore che usiamo, nominato.
 *
 * ⚠️ `image_size` e NON `width` / `height`: nello schema di `fal-ai/flux/schnell`
 * quei due nomi **non esistono**. Passarli è esattamente il difetto di questa
 * voce — campi che il fornitore scarta senza dirlo, e una misura predefinita al
 * loro posto.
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
    "https://huggingface.co/black-forest-labs/FLUX.1-schnell — provato DAL " +
    "VIVO il 17/8/2026 con chiave nuova tramite il router di Hugging Face: " +
    "immagine orizzontale 640×352 arrivata in 5 s col trasporto scelto dal " +
    "router. Il " +
    "ponte vecchio (`provider: fal-ai`, e prima il modello `fal-ai/flux`) è " +
    "morto il 16/8: l'app fal risponde «autenticazione richiesta» anche con " +
    "chiave valida, e il modello non è più sull'hub. I PARAMETRI restano " +
    "quelli dello schema letto il 13/8: `image_size` {width, height} con " +
    "lato massimo 14142 — mai `width`/`height` nudi, che il fornitore " +
    "scarta in silenzio.",
};

/**
 * Il ripiego gratuito: lo Space ufficiale, via API Gradio.
 *
 * Qui i parametri sono POSIZIONALI, quindi il contratto non è un oggetto ma
 * l'ordine: `infer(prompt, seed, randomize_seed, width, height, steps)`.
 * Questo modulo se ne occupa lo stesso — perché la domanda «questo fornitore sa
 * fare questa misura?» va fatta a **entrambe** le strade, non solo alla prima.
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
    "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api/info — letto " +
    "il 13/8/2026: `/infer` prende (prompt: str, seed: float, randomize_seed: " +
    "bool, width: float, height: float, num_inference_steps: float). La firma " +
    "è quella su cui il ripiego era già scritto: quella strada non è mai stata " +
    "rotta.",
};

/**
 * Perché gli altri quattro fornitori vivi per questo modello non sono qui.
 *
 * ⚠️ Le due voci dicono cose DIVERSE, e la differenza è tutta:
 *   · «misurato» = ho letto lo schema, e so che cosa succede;
 *   · «non verificato» = NON ho potuto leggerlo (serve una chiave che qui non
 *     c'è), quindi non so se accetta `width`/`height`. Non lo uso proprio per
 *     questo: un fornitore che *forse* capisce la misura è la stessa scommessa
 *     da cui nasce la voce 106.
 *
 * L'elenco dei cinque viene da
 * https://huggingface.co/api/models/black-forest-labs/FLUX.1-schnell?expand[]=inferenceProviderMapping
 * letto il 13/8/2026.
 */
export const FORNITORI_SCARTATI = [
  {
    id: "auto",
    perche:
      "MISURATO: non è un fornitore. È «il primo dell'ordine salvato su " +
      "hf.co/settings/inference-providers», cioè la scelta di chi genera " +
      "l'immagine delegata a un'impostazione fuori da questo repository.",
  },
  {
    id: "replicate",
    perche:
      "NON VERIFICATO: lo schema di `black-forest-labs/flux-schnell` su " +
      "api.replicate.com risponde 401 senza chiave, e una chiave qui non c'è. " +
      "Non so se accetta `width`/`height`.",
  },
  {
    id: "wavespeed",
    perche:
      "NON VERIFICATO: schema non letto. Non so se accetta `width`/`height`.",
  },
  {
    id: "together",
    perche:
      "NON VERIFICATO: schema non letto. Non so se accetta `width`/`height`.",
  },
  {
    id: "nscale",
    perche:
      "NON VERIFICATO: schema non letto. Non so se accetta `width`/`height`.",
  },
] as const;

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
