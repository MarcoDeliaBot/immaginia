// ─────────────────────────────────────────────────────────────────────────────
// GENERARE UNA CANZONE (voce 65 / blocco L10, 9/8) — la parte che tocca il mondo.
//
// La scelta del modello, le licenze, il costo e la regola del bonus stanno in
// `features/musica/motore.ts`, pure e provate. Qui c'è solo ciò che non si può
// provare senza rete e senza database: contare e chiamare.
//
// ── ⚠️ IL CONTATORE È QUELLO DELL'AI, CON UN TIPO SUO ──
// Le canzoni **non** consumano la quota `aiMese`: hanno la loro
// (`canzoniMese`), perché il listino le vende separate. Ma il posto dove si
// contano è la stessa tabella `consumo_ai`, con `operazione: "musica"`.
// Una tabella in più avrebbe voluto dire una migrazione in più — e con tre
// sessioni sullo stesso repo le migrazioni si scontrano sul numero, cosa già
// successa oggi fra la v44 e la v45. Il tipo nella chiave primaria era già lì
// apposta: «da dove viene la spesa» resta una domanda con una risposta.
//
// ── ⚠️ IL GRATUITO È IL PRIMO, NON IL RIPIEGO (9/8) ──
// Marco: «*io non devo spendere un centesimo di più*». Lo stesso modello gira
// sullo Space ufficiale di ACE-Step su Hugging Face, con un'API pubblica —
// provata davvero il 9/8, **senza chiave**, 783 KB di MP3 in 8,8 secondi. Quindi
// si prova **sempre** quello per primo, e il fornitore a pagamento resta spento
// finché `MUSICA_PAGA` non viene accesa a mano. L'ordine sta in `motore.ts`,
// puro e provato, per la ragione di sempre: una promessa sui soldi non si
// affida alla memoria di chi legge il file la prossima volta.
//
// ── E SE NESSUNO RISPONDE ──
// Non si finge e non si esplode. Ci sono **due** vicoli ciechi diversi e vanno
// tenuti distinti, perché portano a due cose diverse da fare:
//   · **«non configurato»** — lo Space ci chiede di identificarci (401/403) e
//     non abbiamo nessun token: si mette un `HF_TOKEN` gratuito, non si cerca
//     un difetto;
//   · **«errore»** — ha risposto male o non ha risposto: quello sì è un guasto.
// È la stessa forma già usata da `remove-bg` e dal paywall a piani spenti.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { meseDi } from "@/features/ai/quota";
import {
  MOTORE,
  SPAZIO_GRATUITO,
  corpoSpazio,
  flussoSenzaCapacita,
  durataValida,
  ordineFornitori,
  urlDaSse,
  vaRiprovatoSenzaToken,
} from "@/features/musica/motore";
import { rowsOf } from "@/lib/server/sql-rows";

/** Il tipo con cui le canzoni compaiono nel contatore dei consumi. */
export const OPERAZIONE_MUSICA = "musica";

/** Quante canzoni ha già fatto questa persona nel mese corrente. */
export const canzoniDelMese = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("n"), 0)::int AS "tot"
      FROM "consumo_ai"
      WHERE "userId" = ${userId} AND "mese" = ${meseDi(adesso)}
        AND "operazione" = ${OPERAZIONE_MUSICA}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Segna una canzone consumata.
 *
 * ⚠️ **Dopo** che è riuscita, mai prima: far pagare una canzone per una cosa
 * non ricevuta è il difetto peggiore che questa voce possa produrre — e qui
 * pesa più che altrove, perché di canzoni ne ha trenta al mese, non
 * quattrocento.
 */
