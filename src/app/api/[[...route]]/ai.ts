import { z } from "zod";
import { Context, Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { replicate } from "@/lib/replicate";
import { isImageStyle, RITMO_GENERAZIONE, ratioSize } from "@/lib/image-prompt";
import { COSTI_STIMATI_EURO } from "@/features/ai/tetto";
import { registraGenerazione } from "@/lib/server/registro-generazioni";
import { SPACE, rigaDiEventoAmbiguo, rigaDiRegistro } from "@/lib/fornitori-immagine";
import {
  classificaFallimento,
  osservaSubmit,
} from "@/lib/server/fallimento-fornitore";
// Solo la frase del guasto: `generaConSpace` entra con un `import()` dentro il
// gestore, come le altre dipendenze pesanti di questo file.
import {
  rigaDeiTempi,
  spiegaGuastoSpace,
  SCADENZA_RITIRO_MS,
} from "@/lib/server/flux-space";
// Solo il tipo: serve a tenere da parte l'esito dello Space per poterne
// scrivere i tempi DOPO, quando la generazione è finita in un modo o nell'altro.
import type { EsitoSpace } from "@/lib/server/flux-space";
// Solo i tipi: la traccia del submit si RICOSTRUISCE nella seconda fase, dove
// il submit non passa (è avvenuto nella prima) — il perché sta sulla rotta.
import type { TracciaSubmit } from "@/lib/server/fallimento-fornitore";
import { openrouterChat } from "@/lib/server/openrouter";
import { preparaPrompt } from "@/lib/server/prompt-italiani";
// Solo il tipo: `import type` sparisce alla compilazione e non trascina qui
// dentro niente di quel modulo.
import type { DipendenzeConsegna } from "@/lib/server/consegna-immagine";
import { tettoGlobaleRaggiunto } from "@/lib/server/tetto-ai";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import { bloccoQuota } from "@/lib/server/blocco-quota";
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

// 166 — IL FRENO È CONDIVISO (voce 10): l'eccezione 152 è caduta — il suo
// unico chiamante fuori dal file (video-trascrivi.ts) ha convertito con la
// 157, e le tre rotte interne lo aspettano con `await`. Il freno per-istanza
// da solo non basta più: stesso store del resto dell'app.
export const enforceAiRateLimit = async (
  c: Context,
  scope: string,
  limit: number,
) => {
  const ip = getClientIp(c.req.raw.headers);
  const result = await consumeRateLimitCondiviso(
    `ai:${scope}:${ip}`,
    limit,
    RITMO_GENERAZIONE.ogniMinuti * 60_000,
    getDbTx,
  );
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
//
// Dal 12/9/2026 (voce 162 tranche 2, lettera 259) il blocco è UNO SOLO per le
// nove rotte AI — interruttore → mese → giorno, stessi header, stesso 429 — e
// sta in `src/lib/server/blocco-quota.ts`. Prima stava qui copiato, e le otto
// rotte fal ne avevano una copia propria che non conosceva il tetto del giorno
// e non diceva quando si sblocca il mese. Qui resta solo la delega: i quattro
// chiamanti non cambiano.
export function quotaEsaurita(c: Context, operazione: OperazioneAi) {
  return bloccoQuota(c, operazione);
}

/** Segna il consumo **dopo** che l'operazione è riuscita. Mai prima. */
export const segnaOperazione = async (c: Context, operazione: OperazioneAi) => {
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
// ⚠️ Tornano sempre `null` invece di sollevare. Chi chiama ha gia' in mano
// un'immagine riuscita: qualunque cosa vada storta nel conservarla, quella
// immagine si consegna comunque. Il campo `tenuta` nella risposta e'
// FACOLTATIVO proprio per questo — c'e' se e' stata conservata, non c'e' se la
// persona non ha il Pro o se il salvataggio non e' riuscito.
// ─────────────────────────────────────────────────────────────────────────────
const tieni = async (
  c: Context,
  dati: Buffer,
  contentType: string,
  prompt: string,
  size: { width: number; height: number },
  // LETTERA 450: chi conserva sa la chiave; chi registra la deve sapere.
  insegna?: (chiave: string) => void,
): Promise<string | null | { stato: "spazio" | "errore"; motivo?: string }> => {
  try {
    const userId = c.get("authUser")?.token?.id;
    if (!userId) return null;
    const { salvaImmagineGenerataConEsito } = await import("@/lib/server/immagini-generate");
    const esito = await salvaImmagineGenerataConEsito(
      String(userId),
      dati,
      contentType,
      prompt,
      size.width,
      size.height,
    );
    // VOCE 131: «non previsto» e' il silenzio giusto del piano gratis;
    // «spazio» e «errore» si devono VEDERE, sia dalla persona sia
    // dall'Admin, che li trova fra le attivita'.
    if (esito.stato === "spazio" || esito.stato === "errore") {
      const { logActivity } = await import("@/lib/activity");
      await logActivity(
        String(userId),
        "generate-image-tenuta-fallita",
        undefined,
        `${esito.stato}${"motivo" in esito ? `: ${esito.motivo}` : ""}`,
      );
      return { stato: esito.stato, motivo: "motivo" in esito ? esito.motivo : undefined };
    }
    if (esito.stato === "conservata") insegna?.(esito.chiave);
    return esito.stato === "conservata" ? esito.url : null;
  } catch {
    return null;
  }
};

// Misurare, conservare e contare: la decisione sta in
// `lib/server/consegna-immagine.ts` e l'ordine delle due fasi in
// `lib/server/genera-immagine.ts`, dove entrano come parametri e si provano.
// Qui c'è solo quali sono quelle tre cose in produzione.
const dipendenzeConsegna = (
  c: Context,
  insegna?: (chiave: string) => void,
): DipendenzeConsegna => ({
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
  conserva: (bytes, tipo, testo, misura) => tieni(c, bytes, tipo, testo, misura, insegna),
  conta: () => segnaOperazione(c, "generate-image"),
});

// ─────────────────────────────────────────────────────────────────────────────
// LA PORTA UNICA DELLA CONSEGNA (23/8/2026).
//
// Le strade che portano dei byte adesso sono DUE — la generazione tutta in una
// volta (barra dell'editor) e il ritiro della seconda fase (pagina
// `/genera-immagini`) — e devono attraversare **lo stesso** varco: misurare,
// conservare, contare, e l'ordine fra le due fasi di `genera-immagine.ts`.
//
// ⚠️ Non è una comodità, è la cosa che il cancello di coerenza pretende:
// `check-roadmap-consistency.mjs` conta quante volte questo file invoca la
// funzione che genera-e-consegna, e ne vuole **una sola** — perché quel
// conteggio è ciò che garantisce che nessuna strada nuova possa saltare il
// conteggio della quota. Aggiungerne una seconda avrebbe spento quella
// garanzia proprio mentre si aggiungeva la strada nuova.
// (Il nome non si scrive per esteso qui accanto: il cancello conta le
// occorrenze del testo, e una citazione dentro un commento gli farebbe
// contare due volte una chiamata sola. Successo, ed è servito.)
//
// ⚠️ `motivoDelFallimento` entra come PARAMETRO e non si calcola qui dentro,
// perché le due strade lo sanno in due modi diversi: la prima lo osserva
// (`osservaSubmit` vede passare il submit), la seconda lo sa per costruzione —
// se c'è un biglietto, il submit è stato accettato.
// ─────────────────────────────────────────────────────────────────────────────
const consegnaGenerazione = async (
  c: Context,
  principale: () => Promise<{ dati: Buffer; type: string }>,
  motivoDelFallimento: () => "mai-partita" | "esito-ambiguo",
  richiesta: {
    prompt: string;
    chiesta: { width: number; height: number; label: string };
  },
  // LETTERA 450: l'insegna della chiave, dalla conserva al registro.
  insegna?: (chiave: string) => void,
) => {
  const { generaEConsegna } = await import("@/lib/server/genera-immagine");
  return generaEConsegna(
    {
      principale,
      // ⛔ NESSUNA SECONDA STRADA, ED È LA DECISIONE DELLA VOCE 106.
      //
      // Prima qui c'era fal-ai come primario e lo Space come ripiego. La coppia
      // è stata sciolta perché l'unico ripiego disponibile sarebbe un Inference
      // Provider a consumo: un guasto della strada gratuita aprirebbe una spesa
      // **senza che nessuno l'abbia chiesta**, che è l'esatto contrario di
      // «diretto e gratis».
      //
      // Torna `null`, che qui vuol dire «non ho niente da darti»: la rotta
      // riporta l'errore vero del generatore, con il suo motivo.
      ripiego: () => Promise.resolve(null),
      motivoDelFallimento,
    },
    richiesta,
    // ⚠️ Misurare, conservare e contare stanno DOPO e FUORI: una volta che i
    // byte ci sono, nessun errore di questa fase può far ripartire una
    // generazione. L'ordine è garantito da `lib/server/genera-immagine.ts`,
    // che è anche dove si prova.
    dipendenzeConsegna(c, insegna),
  );
};

// ⚠️ LA GENERAZIONE VERA SI È SPOSTATA IN `lib/server/flux-space.ts` (17/8).
// Qui c'era una funzione che chiudeva sul `fetch` globale, e finché ci stava
// non era misurabile: nessuna prova poteva chiedere «quali indirizzi hai
// contattato, e in che ordine?». Adesso la rete entra come parametro, e la
// risposta a quella domanda è `tests/flux-space-106.test.ts`.

// Modelli di testo GRATUITI su OpenRouter (solo :free, come richiesto).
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
      const blocked = await enforceAiRateLimit(c, "remove-bg", 10);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "remove-bg");

      // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per
      // utente. Corpo identico a quotaEsaurita: un campo nuovo manda in crisi
      // linferenza del client hc (use-remove-bg.ts).
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
    // VOCE 131 — la riprova della conservazione. Ripete SOLO il salvataggio:
    // mai una nuova generazione, mai un nuovo addebito (nessun conteggio
    // di quota), ed e' idempotente per contenuto: la chiave deriva dai byte.
    "/generate-image/conserva",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        immagine: z.string().startsWith("data:").max(14_000_000),
        prompt: z.string().trim().min(2).max(2_000),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
      }),
    ),
    async (c) => {
      const blocked = await enforceAiRateLimit(c, "conserva-immagine", 20);
      if (blocked) return blocked;
      const userId = c.get("authUser")?.token?.id;
      if (!userId) return c.json({ stato: "errore", motivo: "no-session" }, 401);
      const corpo = c.req.valid("json");
      const [prefisso, base64] = corpo.immagine.split(",");
      const contentType =
        prefisso.slice(5).replace(";base64", "") || "image/png";
      const dati = Buffer.from(base64 ?? "", "base64");
      if (!dati.length || dati.length > 10_000_000) {
        return c.json(
          { stato: "errore", motivo: "immagine assente o troppo grande" },
          422,
        );
      }
      const { salvaImmagineGenerataConEsito } = await import(
        "@/lib/server/immagini-generate"
      );
      const esito = await salvaImmagineGenerataConEsito(
        String(userId),
        dati,
        contentType,
        corpo.prompt,
        corpo.width,
        corpo.height,
        { deterministica: true },
      );
      if (esito.stato === "spazio" || esito.stato === "errore") {
        const { logActivity } = await import("@/lib/activity");
        await logActivity(
          String(userId),
          "generate-image-tenuta-fallita",
          undefined,
          `riprova ${esito.stato}${"motivo" in esito ? `: ${esito.motivo}` : ""}`,
        );
      }
      return c.json(esito);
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
        // Voce 117 (lettera 268): lo stile scelto entra nel registro. Uno stile
        // ignoto è un 400, non un silenzio (D1).
        stile: z.string().max(40).refine(isImageStyle).optional(),
      }),
    ),
    async (c) => {
      const blocked = await enforceAiRateLimit(c, "generate-image", RITMO_GENERAZIONE.quante);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "generate-image");

      // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per
      // utente. Corpo identico a quotaEsaurita: un campo nuovo manda in crisi
      // linferenza del client hc (use-remove-bg.ts).
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
      if (fuoriQuota) return fuoriQuota;
      const { prompt, ratio, stile } = c.req.valid("json");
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
      const { misureDelloEsito } = await import("@/lib/server/genera-immagine");

      // ⚠️ IL BIT CHE DICE SE IL LAVORO È STATO ACCETTATO.
      // Avvolge il `fetch` che la generazione userà per l'invio, e registra
      // solo che cosa ha risposto. Il perché sta in
      // `lib/server/fallimento-fornitore.ts`. Serve ancora, anche adesso che
      // non c'è nessun secondo fornitore: la quota ZeroGPU è condivisa con
      // tutti gli altri utenti dell'account, e «l'invio è stato accettato e poi
      // qualcosa si è rotto» resta una cosa diversa da «non è mai partito».
      const osservatore = osservaSubmit(fetch);

      // ⚠️ L'ESITO DELLO SPACE SI TIENE DA PARTE, e non è una comodità.
      // Quando la generazione fallisce, `principale` SOLLEVA: da quel momento
      // l'oggetto con i tempi non esiste più da nessuna parte, perché
      // `generaEConsegna` cattura l'eccezione e conserva solo la frase. È lo
      // stesso motivo per cui esiste `osservatore`, ed è la stessa forma.
      let ultimoDelloSpace: EsitoSpace | null = null;
      // LETTERA 450: la conserva insegna la chiave; la riga del registro la
      // riceve col costo dell'operazione COME VALE OGGI (mai ricalcolato).
      let chiaveConservata: string | undefined;

      const esito = await consegnaGenerazione(
        c,
        // ⚠️ SI GENERA SULLO SPACE UFFICIALE, E BASTA (voce 106, 17/8).
        //
        // MISURATO il 17/8/2026 sull'API ufficiale di Hugging Face:
        // `black-forest-labs/FLUX.1-schnell` NON ha nessun mapping
        // `hf-inference`. I cinque fornitori vivi — nscale, fal-ai, together,
        // replicate, wavespeed — sono tutti Inference Provider a CONSUMO.
        // Quindi non esiste nessuna variante di questa riga che passi dal
        // client ufficiale e resti gratuita: né un fornitore nominato, né
        // «auto», che sceglierebbe comunque uno dei cinque.
        async () => {
          // La domanda si fa PRIMA di toccare la rete: una misura che il
          // fornitore non sa esprimere si ferma qui, non si scopre misurando
          // il file tornato indietro.
          //
          // ⚠️ QUESTA FRASE PUÒ ARRIVARE A UNA PERSONA. Il client mostra
          // `error` quando non c'è `messaggio` («Non riuscita: …»), quindi
          // è scritta per chi la legge e non per i registri.
          const parametri = SPACE.misuraIn(size);
          if (!parametri) {
            throw new Error(
              spiegaGuastoSpace(
                "misura-non-esprimibile",
                `${size.width}×${size.height}`,
              ),
            );
          }
          const { generaConSpace } = await import("@/lib/server/flux-space");
          const arrivo = await generaConSpace(
            {
              prompt,
              token,
              width: parametri.width,
              height: parametri.height,
            },
            // ⚠️ `fetch` iniettato, e non quello globale preso di nascosto:
            // è ciò che rende misurabile «quali indirizzi hai contattato»,
            // ed è anche ciò che fa vedere all'osservatore l'invio.
            { fetch: osservatore.fetch },
          );
          ultimoDelloSpace = arrivo;
          if (arrivo.stato === "arrivata") {
            return { dati: arrivo.dati, type: arrivo.type };
          }
          // ⚠️ Il motivo esce in chiaro perché è una parola di un'unione
          // chiusa scritta da noi: non può contenere il token, il prompt o
          // l'identità di chi ha chiesto.
          throw new Error(spiegaGuastoSpace(arrivo.motivo, arrivo.dettaglio));
        },
        // Come lo sappiamo: dalla traccia dell'invio, non dall'eccezione.
        () => classificaFallimento(osservatore.traccia()),
        { prompt, chiesta: size },
        (chiave) => { chiaveConservata = chiave; },
      );
      // ⚠️ CHI HA RISPOSTO, NON SOLO CHE COSA. La voce 106 è nata due volte
      // perché la prima ci si era fermati a «una prova viva aveva dato
      // 1216 × 688»: vero quel giorno, e irrileggibile il giorno dopo, quando
      // l'ordine dei fornitori era cambiato e nessun registro diceva più chi
      // avesse prodotto quella misura.
      //
      // ⚠️ Adesso la strada è UNA, quindi il nome è sempre lo stesso — e la
      // riga resta lo stesso, perché il giorno in cui qualcuno ne aggiungesse
      // una seconda il registro deve poterle distinguere senza che nessuno si
      // ricordi di tornare qui.
      // ⚠️ Le misure NON si pescano da un elenco di stati scritto qui: quel
      // elenco aveva già dimenticato `taglia-sbagliata`, e un rifiuto con
      // misure verissime finiva nel registro come «non-misurabile».
      const ricevuta = misureDelloEsito(esito);
      console.info(rigaDiRegistro(SPACE, size, ricevuta));

      // ── VOCE 117 (lettera 268): LA GENERAZIONE PRINCIPALE ENTRA NEL REGISTRO.
      // Riuscita o no: la cronologia conta anche i fallimenti. Le opzioni sono
      // quelle scelte dalla persona; il prompt arriva fino a 2.000 caratteri.
      // `modello` è il fornitore che l'esito riporta (una strada sola oggi,
      // ma il ripiego si distingue).
      await registraGenerazione({
        userId: typeof utenteId === "string" ? utenteId : null,
        operazione: "generate-image",
        modello: `${SPACE.modello}${esito.stato === "consegnata" && esito.da === "ripiego" ? " (ripiego)" : ""}`,
        esito: esito.codice === 200 ? "ok" : "errore",
        // LETTERA 450: chiave e costo AL MOMENTO — il costo vale oggi e non si
        // ricalcola; un fallimento consegna niente e costa 0 (dichiarato).
        chiave: chiaveConservata,
        costoEuro:
          esito.codice === 200 ? COSTI_STIMATI_EURO["generate-image"] : 0,
        dettaglio: `consegna: ${esito.stato}`,
        opzioni: {
          ratio: ratio ?? "quadrato",
          stile: stile ?? null,
          larghezza: size.width,
          altezza: size.height,
          prompt: prompt.slice(0, 2000),
        },
      });

      // ⚠️ DOVE SONO FINITI I SECONDI (22/8/2026). Si scrive SEMPRE, riuscita o
      // no, e le riuscite contano quanto i fallimenti: senza un tempo di
      // riferimento, «48 secondi» non dice se sia tanto o normale.
      //
      // Fino a oggi questa riga non poteva esistere: a 60 secondi Vercel
      // spegneva la funzione e non girava NESSUN nostro codice — dieci
      // fallimenti in dodici ore hanno lasciato zero informazioni. Adesso le
      // scadenze in `flux-space.ts` sommano 50 s, quindi si torna sempre
      // dentro il muro e questa riga si scrive davvero.
      //
      // Si cerca nei registri di Vercel per `[immagini] tempi`.
      if (ultimoDelloSpace) console.info(rigaDeiTempi(ultimoDelloSpace));

      // ⚠️ L'ESITO AMBIGUO LASCIA UNA TRACCIA, PERCHÉ NON LASCIA UN CONTEGGIO.
      // Il lavoro può essere stato accettato e poi essersi rotto: la persona non
      // ha ricevuto niente, quindi non le si conta un'operazione — ma la quota
      // ZeroGPU dell'account può essere stata consumata lo stesso. Senza questa
      // riga quello scarto sarebbe invisibile.
      // La riga non può contenere il testo della richiesta, chi l'ha fatta o la
      // chiave: quei tre non entrano nemmeno come parametri.
      if (esito.stato === "nessuna-immagine" && esito.motivo === "esito-ambiguo") {
        console.warn(rigaDiEventoAmbiguo(SPACE, size, osservatore.traccia()));
      }
      return c.json(esito.corpo, esito.codice);
    },
  )
  // ══ LE DUE FASI — ACCODARE, POI RITIRARE (23/8/2026) ═══════════════════════
  //
  // ── IL FATTO CHE LE HA FATTE NASCERE ──
  // Il 22 agosto la generazione ha fallito DIECI volte su dieci in dodici ore,
  // sempre con `504 FUNCTION_INVOCATION_TIMEOUT` a 60,1 secondi. Il muro è
  // `maxDuration = 60` in `app/api/[[...route]]/route.ts`: dentro quei sessanta
  // secondi la rotta qui sopra deve fare TUTTO — mandare la richiesta allo
  // Space, aspettare che il disegno finisca, scaricare il file, misurarlo,
  // conservarlo, contarlo e rispondere. La scadenza che restava all'attesa vera
  // era **32 secondi**, e un disegno più lento di così non poteva essere
  // consegnato nemmeno in linea di principio.
  //
  // ── LA FORMA NUOVA ──
  // Le due rotte qui sotto sono i due passi che **Gradio ha già**:
  //   1. `/generate-image/avvia` accoda il lavoro e torna il suo biglietto. È
  //      un invio, non un'attesa: risponde in un attimo, sempre dentro il muro.
  //   2. `/generate-image/ritira` aspetta il risultato, lo scarica e lo
  //      consegna. È una richiesta HTTP diversa, quindi ha **i suoi** sessanta
  //      secondi interi: l'attesa passa da 32 a 42 secondi.
  //
  // ── ⚠️ E PERCHÉ IL RITIRO SI CHIAMA UNA VOLTA SOLA ──
  // Verrebbe naturale interrogare il ritiro finché non è pronto, e superare
  // così i 60 secondi in totale. **Non si può**, e non è una supposizione: è
  // scritto nel codice di Gradio 5.43.1, la versione che lo Space dichiara. Il
  // ragionamento per esteso, con i tre punti del sorgente, sta in cima alle due
  // fasi di `lib/server/flux-space.ts`. In due parole: quando smettiamo di
  // ascoltare, il servitore **chiude il lavoro**. Riaprire il flusso non lo
  // ritroverebbe; farebbe solo aspettare una seconda volta per niente.
  //
  // Quindi le due fasi non comprano attesa infinita: comprano dieci secondi di
  // attesa in più e — soprattutto — **una risposta che arriva sempre**, con il
  // suo motivo, invece di una pagina d'errore della piattaforma.
  .post(
    "/generate-image/avvia",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().trim().min(2).max(2_000),
        ratio: z.string().max(40).optional(),
        // Voce 117 (lettera 268): lo stile scelto entra nel registro. Uno stile
        // ignoto è un 400, non un silenzio (D1).
        stile: z.string().max(40).refine(isImageStyle).optional(),
      }),
    ),
    async (c) => {
      // ⚠️ IL LIMITE A RAFFICA E LA QUOTA STANNO QUI, NON NEL RITIRO. Sono le
      // domande «quanto in fretta» e «quanto in tutto» su ciò che **costa**, e
      // ciò che costa è mettere in coda un disegno sulla GPU condivisa. Il
      // ritiro non accoda niente: chiederglielo una seconda volta conterebbe
      // due volte lo stesso lavoro.
      const blocked = await enforceAiRateLimit(c, "generate-image", RITMO_GENERAZIONE.quante);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "generate-image");

      // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per
      // utente. Corpo identico a quotaEsaurita: un campo nuovo manda in crisi
      // linferenza del client hc (use-remove-bg.ts).
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
      if (fuoriQuota) return fuoriQuota;

      const userId = c.get("authUser")?.token?.id;
      if (!userId) return c.json({ data: "", error: "no-session" }, 401);

      const { prompt, ratio, stile } = c.req.valid("json");
      const size = ratioSize(ratio ?? "quadrato");

      const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
      // ⚠️ Con una frase, non con un silenzio. La rotta vecchia rispondeva
      // `{ data: "" }` e basta: chi la riceveva non aveva nessun modo di sapere
      // se il servizio fosse spento o rotto, e la pagina cadeva su
      // «non lo so». Qui la parola c'è, ed è dell'unione chiusa.
      if (!token) {
        return c.json({ data: "", error: spiegaGuastoSpace("senza-token") });
      }

      // La domanda si fa PRIMA di toccare la rete: una misura che il fornitore
      // non sa esprimere si ferma qui, non si scopre misurando il file.
      const parametri = SPACE.misuraIn(size);
      if (!parametri) {
        return c.json({
          data: "",
          error: spiegaGuastoSpace(
            "misura-non-esprimibile",
            `${size.width}×${size.height}`,
          ),
        });
      }

      const { accodaSuSpace, SCADENZE_RITIRO } = await import(
        "@/lib/server/flux-space"
      );
      const accodato = await accodaSuSpace(
        { prompt, token, width: parametri.width, height: parametri.height },
        { fetch, scadenze: SCADENZE_RITIRO },
      );
      // ⚠️ SI SCRIVE SEMPRE, riuscita o no, e con la FASE dentro: senza quella
      // parola `invio=…` di un accodamento e `invio=non-raggiunta` di un ritiro
      // sarebbero indistinguibili nel registro. Si cerca per `[immagini] tempi`.
      console.info(rigaDeiTempi(accodato, "accodamento"));

      if (accodato.stato === "non-accodato") {
        return c.json({
          data: "",
          error: spiegaGuastoSpace(accodato.motivo, accodato.dettaglio),
        });
      }

      const { creaBigliettoLavoro } = await import("@/lib/server/lavoro-immagine");
      return c.json({
        // Il biglietto è firmato: il perché — e i tre campi che deciderebbero
        // qualcosa se fossero riscrivibili — stanno in `lavoro-immagine.ts`.
        lavoro: creaBigliettoLavoro({
          utente: String(userId),
          evento: accodato.evento,
          width: size.width,
          height: size.height,
          label: size.label,
          prompt,
          codice: accodato.codice,
          // Voce 117 (lettera 268): le opzioni viaggiano nel biglietto firmato,
          // così il ritiro le conosce senza una seconda richiesta.
          opzioni: { ratio: ratio ?? "quadrato", stile: stile ?? null },
        }),
        // ⚠️ Il numero lo DERIVA il servitore dalle sue scadenze e lo dice alla
        // pagina, invece di lasciarglielo scrivere a mano. Una promessa
        // ricopiata in un componente invecchia da sola il giorno in cui la
        // scadenza cambia — ed è esattamente com'era nata la frase «di solito
        // servono 10–30 secondi», che il 22 agosto era falsa dieci volte su
        // dieci.
        attesaMassimaMs: SCADENZA_RITIRO_MS,
      });
    },
  )
  .post(
    "/generate-image/ritira",
    verifyAuth(),
    zValidator(
      "json",
      // Il biglietto porta dentro il testo della richiesta (fino a 2 000
      // caratteri), quindi il tetto è largo: è codificato, non compresso.
      z.object({ lavoro: z.string().min(1).max(8_000) }),
    ),
    async (c) => {
      // ⚠️ UN LIMITE C'È LO STESSO, ma è un'altra domanda. Ritirare non accoda
      // niente e non consuma quota, però tiene aperta una connessione per
      // quarantadue secondi: chiamarlo a raffica è un modo di occupare le
      // nostre funzioni, non le GPU di nessuno. Il tetto è largo — un ritiro
      // legittimo per ogni generazione, più margine per chi ricarica la pagina.
      const blocked = await enforceAiRateLimit(c, "ritira-immagine", RITMO_GENERAZIONE.quante * 3);
      if (blocked) return blocked;

      const userId = c.get("authUser")?.token?.id;
      if (!userId) return c.json({ data: "", error: "no-session" }, 401);

      const { leggiBigliettoLavoro } = await import("@/lib/server/lavoro-immagine");
      const lavoro = leggiBigliettoLavoro(
        c.req.valid("json").lavoro,
        String(userId),
      );
      if (!lavoro) {
        // ⚠️ NON SI INDOVINA QUALE DELLE TRE COSE SIA. Firma che non torna,
        // biglietto scaduto e biglietto di un'altra persona escono tutti da qui
        // con la stessa parola, e la frase lo dice: distinguerle a voce alta
        // direbbe a chi prova un biglietto altrui quale pezzo ha sbagliato.
        return c.json(
          {
            data: "",
            error: "biglietto-non-valido",
            messaggio:
              "Questo ritiro non è più valido: il biglietto della generazione " +
              "è scaduto o non è di questa sessione. Rilancia la generazione.",
          },
          422,
        );
      }

      const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
      if (!token) {
        return c.json({ data: "", error: spiegaGuastoSpace("senza-token") });
      }

      const chiesta = {
        width: lavoro.width,
        height: lavoro.height,
        label: lavoro.label,
      };

      // ⚠️ LA TRACCIA SI RICOSTRUISCE, E NON SI OSSERVA. Nella seconda fase non
      // passa nessun submit — è avvenuto nell'altra chiamata — quindi un
      // `osservaSubmit` qui vedrebbe zero POST e `classificaFallimento`
      // direbbe «mai-partita»: cioè scriverebbe nel registro che il lavoro non
      // è mai partito **proprio nei casi in cui era partito di sicuro**. Se
      // siamo qui, un biglietto esiste; se un biglietto esiste, lo Space aveva
      // accettato, e il codice con cui l'aveva fatto viaggia dentro la firma.
      const traccia: TracciaSubmit = {
        submitPartiti: 1,
        codiceDelPrimoSubmit: lavoro.codice,
      };

      let ultimoDelloSpace: EsitoSpace | null = null;
      // LETTERA 450: come nella rotta sincrona — chiave e costo al momento.
      let chiaveConservata: string | undefined;
      const esito = await consegnaGenerazione(
        c,
        async () => {
          const { ritiraDaSpace, SCADENZE_RITIRO } = await import(
            "@/lib/server/flux-space"
          );
          const arrivo = await ritiraDaSpace(
            { evento: lavoro.evento, token },
            { fetch, scadenze: SCADENZE_RITIRO },
          );
          ultimoDelloSpace = arrivo;
          if (arrivo.stato === "arrivata") {
            return { dati: arrivo.dati, type: arrivo.type };
          }
          throw new Error(spiegaGuastoSpace(arrivo.motivo, arrivo.dettaglio));
        },
        () => classificaFallimento(traccia),
        { prompt: lavoro.prompt, chiesta },
        (chiave) => { chiaveConservata = chiave; },
      );

      const { misureDelloEsito: misure } = await import(
        "@/lib/server/genera-immagine"
      );
      console.info(rigaDiRegistro(SPACE, chiesta, misure(esito)));

      // ── VOCE 117 (lettera 268): ANCHE IL RITIRO ENTRA NEL REGISTRO, con le
      // opzioni che viaggiano nel biglietto firmato (un campo `opzioni` in
      // `lavoro-immagine.ts`). Riuscita o errore, come nella rotta vecchia.
      await registraGenerazione({
        userId: typeof userId === "string" ? userId : null,
        operazione: "generate-image",
        modello: SPACE.modello,
        esito: esito.codice === 200 ? "ok" : "errore",
        // LETTERA 450: chiave e costo al momento, come nella sincrona.
        chiave: chiaveConservata,
        costoEuro:
          esito.codice === 200 ? COSTI_STIMATI_EURO["generate-image"] : 0,
        dettaglio: `ritiro: consegna ${esito.stato}`,
        opzioni: {
          ratio: lavoro.opzioni?.ratio ?? `${lavoro.width}x${lavoro.height}`,
          stile: lavoro.opzioni?.stile ?? null,
          larghezza: lavoro.width,
          altezza: lavoro.height,
          prompt: lavoro.prompt.slice(0, 2000),
        },
      });
      if (ultimoDelloSpace) console.info(rigaDeiTempi(ultimoDelloSpace, "ritiro"));

      // ⚠️ QUI L'ESITO AMBIGUO È LA REGOLA, NON L'ECCEZIONE, e la riga vale
      // ancora di più che nella rotta vecchia: essere arrivati al ritiro vuol
      // dire che lo Space aveva accettato, quindi ogni fallimento da qui in poi
      // è una GPU che può essere stata spesa senza che nessuno riceva niente.
      // La riga non può contenere il testo della richiesta, chi l'ha fatta o la
      // chiave: quei tre non entrano nemmeno come parametri.
      if (esito.stato === "nessuna-immagine" && esito.motivo === "esito-ambiguo") {
        console.warn(rigaDiEventoAmbiguo(SPACE, chiesta, traccia));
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
  .delete("/immagini/:chiave{.+}", verifyAuth(), async (c) => {
    const userId = c.get("authUser")?.token?.id;
    if (!userId) return c.json({ ok: false }, 401);
    // La chiave arriva dall'indirizzo e contiene barre: il `{.+}` le prende
    // tutte. La proprieta' NON si deduce dalla chiave — che pure comincia con
    // l'id — ma si verifica sulla riga: una chiave e' un dato che arriva da
    // fuori, e dedurre un permesso da una stringa dell'utente e' il modo
    // classico di regalare la cancellazione delle cose altrui.
    // ── VOCE 135 (lettera 227): RIMUOVERE NON È CANCELLARE ──
    // Marco 13/8: il cliente toglie l'immagine dalla SUA raccolta; Immaginia
    // la conserva in un archivio separato. La rotta non nomina più
    // `cancellaImmagineGenerata` né `distruggi`: nessuno `storage.delete` nel
    // percorso del cliente. La sua chiave di collaudo è il certificato del
    // perché: `cancellaImmagineGenerata` e `distruggi` restano nel modulo per
    // la potatura (e per lo spurgo dell'archivio, tranche 2).
    const { dimenticaFile } = await import("@/lib/server/spazio");
    const { rimuoviDallaRaccolta, eseguiProduzione: eseguiRaccolta } = await import("@/lib/server/immagini-generate");
    const esito = await rimuoviDallaRaccolta(eseguiRaccolta, String(userId), c.req.param("chiave"), {
      dimentica: dimenticaFile,
    });
    // ⚠️ TRE ESITI, TRE RISPOSTE. Accorpare «non ce l'ho fatta» a «fatto»
    // lascerebbe l'oggetto nel bucket — pagato e senza piu' nessuno che sappia
    // di doverlo togliere — mentre l'interfaccia lo toglie dall'elenco.
    if (esito === "fatto") return c.json({ ok: true }, 200);
    if (esito === "non-e-tua") return c.json({ ok: false, error: "non-trovata" }, 404);
  })
  .post("/immagini/:chiave{.+}/ripristina", verifyAuth(), async (c) => {
    const userId = c.get("authUser")?.token?.id;
    if (!userId) return c.json({ ok: false }, 401);
    const { ripristinaNellaRaccolta, eseguiProduzione, GIORNI_DI_RIPRISTINO } = await import(
      "@/lib/server/immagini-generate"
    );
    const { registraFile } = await import("@/lib/server/spazio");
    // Ripristino breve (voce 135): l'immagine era SUA ieri — si restituisce
    // il peso scritto alla rimozione, senza il tetto dello spazio.
    const esito = await ripristinaNellaRaccolta(
      eseguiProduzione,
      String(userId),
      c.req.param("chiave"),
      { registra: registraFile },
    );
    if (esito === "fatto") return c.json({ ok: true }, 200);
    if (esito === "non-e-tua") return c.json({ ok: false, error: "non-trovata" }, 404);
    return c.json({ error: "scaduto", giorni: GIORNI_DI_RIPRISTINO }, 410);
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
      const blocked = await enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      // 166: il tetto GLOBALE (voce 162) — la somma di tutti, come le
      // rotte fal e magic-eraser.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
  // Prepara il prompt italiano per la generazione (#107): inglese visivo
  // conciso che conserva l'originale, con ripiego esplicito. Non consuma
  // quota — non genera niente — ma è pur sempre una chiamata AI: limitata.
  .post(
    "/prompt-italiano",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().trim().min(2).max(2_000),
      }),
    ),
    async (c) => {
      const blocked = await enforceAiRateLimit(c, "prompt-italiano", 30);
      if (blocked) return blocked;
      // 166: il tetto GLOBALE (voce 162) — la somma di tutti, come le
      // rotte fal e magic-eraser.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
      const { prompt } = c.req.valid("json");
      const preparato = await preparaPrompt(prompt);
      return c.json({
        originale: preparato.originale,
        preparato: preparato.preparato,
        usatoOriginale: preparato.usatoOriginale,
      });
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
      const blocked = await enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      // 166: il tetto GLOBALE (voce 162) — la somma di tutti, come le
      // rotte fal e magic-eraser.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
      const blocked = await enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      // 166: il tetto GLOBALE (voce 162) — la somma di tutti, come le
      // rotte fal e magic-eraser.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
      const blocked = await enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      // 166: il tetto GLOBALE (voce 162) — la somma di tutti, come le
      // rotte fal e magic-eraser.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
      const blocked = await enforceAiRateLimit(c, "text", 30);
      if (blocked) return blocked;
      // 166: il tetto GLOBALE (voce 162) — la somma di tutti, come le
      // rotte fal e magic-eraser.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
      const blocked = await enforceAiRateLimit(c, "magic-eraser", 10);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "magic-eraser");

      // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per
      // utente. Corpo identico a quotaEsaurita: un campo nuovo manda in crisi
      // linferenza del client hc (use-remove-bg.ts).
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale = typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json({ data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano }, 429);
      }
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
