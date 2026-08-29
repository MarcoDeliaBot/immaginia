"use client";

import { useTema } from "@/components/tema/fornitore-tema";
import { sceltaSuccessiva } from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DEL TEMA DELLA CONSOLE (fase 1, 8/8 — riportato sul tema
// globale con la voce 132, 15/8)
//
// ── CHE COSA È CAMBIATO, E PERCHÉ ──
// Fino alla voce 132 questo file conteneva un tema INTERO per la sola console:
// la sua chiave in `localStorage` (`imm.admin.tema`), il suo script d'avvio, la
// sua funzione che scriveva `data-adm-tema` sulla radice. Funzionava, e proprio
// per questo era il problema: la console poteva essere chiara con il resto del
// sito scuro, perché erano due memorie diverse che non si parlavano. È l'isola
// che Marco ha visto il 13/8 e che la voce 132 chiude.
//
// Adesso qui resta soltanto il PULSANTE. La scelta, la memoria, lo script che
// gira prima del primo disegno e l'ascolto del sistema operativo stanno in
// `lib/tema/nucleo.ts`, `lib/tema/deposito.ts` e `lib/tema/motore.ts`, e valgono
// per tutto il sito.
//
// ── ⚠️ TRE COSE CHE SONO RIMASTE COM'ERANO, E NON PER PIGRIZIA ──
//  1. L'ATTRIBUTO STA SU `<html>`, non su un contenitore interno: è l'unico
//     posto in cui uno script può applicarlo prima che React monti qualcosa.
//  2. L'ICONA LA SCEGLIE IL CSS leggendo l'attributo. Sceglierla in JavaScript
//     vorrebbe dire che il server (che non sa la scelta) e il browser rendono
//     due alberi diversi: è l'errore di idratazione, e su questa pagina si
//     vedrebbe come un lampo dell'icona sbagliata a ogni caricamento. Per lo
//     stesso motivo `tema` qui sotto NON entra in quello che si disegna: si
//     legge solo al momento del clic.
//  3. L'ETICHETTA È FISSA — «Cambia tema chiaro/scuro». Una etichetta che
//     dipende dallo stato ricade nel problema (2) e per giunta si legge sempre
//     al contrario di quello che uno si aspetta.
//
// ── ⚠️ IL PULSANTE AVEVA DUE STATI, IL TEMA NE HA TRE (chiuso il 16/8) ──
// Fino a poche ore fa qui c'era un interruttore chiaro/scuro, e queste righe
// dichiaravano il limite: da lì non si poteva TORNARE a «Sistema». Chi premeva
// una volta restava con una scelta esplicita per sempre, e l'unico modo di
// riavere il sito che segue il computer era svuotare i dati del sito.
// Un comando che sa solo andare in una direzione non è un comando: è una
// trappola cortese. Adesso le vie sono tre, come le scelte.
//
// ── ⚠️ PERCHÉ `pittura="css"` E NON LE CLASSI DI REACT ──
// Questa barra è nell'HTML della PRIMA risposta, e React la idrata con
// l'istantanea del server — che non sa quale tema hai scelto. Con le classi di
// React la voce evidenziata sarebbe quella sbagliata per un fotogramma a ogni
// caricamento: lo stesso lampo che la voce 132 toglie dalla pagina, in piccolo
// e proprio sul comando che dovrebbe governarlo. Il foglio `admin-tema.css`
// legge invece `:root[data-scelta-tema]`, che lo script d'avvio ha già scritto
// prima del primo disegno. È la stessa ragione per cui l'icona del vecchio
// pulsante la sceglieva il CSS.
//
// ── LE PAROLE SONO QUELLE DEL SISTEMA OPERATIVO, IN ITALIANO ──
// «Chiaro», «Scuro», «Automatico»: è la terna che chi legge ha già visto sul
// proprio telefono e sul proprio computer, quindi non c'è niente da imparare.
// Sono scritte qui e non nei dizionari perché la console NON è tradotta — è
// tutta in italiano, per una persona sola. Aggiungere quattro chiavi a 32
// dizionari per una superficie che non le legge sarebbe debito, non i18n.
//
// ── IL 29/8 LE PAROLE ESCONO DALLA VISTA: RESTA UN SOLO INTERRUTTORE ──
// Marco ha chiesto di togliere le scritte e ha indicato il modello: un
// interruttore giorno/notte ANIMATO, uno solo («il pulsante è solo uno, non
// tre pulsanti») — la pillola-cielo con il sole che scivola fino a destra
// diventando luna, le nuvole che scivolano via, le stelle che accendono.
// La prima versione (tre sezioni affiancate) era una lettura sbagliata del
// riferimento ed è stata tolta.
//
// Le vie restano TRE: al clic l'interruttore passa alla scelta successiva —
// chiaro → scuro → automatico → chiaro — e la manopola racconta dov'è: sole
// a sinistra (chiaro), luna a destra (scuro), al centro metà e metà con la
// «A» (automatico). Il giro sta in `sceltaSuccessiva` (`lib/tema/nucleo.ts`),
// pura e provata. I disegni vivono in `admin-tema.css` e sono CSS nostro:
// il riferimento guardato per il gusto non dichiara licenza, quindi da quelli
// prendiamo l'idea e non il codice.
// ─────────────────────────────────────────────────────────────────────────────

/** Che cosa dice il comando a chi ascolta. Fissa, per la stessa ragione (3)
 *  di sopra: dipendere dallo stato riporterebbe il lampo dell'idratazione.
 *  Lo stato CORRENTE lo annuncia il testo descritto da `aria-describedby`,
 *  che il CSS scrive leggendo `:root[data-scelta-tema]` — sempre vero, dal
 *  primo fotogramma, senza toccare React. */
const NOME_COMANDO = "Cambia aspetto: chiaro, scuro o automatico";

export const InterruttoreTema = () => {
  const { scelta, imposta } = useTema();
  return (
    <button
      type="button"
      className="adm-interruttore"
      onClick={() => imposta(sceltaSuccessiva(scelta))}
      aria-label={NOME_COMANDO}
      title={NOME_COMANDO}
      aria-describedby="adm-interruttore-stato"
      data-testid="adm-interruttore"
    >
      {/* Solo disegno: le classi sono ganci per il foglio, la scena è
          decorazione e il suo stato lo dipinge il CSS (vedi sopra). La
          «A» dell'automatico NON è nel DOM: la scrive il foglio come
          contenuto del ::before della manopola — è puro disegno, e un
          testo invisibile nel DOM sarebbe un punto cieco per le sonde di
          contrasto. */}
      <span className="adm-interruttore-cielo adm-interruttore-cielo-giorno" aria-hidden="true" />
      <span className="adm-interruttore-cielo adm-interruttore-cielo-notte" aria-hidden="true" />
      <span className="adm-interruttore-stelle" aria-hidden="true" />
      <span className="adm-interruttore-nuvole" aria-hidden="true" />
      <span className="adm-interruttore-manopola" aria-hidden="true" />
      {/* Il testo lo scrive il CSS con `content`, per stato: vedi
          `.adm-interruttore-stato` in admin-tema.css. */}
      <span id="adm-interruttore-stato" className="adm-interruttore-stato" />
    </button>
  );
};
