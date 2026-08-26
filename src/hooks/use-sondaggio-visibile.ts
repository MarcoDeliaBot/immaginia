// ─────────────────────────────────────────────────────────────────────────────
// VOCE 234 — IL SONDAGGIO CHE GUARDA SE QUALCUNO STA GUARDANDO.
//
// Il fatto, misurato il 26/8: cinque `setInterval` del client interrogavano il
// server a ciclo continuo senza chiedersi mai se la scheda fosse visibile —
// campanella, busta e contatti ogni 60 s, la chat ogni 20 s, il pannello di
// pubblicazione ogni 30 s. Da UNA sola scheda lasciata aperta sono circa
// **4.320 richieste al giorno**, ed è il motivo per cui il compute Neon non
// scendeva mai in riposo: 163,09 CU-ora in 21,3 giorni, cioè 7,66 al giorno
// contro il pavimento di 6,0 di un compute 0,25 CU sempre acceso. Il 78% della
// bolletta era un database sveglio per niente.
//
// La regola esisteva già nel repo in QUATTRO copie diverse
// (`features/editor/utils/sondaggio-progetto.ts`, `app/admin/admin-ticket-badge.tsx`,
// `features/editor/hooks/use-mcp-command-bridge.ts`, `components/product-analytics.tsx`)
// e in nessuna forma riusabile: cinque sondaggi ne avrebbero fatte altre cinque.
// Qui la regola vive UNA volta sola e i cinque la importano.
//
// ── PERCHÉ IL CUORE È UNA FUNZIONE E NON SOLO UN HOOK ──
// `avviaSondaggioVisibile` non sa niente di React: riceve l'ambiente (chi dice
// se la scheda è visibile, chi aggancia il cambio, chi tiene l'orologio) e
// restituisce la funzione che stacca tutto. Così la regola si prova per davvero
// — scheda nascosta, ritorno, smontaggio — con un ambiente finto, invece di
// provarla guardando il sorgente. `useSondaggioVisibile` è il guscio che la
// monta dentro un effetto e le passa l'ambiente vero del browser.
//
// ── IL COMPORTAMENTO, ESATTO ──
// 1. Scheda NASCOSTA: il giro non parte. Nessuna richiesta, nessun risveglio.
// 2. Scheda che TORNA visibile: un giro SUBITO — chi rientra non aspetta il
//    minuto per vedere i messaggi nuovi — poi il ritmo normale.
// 3. Smontaggio: si ferma l'orologio E si sgancia l'ascoltatore. Nessuna perdita.
// 4. A scheda visibile il comportamento è identico a prima di questa voce:
//    questa non è una voce che cambia funzioni, è una voce che smette di
//    sprecare.
//
// ⚠️ NON È PER GLI OROLOGI. Un `setInterval` che aggiorna solo un numero a
// schermo — i secondi che scorrono in `app/admin/admin-publish-panel.tsx` — non
// chiama nessuna rotta e NON va messo qui: sotto questa guardia l'orario si
// congelerebbe appena la scheda perde il fuoco, e si sarebbe rotta una cosa che
// funzionava. La guardia è per chi PARLA COL SERVER, non per chi disegna.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect } from "react";

/**
 * L'ambiente su cui il sondaggio si appoggia. Esiste per essere iniettabile:
 * è la sola ragione per cui la regola si può provare senza un browser.
 */
export interface AmbienteSondaggio {
  /** Vero quando la scheda è sotto gli occhi di qualcuno. */
  visibile: () => boolean;
  /** Aggancia il gestore del cambio di visibilità; restituisce come sganciarlo. */
  aggancia: (gestore: () => void) => () => void;
  /** Avvia l'orologio; restituisce come fermarlo. */
  ogni: (ms: number, giro: () => void) => () => void;
}

export interface OpzioniSondaggioVisibile {
  /**
   * Un giro SUBITO al montaggio, se la scheda è già visibile. Predefinito
   * `true`: è quello che facevano tutti i sondaggi prima di questa voce.
   * Si mette a `false` quando il montaggio ha già un suo primo caricamento —
   * la chat apre la conversazione con lo spinner e solo dopo sonda in
   * silenzio — perché lasciarlo `true` raddoppierebbe la richiesta d'apertura.
   */
  subitoAlMontaggio?: boolean;
  /**
   * Il ciclo esiste solo se questa è `true`. Predefinito `true`. Serve a chi
   * prima usciva dall'effetto con un `return` anticipato (la chat senza
   * conversazione scelta): con `false` non nasce nessun orologio, com'era.
   */
  attivo?: boolean;
}

/** L'ambiente vero: il documento e l'orologio del browser. */
export const ambienteDelBrowser = (): AmbienteSondaggio => ({
  // Fuori dal browser non c'è niente da nascondere: si considera visibile, e
  // chi chiama è comunque dentro un effetto, cioè sempre sul client.
  visibile: () =>
    typeof document === "undefined" || document.visibilityState === "visible",
  aggancia: (gestore) => {
    document.addEventListener("visibilitychange", gestore);
    return () => document.removeEventListener("visibilitychange", gestore);
  },
  ogni: (ms, giro) => {
    const orologio = window.setInterval(giro, ms);
    return () => window.clearInterval(orologio);
  },
});

/**
 * Attacca un sondaggio periodico che parla col server SOLO a scheda visibile.
 * Restituisce la funzione che stacca tutto: orologio e ascoltatore insieme —
 * mai uno solo dei due, che è il modo in cui questi difetti tornano.
 */
export const avviaSondaggioVisibile = (
  giro: () => void | Promise<void>,
  intervalloMs: number,
  ambiente: AmbienteSondaggio,
  opzioni: Pick<OpzioniSondaggioVisibile, "subitoAlMontaggio"> = {},
): (() => void) => {
  const { subitoAlMontaggio = true } = opzioni;

  // Tutta la voce 234 sta in questa riga: il giro parte solo se c'è qualcuno
  // che guarda. Il gestore del cambio di visibilità è lo STESSO — scatta anche
  // quando la scheda si nasconde, e proprio per questo deve richiedere lui la
  // visibilità invece di fidarsi dell'evento.
  const giroSeVisibile = () => {
    if (ambiente.visibile()) void giro();
  };

  if (subitoAlMontaggio) giroSeVisibile();

  const fermaOrologio = ambiente.ogni(intervalloMs, giroSeVisibile);
  const sgancia = ambiente.aggancia(giroSeVisibile);

  return () => {
    fermaOrologio();
    sgancia();
  };
};

/**
 * Il guscio React. ⚠️ `giro` governa la vita del ciclo esattamente come farebbe
 * dentro le dipendenze di un `useEffect`: chi chiama lo avvolge in un
 * `useCallback`, altrimenti l'orologio riparte da capo a ogni disegno. È la
 * stessa regola che i cinque sondaggi avevano già, scritta una volta sola.
 */
export const useSondaggioVisibile = (
  giro: () => void | Promise<void>,
  intervalloMs: number,
  opzioni: OpzioniSondaggioVisibile = {},
): void => {
  const { attivo = true, subitoAlMontaggio = true } = opzioni;
  useEffect(() => {
    if (!attivo) return undefined;
    return avviaSondaggioVisibile(giro, intervalloMs, ambienteDelBrowser(), {
      subitoAlMontaggio,
    });
  }, [giro, intervalloMs, attivo, subitoAlMontaggio]);
};
