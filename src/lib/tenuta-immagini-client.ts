// ─────────────────────────────────────────────────────────────────────────────
// LO STATO «CONSERVAZIONE» DI UNA IMMAGINE GENERATA, PURO E CONDIVISO (voce 131).
//
// ── PERCHE UN MODULO, E NON DUE COPIE NELLE DUE SUPERFICI ──
// La pagina pubblica /genera-immagini e la barra dell'editor raccontano la
// stessa faccenda — «generata, ma non messa via» — e devono raccontarla allo
// stesso modo: stesso avviso quando serve, stesso pulsante quando ha senso, e
// silenzio quando non c'e niente da dire. Qui vive la DECISIONE, senza React e
// senza DOM, cosi si puo provare davvero invece che guardarla da lontano.
//
// ── LE TRE COSE CHE QUESTO MODULO DECIDE ──
//   1. lo stato iniziale a partire dalla `conservazione` che manda il server
//      (`tenutaDaConservazione`): un fallimento SI dice sempre — anche senza
//      ricevuta — ma il pulsante di riprova appare solo con la ricevuta firmata;
//   2. che cosa mostrare (`mostraAvvisoTenuta`, `mostraRiprovaTenuta`);
//   3. a quale immagine applicare il ritorno di una riprova
//      (`applicaFaseARicevuta`), riconosciuta dalla RICEVUTA e non da un id
//      derivato da lista+prompt, che collide.
// ─────────────────────────────────────────────────────────────────────────────

import { type FaseRiprova } from "@/lib/riprova-tenuta-client";

/**
 * Che fine ha fatto la copia conservata di UNA immagine.
 *
 * ⚠️ `muta` e `non-salvata` sono due silenzi diversi. `muta` e «non c'e niente
 * da dire» (conservata, o piano che non conserva): nessun cartello. `non-salvata`
 * e «generata ma NON messa via, e non si puo riprovare» — o perche il server non
 * ha potuto firmare una ricevuta (nessun AUTH_SECRET), o perche la riprova e
 * stata rifiutata in via definitiva (ricevuta scaduta/alterata). Si dice, ma
 * senza offrire un pulsante che fallirebbe comunque.
 */
export type StatoTenuta =
  | { fase: "muta" }
  | { fase: "non-salvata" }
  // ⚠️ Una RICEVUTA firmata, non la chiave in chiaro: il browser la rimanda e
  // basta, non sa che cosa contiene e non puo fabbricarne un'altra.
  | { fase: "da-riprovare"; ricevuta: string }
  | { fase: "in-corso"; ricevuta: string }
  | { fase: "recuperata" };

/** La ricevuta che quella tenuta mostra ADESSO, se ne mostra una. */
export const ricevutaDiTenuta = (t: StatoTenuta): string | null =>
  t.fase === "da-riprovare" || t.fase === "in-corso" ? t.ricevuta : null;

/**
 * L'avviso «generata, ma non e finita fra le tue immagini» va mostrato?
 *
 * ⚠️ Si ANCHE senza ricevuta (`non-salvata`): e la Correzione che questa voce
 * pretende — un fallimento senza ricevuta NON e muto, altrimenti l'immagine
 * resta «generata ma non salvata» e non lo dice nessuno.
 */
export const mostraAvvisoTenuta = (t: StatoTenuta): boolean =>
  t.fase === "da-riprovare" || t.fase === "in-corso" || t.fase === "non-salvata";

/**
 * Il pulsante di riprova va mostrato?
 *
 * ⚠️ Solo con una ricevuta e un esito ancora ripetibile: senza ricevuta non
 * c'e niente da mandare, e dopo un rifiuto definitivo un pulsante che riprova
 * fallirebbe per sempre. L'avviso resta, il pulsante no.
 */
export const mostraRiprovaTenuta = (t: StatoTenuta): boolean =>
  t.fase === "da-riprovare" || t.fase === "in-corso";

/** La faccia che il server manda: solo i campi che decidono qui. */
export interface ConservazioneDalServer {
  readonly stato?: string;
  readonly motivo?: string;
  readonly ricevuta?: string;
}

/**
 * Lo stato iniziale della tenuta a partire dalla `conservazione` del server.
 *
 * ⚠️ L'ordine conta: la ricevuta E l'offerta della riprova, quindi se c'e si
 * parte da «da-riprovare». Se non c'e ma il salvataggio e FALLITO, si dice lo
 * stesso (`non-salvata`) senza offrire la riprova. Ogni altro caso — conservata,
 * non-prevista, non-autorizzata, campo assente — e muto.
 */
export const tenutaDaConservazione = (c?: ConservazioneDalServer | null): StatoTenuta => {
  const ricevuta = c?.ricevuta;
  if (ricevuta) return { fase: "da-riprovare", ricevuta };
  if (c?.stato === "fallita") return { fase: "non-salvata" };
  return { fase: "muta" };
};

/**
 * Applica la fase tornata da una riprova SOLO all'immagine la cui tenuta mostra
 * ancora QUELLA ricevuta.
 *
 * ── IL DIFETTO CHE CHIUDE (Correzione C) ──
 * Su /genera-immagini il ritorno della riprova si applicava per `image.id`, un
 * id derivato da «posizione in lista + prompt». Dopo una rimozione, o con due
 * prompt uguali, due scatti diversi ricevono lo STESSO id: una risposta — anche
 * OBSOLETA — poteva aggiornare piu immagini, o quella sbagliata. La ricevuta e
 * firmata dal server e vale per QUELLA conservazione: e l'unica identita che non
 * puo dire di si a un'immagine diversa. Una ricevuta che nessuna immagine mostra
 * piu (scatto rimosso o rigenerato) non aggiorna niente.
 *
 * ⚠️ `non-ripetibile` (rifiuto definitivo, 400) diventa `non-salvata`: l'avviso
 * resta, il pulsante — impossibile — sparisce.
 */
export const applicaFaseARicevuta = <T extends { tenuta: StatoTenuta }>(
  immagini: readonly T[],
  ricevuta: string,
  fase: FaseRiprova,
): T[] =>
  immagini.map((img) => {
    if (ricevutaDiTenuta(img.tenuta) !== ricevuta) return img;
    if (fase === "recuperata") return { ...img, tenuta: { fase: "recuperata" } };
    if (fase === "non-ripetibile") return { ...img, tenuta: { fase: "non-salvata" } };
    return { ...img, tenuta: { fase, ricevuta } };
  });

/**
 * Un generatore di id UNIVOCI e STABILI per le immagini in pagina (Correzione C2).
 *
 * ── PERCHE NON `lista.length + prompt` ──
 * React usa l'id come `key`. Derivarlo dalla posizione in lista e dal prompt lo
 * faceva COLLIDERE dopo una rimozione, o con due prompt uguali: due card diverse
 * con la stessa `key`, e React che riusa il DOM/stato della card sbagliata. Un
 * contatore monotono nasce con lo scatto, non cambia mai per la sua vita, e non
 * si ripete dopo rimozioni e reinserimenti.
 */
export const creaGeneratoreId = (): (() => string) => {
  let n = 0;
  return () => `gen-${n++}`;
};
