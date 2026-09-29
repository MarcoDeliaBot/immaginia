// ─────────────────────────────────────────────────────────────────────────────
// LA QUOTA AI CAMBIA COL PIANO, E SI VEDE (voce 88, 8/8)
//
// ── COS'ERA ──
// Un limite **a raffica per indirizzo di rete**: 8 immagini ogni quindici
// minuti, contate in memoria. Serve contro le raffiche e non serve a niente
// contro il costo, per tre motivi che vanno detti tutti:
//
//   · è **per indirizzo**, quindi una famiglia dietro lo stesso router se lo
//     divide, e una persona con l'indirizzo che cambia non lo incontra mai;
//   · sta **in memoria**, e su Vercel i processi sono più d'uno: ognuno ha il
//     suo contatore, quindi il limite vero è un multiplo di quello scritto;
//   · e soprattutto **non distingue chi paga da chi non paga**. È la frase
//     esatta della voce 88: «il Pro non offre la cosa che la pagina dei prezzi
//     gli attribuisce».
//
// Il limite a raffica **resta**: le due cose rispondono a due domande diverse
// («quanto in fretta» e «quanto in tutto») e toglierne una per aggiungere
// l'altra sarebbe uno scambio, non un miglioramento.
//
// ── ⚠️ E LA PAGINA DEI PREZZI DICEVA UNA COSA FALSA ──
// «Generare immagini con l'AI, **fino a 8 al minuto**». Il codice dice 8 ogni
// **quindici** minuti: quindici volte meno di quanto promesso, su una pagina
// che vende. Trovato misurando la finestra del limite mentre si scriveva
// questa voce, non leggendo la pagina.
// ─────────────────────────────────────────────────────────────────────────────

import { QUOTE } from "@/features/prezzi/listino";
import type { Piano } from "@/features/prezzi/listino";

/**
 * Le operazioni che consumano quota: quelle che **costano davvero**.
 *
 * Generazione immagini, scontorno e gomma magica passano da un fornitore a
 * pagamento. Il testo (tradurre, scrivere, diagrammi, scaletta) costa una
 * frazione, e restringerlo darebbe fastidio a tutti senza far risparmiare
 * niente — quindi non è qui, ed è una scelta, non una dimenticanza.
 */
// Voce 256 (decisione chiusa): la trascrizione dei sottotitoli CONTA, anche se
// il motore è self-hosted — il conteggio AI è la strada decisa da Marco, non
// un'opinione sul costo marginale di una GPU nostra.
export const OPERAZIONI_CARE = [
  "generate-image",
  "remove-bg",
  "magic-eraser",
  "trascrivi-audio",
  "outpaint", // 119: FLUX Fill, crediti fal.ai veri — quota collegata
  "segmenta", // 119: SAM 2, crediti fal.ai veri — quota collegata
  "ingrandisci", // 147: Real-ESRGAN via fal-ai/esrgan — crediti veri
  "voce", // 149: Kokoro italiano via fal — crediti veri
  "vettoriale", // 60: Recraft v3 vector_illustration, 0,08 $/immagine — crediti fal.ai veri
  "schizzo", // 295: sketch-to-image, modello NON ANCora scelto (Parte A: chiamata stubbata)
  "livelli", // 340: livelli magici generativi — SAM 2 + FLUX Fill Pro, crediti fal.ai veri
  "traduzione-immagine", // 286: il ponte delle traduzioni via OpenRouter — stesso freno delle rotte AI
  "canvas-ai", // 387: il canvas generativo via OpenRouter catena gratuita (costo 0) — stesso freno delle rotte AI
] as const;
export type OperazioneAi = (typeof OPERAZIONI_CARE)[number];

export const consumaQuota = (op: string): op is OperazioneAi =>
  (OPERAZIONI_CARE as readonly string[]).includes(op);

/** Quante operazioni care ha al mese chi sta su questo piano. */
export const quotaMensile = (piano: Piano): number => QUOTE[piano].aiMese;

export interface StatoQuota {
  /** Quante ne ha già usate questo mese. */
  usate: number;
  /** Quante gliene spettano. */
  quota: number;
  /** Quante ne restano. Mai negativa: un conto sotto zero non si spiega. */
  restanti: number;
  /** Da 0 a 100, per la barra. Arrotondata: la barra non ha bisogno di decimali. */
  percentuale: number;
  /** Vero se la prossima operazione va rifiutata. */
  esaurita: boolean;
}

/**
 * Lo stato della quota, per il blocco **e** per la barra.
 *
 * ⚠️ **Una funzione sola per le due cose, ed è il punto.** Se il blocco e la
 * barra facessero due conti diversi, il caso in cui divergono è precisamente
 * quello che rovina la giornata a qualcuno: la barra dice «te ne restano tre» e
 * il pulsante risponde «hai finito». Chi guarda non pensa «c'è un difetto»,
 * pensa che gli sia stato tolto qualcosa.
 */
