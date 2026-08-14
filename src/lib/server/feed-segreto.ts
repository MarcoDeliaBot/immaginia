// ─────────────────────────────────────────────────────────────────────────────
// IL SEGRETO DEL FEED, E COSA SUCCEDE QUANDO NON C'E'.
//
// Serve a due cose, in questa tranche: l'impronta pseudonima di chi guarda
// (mai l'IP) e la firma dei cursori.
//
// ⚠️ L'attestazione degli eventi **non e' implementata**: e' una tranche
// successiva. Nominarla qui come uso attuale farebbe credere che impression e
// aperture siano gia' autenticate, e non lo sono.
//
// ⚠️ **Se manca, il feed nuovo non si serve.** Non si inventa un segreto a caso
// per processo: su serverless ogni istanza ne avrebbe uno diverso, i cursori
// emessi da una non varrebbero per l'altra, e la galleria si comporterebbe in
// modo diverso a ogni richiesta — un guasto intermittente, cioe' il peggiore
// da diagnosticare. Meglio servire la via storica, che funziona, e dirlo nel
// pannello.
// ─────────────────────────────────────────────────────────────────────────────

import { createHmac } from "node:crypto";

/** Lunghezza della firma: 43 caratteri base64url = 256 bit troncati, di sicuro sufficiente. */
const LUNGHEZZA_FIRMA = 43;

export const segretoFeed = (
  ambiente: Record<string, string | undefined> = process.env,
): string | null => {
  const grezzo = (ambiente.FEED_SEGRETO ?? "").trim();
  // Un segreto troppo corto e' peggio di nessun segreto: da' l'idea di esserci.
  return grezzo.length >= 32 ? grezzo : null;
};

export const creaFirma = (segreto: string) => (dato: string) =>
  createHmac("sha256", segreto).update(dato).digest("base64url").slice(0, LUNGHEZZA_FIRMA);

/**
 * L'impronta di chi guarda. ⚠️ E' **pseudonimizzazione, non anonimizzazione**:
 * resta un identificatore stabile della stessa persona, e chi ha il segreto
 * puo' verificare se una data identita' corrisponde. Serve a legare una
 * scorsa a chi l'ha aperta senza scrivere l'identita' in chiaro, e non esce
 * mai dal server — ma non rende quel dato non personale.
 */
export const improntaIdentita = (identita: string, segreto: string): string =>
  createHmac("sha256", segreto).update(`identita:${identita}`).digest("hex").slice(0, 32);

/** Impronta dei filtri gia' normalizzati: serve a legare il cursore alla domanda. */
export const improntaFiltri = (canonico: string, segreto: string): string =>
  createHmac("sha256", segreto).update(`filtri:${canonico}`).digest("hex").slice(0, 16);

/**
 * Un numero stabile fra 0 e 2^32 per l'assegnazione del rollout. Deriva
 * dall'impronta, non dall'identita': anche questo non torna mai indietro.
 */
export const improntaNumerica = (impronta: string): number =>
  Number.parseInt(impronta.slice(0, 8), 16) >>> 0;
