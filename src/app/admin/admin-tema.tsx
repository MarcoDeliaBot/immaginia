"use client";

import { useTema } from "@/components/tema/fornitore-tema";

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
// ── ⚠️ QUESTO PULSANTE HA DUE STATI, IL TEMA NE HA TRE ──
// È un limite dichiarato, non una svista: da qui si passa fra Giorno e Notte,
// e non si può tornare a «Sistema». Il comando a tre vie ha bisogno di tre
// etichette visibili — cioè di testo nuovo in 36 lingue — e quel passo è fuori
// dal perimetro di questo ciclo. Finché non esiste, «Sistema» resta la scelta
// predefinita e si cambia dal comando che verrà; premere qui la sostituisce con
// una scelta esplicita, che è esattamente ciò che l'utente sta chiedendo
// premendo un interruttore chiaro/scuro.
// ─────────────────────────────────────────────────────────────────────────────

export const InterruttoreTema = () => {
  const { tema, imposta } = useTema();
  return (
    <button
      type="button"
      className="adm-icon-btn"
      data-testid="admin-tema"
      aria-label="Cambia tema chiaro/scuro"
      onClick={() => imposta(tema === "notte" ? "giorno" : "notte")}
    >
      {/* luna → si vede quando il tema è scuro, e porta al chiaro */}
      <svg
        className="adm-icona-scuro"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z" />
      </svg>
      {/* sole → si vede quando il tema è chiaro, e porta allo scuro */}
      <svg
        className="adm-icona-chiaro"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.8v2.4M12 18.8v2.4M4.5 4.5l1.7 1.7M17.8 17.8l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.5 19.5l1.7-1.7M17.8 6.2l1.7-1.7" />
      </svg>
    </button>
  );
};