export const statoQuota = (
  usate: number,
  piano: Piano,
  quotaOverride?: number,
): StatoQuota => {
  // 133: il limite effettivo può arrivare dal pannello (limiti-piani). Se
  // arriva ed è un intero positivo vale lui; altrimenti il listino, come ieri.
  // VOCE 161 (lettera 218): 0 È un tetto — è la persona frenata
  // dall'amministrazione (quota_persona). Prima uno 0 ricadeva sul listino e
  // il freno sarebbe stato ignorato in silenzio.
  const quota =
    typeof quotaOverride === "number" && Number.isInteger(quotaOverride) && quotaOverride >= 0
      ? quotaOverride
      : quotaMensile(piano);
  // Un contatore storto (negativo, con la virgola, assente) non deve produrre
  // una barra strana: produce il caso peggiore per noi e il migliore per chi
  // guarda — zero usate — perché sbagliare in favore dell'utente è l'unico
  // verso in cui un difetto qui non costa a lui.
  const fatte = Number.isFinite(usate) ? Math.max(0, Math.floor(usate)) : 0;
  const restanti = Math.max(0, quota - fatte);
  return {
    usate: fatte,
    quota,
    restanti,
    percentuale: quota > 0 ? Math.min(100, Math.round((fatte / quota) * 100)) : 100,
    esaurita: fatte >= quota,
  };
};

/**
 * Il mese di riferimento, come `2026-08`.
 *
 * ⚠️ **UTC, non l'ora locale.** Il contatore lo scrive il server e lo legge il
 * browser: con due fusi diversi il primo del mese ci sarebbe un'ora in cui i
 * due non sono d'accordo su quale mese sia, e la barra direbbe un numero e il
 * blocco un altro. È la stessa famiglia degli orologi delle date (voce 82).
 */
export const meseDi = (quando: Date): string =>
  `${quando.getUTCFullYear()}-${String(quando.getUTCMonth() + 1).padStart(2, "0")}`;


/** La chiave giorno in UTC, stessa legge del mese (voce 162). */
export const giornoDi = (quando: Date): string =>
  quando.toISOString().slice(0, 10);

/** I tetti giornalieri per piano. `null` = nessun tetto. */
export const QUOTA_GIORNALIERA: Record<string, number | null> = {
  gratis: 5,
  pro: 25,
  ultra: null,
};

/**
 * IL FRENO DELLE OPERAZIONI A ZERO CREDITI (lettera 421, decisione di Marco
 * del 18/9): trascrivi-audio, traduzione-immagine e canvas-ai valgono 0
 * crediti ma non sono illimitate — 500 al giorno per persona. È un conteggio
 * di CHIAMATE (piatto), non di crediti: contano uguali proprio perché non
 * pesano.
 */
export const FRENO_ZERO_CREDITI_GIORNO = 500;

export interface StatoGiorno {
  usate: number;
  quota: number | null;
  restanti: number | null;
  esaurita: boolean;
  sbloccaAlle: string | null;
}

/** Lo stato giornaliero: quante operazioni AI care ha fatto oggi, e se può farne altre. */
export const statoQuotaGiorno = (
  usateOggi: number,
  piano: string,
  quotaOverride?: number | null,
): StatoGiorno => {
  // VOCE 161 T2 (lettera 269): undefined = la costante (com'era); null = nessun
  // tetto; numero = l'override del pannello.
  const quota =
    quotaOverride === undefined
      ? QUOTA_GIORNALIERA[piano] ?? null
      : quotaOverride;
  if (quota === null) return { usate: usateOggi, quota: null, restanti: null, esaurita: false, sbloccaAlle: null };
  const restanti = Math.max(0, quota - usateOggi);
  return { usate: usateOggi, quota, restanti, esaurita: restanti <= 0, sbloccaAlle: null };
};

/**
 * Quando si sblocca il tetto del mese: il primo istante del mese seguente (UTC).
 * Precedentemente il 429 del mese non diceva quando: `sbloccaAlle` era assente.
 */
export const prossimoSbloccoMese = (adesso: Date): Date =>
  new Date(Date.UTC(adesso.getUTCFullYear(), adesso.getUTCMonth() + 1, 1));

/** Quando si sblocca il tetto del giorno: mezzanotte UTC del giorno dopo. */
export const prossimoSbloccoGiorno = (adesso: Date): Date =>
  new Date(Date.UTC(adesso.getUTCFullYear(), adesso.getUTCMonth(), adesso.getUTCDate() + 1));

/**
 * Il messaggio per il client: legge il corpo 429 e torna chiave i18n + parametri.
 * `null` se il corpo non è un blocco quota (rate-limit, tetto globale, ecc.).
 */
export const messaggioMuro = (
  corpo: Record<string, unknown>,
): { chiave: string; params: Record<string, unknown> } | null => {
  if (corpo.error !== "quota-ai" && corpo.error !== "quota-ai-giorno") return null;
  const giorno = corpo.finestra === "giorno";
  return {
    chiave: giorno ? "ai.muro.giorno" : "ai.muro.mese",
    params: {
      usate: corpo.usate ?? 0,
      quota: corpo.quota ?? 0,
      quando: corpo.sbloccaAlle ?? "",
    },
  };
};
