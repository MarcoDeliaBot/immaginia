import { z } from "zod";
import { Context, Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { replicate } from "@/lib/replicate";
import { ratioSize } from "@/lib/image-prompt";
import { FAL, SPACE, rigaDiEventoAmbiguo, rigaDiRegistro } from "@/lib/fornitori-immagine";
import {
  classificaFallimento,
  osservaSubmit,
} from "@/lib/server/fallimento-fornitore";
// Solo il tipo: `import type` sparisce alla compilazione e non trascina qui
// dentro niente di quel modulo.
import type { DipendenzeConsegna } from "@/lib/server/consegna-immagine";
// ⚠️ Questo invece si importa DAVVERO, ed è voluto: è un modulo puro — tipi,
// una regexp e uno `switch` — senza database e senza rete. Sono le decisioni
// che distinguono «non previsto» da un guasto vero, e vanno prese qui.
import {
  chiaveConservazioneValida,
  conEsitoIntatto,
  motivoDaErrore,
  type EsitoConservazione,
} from "@/lib/conservazione-generata";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
// Le regole del formato intermedio dei diagrammi: le stesse che gira il
// browser. Il modulo è puro (nessun fabric, nessun DOM), quindi importarlo
// lato server non trascina dentro l'editor.
import {
  MAX_NODI,
  MAX_TESTO,
  TIPI_NODO,
  validaSchemaDiagramma,
} from "@/features/editor/utils/diagramma-da-testo";

const HF_ROUTER = "https://router.huggingface.co/hf-inference/models";

const enforceAiRateLimit = (
  c: Context,
  scope: string,
  limit: number,
) => {
  const ip = getClientIp(c.req.raw.headers);
  const result = consumeRateLimit(`ai:${scope}:${ip}`, limit, 15 * 60_000);
  c.header("X-RateLimit-Remaining", String(result.remaining));
  if (result.allowed) return null;
  c.header("Retry-After", String(result.retryAfter));
  return c.json(
    { data: null, error: "rate-limit", retryAfter: result.retryAfter },
    429,
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// LA QUOTA DEL MESE — accanto al limite a raffica, non al posto.
//
// Le due cose rispondono a due domande diverse: `enforceAiRateLimit` chiede
// **quanto in fretta**, questa chiede **quanto in tutto**. Il limite a raffica
// è per indirizzo di rete e sta in memoria — serve contro le raffiche e non
// serve a niente contro il costo, perché una famiglia dietro lo stesso router
// se lo divide e una persona con l'indirizzo che cambia non lo incontra mai.
// E soprattutto non distingue chi paga da chi non paga: senza una quota per
// piano, il Pro non offre la cosa che la pagina dei prezzi gli attribuisce.
//
// ⚠️ **Solo le operazioni care.** Il testo costa una frazione: restringerlo
// darebbe fastidio a tutti senza far risparmiare niente. L'elenco sta in
// `features/ai/quota.ts` e non qui, così il blocco e la barra leggono lo
// stesso.
//
// ⚠️ **E se il conto non si può fare, si passa.** Tabella assente, database
// irraggiungibile: bloccare una funzione perché non siamo riusciti a CONTARE
// vorrebbe dire far pagare all'utente un problema nostro. È il verso opposto a
// quello del pagamento, dove il dubbio si risolve rifiutando — lì il dubbio
// costa a noi, qui costerebbe a lui.
const quotaEsaurita = async (c: Context, operazione: OperazioneAi) => {
  // ── PRIMA L'INTERRUTTORE, POI LA QUOTA ───────────────────────────────────
  // La quota per piano protegge da UNA persona che consuma troppo. Non
  // protegge da noi: un difetto che rilancia in ciclo, una campagna che porta
  // mille iscritti in un'ora, un modello che cambia prezzo. In quei casi ogni
  // singola quota è rispettata e il conto totale è comunque fuori controllo.
  //
  // ⚠️ **Spento non vuol dire rotto**: si risponde con un motivo, non con un
  // errore generico. Un errore manda la gente a riprovare, a scrivere
  // all'assistenza e a pensare che il prodotto sia guasto; una frase chiara la
  // manda a fare altro. Stessa scelta del paywall a piani spenti.
  try {
    const { statoAiOra } = await import("@/lib/server/interruttore-ai");
    const stato = await statoAiOra();
    if (!stato.acceso) {
      return c.json({ data: null, error: "ai-spenta", motivo: stato.motivo }, 503);
    }
  } catch {
    /* se non si riesce a leggere l'interruttore, l'AI resta accesa */
  }
  const userId = c.get("authUser")?.token?.id;
  if (!userId) return null;
  try {
    const { pianoPerLeQuote } = await import("@/lib/server/abbonamento");
    const { consumoDelMese } = await import("@/lib/server/consumo-ai");
    const [piano, usate] = await Promise.all([
      pianoPerLeQuote(userId),
      consumoDelMese(userId),
    ]);
    const stato = statoQuota(usate, piano);
    c.header("X-Quota-AI-Restanti", String(stato.restanti));
    if (!stato.esaurita) return null;
    // Il motivo arriva dritto all'interfaccia con i due numeri dentro:
    // «hai finito» senza dire quanto e di che periodo fa riprovare all'infinito.
    return c.json(
      {
        data: null,
        error: "quota-ai",
        usate: stato.usate,
        quota: stato.quota,
        piano,
      },
      429,
    );
  } catch {
    return null;
  }
};

/** Segna il consumo **dopo** che l'operazione è riuscita. Mai prima. */
const segnaOperazione = async (c: Context, operazione: OperazioneAi) => {
  const userId = c.get("authUser")?.token?.id;
  if (!userId) return;
  try {
    const { segnaConsumo } = await import("@/lib/server/consumo-ai");
    await segnaConsumo(userId, operazione);
  } catch {
    /* contare non deve poter rompere una generazione riuscita */
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LE IMMAGINI GENERATE CHE RESTANO — l'aggancio alla conservazione.
//
// Due funzioni corte perche' le strade di generazione sono DUE (provider
// principale e ripiego su Space) e devono comportarsi allo stesso modo. La
// regola, i limiti e la potatura stanno in `lib/server/immagini-generate.ts`.
//
// ⚠️ NON SOLLEVANO MAI. Chi chiama ha gia' in mano un'immagine riuscita:
// qualunque cosa vada storta nel conservarla, quella immagine si consegna
// comunque.
//
// ⚠️ **MA ADESSO DICONO ANCHE PERCHE'** (voce 131, 13/8). Prima tornavano
// `null` per tre cose diverse — piano che non conserva, nessuna sessione,
// guasto vero — e chi legge non poteva distinguerle: la pagina taceva anche
// quando avrebbe dovuto avvisare, e chi paga il Pro non aveva modo di
// accorgersi che una volta la sua immagine non era stata messa via.
// ─────────────────────────────────────────────────────────────────────────────
const tieni = async (
  c: Context,
  richiesta: {
    dati: Buffer;
    contentType: string;
    prompt: string;
    misura: { width: number; height: number };
    chiave: string;
  },
  tentativo: "primo" | "riprova",
): Promise<EsitoConservazione> => {
  const userId = c.get("authUser")?.token?.id;
  if (!userId) return { stato: "non-autorizzata" };
  let esito: EsitoConservazione;
  try {
    const { salvaImmagineGenerata } = await import("@/lib/server/immagini-generate");
    esito = await salvaImmagineGenerata(
      String(userId),
      richiesta.chiave,
      richiesta.dati,
      richiesta.contentType,
      richiesta.prompt,
      richiesta.misura.width,
      richiesta.misura.height,
    );
  } catch (errore) {
    // Non dovrebbe arrivarci niente — quella funzione ha gia' il suo `catch` —
    // ma un errore mangiato qui tornerebbe a essere il silenzio di prima.
    console.error("[immagini] conservazione non riuscita", errore);
    esito = { stato: "fallita", motivo: motivoDaErrore(errore) };
  }
  if (esito.stato !== "fallita") return esito;
  // ⚠️ Si ASPETTA la scrittura invece di lasciarla per strada: su Vercel la
  // funzione muore con la risposta, e una nota presa dopo non e' una nota.
  //
  // ⚠️ MA SI ASPETTA DENTRO `conEsitoIntatto`, ed e' la parte che mancava
  // (15/8). Qui c'era scritto che aspettare non poteva far fallire una consegna
  // riuscita, «perche' il modulo inghiotte gia' i propri errori». Vero della
  // funzione, falso del modo in cui la si raggiunge: l'`import()` carica
  // `@/db/drizzle`, che SOLLEVA DURANTE IL CARICAMENTO quando `DATABASE_URL`
  // c'e' ma e' vuota. In quello stato ogni generazione riuscita tornava 500 e
  // l'immagine gia' pagata andava persa — per non essere riusciti a prendere
  // nota di un guasto. Vedi `tests/conservazione-nota-non-rompe.test.ts`.
  const fallita = esito;
  return conEsitoIntatto(fallita, async () => {
    const { registraConservazioneFallita } = await import(
      "@/lib/server/conservazione-telemetria"
    );
    await registraConservazioneFallita({
      userId: String(userId),
      motivo: fallita.motivo,
      tentativo,
    });
  });
};

// Misurare, conservare e contare: la decisione sta in
// `lib/server/consegna-immagine.ts` e l'ordine delle due fasi in
// `lib/server/genera-immagine.ts`, dove entrano come parametri e si provano.
// Qui c'è solo quali sono quelle tre cose in produzione.
const dipendenzeConsegna = (c: Context): DipendenzeConsegna => ({
  // `sharp` si carica solo quando serve: le altre rotte di questo file (testo,
  // diagrammi, sottotitoli) non devono pagarne l'avvio.
  //
  // ⚠️ Il caricamento ha il suo `catch` perché `sharp` porta dentro un binario
  // compilato: se mancasse per la piattaforma su cui giriamo, l'`import`
  // solleverebbe e un caso previsto — «non l'ho potuta misurare», con la sua
  // frase — diventerebbe un 500 muto.
  misura: (bytes) =>
    import("@/lib/server/misura-immagine")
      .then((modulo) => modulo.misuraImmagine(bytes))
      .catch((errore) => {
        console.error("[immagini] misura non riuscita", errore);
        return null;
      }),
  conserva: (richiesta) => tieni(c, richiesta, "primo"),
  conta: () => segnaOperazione(c, "generate-image"),
});

// ─────────────────────────────────────────────────────────────────────────────
// I BYTE DI UN DATA URL, CON IL LORO TIPO (voce 131).
//
// ⚠️ Il tipo si legge **dall'intestazione del data URL**, non da un campo a
// parte della richiesta: sono la stessa informazione, e tenerne due copie vuol
// dire che un giorno diranno cose diverse — con il tipo sbagliato l'oggetto
// finirebbe su R2 con l'estensione di un'altra immagine.
//
// ⚠️ E si accettano solo le immagini. Questo pezzo di stringa arriva dal
// browser e diventa il contenuto di un file nostro: `text/html` scritto in un
// bucket che serviamo noi e' esattamente il modo in cui si regala una pagina
// ospitata sul proprio dominio a chi la vuole usare per truffare qualcuno.
// ─────────────────────────────────────────────────────────────────────────────
const DATA_URL_IMMAGINE = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;

const byteDelDataUrl = (grezzo: string): { dati: Buffer; contentType: string } | null => {
  const pezzi = DATA_URL_IMMAGINE.exec(grezzo.trim());
  if (!pezzi) return null;
  try {
    const dati = Buffer.from(pezzi[2], "base64");
    if (dati.byteLength === 0) return null;
    return { dati, contentType: pezzi[1].toLowerCase() };
  } catch {
    return null;
  }
};

// Ripiego gratuito: Space ufficiale FLUX.1-schnell (API Gradio, ZeroGPU).
// infer(prompt, seed, randomize_seed, width, height, num_inference_steps)
//
// ⚠️ Torna i BYTE, non un data URL: la consegna deve poter misurare il file.
async function fluxViaSpace(
  prompt: string,
  token: string,
  width = 1024,
  height = 1024,
): Promise<{ dati: Buffer; type: string } | null> {
  const base = "https://black-forest-labs-flux-1-schnell.hf.space";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  const call = await fetch(`${base}/gradio_api/call/infer`, {
    method: "POST",
    headers,
    body: JSON.stringify({ data: [prompt, 0, true, width, height, 4] }),
  });
  if (!call.ok) return null;
  const { event_id: eventId } = (await call.json()) as { event_id?: string };
  if (!eventId) return null;
  const stream = await fetch(`${base}/gradio_api/call/infer/${eventId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!stream.ok) return null;
  const text = await stream.text();
  // SSE: l'ultimo "data:" contiene [ {url|path,...}, seed ]
  const dataLines = text
    .split("\n")
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).trim());
  for (let i = dataLines.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(dataLines[i]);
      const file = Array.isArray(parsed) ? parsed[0] : null;
      const url: string | undefined =
        file?.url ?? (file?.path ? `${base}/gradio_api/file=${file.path}` : undefined);
      if (!url) continue;
      const img = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!img.ok) continue;
      const buf = Buffer.from(await img.arrayBuffer());
      const type = img.headers.get("content-type") || "image/webp";
      return { dati: buf, type };
    } catch {
      /* riga non-JSON: continua */
    }
  }
  return null;
}

// Modelli di testo GRATUITI su OpenRouter (solo :free, come richiesto).
// La route prova in ordine finché uno risponde (auto-fallback).
// Gli slug si verificano sul vivo: un modello che sparisce va tolto da qui.
const OPENROUTER_FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "qwen/qwen3-next-80b-a3b-instruct:free",
  "openai/gpt-oss-20b:free",
  "google/gemma-4-26b-a4b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
];

async function openrouterChat(
  prompt: string,
  system: string,
): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;

  for (const model of OPENROUTER_FREE_MODELS) {
    try {
      const res = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
            max_tokens: 500,
          }),
        },
      );
      if (!res.ok) continue;
      const json = await res.json();
      const content: string | undefined =
        json?.choices?.[0]?.message?.content;
      if (content && content.trim()) return content.trim();
    } catch {
      // prova il modello successivo
    }
  }
  return null;
}

const app = new Hono()
  .post(
    "/remove-bg",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        image: z.string().min(1).max(15_000_000),
      }),
    ),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "remove-bg", 10);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "remove-bg");
      if (fuoriQuota) return fuoriQuota;
      const { image } = c.req.valid("json");

      // TODO: migrare a Hugging Face (in corso). Per ora protetto da crash.
      try {
        if (!process.env.REPLICATE_API_TOKEN) {
          return c.json({ data: "" });
        }
        const output: unknown = await replicate.run("cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003", { input: { image } });
        // Si conta DOPO, e solo qui: i due `return c.json({ data: "" })` di
        // questo blocco sono un fallimento e una chiave assente, e far pagare
        // una quota per una cosa non ricevuta e' il difetto peggiore che
        // questa voce possa produrre.
        await segnaOperazione(c, "remove-bg");
        return c.json({ data: output as string });
      } catch {
        return c.json({ data: "" });
      }
    },
  )
  .post(
    "/generate-image",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().trim().min(2).max(2_000),
        // Opzionale: chi chiama senza proporzione riceve il quadrato.
        ratio: z.string().max(40).optional(),
      }),
    ),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "generate-image", 8);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "generate-image");
      if (fuoriQuota) return fuoriQuota;
      const { prompt, ratio } = c.req.valid("json");
      const size = ratioSize(ratio ?? "quadrato");

      const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
      if (!token) {
        return c.json({ data: "" });
      }

      // ⚠️ L'ordine delle due fasi — prima i byte, poi la consegna, con la
      // seconda fuori da ogni `try` che possa raggiungere il ripiego — sta in
      // `lib/server/genera-immagine.ts`, che è anche dove si prova. Il ripiego è
      // una seconda generazione, quindi un secondo costo: se il fornitore
      // principale restituisce un'immagine illeggibile o con la proporzione
      // sbagliata **si rifiuta e basta**, invece di tentare la seconda strada
      // sperando che vada meglio. Un'immagine, un costo.
      const { generaEConsegna, misureDelloEsito } = await import(
        "@/lib/server/genera-immagine"
      );

      // ⚠️ IL BIT CHE DECIDE SE SI PUÒ RIPROVARE ALTROVE.
      // Avvolge il `fetch` che il client ufficiale userà per il submit, e
      // registra solo che cosa ha risposto. Il perché — e perché vede il submit
      // e nient'altro — sta in `lib/server/fallimento-fornitore.ts`.
      const osservatore = osservaSubmit(fetch);

      const esito = await generaEConsegna(
        {
          // ⚠️ FLUX.1-schnell è gated e non sta sul provider interno
          // hf-inference: serve il client ufficiale, che instrada sul router di
          // Hugging Face usando i crediti inclusi nell'account.
          //
          // Fino al 13/8 questa riga diceva «con provider "auto", che instrada
          // sul primo attivo», ed era il difetto scritto come se fosse il
          // progetto: «il primo attivo» è il primo dell'ordine salvato su
          // hf.co/settings/inference-providers, cioè una scelta che non sta qui.
          principale: async () => {
            // ⚠️ IL FORNITORE SI NOMINA, E LA MISURA SI SCRIVE NELLA SUA LINGUA.
            // Il perché — cioè perché «auto» e `width`/`height` sembravano una
            // richiesta di misura senza esserlo — sta in `lib/fornitori-immagine.ts`.
            const parametri = FAL.misuraIn(size);
            if (!parametri) {
              // Non si prova nemmeno: una misura che il fornitore non sa
              // esprimere si ferma PRIMA di spendere, non si scopre misurando
              // il file che è tornato indietro.
              //
              // ⚠️ QUESTA FRASE PUÒ ARRIVARE A UNA PERSONA. Il client mostra
              // `error` quando non c'è `messaggio` («Non riuscita: …»), quindi
              // è scritta per chi la legge e non per i registri — il nome del
              // fornitore sta nella riga di registro, non qui.
              //
              // In italiano come tutto il resto di questa pagina, che non ha
              // una versione tradotta: le sue frasi stanno nel componente, non
              // nei 36 dizionari.
              //
              // È comunque un ramo che i cinque preset non possono raggiungere,
              // e `tests/fornitori-immagine.test.ts` lo tiene vero: se qualcuno
              // aggiunge una proporzione che il fornitore non sa fare, la prova
              // diventa rossa prima che la frase serva a qualcuno.
              throw new Error(
                `la proporzione ${size.width}×${size.height} non è fra quelle che ` +
                  `il servizio sa generare, e non te la consegniamo ritagliata.`,
              );
            }
            const { InferenceClient } = await import("@huggingface/inference");
            const client = new InferenceClient(token);
            const blob = (await client.textToImage(
              {
                provider: FAL.id,
                model: FAL.modello,
                inputs: prompt,
                parameters: {
                  num_inference_steps: 4,
                  ...parametri,
                },
              },
              // ⚠️ `fetch` iniettato: è l'unico modo per sapere se il lavoro è
              // stato accettato. Senza, un'attesa scaduta dopo il submit
              // sarebbe indistinguibile da «crediti finiti», e farebbe partire
              // una seconda generazione su un lavoro già pagato.
              { outputType: "blob", fetch: osservatore.fetch },
            )) as Blob;
            return {
              dati: Buffer.from(await blob.arrayBuffer()),
              type: blob.type || "image/png",
            };
          },
          // Ripiego per quando i crediti Inference del token sono esauriti:
          // lo Space ufficiale via API Gradio, che attinge alla quota ZeroGPU
          // dell'account — separata dai crediti Inference Providers.
          ripiego: () => {
            // La stessa domanda fatta anche alla seconda strada: se non sa fare
            // questa misura, «non ho niente da darti» — che è ciò che `null`
            // vuol dire qui — invece di un'immagine della forma sbagliata.
            const parametri = SPACE.misuraIn(size);
            if (!parametri) return Promise.resolve(null);
            return fluxViaSpace(prompt, token, parametri.width, parametri.height);
          },
          // Come lo sappiamo: dalla traccia del submit, non dall'eccezione.
          motivoDelFallimento: () => classificaFallimento(osservatore.traccia()),
        },
        // ⚠️ LA CHIAVE NASCE QUI, PRIMA DEL TENTATIVO (voce 131). È il nome con
        // cui questa immagine si conserva, e con cui — se non ci riesce — si
        // RIPETE lo stesso salvataggio invece di farne uno nuovo. Deciderla
        // dentro chi conserva vorrebbe dire una chiave diversa a ogni giro,
        // cioè una riprova che produce un secondo file, prenota una seconda
        // volta i byte e aggiunge una seconda riga all'elenco.
        { prompt, chiesta: size, chiaveConservazione: crypto.randomUUID() },
        // ⚠️ Le due strade passano di qui entrambe: sono la stessa immagine
        // consegnata alla stessa persona, e misurare o contare su una sola
        // vorrebbe dire che le proporzioni si controllano a giorni alterni e che
        // la quota vale il doppio quando i crediti del fornitore sono finiti.
        dipendenzeConsegna(c),
      );
      // ⚠️ CHI HA RISPOSTO, NON SOLO CHE COSA. La voce 106 è nata due volte
      // perché la prima ci si era fermati a «una prova viva aveva dato
      // 1216 × 688»: vero quel giorno, e irrileggibile il giorno dopo, quando
      // l'ordine dei fornitori era cambiato e nessun registro diceva più chi
      // avesse prodotto quella misura.
      const percorso = esito.stato === "nessuna-immagine" ? null : esito.da;
      // ⚠️ Le misure NON si pescano più da un elenco di stati scritto qui: quel
      // elenco aveva già dimenticato `taglia-sbagliata`, e un rifiuto con
      // misure verissime finiva nel registro come «non-misurabile».
      const ricevuta = misureDelloEsito(esito);
      console.info(rigaDiRegistro(percorso === "ripiego" ? SPACE : FAL, size, ricevuta));

      // ⚠️ L'ESITO AMBIGUO LASCIA UNA TRACCIA, PERCHÉ NON LASCIA UN CONTEGGIO.
      // Il lavoro può essere stato accettato e pagato dalla nostra parte, ma la
      // persona non ha ricevuto niente: non le si conta un'operazione. Senza
      // questa riga lo scarto con la fattura del fornitore sarebbe invisibile.
      // La riga non può contenere il testo della richiesta, chi l'ha fatta o la
      // chiave: quei tre non entrano nemmeno come parametri.
      if (esito.stato === "nessuna-immagine" && esito.motivo === "esito-ambiguo") {
        console.warn(rigaDiEventoAmbiguo(FAL, size, osservatore.traccia()));
      }
      return c.json(esito.corpo, esito.codice);
    },
  )
  // ── LE TUE IMMAGINI GENERATE ─────────────────────────────────────────────
  // ⚠️ Statement SINGOLI e non in catena: rotte scritte cosi' NON entrano nel
  // tipo RPC del client Hono, quindi dal browser si chiamano con `fetch`
  // grezzo. E' la regola scritta in CLAUDE.md; qui e' in catena perche' lo e'
  // tutto il file, quindi il tipo c'e'. Detto perche' la prossima persona non
  // debba chiederselo.
  .get("/immagini", verifyAuth(), async (c) => {
    const userId = c.get("authUser")?.token?.id;
    if (!userId) return c.json({ immagini: [] });
    const { elencaImmaginiGenerate } = await import("@/lib/server/immagini-generate");
    return c.json({ immagini: await elencaImmaginiGenerate(String(userId)) });
  })
  // ── RIPROVA IL SALVATAGGIO, E BASTA (voce 131, 13/8) ─────────────────────
  //
  // ⚠️ QUESTA ROTTA NON GENERA NIENTE, E NON PUÒ.
  // Non chiama il fornitore, non ha il ripiego, non passa da `quotaEsaurita` e
  // non chiama `segnaOperazione`. L'immagine ce l'ha già chi la manda: gliela
  // abbiamo consegnata noi un minuto fa, insieme alla chiave con cui doveva
  // essere conservata. Qui si ripete **solo** la seconda metà — la scrittura su
  // R2 e la riga — che è la parte che non era riuscita.
  //
  // Le tre cose che rendono vero «nessun secondo addebito»:
  //   1. `riprovaConservazione` non riceve nessuna fonte e nessun contatore:
  //      non ha un modo di generare né di contare (vedi il suo file);
  //   2. l'interruttore dell'AI **non** si guarda: spegnere le generazioni non
  //      deve impedire a nessuno di mettere al sicuro una cosa già generata;
  //   3. la quota del mese **non** si guarda e non si tocca: chi ha finito le
  //      operazioni ha comunque diritto a conservare quella che ha appena
  //      pagato.
  //
  // ⚠️ Resta il limite a raffica, che è un'altra cosa: protegge dalla ripetuta
  // e non costa niente a chi preme una volta.
  .post(
    "/immagini/riprova",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        // La chiave del primo tentativo: è lei a rendere questa una ripetizione
        // e non una scrittura nuova. La forma si controlla in
        // `chiaveConservazioneValida`, non qui, perché è una decisione provata.
        chiave: z.string().min(1).max(80),
        // Gli stessi byte che abbiamo consegnato, come li ha ricevuti.
        data: z.string().min(1).max(15_000_000),
        prompt: z.string().max(2_000).optional(),
      }),
    ),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "riprova-tenuta", 20);
      if (blocked) return blocked;

      const userId = c.get("authUser")?.token?.id;
      if (!userId) return c.json({ ok: false, error: "non-autorizzato" }, 401);

      const { chiave, data, prompt } = c.req.valid("json");
      const chiavePulita = chiaveConservazioneValida(chiave);
      if (!chiavePulita) return c.json({ ok: false, error: "chiave-non-valida" }, 400);

      const immagine = byteDelDataUrl(data);
      if (!immagine) return c.json({ ok: false, error: "immagine-non-valida" }, 400);

      const { riprovaConservazione } = await import(
        "@/lib/server/riprova-conservazione"
      );
      const esito = await riprovaConservazione(
        {
          dati: immagine.dati,
          contentType: immagine.contentType,
          prompt: prompt ?? "",
          chiave: chiavePulita,
        },
        {
          // Lo stesso misuratore della consegna, con lo stesso `catch`: se
          // `sharp` non c'è, un caso previsto non deve diventare un 500 muto.
          misura: (bytes) =>
            import("@/lib/server/misura-immagine")
              .then((modulo) => modulo.misuraImmagine(bytes))
              .catch((errore) => {
                console.error("[immagini] misura non riuscita", errore);
                return null;
              }),
          conserva: (richiesta) => tieni(c, richiesta, "riprova"),
        },
      );

      if (esito.stato === "conservata") {
        // Il lieto fine si registra come si registra il guasto: senza, il
        // pannello conterebbe dieci fallimenti dove nove sono stati recuperati
        // in venti secondi.
        //
        // ⚠️ E dentro `conEsitoIntatto` come nella consegna — qui anzi era
        // peggio: l'immagine E' STATA CONSERVATA, e un errore sollevato mentre
        // si annota il lieto fine avrebbe risposto 500 su una cosa riuscita,
        // mandando a premere di nuovo un pulsante che aveva gia' funzionato.
        await conEsitoIntatto(null, () =>
          import("@/lib/server/conservazione-telemetria").then((m) =>
            m.registraConservazioneRecuperata(String(userId)),
          ),
        );
      }
      return c.json(esito.corpo, esito.codice);
    },
  )
  .delete("/immagini/:chiave{.+}", verifyAuth(), async (c) => {
    const userId = c.get("authUser")?.token?.id;
    if (!userId) return c.json({ ok: false }, 401);
    const { cancellaImmagineGenerata } = await import("@/lib/server/immagini-generate");
    // La chiave arriva dall'indirizzo e contiene barre: il `{.+}` le prende
    // tutte. La proprieta' NON si deduce dalla chiave — che pure comincia con
    // l'id — ma si verifica sulla riga: una chiave e' un dato che arriva da
    // fuori, e dedurre un permesso da una stringa dell'utente e' il modo
    // classico di regalare la cancellazione delle cose altrui.
    const esito = await cancellaImmagineGenerata(String(userId), c.req.param("chiave"));
    // ⚠️ TRE ESITI, TRE RISPOSTE. Accorpare «non ce l'ho fatta» a «fatto»
    // lascerebbe l'oggetto nel bucket — pagato e senza piu' nessuno che sappia
    // di doverlo togliere — mentre l'interfaccia lo toglie dall'elenco.
    if (esito === "fatto") return c.json({ ok: true }, 200);
    if (esito === "non-e-tua") return c.json({ ok: false, error: "non-trovata" }, 404);
    return c.json(
      {
        ok: false,
        error: "spazio-non-ha-cancellato",
        messaggio:
          "L'immagine non e' stata cancellata: lo spazio non ha confermato. Riprova fra poco.",
      },
      503,
    );
  })
  .post(
    "/write-text",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().trim().min(1).max(4_000),
        kind: z.enum(["rewrite"]).optional(),
      }),
    ),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      const { prompt, kind } = c.req.valid("json");

      const system =
        "Sei un copywriter italiano esperto di grafica e social. " +
        "Rispondi SOLO con il testo richiesto, in italiano, conciso e " +
        "d'impatto, senza virgolette né spiegazioni.";
      const userPrompt =
        kind === "rewrite"
          ? `Riscrivi e migliora questo testo, in italiano: "${prompt}"`
          : `Scrivi un testo breve e accattivante per: ${prompt}`;

      const text = await openrouterChat(userPrompt, system);
      return c.json({ data: text ?? "" });
    },
  )
  // Traduci (#29): testo → lingua scelta, via OpenRouter :free
  .post(
    "/translate",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        text: z.string().trim().min(1).max(10_000),
        target: z.string().trim().min(2).max(80), // es. "inglese", "spagnolo"
      }),
    ),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      const { text, target } = c.req.valid("json");

      const system =
        "Sei un traduttore professionista. Rispondi SOLO con la " +
        "traduzione richiesta, senza virgolette né note.";
      const out = await openrouterChat(
        `Traduci in ${target} il seguente testo:\n\n${text}`,
        system,
      );
      return c.json({ data: out ?? "" });
    },
  )
  // Magic Design v1 (#43): una frase → specifica JSON del progetto.
  // Il client costruisce il design con i livelli; se l'AI non risponde,
  // usa un fallback deterministico locale (il design nasce comunque).
  .post(
    "/magic-design",
    verifyAuth(),
    zValidator("json", z.object({ prompt: z.string().trim().min(2).max(2_000) })),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      const { prompt } = c.req.valid("json");

      const system =
        "Sei un art director esperto di social media. Rispondi SOLO con un " +
        "oggetto JSON valido, senza markdown né spiegazioni.";
      const user =
        `Progetta un post social per: "${prompt}". ` +
        `Rispondi con JSON con ESATTAMENTE queste chiavi: ` +
        `headline (max 5 parole, italiano, d'impatto), ` +
        `subhead (max 12 parole, italiano), ` +
        `cta (max 3 parole, italiano), ` +
        `palette (oggetto con bg, primary, accent, text: colori esadecimali armoniosi e leggibili su bg), ` +
        `style (uno tra "bold","elegant","playful"), ` +
        `imagePrompt (descrizione in inglese per un'immagine di sfondo, max 15 parole).`;

      const raw = await openrouterChat(user, system);
      try {
        const start = raw?.indexOf("{") ?? -1;
        const end = raw?.lastIndexOf("}") ?? -1;
        if (start < 0 || end <= start) throw new Error("no json");
        const spec = JSON.parse(raw!.slice(start, end + 1));
        return c.json({ data: spec });
      } catch {
        return c.json({ data: null });
      }
    },
  )
  // Presentazioni AI (#20): un argomento → outline JSON del deck (slide).
  // Il client costruisce le slide come pagine vere; se l'AI non risponde,
  // usa un fallback deterministico locale (il deck nasce comunque).
  .post(
    "/deck-outline",
    verifyAuth(),
    zValidator("json", z.object({ prompt: z.string().trim().min(2).max(2_000) })),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      const { prompt } = c.req.valid("json");

      const system =
        "Sei un esperto di presentazioni. Rispondi SOLO con un oggetto JSON " +
        "valido, senza markdown né spiegazioni.";
      const user =
        `Crea l'outline di una presentazione (6-9 slide) su: "${prompt}". ` +
        `Rispondi con JSON con ESATTAMENTE queste chiavi: ` +
        `title (titolo breve), subtitle (una riga), ` +
        `style (uno tra "corporate","vibrant","editorial"), ` +
        `palette (oggetto con bg, surface, primary, accent, text, muted: ` +
        `colori esadecimali armoniosi, text leggibile su bg), ` +
        `slides (array di 6-9 oggetti). Ogni slide ha: ` +
        `type (uno tra "title","content","two-col","stats","quote","section","closing"; ` +
        `la prima è "title", l'ultima "closing"; usa una "stats" e/o una "quote" ` +
        `quando l'argomento lo merita), heading (breve), ` +
        `subheading (opzionale, breve; per "quote" è l'autore), ` +
        `bullets (per "content" 2-4 stringhe brevi; per "two-col" 4-8; per ` +
        `"stats" 2-4 stringhe in formato "valore|etichetta", es. "75%|clienti soddisfatti"). ` +
        `Scrivi i testi nella STESSA LINGUA del prompt dell'utente.`;

      const raw = await openrouterChat(user, system);
      try {
        const start = raw?.indexOf("{") ?? -1;
        const end = raw?.lastIndexOf("}") ?? -1;
        if (start < 0 || end <= start) throw new Error("no json");
        const spec = JSON.parse(raw!.slice(start, end + 1));
        return c.json({ data: spec });
      } catch {
        return c.json({ data: null });
      }
    },
  )
  // ── DIAGRAMMA DI FLUSSO DAL TESTO ─────────────────────────────────────────
  //
  // ⚠️ IL SERVER VALIDA PRIMA DI RISPONDERE, E NON È RIDONDANTE.
  // La roadmap chiedeva un formato intermedio «di nodi e archi **verificabili**,
  // non testo libero da interpretare». Qui il verbo è tutto: la risposta di un
  // modello è testo, e finché non passa da `validaSchemaDiagramma` **non è** uno
  // schema — è una speranza tipizzata. La stessa funzione gira anche nel browser
  // prima di disegnare: due controlli, un solo posto dove le regole esistono.
  //
  // Al client non arriva mai qualcosa da interpretare: o uno schema valido, o
  // `null` col motivo. Il pannello traduce il motivo; non lo indovina.
  .post(
    "/diagramma",
    verifyAuth(),
    zValidator("json", z.object({ prompt: z.string().trim().min(2).max(2_000) })),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      const { prompt } = c.req.valid("json");

      const system =
        "Sei un analista di processi. Rispondi SOLO con un oggetto JSON valido, " +
        "senza markdown né spiegazioni.";
      const user =
        `Trasforma questa descrizione in un diagramma di flusso: "${prompt}". ` +
        `Rispondi con JSON con ESATTAMENTE due chiavi: ` +
        `nodi (array) e archi (array). ` +
        `Ogni nodo ha: id (breve, senza spazi, univoco), ` +
        `testo (l'etichetta dentro la casella, al massimo ${MAX_TESTO} caratteri), ` +
        `tipo (uno tra ${TIPI_NODO.join(", ")}: "inizio" per il primo e l'ultimo, ` +
        `"decisione" per una domanda con più uscite, "dati" per qualcosa che ` +
        `entra o esce, "documento" per un foglio prodotto, "processo" per il resto). ` +
        `Ogni arco ha: da (id), a (id) e, SOLO se parte da una decisione, ` +
        `etichetta (breve: "sì", "no", "se fallisce"). ` +
        `Massimo ${MAX_NODI} nodi. Ogni id usato negli archi deve esistere fra i nodi. ` +
        `Scrivi i testi nella STESSA LINGUA della descrizione.`;

      const raw = await openrouterChat(user, system);
      let grezzo: unknown = null;
      try {
        const start = raw?.indexOf("{") ?? -1;
        const end = raw?.lastIndexOf("}") ?? -1;
        if (start < 0 || end <= start) throw new Error("no json");
        grezzo = JSON.parse(raw!.slice(start, end + 1));
      } catch {
        // Nessuna risposta, o non era JSON: il motivo è lo stesso che vedrebbe
        // il validatore, e si risponde con quello invece di inventarne un altro.
        return c.json({ data: null, motivo: "non-e-un-oggetto" as const });
      }

      const esito = validaSchemaDiagramma(grezzo);
      if (!esito.ok) return c.json({ data: null, motivo: esito.motivo });
      return c.json({ data: esito.schema, scartati: esito.scartati });
    },
  )
  // Gomma Magica: rimozione oggetti/difetti/watermark PROPRI via inpainting.
  // L'utente dipinge una maschera (bianco = da cancellare) sull'immagine;
  // il modello LaMa (tecnica: repo MIT D-Ogi/WatermarkRemover-AI) ricostruisce
  // i pixel sotto la maschera. Inferenza su un HF Space gratuito.
  //
  // Finché non è configurato il token Hugging Face, risponde "not-configured"
  // (senza errori): il pannello mostra un messaggio amichevole. Stesso schema
  // della galleria di riserva Unsplash — la chiave accende la funzione.
  .post(
    "/magic-eraser",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        image: z.string().min(1).max(15_000_000), // URL dell'immagine sorgente
        mask: z.string().min(1).max(15_000_000),  // PNG (data URL): bianco = area da rimuovere
      }),
    ),
    async (c) => {
      const blocked = enforceAiRateLimit(c, "magic-eraser", 10);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "magic-eraser");
      if (fuoriQuota) return fuoriQuota;
      const { image, mask } = c.req.valid("json");

      const token =
        process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
      const endpoint = process.env.HF_INPAINT_URL;

      if (!token || !endpoint) {
        return c.json({ status: "not-configured" as const });
      }

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ image, mask }),
        });

        if (!res.ok) {
          return c.json({ status: "error" as const });
        }

        const json = (await res.json()) as { image?: string; data?: string };
        const result = json.image ?? json.data;

        if (!result) {
          return c.json({ status: "error" as const });
        }

        await segnaOperazione(c, "magic-eraser");
        return c.json({ data: result });
      } catch {
        return c.json({ status: "error" as const });
      }
    },
  );

export default app;