export const segnaCanzone = async (
  userId: string,
  adesso: Date = new Date(),
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "consumo_ai" ("userId", "mese", "operazione", "n")
      VALUES (${userId}, ${meseDi(adesso)}, ${OPERAZIONE_MUSICA}, 1)
      ON CONFLICT ("userId", "mese", "operazione")
      DO UPDATE SET "n" = "consumo_ai"."n" + 1, "aggiornatoIl" = now()
    `);
  } catch {
    /* contare non deve poter rompere una canzone riuscita */
  }
};

export type EsitoCanzone =
  | { stato: "ok"; dataUrl: string; secondi: number }
  | { stato: "non-configurato" }
  /** La GPU gratuita è finita per oggi: torna da sé, e non è un guasto. */
  | { stato: "senza-capacita" }
  | { stato: "errore"; motivo: string };

/**
 * ⚠️ IL TEMPO È FINITO, E NON È UNA PRECAUZIONE.
 *
 * La rotta ha `maxDuration = 60` (`api/[[...route]]/route.ts`): se la
 * generazione ci mette di più, Vercel taglia la funzione a metà e chi ha
 * premuto vede cadere la connessione, senza un messaggio e **senza sapere se
 * la canzone gli è stata contata**. Meglio un rifiuto che si spiega.
 *
 * Il tetto sta comodamente sotto i 60 secondi perché il conto va fatto sulla
 * risposta intera — attesa **più** scaricamento **più** la codifica in base64.
 * È la stessa cautela già scritta in `storage-raccoglitore.ts`.
 */
const TEMPO_MASSIMO_MS = 48_000;

/** Quanto resta prima della scadenza, mai meno di un secondo. */
const restante = (scadenza: number) => Math.max(1_000, scadenza - Date.now());

/** Da un URL di audio al `data:` URL che il browser sa trasformare in file. */
const scaricaComeDataUrl = async (
  url: string,
  scadenza: number,
  intestazioni: Record<string, string> = {},
): Promise<EsitoCanzone | { dataUrl: string }> => {
  const risposta = await fetch(url, {
    headers: intestazioni,
    signal: AbortSignal.timeout(restante(scadenza)),
  });
  if (!risposta.ok) return { stato: "errore", motivo: `scarico-${risposta.status}` };
  const buf = Buffer.from(await risposta.arrayBuffer());
  if (!buf.length) return { stato: "errore", motivo: "audio-vuoto" };
  const tipo = risposta.headers.get("content-type") || "audio/mpeg";
  return { dataUrl: `data:${tipo};base64,${buf.toString("base64")}` };
};

/**
 * La strada gratuita: lo Space ufficiale del modello, via API Gradio.
 *
 * È la stessa forma di `generaConSpace` in `src/lib/server/flux-space.ts`, che
 * fa esattamente questo per le immagini. Il token si manda **se c'è**: lo Space
 * accetta anche le chiamate anonime (provato il 9/8), ma con un token gratuito
 * la quota è dell'account invece che dell'indirizzo di rete — cioè non la
 * consuma chiunque altro esca dallo stesso indirizzo.
 *
 * ⚠️ **E se il token viene rifiutato, si riprova in anonimo.** Il perché sta
 * scritto per esteso accanto a `vaRiprovatoSenzaToken`, in `motore.ts`: senza
 * quel ripiego, mettere una credenziale sbagliata **spegnerebbe** una funzione
 * che senza credenziali funziona.
 */
const viaSpazio = async (
  descrizione: string,
  secondi: number,
  scadenza: number,
): Promise<EsitoCanzone> => {
  const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
  const corpo = JSON.stringify(corpoSpazio(descrizione, secondi));
  const chiama = (intestazioni: Record<string, string>) =>
    fetch(`${SPAZIO_GRATUITO}/gradio_api/call/__call__`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...intestazioni },
      body: corpo,
      signal: AbortSignal.timeout(restante(scadenza)),
    });

  let intestazioni: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {};
  let avvio = await chiama(intestazioni);
  if (vaRiprovatoSenzaToken(avvio.status, Boolean(token))) {
    // Il token non va bene, ma la canzone si può fare lo stesso: si riparte in
    // anonimo e si toglie l'intestazione anche dai passi dopo, altrimenti lo
    // scaricamento verrebbe rifiutato dalla stessa credenziale.
    intestazioni = {};
    avvio = await chiama(intestazioni);
  }
  // Qui un 401/403 vuol dire che ci hanno rifiutato **anche in anonimo**: non è
  // un guasto, è che ci chiedono di identificarci e un token di Hugging Face è
  // gratuito. Chi legge deve sapere che si risolve creando una chiave valida,
  // non cercando un difetto nel codice.
  if (avvio.status === 401 || avvio.status === 403) {
    return { stato: "non-configurato" };
  }
  if (!avvio.ok) return { stato: "errore", motivo: `spazio-${avvio.status}` };
  const { event_id: evento } = (await avvio.json()) as { event_id?: string };
  if (!evento) return { stato: "errore", motivo: "spazio-senza-evento" };

  const flusso = await fetch(`${SPAZIO_GRATUITO}/gradio_api/call/__call__/${evento}`, {
    headers: intestazioni,
    signal: AbortSignal.timeout(restante(scadenza)),
  });
  if (!flusso.ok) return { stato: "errore", motivo: `spazio-attesa-${flusso.status}` };
  const testo = await flusso.text();
  // ⚠️ Prima di dire «non ha funzionato», si guarda SE è finita la capacità: è
  // la differenza fra mandare qualcuno a ripremere contro un muro e dirgli
  // quando il muro si sposta. Il perché, misurato, sta in `motore.ts`.
  if (flussoSenzaCapacita(testo)) return { stato: "senza-capacita" };
  const url = urlDaSse(testo);
  if (!url) return { stato: "errore", motivo: "spazio-senza-audio" };

  const esito = await scaricaComeDataUrl(url, scadenza, intestazioni);
  return "dataUrl" in esito ? { stato: "ok", dataUrl: esito.dataUrl, secondi } : esito;
};

/** La strada a pagamento: due centesimi a canzone, e si accende a mano. */
const viaReplicate = async (
  descrizione: string,
  secondi: number,
  scadenza: number,
): Promise<EsitoCanzone> => {
  const { replicate } = await import("@/lib/replicate");
  const uscita: unknown = await replicate.run(MOTORE.modello as `${string}/${string}`, {
    input: { tags: descrizione, lyrics: "[inst]", duration: secondi },
  });
  // Il fornitore torna un URL, oppure un oggetto con `url()`, oppure una
  // lista: si accettano tutte e tre le forme invece di pretenderne una,
  // perché cambiano con la versione del modello e non con noi.
  const url = estraiUrl(uscita);
  if (!url) return { stato: "errore", motivo: "risposta-senza-audio" };
  const esito = await scaricaComeDataUrl(url, scadenza);
  return "dataUrl" in esito ? { stato: "ok", dataUrl: esito.dataUrl, secondi } : esito;
};

/**
 * Chiama il modello e torna la canzone come `data:` URL.
 *
 * ⚠️ **Non solleva mai.** Chi chiama ha già speso il controllo dei permessi e
 * della quota: qualunque cosa vada storta qui deve tornare come esito, non
 * come eccezione che porta giù la rotta.
 *
 * ⚠️ E **prova i fornitori in ordine**, che di norma è uno solo: il gratuito.
 * Il secondo esiste solo se qualcuno ha acceso `MUSICA_PAGA` a mano. Si tiene
 * l'esito del **primo** che non sia un guasto, e se cadono tutti si riporta
 * quello dell'ultimo — «non configurato» vince su «errore», perché è l'unico
 * dei due che dice cosa fare.
 */
export const generaCanzone = async (
  descrizione: string,
  durata: unknown,
): Promise<EsitoCanzone> => {
  const secondi = durataValida(durata);
  const scadenza = Date.now() + TEMPO_MASSIMO_MS;
  let ultimo: EsitoCanzone = { stato: "errore", motivo: "nessun-fornitore" };
  // Le due variabili si nominano qui, per esteso: chi legge questa riga vede
  // subito da cosa dipende la spesa, senza andare a cercare `process.env`.
  const fornitori = ordineFornitori({
    REPLICATE_API_TOKEN: process.env.REPLICATE_API_TOKEN,
    MUSICA_PAGA: process.env.MUSICA_PAGA,
  });
  for (const chi of fornitori) {
    try {
      const esito =
        chi === "gratuito"
          ? await viaSpazio(descrizione, secondi, scadenza)
          : await viaReplicate(descrizione, secondi, scadenza);
      if (esito.stato === "ok") return esito;
      ultimo = piuUtile(ultimo, esito);
    } catch (e) {
      ultimo = piuUtile(ultimo, { stato: "errore", motivo: String(e).slice(0, 120) });
    }
  }
  return ultimo;
};

/**
 * Fra due fallimenti si tiene quello che **dice di più**.
 *
 * ⚠️ Non è un dettaglio di stile: se il primo fornitore risponde «la GPU
 * gratuita è finita per oggi» e il secondo dà un errore generico, riportare il
 * secondo cancella l'unica frase che una persona può usare. Un rifiuto che
 * spiega vale più di uno che arriva dopo.
 */
const QUANTO_SPIEGA = { "non-configurato": 3, "senza-capacita": 2, errore: 1, ok: 4 } as const;

const piuUtile = (a: EsitoCanzone, b: EsitoCanzone): EsitoCanzone =>
  QUANTO_SPIEGA[b.stato] > QUANTO_SPIEGA[a.stato] ? b : a;

/** Le tre forme in cui un fornitore può consegnare un file. */
export const estraiUrl = (uscita: unknown): string | null => {
  if (typeof uscita === "string") return uscita || null;
  if (Array.isArray(uscita)) {
    for (const x of uscita) {
      const u = estraiUrl(x);
      if (u) return u;
    }
    return null;
  }
  if (uscita && typeof uscita === "object") {
    const o = uscita as { url?: unknown; audio?: unknown; output?: unknown };
    if (typeof o.url === "function") {
      try {
        return String((o.url as () => unknown)());
      } catch {
        return null;
      }
    }
    if (typeof o.url === "string") return o.url || null;
    return estraiUrl(o.audio ?? o.output ?? null);
  }
  return null;
};
